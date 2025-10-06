#!/usr/bin/env python3
"""
Script to check the 2023 payments breakdown.
"""

import json

def load_json_file(filepath):
    """Load JSON data from file"""
    with open(filepath, 'r') as f:
        return json.load(f)

def check_2023_breakdown():
    """Check the 2023 payments breakdown"""
    print("=== 2023 PAYMENTS BREAKDOWN ===")
    
    # Load data
    payments_data = load_json_file('src/assets/data/payments.json')
    
    # Get all 2023 payments
    payments_2023 = [p for p in payments_data if '2023' in p.get('paymentNumber', '')]
    print(f"Total 2023 payments: {len(payments_2023)}")
    
    # Count by payment date status
    with_dates = [p for p in payments_2023 if p.get('paymentDate') is not None]
    without_dates = [p for p in payments_2023 if p.get('paymentDate') is None]
    
    print(f"2023 payments with dates: {len(with_dates)}")
    print(f"2023 payments without dates (PENDING): {len(without_dates)}")
    
    # Check for any problematic payments
    print(f"\n=== CHECKING FOR PROBLEMATIC PAYMENTS ===")
    
    # Check for payments with missing billId
    missing_bill_id = [p for p in payments_2023 if not p.get('billId')]
    print(f"2023 payments with missing billId: {len(missing_bill_id)}")
    
    # Check for payments with invalid status
    invalid_status = [p for p in payments_2023 if not p.get('status')]
    print(f"2023 payments with missing status: {len(invalid_status)}")
    
    # Show sample of PENDING payments
    print(f"\n=== SAMPLE PENDING 2023 PAYMENTS ===")
    for payment in without_dates[:5]:
        print(f"  {payment['paymentNumber']} - Bill ID: {payment.get('billId', 'None')} - Status: {payment.get('status', 'None')}")
    
    # Show sample of payments with dates
    print(f"\n=== SAMPLE 2023 PAYMENTS WITH DATES ===")
    for payment in with_dates[:5]:
        print(f"  {payment['paymentNumber']} - Date: {payment.get('paymentDate', 'None')} - Status: {payment.get('status', 'None')}")
    
    # Check if there are any payments that might be filtered out
    print(f"\n=== CHECKING FOR FILTERING ISSUES ===")
    
    # Look for payments that might have data issues
    problematic_payments = []
    for payment in payments_2023:
        issues = []
        if not payment.get('billId'):
            issues.append("Missing billId")
        if not payment.get('status'):
            issues.append("Missing status")
        if payment.get('paymentDate') is None and payment.get('status') != 'PENDING':
            issues.append("Null paymentDate but not PENDING")
        
        if issues:
            problematic_payments.append({
                'payment': payment,
                'issues': issues
            })
    
    print(f"Problematic 2023 payments: {len(problematic_payments)}")
    if problematic_payments:
        for item in problematic_payments:
            payment = item['payment']
            issues = item['issues']
            print(f"  {payment['paymentNumber']}: {', '.join(issues)}")

if __name__ == "__main__":
    check_2023_breakdown()
