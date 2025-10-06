#!/usr/bin/env python3
"""
Script to find the missing 2023 payment record.
"""

import json
from datetime import datetime

def load_json_file(filepath):
    """Load JSON data from file"""
    with open(filepath, 'r') as f:
        return json.load(f)

def find_missing_2023_payment():
    """Find the missing 2023 payment record"""
    print("=== FINDING THE MISSING 2023 PAYMENT ===")
    
    # Load data
    bills_data = load_json_file('src/assets/data/bills.json')
    payments_data = load_json_file('src/assets/data/payments.json')
    
    print(f"Total bills: {len(bills_data)}")
    print(f"Total payments: {len(payments_data)}")
    
    # Get 2023 bills
    bills_2023 = [bill for bill in bills_data if '2023' in bill.get('billDate', '')]
    print(f"2023 Bills: {len(bills_2023)}")
    
    # Get 2023 payments with dates
    payments_2023_with_dates = [p for p in payments_data if p.get('paymentDate') and '2023' in p['paymentDate']]
    print(f"2023 Payments with dates: {len(payments_2023_with_dates)}")
    
    # Get PENDING payments linked to 2023 bills
    pending_2023_payments = []
    for payment in payments_data:
        if not payment.get('paymentDate') and payment.get('billId'):
            # Find the related bill
            related_bill = next((bill for bill in bills_data if bill['id'] == payment['billId']), None)
            if related_bill and related_bill.get('billDate'):
                if '2023' in related_bill['billDate']:
                    pending_2023_payments.append(payment)
    
    print(f"PENDING payments linked to 2023 bills: {len(pending_2023_payments)}")
    
    # Total 2023 payments
    total_2023_payments = len(payments_2023_with_dates) + len(pending_2023_payments)
    print(f"Total 2023 payments: {total_2023_payments}")
    print(f"Expected: 100, Actual: {total_2023_payments}, Missing: {100 - total_2023_payments}")
    
    # Find which 2023 bills don't have corresponding payments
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
        print("Missing payment records:")
        for bill in missing_payments:
            print(f"  Bill {bill['billNumber']} (ID: {bill['id']}) - {bill['billDate']}")
    
    # Show sample of 2023 bills and their payments
    print(f"\n=== SAMPLE 2023 BILLS AND PAYMENTS ===")
    print("First 5 2023 bills:")
    for bill in bills_2023[:5]:
        print(f"  {bill['billNumber']} (ID: {bill['id']}) - {bill['billDate']}")
    
    print("\nFirst 5 2023 payments with dates:")
    for payment in payments_2023_with_dates[:5]:
        print(f"  {payment['paymentNumber']} (Bill ID: {payment['billId']}) - {payment['paymentDate']}")
    
    print("\nFirst 5 PENDING payments linked to 2023 bills:")
    for payment in pending_2023_payments[:5]:
        related_bill = next((bill for bill in bills_data if bill['id'] == payment['billId']), None)
        if related_bill:
            print(f"  {payment['paymentNumber']} -> {related_bill['billNumber']} (Bill ID: {payment['billId']})")

if __name__ == "__main__":
    find_missing_2023_payment()
