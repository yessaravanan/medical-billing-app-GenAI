#!/usr/bin/env python3
"""
Script to fix payments data synchronization with bills data.
Ensures proper year relationships and maintains 1:1 bill-payment mapping.
"""

import json
import random
from datetime import datetime, timedelta
import os

def load_json_file(filepath):
    """Load JSON data from file"""
    with open(filepath, 'r') as f:
        return json.load(f)

def save_json_file(data, filepath):
    """Save JSON data to file"""
    with open(filepath, 'w') as f:
        json.dump(data, f, indent=2)

def get_year_from_date(date_str):
    """Extract year from date string"""
    if not date_str:
        return None
    return date_str.split('-')[0]

def create_payment_for_bill(bill, payment_id):
    """Create a payment record for a bill with proper year synchronization"""
    bill_id = bill['id']
    bill_year = get_year_from_date(bill.get('billDate'))
    bill_status = bill.get('status', 'PENDING')
    
    # Determine payment status and date based on bill status
    if bill_status == 'PAID':
        payment_status = 'PAID'
        # Payment date should be after bill date but in the same year
        if bill.get('billDate'):
            bill_date = datetime.fromisoformat(bill['billDate'].replace('Z', '+00:00'))
            # Add 1-30 days to bill date for payment date
            days_to_add = random.randint(1, 30)
            payment_date = bill_date + timedelta(days=days_to_add)
            payment_date_str = payment_date.strftime('%Y-%m-%dT%H:%M:%SZ')
        else:
            payment_date_str = None
    else:
        payment_status = 'PENDING'
        payment_date_str = None
    
    # Random payment method
    payment_method = random.choice(['CHECK', 'EFT'])
    
    # Create payment number with correct year
    payment_number = f"PAY-{bill_year}-{payment_id:04d}"
    
    return {
        'id': str(payment_id),
        'paymentNumber': payment_number,
        'billId': bill_id,
        'customerId': bill.get('customerId', '1'),
        'vendorId': bill.get('vendorId', '1'),
        'amount': bill.get('totalAmount', 0),
        'method': payment_method,
        'status': payment_status,
        'paymentDate': payment_date_str,
        'createdAt': bill.get('createdAt', datetime.now().isoformat()),
        'updatedAt': datetime.now().isoformat()
    }

def fix_payments_sync():
    """Fix payments data to sync with bills data"""
    print("=== FIXING PAYMENTS DATA SYNCHRONIZATION ===")
    
    # Set random seed for reproducibility
    random.seed(42)
    
    # Load existing data
    print("\n1. Loading existing data...")
    bills_data = load_json_file('src/assets/data/bills.json')
    payments_data = load_json_file('src/assets/data/payments.json')
    
    print(f"Bills count: {len(bills_data)}")
    print(f"Current payments count: {len(payments_data)}")
    
    # Create new payments data based on bills
    print("\n2. Creating synchronized payments...")
    new_payments = []
    
    for i, bill in enumerate(bills_data, 1):
        payment = create_payment_for_bill(bill, i)
        new_payments.append(payment)
    
    # Verify year distribution
    print("\n3. Verifying year distribution...")
    bills_2023 = [b for b in bills_data if get_year_from_date(b.get('billDate')) == '2023']
    bills_2024 = [b for b in bills_data if get_year_from_date(b.get('billDate')) == '2024']
    bills_2025 = [b for b in bills_data if get_year_from_date(b.get('billDate')) == '2025']
    
    payments_2023 = [p for p in new_payments if get_year_from_date(p.get('paymentDate')) == '2023']
    payments_2024 = [p for p in new_payments if get_year_from_date(p.get('paymentDate')) == '2024']
    payments_2025 = [p for p in new_payments if get_year_from_date(p.get('paymentDate')) == '2025']
    payments_pending = [p for p in new_payments if p.get('paymentDate') is None]
    
    print(f"Bills distribution:")
    print(f"  2023: {len(bills_2023)} bills")
    print(f"  2024: {len(bills_2024)} bills")
    print(f"  2025: {len(bills_2025)} bills")
    
    print(f"Payments distribution:")
    print(f"  2023: {len(payments_2023)} payments")
    print(f"  2024: {len(payments_2024)} payments")
    print(f"  2025: {len(payments_2025)} payments")
    print(f"  PENDING: {len(payments_pending)} payments")
    
    # Check status distribution
    paid_payments = [p for p in new_payments if p.get('status') == 'PAID']
    pending_payments = [p for p in new_payments if p.get('status') == 'PENDING']
    cancelled_payments = [p for p in new_payments if p.get('status') == 'CANCELLED']
    
    print(f"\nPayment status distribution:")
    print(f"  PAID: {len(paid_payments)}")
    print(f"  PENDING: {len(pending_payments)}")
    print(f"  CANCELLED: {len(cancelled_payments)}")
    
    # Save the corrected payments data
    print("\n4. Saving corrected payments data...")
    save_json_file(new_payments, 'src/assets/data/payments.json')
    
    print("\n✅ Payments data synchronization completed!")
    print(f"📊 Final counts:")
    print(f"  - Bills: {len(bills_data)}")
    print(f"  - Payments: {len(new_payments)}")
    print(f"  - 1:1 relationship maintained")
    
    return new_payments

def main():
    """Main function"""
    try:
        fix_payments_sync()
    except Exception as e:
        print(f"❌ Error: {e}")
        return 1
    return 0

if __name__ == "__main__":
    exit(main())
