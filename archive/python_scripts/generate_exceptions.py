#!/usr/bin/env python3
"""
Generate sample exception data for the medical billing application.
Analyzes existing bills and payments to detect various types of exceptions.
"""

import json
import random
from datetime import datetime, timedelta
from typing import List, Dict, Any
import os
import sys

# Add the project root to the path to import data
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def load_json_data(filename: str) -> List[Dict[str, Any]]:
    """Load JSON data from the assets/data directory."""
    data_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'src', 'assets', 'data', filename)
    try:
        with open(data_path, 'r') as f:
            return json.load(f)
    except FileNotFoundError:
        print(f"Warning: {filename} not found, using empty list")
        return []

def generate_exception_id(index: int) -> str:
    """Generate a unique exception ID."""
    return f"exc-{index:03d}"

def generate_exception_number(index: int, year: int) -> str:
    """Generate a unique exception number."""
    return f"EXC-{year}-{index:04d}"

def calculate_variance(expected: float, actual: float) -> tuple:
    """Calculate variance amount and percentage."""
    variance = actual - expected
    variance_percent = (variance / expected * 100) if expected != 0 else 0
    return variance, variance_percent

def determine_severity(variance_percent: float, category: str) -> str:
    """Determine exception severity based on variance and category."""
    abs_variance = abs(variance_percent)
    
    if category in ['CRITICAL_DATA_LOSS', 'SECURITY_BREACH']:
        return 'CRITICAL'
    elif abs_variance >= 100 or category in ['OVERPAYMENT', 'UNDERPAYMENT']:
        return 'HIGH'
    elif abs_variance >= 50:
        return 'MEDIUM'
    else:
        return 'LOW'

def generate_payment_mismatch_exceptions(bills: List[Dict], payments: List[Dict]) -> List[Dict]:
    """Generate payment mismatch exceptions."""
    exceptions = []
    
    # Create a map of payments by billId
    payments_by_bill = {}
    for payment in payments:
        bill_id = payment.get('billId')
        if bill_id not in payments_by_bill:
            payments_by_bill[bill_id] = []
        payments_by_bill[bill_id].append(payment)
    
    exception_index = 1
    
    for bill in bills:
        bill_id = bill.get('id')
        bill_total = bill.get('totalAmount', 0)
        bill_date = datetime.fromisoformat(bill.get('billDate', '').replace('Z', '+00:00'))
        
        if bill_id in payments_by_bill:
            bill_payments = payments_by_bill[bill_id]
            total_paid = sum(p.get('amount', 0) for p in bill_payments)
            
            # Detect overpayment
            if total_paid > bill_total:
                variance, variance_percent = calculate_variance(bill_total, total_paid)
                severity = determine_severity(variance_percent, 'OVERPAYMENT')
                
                exceptions.append({
                    "id": generate_exception_id(exception_index),
                    "exceptionNumber": generate_exception_number(exception_index, bill_date.year),
                    "category": "OVERPAYMENT",
                    "severity": severity,
                    "entityType": "PAYMENT",
                    "entityId": bill_payments[0].get('id'),
                    "entityNumber": bill_payments[0].get('paymentNumber'),
                    "vendorId": bill.get('vendorId'),
                    "vendorName": bill.get('vendorName'),
                    "customerId": bill.get('customerId'),
                    "customerName": bill.get('customerName'),
                    "expectedAmount": bill_total,
                    "actualAmount": total_paid,
                    "variance": variance,
                    "variancePercent": variance_percent,
                    "errorCode": "PMT_OVER_001",
                    "errorMessage": f"Payment amount (${total_paid:.2f}) exceeds bill amount (${bill_total:.2f})",
                    "description": f"Overpayment of ${variance:.2f} ({variance_percent:.1f}%) for bill {bill.get('billNumber')}",
                    "occurredAt": bill_payments[0].get('paymentDate', bill_payments[0].get('createdAt')),
                    "detectedAt": datetime.now().isoformat() + "Z",
                    "status": "OPEN",
                    "createdAt": datetime.now().isoformat() + "Z",
                    "updatedAt": datetime.now().isoformat() + "Z"
                })
                exception_index += 1
            
            # Detect underpayment
            elif total_paid < bill_total and bill.get('status') == 'PAID':
                variance, variance_percent = calculate_variance(bill_total, total_paid)
                severity = determine_severity(variance_percent, 'UNDERPAYMENT')
                
                exceptions.append({
                    "id": generate_exception_id(exception_index),
                    "exceptionNumber": generate_exception_number(exception_index, bill_date.year),
                    "category": "UNDERPAYMENT",
                    "severity": severity,
                    "entityType": "PAYMENT",
                    "entityId": bill_payments[0].get('id'),
                    "entityNumber": bill_payments[0].get('paymentNumber'),
                    "vendorId": bill.get('vendorId'),
                    "vendorName": bill.get('vendorName'),
                    "customerId": bill.get('customerId'),
                    "customerName": bill.get('customerName'),
                    "expectedAmount": bill_total,
                    "actualAmount": total_paid,
                    "variance": variance,
                    "variancePercent": variance_percent,
                    "errorCode": "PMT_UNDER_001",
                    "errorMessage": f"Payment amount (${total_paid:.2f}) is less than bill amount (${bill_total:.2f})",
                    "description": f"Underpayment of ${abs(variance):.2f} ({abs(variance_percent):.1f}%) for bill {bill.get('billNumber')}",
                    "occurredAt": bill_payments[0].get('paymentDate', bill_payments[0].get('createdAt')),
                    "detectedAt": datetime.now().isoformat() + "Z",
                    "status": "OPEN",
                    "createdAt": datetime.now().isoformat() + "Z",
                    "updatedAt": datetime.now().isoformat() + "Z"
                })
                exception_index += 1
    
    return exceptions

