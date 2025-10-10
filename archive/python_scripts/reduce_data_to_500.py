#!/usr/bin/env python3
"""
Script to reduce test data to 500 records while maintaining data integrity and relationships.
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

def reduce_bills_to_500(bills_data):
    """Reduce bills to 500 records while maintaining year distribution"""
    print(f"Original bills count: {len(bills_data)}")
    
    # Separate bills by year
    bills_2023 = [bill for bill in bills_data if bill.get('billDate') and '2023' in str(bill['billDate'])]
    bills_2024 = [bill for bill in bills_data if bill.get('billDate') and '2024' in str(bill['billDate'])]
    bills_2025 = [bill for bill in bills_data if bill.get('billDate') and '2025' in str(bill['billDate'])]
    
    print(f"2023 bills: {len(bills_2023)}")
    print(f"2024 bills: {len(bills_2024)}")
    print(f"2025 bills: {len(bills_2025)}")
    
    # Target distribution: 100 (2023), 150 (2024), 250 (2025)
    target_2023 = min(100, len(bills_2023))
    target_2024 = min(150, len(bills_2024))
    target_2025 = min(250, len(bills_2025))
    
    # Randomly sample bills from each year
    selected_2023 = random.sample(bills_2023, target_2023) if bills_2023 else []
    selected_2024 = random.sample(bills_2024, target_2024) if bills_2024 else []
    selected_2025 = random.sample(bills_2025, target_2025) if bills_2025 else []
    
    # Combine and update IDs
    reduced_bills = selected_2023 + selected_2024 + selected_2025
    random.shuffle(reduced_bills)
    
    # Update IDs to be sequential
    for i, bill in enumerate(reduced_bills, 1):
        bill['id'] = str(i)
        # Update bill number to match new ID
        year = bill.get('billDate', '').split('-')[0] if bill.get('billDate') else '2025'
        bill['billNumber'] = f"BIL-{year}-{i:04d}"
    
    print(f"Reduced bills count: {len(reduced_bills)}")
    print(f"Distribution: 2023={len(selected_2023)}, 2024={len(selected_2024)}, 2025={len(selected_2025)}")
    
    return reduced_bills

def reduce_payments_to_500(payments_data, bills_data):
    """Reduce payments to 500 records, maintaining 1:1 relationship with bills"""
    print(f"Original payments count: {len(payments_data)}")
    
    # Get bill IDs from reduced bills
    bill_ids = {bill['id'] for bill in bills_data}
    
    # Filter payments that correspond to our selected bills
    matching_payments = []
    for payment in payments_data:
        if payment.get('billId') in bill_ids:
            matching_payments.append(payment)
    
    print(f"Matching payments found: {len(matching_payments)}")
    
    # If we have fewer matching payments than bills, create missing ones
    if len(matching_payments) < len(bills_data):
        print("Creating missing payments for bills...")
        existing_payment_bill_ids = {p.get('billId') for p in matching_payments}
        
        for bill in bills_data:
            if bill['id'] not in existing_payment_bill_ids:
                # Create a new payment for this bill
                payment = create_payment_for_bill(bill)
                matching_payments.append(payment)
    
    # Update payment IDs and numbers
    for i, payment in enumerate(matching_payments, 1):
        payment['id'] = str(i)
        # Update payment number to match new ID
        year = payment.get('paymentDate', '').split('-')[0] if payment.get('paymentDate') else '2025'
        payment['paymentNumber'] = f"PAY-{year}-{i:04d}"
    
    print(f"Final payments count: {len(matching_payments)}")
    return matching_payments

def create_payment_for_bill(bill):
    """Create a payment record for a bill"""
    # Determine payment status based on bill status
    bill_status = bill.get('status', 'PENDING')
    if bill_status == 'PAID':
        payment_status = 'PAID'
        payment_date = bill.get('billDate')
    else:
        payment_status = 'PENDING'
        payment_date = None
    
    # Random payment method
    payment_method = random.choice(['CHECK', 'EFT'])
    
    return {
        'id': '',  # Will be set later
        'paymentNumber': '',  # Will be set later
        'billId': bill['id'],
        'customerId': bill.get('customerId', '1'),
        'vendorId': bill.get('vendorId', '1'),
        'amount': bill.get('totalAmount', 0),
        'method': payment_method,
        'status': payment_status,
        'paymentDate': payment_date,
        'createdAt': bill.get('createdAt', datetime.now().isoformat()),
        'updatedAt': datetime.now().isoformat()
    }

def reduce_customers_to_100(customers_data):
    """Reduce customers to 100 records"""
    print(f"Original customers count: {len(customers_data)}")
    
    # Take first 100 customers
    reduced_customers = customers_data[:100]
    
    # Update IDs to be sequential
    for i, customer in enumerate(reduced_customers, 1):
        customer['id'] = str(i)
    
    print(f"Reduced customers count: {len(reduced_customers)}")
    return reduced_customers

def main():
    """Main function to reduce all data files"""
    print("=== REDUCING TEST DATA TO 500 RECORDS ===")
    
    # Set random seed for reproducibility
    random.seed(42)
    
    # Load existing data
    print("\n1. Loading existing data...")
    bills_data = load_json_file('src/assets/data/bills.json')
    payments_data = load_json_file('src/assets/data/payments.json')
    customers_data = load_json_file('src/assets/data/customers.json')
    vendors_data = load_json_file('src/assets/data/vendors.json')
    
    # Reduce bills to 500
    print("\n2. Reducing bills to 500 records...")
    reduced_bills = reduce_bills_to_500(bills_data)
    
    # Reduce payments to match bills (1:1 relationship)
    print("\n3. Reducing payments to match bills...")
    reduced_payments = reduce_payments_to_500(payments_data, reduced_bills)
    
    # Reduce customers to 100
    print("\n4. Reducing customers to 100 records...")
    reduced_customers = reduce_customers_to_100(customers_data)
    
    # Keep all vendors (only 17)
    print(f"\n5. Keeping all vendors: {len(vendors_data)}")
    
    # Save reduced data
    print("\n6. Saving reduced data...")
    save_json_file(reduced_bills, 'src/assets/data/bills.json')
    save_json_file(reduced_payments, 'src/assets/data/payments.json')
    save_json_file(reduced_customers, 'src/assets/data/customers.json')
    # Vendors remain unchanged
    save_json_file(vendors_data, 'src/assets/data/vendors.json')
    
    print("\n✅ Data reduction completed successfully!")
    print(f"📊 Final counts:")
    print(f"  - Bills: {len(reduced_bills)}")
    print(f"  - Payments: {len(reduced_payments)}")
    print(f"  - Customers: {len(reduced_customers)}")
    print(f"  - Vendors: {len(vendors_data)}")

if __name__ == "__main__":
    main()
