#!/usr/bin/env python3
"""
Script to debug payment filtering and find the 11 extra payments.
"""

import json
from datetime import datetime

def load_json_file(filepath):
    """Load JSON data from file"""
    with open(filepath, 'r') as f:
        return json.load(f)

def debug_payment_filtering():
    """Debug payment filtering to find the discrepancy"""
    print("=== DEBUGGING PAYMENT FILTERING ===")
    
    # Load data
    bills_data = load_json_file('src/assets/data/bills.json')
    payments_data = load_json_file('src/assets/data/payments.json')
    
    print(f"Total bills: {len(bills_data)}")
    print(f"Total payments: {len(payments_data)}")
    
    # Count 2025 bills
    bills_2025 = [bill for bill in bills_data if '2025' in bill.get('billDate', '')]
    print(f"Bills with 2025 dates: {len(bills_2025)}")
    
    # Count 2025 payments (with dates)
    payments_2025_with_dates = [p for p in payments_data if p.get('paymentDate') and '2025' in p['paymentDate']]
    print(f"Payments with 2025 dates: {len(payments_2025_with_dates)}")
    
    # Count PENDING payments
    pending_payments = [p for p in payments_data if p.get('paymentDate') is None]
    print(f"PENDING payments (null dates): {len(pending_payments)}")
    
    # Check PENDING payments linked to 2025 bills
    pending_2025_count = 0
    pending_other_count = 0
    
    for payment in pending_payments:
        if payment.get('billId'):
            # Find the related bill
            related_bill = next((bill for bill in bills_data if bill['id'] == payment['billId']), None)
            if related_bill and related_bill.get('billDate'):
                if '2025' in related_bill['billDate']:
                    pending_2025_count += 1
                else:
                    pending_other_count += 1
                    print(f"PENDING payment {payment['paymentNumber']} linked to {related_bill['billNumber']} ({related_bill['billDate']})")
    
    print(f"PENDING payments linked to 2025 bills: {pending_2025_count}")
    print(f"PENDING payments linked to other years: {pending_other_count}")
    
    # Total 2025 payments
    total_2025_payments = len(payments_2025_with_dates) + pending_2025_count
    print(f"Total 2025 payments: {total_2025_payments}")
    
    # Check for any payments with 2025 payment dates but linked to non-2025 bills
    print("\n=== CHECKING FOR MISMATCHED PAYMENTS ===")
    mismatched_count = 0
    for payment in payments_2025_with_dates:
        if payment.get('billId'):
            related_bill = next((bill for bill in bills_data if bill['id'] == payment['billId']), None)
            if related_bill and related_bill.get('billDate'):
                if '2025' not in related_bill['billDate']:
                    mismatched_count += 1
                    print(f"MISMATCHED: Payment {payment['paymentNumber']} (2025) linked to bill {related_bill['billNumber']} ({related_bill['billDate']})")
    
    print(f"Mismatched payments: {mismatched_count}")
    
    # Final summary
    print(f"\n=== FINAL SUMMARY ===")
    print(f"Bills 2025: {len(bills_2025)}")
    print(f"Payments 2025 (with dates): {len(payments_2025_with_dates)}")
    print(f"PENDING payments linked to 2025 bills: {pending_2025_count}")
    print(f"Total payments for 2025: {total_2025_payments}")
    print(f"Expected: 250, Actual: {total_2025_payments}, Difference: {total_2025_payments - 250}")

if __name__ == "__main__":
    debug_payment_filtering()