def generate_overdue_bill_exceptions(bills: List[Dict]) -> List[Dict]:
    """Generate overdue bill exceptions."""
    exceptions = []
    exception_index = 1
    
    current_date = datetime.now().replace(tzinfo=None)
    
    for bill in bills:
        due_date = datetime.fromisoformat(bill.get('dueDate', '').replace('Z', '+00:00')).replace(tzinfo=None)
        bill_date = datetime.fromisoformat(bill.get('billDate', '').replace('Z', '+00:00')).replace(tzinfo=None)
        
        # Check if bill is overdue and not paid
        if (due_date < current_date and 
            bill.get('status') in ['PENDING', 'OVERDUE'] and 
            bill.get('balanceAmount', 0) > 0):
            
            days_overdue = (current_date - due_date).days
            severity = 'CRITICAL' if days_overdue > 90 else 'HIGH' if days_overdue > 30 else 'MEDIUM'
            
            exceptions.append({
                "id": generate_exception_id(exception_index),
                "exceptionNumber": generate_exception_number(exception_index, bill_date.year),
                "category": "OVERDUE_BILL",
                "severity": severity,
                "entityType": "BILL",
                "entityId": bill.get('id'),
                "entityNumber": bill.get('billNumber'),
                "vendorId": bill.get('vendorId'),
                "vendorName": bill.get('vendorName'),
                "customerId": bill.get('customerId'),
                "customerName": bill.get('customerName'),
                "expectedAmount": bill.get('totalAmount', 0),
                "actualAmount": bill.get('paidAmount', 0),
                "variance": bill.get('balanceAmount', 0),
                "variancePercent": (bill.get('balanceAmount', 0) / bill.get('totalAmount', 1)) * 100,
                "errorCode": "BILL_OVERDUE_001",
                "errorMessage": f"Bill {bill.get('billNumber')} is {days_overdue} days overdue",
                "description": f"Outstanding balance of ${bill.get('balanceAmount', 0):.2f} for {days_overdue} days",
                "occurredAt": due_date.isoformat() + "Z",
                "detectedAt": datetime.now().isoformat() + "Z",
                "status": "OPEN",
                "createdAt": datetime.now().isoformat() + "Z",
                "updatedAt": datetime.now().isoformat() + "Z"
            })
            exception_index += 1
    
    return exceptions

