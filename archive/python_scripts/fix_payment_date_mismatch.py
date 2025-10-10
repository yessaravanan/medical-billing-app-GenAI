#!/usr/bin/env python3
"""
Script to fix payment date mismatches - ensure payment dates match bill years.
"""

import json
import random
from datetime import datetime, timedelta

def load_json_file(filepath):
    """Load JSON data from file"""
    with open(filepath, 'r') as f:
        return json.load(f)

def save_json_file(data, filepath):
    """Save JSON data to file"""
    with open(filepath, 'w') as f:
        json.dump(data, f, indent=2)

def fix_payment_date_mismatches():
    """Fix payment dates to match their corresponding bill years"""
    print("=== FIXING PAYMENT DATE MISMATCHES ===")
    
    # Set random seed for reproducibility
    random.seed(42)
    
    # Load data
    bills_data = load_json_file('src/assets/data/bills.json')
    payments_data = load_json_file('src/assets/data/payments.json')
    
    print(f"Loaded {len(bills_data)} bills and {len(payments_data)} payments")
    
    # Create a mapping of bill ID to bill year
    bill_year_map = {}
    for bill in bills_data:
        if bill.get('billDate'):
            bill_year = bill['billDate'].split('-')[0]
            bill_year_map[bill['id']] = bill_year
    
    print(f"Created bill year mapping for {len(bill_year_map)} bills")
    
    # Fix payment dates
    fixed_count = 0
    for payment in payments_data:
        if payment.get('billId') and payment.get('paymentDate'):
            bill_id = payment['billId']
            if bill_id in bill_year_map:
                bill_year = bill_year_map[bill_id]
                payment_year = payment['paymentDate'].split('-')[0]
                
                # If payment year doesn't match bill year, fix it
                if payment_year != bill_year:
                    print(f"Fixing payment {payment['paymentNumber']}: {payment_year} -> {bill_year}")
                    
                    # Create a new payment date in the correct year
                    try:
                        # Parse the current payment date
                        current_date = datetime.fromisoformat(payment['paymentDate'].replace('Z', '+00:00'))
                        
                        # Create a new date in the correct year, keeping the same month and day
                        new_date = current_date.replace(year=int(bill_year))
                        
                        # Update the payment date
                        payment['paymentDate'] = new_date.strftime('%Y-%m-%dT%H:%M:%SZ')
                        payment['paymentNumber'] = f"PAY-{bill_year}-{payment['id'].zfill(4)}"
                        
                        fixed_count += 1
                    except Exception as e:
                        print(f"Error fixing payment {payment['paymentNumber']}: {e}")
    
    print(f"Fixed {fixed_count} payment date mismatches")
    
    # Save the corrected payments data
    save_json_file(payments_data, 'src/assets/data/payments.json')
    
    print("✅ Payment date mismatches fixed!")
    
    # Verify the fix
    print("\n=== VERIFICATION ===")
    payments_2025_with_dates = [p for p in payments_data if p.get('paymentDate') and '2025' in p['paymentDate']]
    pending_2025_count = 0
    
    for payment in payments_data:
        if payment.get('paymentDate') is None and payment.get('billId'):
            bill_id = payment['billId']
            if bill_id in bill_year_map and bill_year_map[bill_id] == '2025':
                pending_2025_count += 1
    
    total_2025_payments = len(payments_2025_with_dates) + pending_2025_count
    print(f"Payments with 2025 dates: {len(payments_2025_with_dates)}")
    print(f"PENDING payments linked to 2025 bills: {pending_2025_count}")
    print(f"Total 2025 payments: {total_2025_payments}")
    print(f"Expected: 250, Actual: {total_2025_payments}, Difference: {total_2025_payments - 250}")

if __name__ == "__main__":
    fix_payment_date_mismatches()
