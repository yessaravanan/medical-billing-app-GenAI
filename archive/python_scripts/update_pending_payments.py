#!/usr/bin/env python3
"""
Script to update all pending payments from 2023 and 2024 to paid status
"""

import json
import os
from datetime import datetime

def update_pending_payments():
    # Path to the payments.json file
    payments_file = 'src/assets/data/payments.json'
    
    # Check if file exists
    if not os.path.exists(payments_file):
        print(f"Error: {payments_file} not found!")
        return
    
    # Load the payments data
    with open(payments_file, 'r') as f:
        payments = json.load(f)
    
    print(f"Total payments loaded: {len(payments)}")
    
    # Count pending payments in 2023 and 2024
    pending_2023_2024 = []
    for payment in payments:
        if payment.get('status') == 'PENDING':
            payment_date = payment.get('paymentDate', '')
            if payment_date:
                try:
                    # Parse the date
                    date_obj = datetime.fromisoformat(payment_date.replace('Z', '+00:00'))
                    year = date_obj.year
                    
                    if year in [2023, 2024]:
                        pending_2023_2024.append(payment)
                except:
                    # If date parsing fails, check if the string contains 2023 or 2024
                    if '2023' in payment_date or '2024' in payment_date:
                        pending_2023_2024.append(payment)
    
    print(f"Found {len(pending_2023_2024)} pending payments in 2023 and 2024")
    
    if len(pending_2023_2024) == 0:
        print("No pending payments found in 2023 and 2024. Nothing to update.")
        return
    
    # Update the status to PAID
    updated_count = 0
    for payment in payments:
        if payment.get('status') == 'PENDING':
            payment_date = payment.get('paymentDate', '')
            if payment_date:
                try:
                    # Parse the date
                    date_obj = datetime.fromisoformat(payment_date.replace('Z', '+00:00'))
                    year = date_obj.year
                    
                    if year in [2023, 2024]:
                        payment['status'] = 'PAID'
                        payment['updatedAt'] = datetime.now().isoformat() + 'Z'
                        updated_count += 1
                except:
                    # If date parsing fails, check if the string contains 2023 or 2024
                    if '2023' in payment_date or '2024' in payment_date:
                        payment['status'] = 'PAID'
                        payment['updatedAt'] = datetime.now().isoformat() + 'Z'
                        updated_count += 1
    
    # Create backup
    backup_file = f"src/assets/data/payments_backup_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    with open(backup_file, 'w') as f:
        json.dump(payments, f, indent=2)
    print(f"Backup created: {backup_file}")
    
    # Save the updated payments
    with open(payments_file, 'w') as f:
        json.dump(payments, f, indent=2)
    
    print(f"Successfully updated {updated_count} pending payments to PAID status")
    print(f"Updated file: {payments_file}")

if __name__ == "__main__":
    update_pending_payments()