def generate_duplicate_payment_exceptions(payments: List[Dict]) -> List[Dict]:
    """Generate duplicate payment exceptions."""
    exceptions = []
    exception_index = 1
    
    # Group payments by billId
    payments_by_bill = {}
    for payment in payments:
        bill_id = payment.get('billId')
        if bill_id not in payments_by_bill:
            payments_by_bill[bill_id] = []
        payments_by_bill[bill_id].append(payment)
    
    for bill_id, bill_payments in payments_by_bill.items():
        if len(bill_payments) > 1:
            # Multiple payments for same bill
            total_amount = sum(p.get('amount', 0) for p in bill_payments)
            payment_date = datetime.fromisoformat(bill_payments[0].get('paymentDate', '').replace('Z', '+00:00'))
            
            exceptions.append({
                "id": generate_exception_id(exception_index),
                "exceptionNumber": generate_exception_number(exception_index, payment_date.year),
                "category": "DUPLICATE_PAYMENT",
                "severity": "HIGH",
                "entityType": "PAYMENT",
                "entityId": bill_payments[1].get('id'),  # Second payment
                "entityNumber": bill_payments[1].get('paymentNumber'),
                "vendorId": bill_payments[0].get('vendorId'),
                "vendorName": bill_payments[0].get('vendorName'),
                "customerId": bill_payments[0].get('customerId'),
                "customerName": bill_payments[0].get('customerName'),
                "expectedAmount": 0,  # Should be 0 for duplicate
                "actualAmount": bill_payments[1].get('amount', 0),
                "variance": bill_payments[1].get('amount', 0),
                "variancePercent": 100,
                "errorCode": "PMT_DUP_001",
                "errorMessage": f"Duplicate payment detected for bill {bill_id}",
                "description": f"Multiple payments ({len(bill_payments)}) totaling ${total_amount:.2f} for same bill",
                "occurredAt": bill_payments[1].get('paymentDate', bill_payments[1].get('createdAt')),
                "detectedAt": datetime.now().isoformat() + "Z",
                "status": "OPEN",
                "createdAt": datetime.now().isoformat() + "Z",
                "updatedAt": datetime.now().isoformat() + "Z"
            })
            exception_index += 1
    
    return exceptions

def generate_price_anomaly_exceptions(bills: List[Dict]) -> List[Dict]:
    """Generate price anomaly exceptions based on lab details."""
    exceptions = []
    exception_index = 1
    
    # Define base prices for common tests
    base_prices = {
        'Comprehensive Metabolic Panel': 150.0,
        'Microalbumin Test': 85.0,
        'Lab Services Package': 250.0,
        'Blood Test': 120.0,
        'Urine Test': 75.0,
        'X-Ray': 200.0,
        'MRI': 800.0,
        'CT Scan': 600.0,
        'Ultrasound': 300.0
    }
    
    for bill in bills:
        lab_details = bill.get('labDetails', [])
        bill_date = datetime.fromisoformat(bill.get('billDate', '').replace('Z', '+00:00'))
        
        for lab in lab_details:
            test_name = lab.get('testName', '')
            actual_cost = lab.get('cost', 0)
            
            # Find matching base price
            base_price = None
            for key, price in base_prices.items():
                if key.lower() in test_name.lower() or test_name.lower() in key.lower():
                    base_price = price
                    break
            
            if base_price and actual_cost > 0:
                variance_percent = ((actual_cost - base_price) / base_price) * 100
                
                # Only flag significant price increases (>30%)
                if variance_percent > 30:
                    severity = 'CRITICAL' if variance_percent > 100 else 'HIGH' if variance_percent > 50 else 'MEDIUM'
                    
                    exceptions.append({
                        "id": generate_exception_id(exception_index),
                        "exceptionNumber": generate_exception_number(exception_index, bill_date.year),
                        "category": "PRICE_ANOMALY",
                        "severity": severity,
                        "entityType": "BILL",
                        "entityId": bill.get('id'),
                        "entityNumber": bill.get('billNumber'),
                        "vendorId": bill.get('vendorId'),
                        "vendorName": bill.get('vendorName'),
                        "customerId": bill.get('customerId'),
                        "customerName": bill.get('customerName'),
                        "expectedAmount": base_price,
                        "actualAmount": actual_cost,
                        "variance": actual_cost - base_price,
                        "variancePercent": variance_percent,
                        "errorCode": "PRICE_ANOM_001",
                        "errorMessage": f"Price spike detected for {test_name}: {variance_percent:.1f}% increase",
                        "description": f"Test '{test_name}' priced at ${actual_cost:.2f} vs expected ${base_price:.2f}",
                        "occurredAt": bill.get('billDate'),
                        "detectedAt": datetime.now().isoformat() + "Z",
                        "status": "OPEN",
                        "createdAt": datetime.now().isoformat() + "Z",
                        "updatedAt": datetime.now().isoformat() + "Z"
                    })
                    exception_index += 1
    
    return exceptions

