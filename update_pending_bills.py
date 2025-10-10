#!/usr/bin/env python3
"""
Script to update all pending bills from 2023 and 2024 to paid status
"""

import json
import os
from datetime import datetime

def update_pending_bills():
    # Path to the bills.json file
    bills_file = 'src/assets/data/bills.json'
    
    # Check if file exists
    if not os.path.exists(bills_file):
        print(f"Error: {bills_file} not found!")
        return
    
    # Load the bills data
    with open(bills_file, 'r') as f:
        bills = json.load(f)
    
    print(f"Total bills loaded: {len(bills)}")
    
    # Count pending bills in 2023 and 2024
    pending_2023_2024 = []
    for bill in bills:
        if bill.get('status') == 'PENDING':
            bill_date = bill.get('billDate', '')
            if bill_date:
                try:
                    # Parse the date
                    date_obj = datetime.fromisoformat(bill_date.replace('Z', '+00:00'))
                    year = date_obj.year
                    
                    if year in [2023, 2024]:
                        pending_2023_2024.append(bill)
                except:
                    # If date parsing fails, check if the string contains 2023 or 2024
                    if '2023' in bill_date or '2024' in bill_date:
                        pending_2023_2024.append(bill)
    
    print(f"Found {len(pending_2023_2024)} pending bills in 2023 and 2024")
    
    if len(pending_2023_2024) == 0:
        print("No pending bills found in 2023 and 2024. Nothing to update.")
        return
    
    # Create backup
    backup_file = f"src/assets/data/bills_backup_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    with open(backup_file, 'w') as f:
        json.dump(bills, f, indent=2)
    print(f"Backup created: {backup_file}")
    
    # Update the status to PAID
    updated_count = 0
    for bill in bills:
        if bill.get('status') == 'PENDING':
            bill_date = bill.get('billDate', '')
            if bill_date:
                try:
                    # Parse the date
                    date_obj = datetime.fromisoformat(bill_date.replace('Z', '+00:00'))
                    year = date_obj.year
                    
                    if year in [2023, 2024]:
                        bill['status'] = 'PAID'
                        bill['paidAmount'] = bill.get('totalAmount', 0)
                        bill['balanceAmount'] = 0
                        bill['updatedAt'] = datetime.now().isoformat() + 'Z'
                        updated_count += 1
                except:
                    # If date parsing fails, check if the string contains 2023 or 2024
                    if '2023' in bill_date or '2024' in bill_date:
                        bill['status'] = 'PAID'
                        bill['paidAmount'] = bill.get('totalAmount', 0)
                        bill['balanceAmount'] = 0
                        bill['updatedAt'] = datetime.now().isoformat() + 'Z'
                        updated_count += 1
    
    # Save the updated bills
    with open(bills_file, 'w') as f:
        json.dump(bills, f, indent=2)
    
    print(f"Successfully updated {updated_count} pending bills to PAID status")
    print(f"Updated file: {bills_file}")

if __name__ == "__main__":
    update_pending_bills()
