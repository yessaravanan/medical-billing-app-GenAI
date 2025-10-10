#!/usr/bin/env python3
"""
Script to update all pending payments to paid status
"""

import json
import os
from datetime import datetime

def update_all_pending_payments():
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
    
    # Count pending payments
    pending_payments = [p for p in payments if p.get('status') == 'PENDING']
    print(f"Found {len(pending_payments)} pending payments")
    
    if len(pending_payments) == 0:
        print("No pending payments found. Nothing to update.")
        return
    
    # Create backup
    backup_file = f"src/assets/data/payments_backup_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    with open(backup_file, 'w') as f:
        json.dump(payments, f, indent=2)
    print(f"Backup created: {backup_file}")
    
    # Update all pending payments to PAID
    updated_count = 0
    for payment in payments:
        if payment.get('status') == 'PENDING':
            payment['status'] = 'PAID'
            payment['updatedAt'] = datetime.now().isoformat() + 'Z'
            updated_count += 1
    
    # Save the updated payments
    with open(payments_file, 'w') as f:
        json.dump(payments, f, indent=2)
    
    print(f"Successfully updated {updated_count} pending payments to PAID status")
    print(f"Updated file: {payments_file}")

if __name__ == "__main__":
    update_all_pending_payments()