def generate_missing_payment_exceptions(bills: List[Dict], payments: List[Dict]) -> List[Dict]:
    """Generate missing payment exceptions for bills without payments."""
    exceptions = []
    exception_index = 1
    
    # Get all bill IDs that have payments
    paid_bill_ids = set(payment.get('billId') for payment in payments)
    
    for bill in bills:
        bill_id = bill.get('id')
        bill_date = datetime.fromisoformat(bill.get('billDate', '').replace('Z', '+00:00'))
        
        # Check if bill has no payments and is not new
        if (bill_id not in paid_bill_ids and 
            bill.get('status') in ['PENDING', 'OVERDUE'] and
            bill.get('totalAmount', 0) > 0):
            
            days_since_bill = (datetime.now() - bill_date).days
            severity = 'HIGH' if days_since_bill > 30 else 'MEDIUM'
            
            exceptions.append({
                "id": generate_exception_id(exception_index),
                "exceptionNumber": generate_exception_number(exception_index, bill_date.year),
                "category": "MISSING_PAYMENT",
                "severity": severity,
                "entityType": "BILL",
                "entityId": bill.get('id'),
                "entityNumber": bill.get('billNumber'),
                "vendorId": bill.get('vendorId'),
                "vendorName": bill.get('vendorName'),
                "customerId": bill.get('customerId'),
                "customerName": bill.get('customerName'),
                "expectedAmount": bill.get('totalAmount', 0),
                "actualAmount": 0,
                "variance": bill.get('totalAmount', 0),
                "variancePercent": 100,
                "errorCode": "PMT_MISS_001",
                "errorMessage": f"No payment received for bill {bill.get('billNumber')}",
                "description": f"Bill of ${bill.get('totalAmount', 0):.2f} has no associated payments after {days_since_bill} days",
                "occurredAt": bill.get('billDate'),
                "detectedAt": datetime.now().isoformat() + "Z",
                "status": "OPEN",
                "createdAt": datetime.now().isoformat() + "Z",
                "updatedAt": datetime.now().isoformat() + "Z"
            })
            exception_index += 1
    
    return exceptions

