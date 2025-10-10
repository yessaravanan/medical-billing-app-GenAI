#!/usr/bin/env python3
import json
import random
import shutil
from datetime import datetime, timedelta
from collections import defaultdict

def backup_original_data():
    """Create backup of original data files"""
    print('📁 Creating backup of original data...')
    
    backup_files = [
        'src/assets/data/bills.json',
        'src/assets/data/payments.json',
        'src/assets/data/vendors.json'
    ]
    
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    
    for file_path in backup_files:
        try:
            backup_path = f"{file_path}.backup_{timestamp}"
            shutil.copy2(file_path, backup_path)
            print(f'✅ Backed up {file_path} → {backup_path}')
        except Exception as e:
            print(f'❌ Failed to backup {file_path}: {e}')

def load_data():
    """Load all data files"""
    with open('src/assets/data/bills.json', 'r') as f:
        bills = json.load(f)
    
    with open('src/assets/data/payments.json', 'r') as f:
        payments = json.load(f)
    
    with open('src/assets/data/vendors.json', 'r') as f:
        vendors = json.load(f)
    
    return bills, payments, vendors

def create_price_anomalies(bills, vendors):
    """Create realistic price anomalies in bills"""
    print('\n🎯 SIMULATING PRICE ANOMALIES...')
    print('=' * 50)
    
    # Extract vendor base prices
    vendor_base_prices = {}
    for vendor in vendors:
        if 'labDetails' in vendor:
            for lab in vendor['labDetails']:
                test_name = lab['testName']
                price = lab['price']
                vendor_id = vendor['id']
                
                if test_name not in vendor_base_prices:
                    vendor_base_prices[test_name] = {}
                vendor_base_prices[test_name][vendor_id] = price
    
    print(f'✅ Loaded {len(vendor_base_prices)} test types with base pricing')
    
    # Track anomalies created
    anomalies_created = {
        'price_spikes': 0,
        'seasonal_increases': 0,
        'vendor_markups': 0,
        'emergency_surcharges': 0,
        'total_modified': 0
    }
    
    # Modify bills to create different types of anomalies
    for i, bill in enumerate(bills):
        if 'lineItems' in bill and bill['lineItems']:
            bill_modified = False
            
            for item in bill['lineItems']:
                test_name = item.get('testName', '')
                vendor_id = bill['vendorId']
                original_price = item.get('unitPrice', 0)
                
                if test_name in vendor_base_prices and vendor_id in vendor_base_prices[test_name]:
                    base_price = vendor_base_prices[test_name][vendor_id]
                    new_price = original_price
                    
                    # 1. PRICE SPIKES (5% of bills)
                    if random.random() < 0.05:  # 5% chance
                        spike_factor = random.uniform(1.2, 2.5)  # 20% to 150% increase
                        new_price = base_price * spike_factor
                        anomalies_created['price_spikes'] += 1
                        bill_modified = True
                        print(f'   📈 Price spike: {test_name} ${base_price:.2f} → ${new_price:.2f} (+{((new_price/base_price-1)*100):.1f}%)')
                    
                    # 2. SEASONAL INCREASES (10% of bills)
                    elif random.random() < 0.10:  # 10% chance
                        seasonal_factor = random.uniform(1.1, 1.4)  # 10% to 40% increase
                        new_price = base_price * seasonal_factor
                        anomalies_created['seasonal_increases'] += 1
                        bill_modified = True
                        print(f'   🌡️ Seasonal increase: {test_name} ${base_price:.2f} → ${new_price:.2f} (+{((new_price/base_price-1)*100):.1f}%)')
                    
                    # 3. VENDOR MARKUPS (8% of bills)
                    elif random.random() < 0.08:  # 8% chance
                        markup_factor = random.uniform(1.05, 1.25)  # 5% to 25% markup
                        new_price = base_price * markup_factor
                        anomalies_created['vendor_markups'] += 1
                        bill_modified = True
                        print(f'   💰 Vendor markup: {test_name} ${base_price:.2f} → ${new_price:.2f} (+{((new_price/base_price-1)*100):.1f}%)')
                    
                    # 4. EMERGENCY SURCHARGES (3% of bills)
                    elif random.random() < 0.03:  # 3% chance
                        emergency_factor = random.uniform(1.5, 3.0)  # 50% to 200% increase
                        new_price = base_price * emergency_factor
                        anomalies_created['emergency_surcharges'] += 1
                        bill_modified = True
                        print(f'   🚨 Emergency surcharge: {test_name} ${base_price:.2f} → ${new_price:.2f} (+{((new_price/base_price-1)*100):.1f}%)')
                    
                    # Update the item if price changed
                    if new_price != original_price:
                        item['unitPrice'] = round(new_price, 2)
                        item['totalPrice'] = round(new_price * item.get('quantity', 1), 2)
                        
                        # Update bill totals
                        bill['subtotal'] = sum(line_item.get('totalPrice', 0) for line_item in bill['lineItems'])
                        bill['taxAmount'] = round(bill['subtotal'] * bill.get('taxRate', 0) / 100, 2)
                        bill['totalAmount'] = round(bill['subtotal'] + bill['taxAmount'] - bill.get('discountAmount', 0), 2)
                        bill['balanceAmount'] = bill['totalAmount'] - bill.get('paidAmount', 0)
            
            if bill_modified:
                anomalies_created['total_modified'] += 1
    
    print(f'\n📊 ANOMALIES CREATED:')
    print(f'   📈 Price spikes: {anomalies_created["price_spikes"]}')
    print(f'   🌡️ Seasonal increases: {anomalies_created["seasonal_increases"]}')
    print(f'   💰 Vendor markups: {anomalies_created["vendor_markups"]}')
    print(f'   🚨 Emergency surcharges: {anomalies_created["emergency_surcharges"]}')
    print(f'   📋 Total bills modified: {anomalies_created["total_modified"]}')
    
    return bills

