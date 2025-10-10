#!/usr/bin/env python3
"""
Script to verify the 2023 payment filtering logic exactly as the component does it.
"""

import json
from datetime import datetime

def load_json_file(filepath):
    """Load JSON data from file"""
    with open(filepath, 'r') as f:
        return json.load(f)

def verify_2023_filtering():
    """Verify the 2023 payment filtering logic exactly as the component does it"""
    print("=== VERIFYING 2023 PAYMENT FILTERING LOGIC ===")
    
    # Load data
    bills_data = load_json_file('src/assets/data/bills.json')
    payments_data = load_json_file('src/assets/data/payments.json')
    
    print(f"Total bills: {len(bills_data)}")
    print(f"Total payments: {len(payments_data)}")
    
    # Simulate the component's filtering logic
    selected_year = 2023
    filtered_payments = []
    
    for payment in payments_data:
        should_include = False
        
        # For payments with null dates (PENDING, OVERDUE, CANCELLED), check their related bill's year
        if not payment.get('paymentDate'):
            if payment.get('billId'):
                # Find the related bill to check its year
                related_bill = next((bill for bill in bills_data if bill['id'] == payment['billId']), None)
                if related_bill and related_bill.get('billDate'):
                    try:
                        bill_date = datetime.fromisoformat(related_bill['billDate'].replace('Z', '+00:00'))
                        if bill_date.year == selected_year:
                            should_include = True
                            print(f"PENDING payment {payment['paymentNumber']} linked to {related_bill['billNumber']} (2023)")
                    except Exception as e:
                        print(f"Error parsing bill date for payment {payment['paymentNumber']}: {e}")
        else:
            # For payments with dates, check the year
            try:
                if isinstance(payment['paymentDate'], str):
                    payment_date = datetime.fromisoformat(payment['paymentDate'].replace('Z', '+00:00'))
                else:
                    payment_date = payment['paymentDate']
                
                if payment_date.year == selected_year:
                    should_include = True
            except Exception as e:
                print(f"Error parsing payment date for {payment['paymentNumber']}: {e}")
        
        if should_include:
            filtered_payments.append(payment)
    
    print(f"\n=== FILTERING RESULTS ===")
    print(f"Payments with 2023 dates: {len([p for p in payments_data if p.get('paymentDate') and '2023' in p['paymentDate']])}")
    print(f"PENDING payments linked to 2023 bills: {len([p for p in filtered_payments if not p.get('paymentDate')])}")
    print(f"Total filtered payments for 2023: {len(filtered_payments)}")
    
    # Check for any issues
    print(f"\n=== DETAILED BREAKDOWN ===")
    payments_with_dates = [p for p in filtered_payments if p.get('paymentDate')]
    pending_payments = [p for p in filtered_payments if not p.get('paymentDate')]
    
    print(f"Payments with dates: {len(payments_with_dates)}")
    print(f"PENDING payments: {len(pending_payments)}")
    
    # Show sample PENDING payments
    print(f"\n=== SAMPLE PENDING PAYMENTS ===")
    for payment in pending_payments[:5]:
        related_bill = next((bill for bill in bills_data if bill['id'] == payment['billId']), None)
        if related_bill:
            print(f"  {payment['paymentNumber']} -> {related_bill['billNumber']} ({related_bill['billDate']})")
    
    # Check if we're missing any payments
    expected_total = 100  # Should match 2023 bills
    print(f"\n=== FINAL VERIFICATION ===")
    print(f"Expected: {expected_total}")
    print(f"Actual: {len(filtered_payments)}")
    print(f"Difference: {expected_total - len(filtered_payments)}")
    
    if len(filtered_payments) != expected_total:
        print("❌ DISCREPANCY FOUND!")
        print("This explains why the UI shows 89 instead of 100.")
    else:
        print("✅ Filtering logic is correct - all 100 payments should be included.")

if __name__ == "__main__":
    verify_2023_filtering()