def generate_late_payment_exceptions(bills: List[Dict], payments: List[Dict]) -> List[Dict]:
    """Generate late payment exceptions."""
    exceptions = []
    exception_index = 1
    
    # Create a map of bills by ID
    bills_by_id = {bill.get('id'): bill for bill in bills}
    
    for payment in payments:
        bill_id = payment.get('billId')
        if bill_id in bills_by_id:
            bill = bills_by_id[bill_id]
            payment_date = datetime.fromisoformat(payment.get('paymentDate', '').replace('Z', '+00:00')).replace(tzinfo=None)
            due_date = datetime.fromisoformat(bill.get('dueDate', '').replace('Z', '+00:00')).replace(tzinfo=None)
            
            # Check if payment was late
            if payment_date > due_date:
                days_late = (payment_date - due_date).days
                severity = 'HIGH' if days_late > 30 else 'MEDIUM' if days_late > 7 else 'LOW'
                
                exceptions.append({
                    "id": generate_exception_id(exception_index),
                    "exceptionNumber": generate_exception_number(exception_index, payment_date.year),
                    "category": "LATE_PAYMENT",
                    "severity": severity,
                    "entityType": "PAYMENT",
                    "entityId": payment.get('id'),
                    "entityNumber": payment.get('paymentNumber'),
                    "vendorId": payment.get('vendorId'),
                    "vendorName": payment.get('vendorName'),
                    "customerId": payment.get('customerId'),
                    "customerName": payment.get('customerName'),
                    "expectedAmount": 0,  # No financial variance for late payment
                    "actualAmount": payment.get('amount', 0),
                    "variance": 0,
                    "variancePercent": 0,
                    "errorCode": "PMT_LATE_001",
                    "errorMessage": f"Payment received {days_late} days after due date",
                    "description": f"Payment of ${payment.get('amount', 0):.2f} was {days_late} days late",
                    "occurredAt": payment.get('paymentDate'),
                    "detectedAt": datetime.now().isoformat() + "Z",
                    "status": "OPEN",
                    "createdAt": datetime.now().isoformat() + "Z",
                    "updatedAt": datetime.now().isoformat() + "Z"
                })
                exception_index += 1
    
    return exceptions

def main():
    """Main function to generate all exceptions."""
    print("Loading existing data...")
    
    # Load existing data
    bills = load_json_data('bills.json')
    payments = load_json_data('payments.json')
    customers = load_json_data('customers.json')
    vendors = load_json_data('vendors.json')
    
    print(f"Loaded {len(bills)} bills, {len(payments)} payments, {len(customers)} customers, {len(vendors)} vendors")
    
    all_exceptions = []
    
    print("Generating payment mismatch exceptions...")
    all_exceptions.extend(generate_payment_mismatch_exceptions(bills, payments))
    
    print("Generating overdue bill exceptions...")
    all_exceptions.extend(generate_overdue_bill_exceptions(bills))
    
    print("Generating duplicate payment exceptions...")
    all_exceptions.extend(generate_duplicate_payment_exceptions(payments))
    
    print("Generating price anomaly exceptions...")
    all_exceptions.extend(generate_price_anomaly_exceptions(bills))
    
    print("Generating missing payment exceptions...")
    all_exceptions.extend(generate_missing_payment_exceptions(bills, payments))
    
    print("Generating late payment exceptions...")
    all_exceptions.extend(generate_late_payment_exceptions(bills, payments))
    
    # Add some resolved exceptions for variety
    print("Adding resolved exceptions...")
    resolved_count = min(10, len(all_exceptions) // 4)
    for i in range(resolved_count):
        if i < len(all_exceptions):
            exception = all_exceptions[i]
            exception['status'] = 'RESOLVED'
            exception['resolvedAt'] = (datetime.now() - timedelta(days=random.randint(1, 30))).isoformat() + "Z"
            exception['resolution'] = f"Resolved by automated process on {exception['resolvedAt']}"
            exception['updatedAt'] = exception['resolvedAt']
    
    print(f"Generated {len(all_exceptions)} total exceptions")
    
    # Save to exceptions.json
    output_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'src', 'assets', 'data', 'exceptions.json')
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    
    with open(output_path, 'w') as f:
        json.dump(all_exceptions, f, indent=2)
    
    print(f"Saved exceptions to {output_path}")
    
    # Print summary
    categories = {}
    severities = {}
    statuses = {}
    
    for exc in all_exceptions:
        cat = exc['category']
        sev = exc['severity']
        stat = exc['status']
        
        categories[cat] = categories.get(cat, 0) + 1
        severities[sev] = severities.get(sev, 0) + 1
        statuses[stat] = statuses.get(stat, 0) + 1
    
    print("\nException Summary:")
    print(f"By Category: {categories}")
    print(f"By Severity: {severities}")
    print(f"By Status: {statuses}")

if __name__ == "__main__":
    main()
