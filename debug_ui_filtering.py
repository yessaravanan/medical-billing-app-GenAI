#!/usr/bin/env python3
"""
Script to debug the UI filtering logic to find which payment is being filtered out.
"""

import json
from datetime import datetime

def load_json_file(filepath):
    """Load JSON data from file"""
    with open(filepath, 'r') as f:
        return json.load(f)

def debug_ui_filtering():
    """Debug the UI filtering logic to find the missing payment"""
    print("=== DEBUGGING UI FILTERING LOGIC ===")
    
    # Load data
    bills_data = load_json_file('src/assets/data/bills.json')
    payments_data = load_json_file('src/assets/data/payments.json')
    
    # Simulate the component's filtering logic exactly
    selected_year = 2023
    filtered_payments = []
    excluded_payments = []
    
    for payment in payments_data:
        should_include = False
        exclusion_reason = None
        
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
                        else:
                            exclusion_reason = f"Bill year {bill_date.year} != {selected_year}"
                    except Exception as e:
                        exclusion_reason = f"Error parsing bill date: {e}"
                else:
                    exclusion_reason = "No related bill found or bill has no date"
            else:
                exclusion_reason = "No billId"
        else:
            # For payments with dates, check the year
            try:
                if isinstance(payment['paymentDate'], str):
                    payment_date = datetime.fromisoformat(payment['paymentDate'].replace('Z', '+00:00'))
                else:
                    payment_date = payment['paymentDate']
                
                if payment_date.year == selected_year:
                    should_include = True
                else:
                    exclusion_reason = f"Payment year {payment_date.year} != {selected_year}"
            except Exception as e:
                exclusion_reason = f"Error parsing payment date: {e}"
        
        if should_include:
            filtered_payments.append(payment)
        else:
            if '2023' in payment.get('paymentNumber', '') or (payment.get('billId') and any('2023' in bill.get('billNumber', '') for bill in bills_data if bill['id'] == payment['billId'])):
                excluded_payments.append({
                    'payment': payment,
                    'reason': exclusion_reason
                })
    
    print(f"Filtered payments for 2023: {len(filtered_payments)}")
    print(f"Excluded 2023-related payments: {len(excluded_payments)}")
    
    if excluded_payments:
        print(f"\n=== EXCLUDED 2023-RELATED PAYMENTS ===")
        for item in excluded_payments:
            payment = item['payment']
            reason = item['reason']
            print(f"Payment: {payment['paymentNumber']}")
            print(f"  Bill ID: {payment.get('billId', 'None')}")
            print(f"  Payment Date: {payment.get('paymentDate', 'None')}")
            print(f"  Status: {payment.get('status', 'None')}")
            print(f"  Exclusion Reason: {reason}")
            print()
    
    # Check for any payments that might be getting filtered out incorrectly
    print(f"\n=== CHECKING FOR POTENTIAL FILTERING ISSUES ===")
    
    # Look for payments with 2023 in payment number but not included
    payments_2023_number = [p for p in payments_data if '2023' in p.get('paymentNumber', '')]
    print(f"Payments with '2023' in payment number: {len(payments_2023_number)}")
    
    included_2023_number = [p for p in filtered_payments if '2023' in p.get('paymentNumber', '')]
    print(f"Included payments with '2023' in payment number: {len(included_2023_number)}")
    
    excluded_2023_number = [p for p in payments_2023_number if p not in filtered_payments]
    print(f"Excluded payments with '2023' in payment number: {len(excluded_2023_number)}")
    
    if excluded_2023_number:
        print("Excluded payments with '2023' in payment number:")
        for payment in excluded_2023_number:
            print(f"  {payment['paymentNumber']} - {payment.get('paymentDate', 'No date')} - {payment.get('status', 'No status')}")

if __name__ == "__main__":
    debug_ui_filtering()
