#!/usr/bin/env python3
"""
Script to debug the 2023 bills vs payments discrepancy.
"""

import json

def load_json_file(filepath):
    """Load JSON data from file"""
    with open(filepath, 'r') as f:
        return json.load(f)

def debug_2023_discrepancy():
    """Debug the 2023 bills vs payments discrepancy"""
    print("=== DEBUGGING 2023 BILLS vs PAYMENTS DISCREPANCY ===")
    
    # Load data
    bills_data = load_json_file('src/assets/data/bills.json')
    payments_data = load_json_file('src/assets/data/payments.json')
    
    print(f"Total bills: {len(bills_data)}")
    print(f"Total payments: {len(payments_data)}")
    
    # Count 2023 bills
    bills_2023 = [bill for bill in bills_data if '2023' in bill.get('billDate', '')]
    print(f"Bills with 2023 dates: {len(bills_2023)}")
    
    # Count 2023 payments (with dates)
    payments_2023_with_dates = [p for p in payments_data if p.get('paymentDate') and '2023' in p['paymentDate']]
    print(f"Payments with 2023 dates: {len(payments_2023_with_dates)}")
    
    # Count PENDING payments linked to 2023 bills
    pending_2023_count = 0
    pending_2023_payments = []
    
    for payment in payments_data:
        if payment.get('paymentDate') is None and payment.get('billId'):
            # Find the related bill
            related_bill = next((bill for bill in bills_data if bill['id'] == payment['billId']), None)
            if related_bill and related_bill.get('billDate'):
                if '2023' in related_bill['billDate']:
                    pending_2023_count += 1
                    pending_2023_payments.append({
                        'paymentId': payment['id'],
                        'paymentNumber': payment['paymentNumber'],
                        'billId': payment['billId'],
                        'billNumber': related_bill['billNumber']
                    })
    
    print(f"PENDING payments linked to 2023 bills: {pending_2023_count}")
    
    # Total 2023 payments
    total_2023_payments = len(payments_2023_with_dates) + pending_2023_count
    print(f"Total 2023 payments: {total_2023_payments}")
    
    # Check for missing payments
    print(f"\n=== MISSING PAYMENTS ANALYSIS ===")
    print(f"Expected: 100 (same as bills)")
    print(f"Actual: {total_2023_payments}")
    print(f"Missing: {100 - total_2023_payments}")
    
    # Show sample PENDING payments linked to 2023 bills
    print(f"\n=== SAMPLE PENDING PAYMENTS LINKED TO 2023 BILLS ===")
    for payment in pending_2023_payments[:5]:
        print(f"Payment {payment['paymentNumber']} (PENDING) -> Bill {payment['billNumber']}")
    
    # Check if there are any 2023 bills without corresponding payments
    print(f"\n=== CHECKING FOR 2023 BILLS WITHOUT PAYMENTS ===")
    bills_with_payments = set()
    
    # Add bills that have payments with dates
    for payment in payments_2023_with_dates:
        if payment.get('billId'):
            bills_with_payments.add(payment['billId'])
    
    # Add bills that have PENDING payments
    for payment in pending_2023_payments:
        bills_with_payments.add(payment['billId'])
    
    missing_payments = []
    for bill in bills_2023:
        if bill['id'] not in bills_with_payments:
            missing_payments.append(bill)
    
    print(f"2023 bills without payments: {len(missing_payments)}")
    if missing_payments:
        print("Sample missing payments:")
        for bill in missing_payments[:5]:
            print(f"  Bill {bill['billNumber']} (ID: {bill['id']})")

if __name__ == "__main__":
    debug_2023_discrepancy()