def create_payment_delays(payments, bills):
    """Create payment delays and late payments"""
    print('\n⏰ SIMULATING PAYMENT DELAYS...')
    print('=' * 50)
    
    delays_created = 0
    
    for payment in payments:
        bill_id = payment['billId']
        bill = next((b for b in bills if b['id'] == bill_id), None)
        
        if bill and 'dueDate' in bill:
            try:
                due_date = datetime.fromisoformat(bill['dueDate'].replace('Z', '+00:00'))
                payment_date = datetime.fromisoformat(payment['paymentDate'].replace('Z', '+00:00'))
                
                # 20% chance of late payment
                if random.random() < 0.20:
                    # Create delay of 1-30 days
                    delay_days = random.randint(1, 30)
                    new_payment_date = due_date + timedelta(days=delay_days)
                    payment['paymentDate'] = new_payment_date.isoformat() + 'Z'
                    delays_created += 1
                    
                    if delays_created <= 5:  # Show first 5 examples
                        print(f'   ⏰ Late payment: Bill {bill_id} - {delay_days} days late')
                
            except Exception as e:
                continue
    
    print(f'✅ Created {delays_created} late payments')
    return payments

def create_cost_variances(bills):
    """Create monthly spending variances"""
    print('\n📊 SIMULATING COST VARIANCES...')
    print('=' * 50)
    
    # Group bills by month
    monthly_bills = defaultdict(list)
    for bill in bills:
        try:
            bill_date = datetime.fromisoformat(bill['billDate'].replace('Z', '+00:00'))
            month_key = f'{bill_date.year}-{bill_date.month:02d}'
            monthly_bills[month_key].append(bill)
        except:
            continue
    
    # Create high-spending months
    high_spending_months = random.sample(list(monthly_bills.keys()), min(3, len(monthly_bills)))
    
    for month in high_spending_months:
        bills_in_month = monthly_bills[month]
        # Increase prices by 50-100% for some bills in this month
        for bill in random.sample(bills_in_month, min(5, len(bills_in_month))):
            if 'lineItems' in bill and bill['lineItems']:
                for item in bill['lineItems']:
                    original_price = item.get('unitPrice', 0)
                    if original_price > 0:
                        surge_factor = random.uniform(1.5, 2.0)  # 50% to 100% increase
                        new_price = original_price * surge_factor
                        item['unitPrice'] = round(new_price, 2)
                        item['totalPrice'] = round(new_price * item.get('quantity', 1), 2)
                
                # Recalculate totals
                bill['subtotal'] = sum(line_item.get('totalPrice', 0) for line_item in bill['lineItems'])
                bill['taxAmount'] = round(bill['subtotal'] * bill.get('taxRate', 0) / 100, 2)
                bill['totalAmount'] = round(bill['subtotal'] + bill['taxAmount'] - bill.get('discountAmount', 0), 2)
                bill['balanceAmount'] = bill['totalAmount'] - bill.get('paidAmount', 0)
    
    print(f'✅ Created cost variances in {len(high_spending_months)} months')
    return bills

def save_simulated_data(bills, payments):
    """Save the simulated data"""
    print('\n💾 SAVING SIMULATED DATA...')
    print('=' * 50)
    
    # Save bills
    with open('src/assets/data/bills.json', 'w') as f:
        json.dump(bills, f, indent=2)
    print('✅ Saved simulated bills.json')
    
    # Save payments
    with open('src/assets/data/payments.json', 'w') as f:
        json.dump(payments, f, indent=2)
    print('✅ Saved simulated payments.json')
    
    print('\n🎯 SIMULATION COMPLETE!')
    print('Your data now contains realistic financial anomalies for testing.')

def main():
    print('🎭 FINANCIAL ANOMALIES SIMULATION')
    print('=' * 50)
    print('This script will create realistic price spikes, payment delays, and cost variances.')
    print('Original data will be backed up automatically.\n')
    
    # Backup original data
    backup_original_data()
    
    # Load data
    bills, payments, vendors = load_data()
    
    # Create anomalies
    bills = create_price_anomalies(bills, vendors)
    payments = create_payment_delays(payments, bills)
    bills = create_cost_variances(bills)
    
    # Save simulated data
    save_simulated_data(bills, payments)
    
    print('\n📈 NEXT STEPS:')
    print('1. Run your anomaly detection analysis again')
    print('2. Build charts to visualize the anomalies')
    print('3. Test your financial insights dashboard')
    print('\nTo restore original data, use the backup files created.')

if __name__ == '__main__':
    main()
