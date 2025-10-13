# GenAI Assistant - Action Data Mapping Documentation

## Overview

This document provides a comprehensive mapping of all GenAI assistant actions, their data sources, transformation logic, response formats, and follow-up generation rules.

## Standard Quick Actions

### 1. Show Pending Bills

**Action:** `'Show pending bills'`

**Data Sources:**
- `bills.json` - Primary bill data
- `payments.json` - Payment status for filtering

**Data Transformations:**
1. Filter bills by status: `status === 'PENDING'`
2. Sort by date: `createdAt DESC`
3. Calculate totals: `totalAmount`
4. Format currency: `$X,XXX.XX`

**Response Format:**
```
🔵 Fallback Service

📊 **Pending Bills:** 15 bills

| Bill # | Amount | Date | Vendor |
|--------|--------|------|--------|
| B001   | $1,250 | 2024-01-15 | Vendor A |
| B002   | $850   | 2024-01-14 | Vendor B |
```

**Follow-up Actions:**
- View bill details
- Mark as paid
- Generate invoice
- Payment analysis

### 2. Total Outstanding Balance

**Action:** `'Total outstanding balance'`

**Data Sources:**
- `bills.json` - Bill amounts
- `payments.json` - Payment amounts

**Data Transformations:**
1. Sum all bill amounts: `SUM(totalAmount)`
2. Sum all payment amounts: `SUM(amount)`
3. Calculate outstanding: `bills - payments`
4. Format as currency

**Response Format:**
```
🔵 Fallback Service

💰 **Outstanding Balance:** $45,250.00

| Metric | Amount |
|--------|--------|
| Total Bills | $125,000.00 |
| Total Payments | $79,750.00 |
| Outstanding | $45,250.00 |
```

**Follow-up Actions:**
- Payment analysis
- Collection strategies
- Aging report
- Payment trends

### 3. Recent Payments This Month

**Action:** `'Recent payments this month'`

**Data Sources:**
- `payments.json` - Payment data

**Data Transformations:**
1. Filter by current month: `date >= month_start`
2. Sort by date: `date DESC`
3. Limit to 10 records
4. Format currency and dates

**Response Format:**
```
🔵 Fallback Service

💳 **Recent Payments:** 8 payments this month

| Payment # | Amount | Date | Status |
|-----------|--------|------|--------|
| P001 | $2,500 | 2024-01-15 | Completed |
| P002 | $1,200 | 2024-01-14 | Completed |
```

**Follow-up Actions:**
- Payment details
- Payment trends
- Vendor analysis
- Monthly summary

### 4. Active Vendors List

**Action:** `'Active vendors list'`

**Data Sources:**
- `vendors.json` - Vendor data

**Data Transformations:**
1. Filter by status: `isActive === true`
2. Sort by name: `name ASC`
3. Include contact info
4. Count associated bills

**Response Format:**
```
🔵 Fallback Service

🏢 **Active Vendors:** 12 vendors

| Name | Contact | Bills | Status |
|------|---------|-------|--------|
| Vendor A | contact@a.com | 15 | Active |
| Vendor B | contact@b.com | 8 | Active |
```

**Follow-up Actions:**
- Vendor details
- Vendor performance
- Contact information
- Bill history

### 5. Exception Summary

**Action:** `'Exception summary'`

**Data Sources:**
- `exceptions.json` - Exception data

**Data Transformations:**
1. Group by category
2. Count by severity
3. Calculate totals
4. Sort by priority

**Response Format:**
```
🔵 Fallback Service

⚠️ **Exception Summary:** 25 exceptions

| Category | Count | Severity |
|----------|-------|----------|
| OVERPAYMENT | 12 | Medium |
| UNDERPAYMENT | 8 | High |
| DISCREPANCY | 5 | Critical |
```

**Follow-up Actions:**
- Resolve exceptions
- Exception details
- Category analysis
- Resolution history

### 6. Overdue Bills Analysis

**Action:** `'Overdue bills analysis'`

**Data Sources:**
- `bills.json` - Bill data
- `payments.json` - Payment data

**Data Transformations:**
1. Filter overdue bills: `dueDate < today`
2. Calculate days overdue
3. Group by vendor
4. Calculate aging buckets

**Response Format:**
```
🔵 Fallback Service

📅 **Overdue Bills Analysis:** 8 overdue bills

| Vendor | Count | Total Amount | Days Overdue |
|--------|-------|--------------|--------------|
| Vendor A | 3 | $3,500 | 15-30 days |
| Vendor B | 5 | $2,800 | 30+ days |
```

**Follow-up Actions:**
- Collection strategies
- Payment reminders
- Vendor contact
- Aging report

## Resolution Quick Actions

### 1. Resolve Exceptions

**Action:** `'Resolve exceptions'`

**Data Sources:**
- `exceptions.json` - Exception data
- `resolution-history.json` - Historical actions

**Data Transformations:**
1. Load open exceptions
2. Apply filters (vendor, category, severity)
3. Generate resolution options
4. Calculate confidence scores

**Response Format:**
```
🔧 **Resolution Interface**

Opening exception resolution panel...

**Available Actions:**
• Individual resolution
• Bulk resolution
• Vendor-based resolution
• Category-based resolution
• AI recommendations
```

**Follow-up Actions:**
- Apply resolution
- Bulk actions
- Pattern analysis
- Learning statistics

### 2. Show Resolution Recommendations

**Action:** `'Show resolution recommendations'`

**Data Sources:**
- `resolution-patterns.json` - Learned patterns
- `exceptions.json` - Current exceptions
- `resolution-history.json` - Historical data

**Data Transformations:**
1. Pattern matching algorithm
2. Confidence scoring
3. Similar case analysis
4. Recommendation ranking

**Response Format:**
```
🤖 **AI Resolution Recommendations**

Loading recommendations based on learned patterns...

**Recommendation Engine:**
• Pattern matching: 85% accuracy
• Confidence scoring: 70%+ threshold
• Similar case analysis
• Vendor behavior patterns
```

**Follow-up Actions:**
- Apply recommendations
- Review patterns
- Show learning data
- Update patterns

### 3. Bulk Approve Low-Value Exceptions

**Action:** `'Bulk approve low-value exceptions'`

**Data Sources:**
- `exceptions.json` - Exception data
- `vendors.json` - Vendor trust scores

**Data Transformations:**
1. Filter by amount: `amount < $50`
2. Filter by severity: `severity !== 'CRITICAL'`
3. Check vendor trust scores
4. Apply auto-approval rules

**Response Format:**
```
✅ **Bulk Approval for Low-Value Exceptions**

**Criteria:**
• Amount < $50
• Non-critical severity
• Known vendor patterns

**Auto-Approval Rules:**
• Vendor trust score > 80%
• Historical success rate > 90%
• Pattern confidence > 75%
```

**Follow-up Actions:**
- Execute bulk approval
- Review criteria
- Show affected exceptions
- Update trust scores

### 4. Review Pending Exceptions by Vendor

**Action:** `'Review pending exceptions by vendor'`

**Data Sources:**
- `exceptions.json` - Exception data
- `vendors.json` - Vendor information
- `resolution-history.json` - Historical patterns

**Data Transformations:**
1. Group exceptions by vendor
2. Calculate exception frequency
3. Analyze resolution patterns
4. Calculate trust scores

**Response Format:**
```
🏢 **Vendor Exception Review**

**Vendor Analysis:**
• Exception frequency by vendor
• Resolution patterns
• Trust scores
• Historical performance

**Top Vendors by Exceptions:**
• Vendor A: 15 exceptions (85% auto-resolved)
• Vendor B: 12 exceptions (90% auto-resolved)
• Vendor C: 8 exceptions (75% auto-resolved)
```

**Follow-up Actions:**
- Resolve by vendor
- Show vendor patterns
- Update vendor trust scores
- Vendor performance analysis

### 5. Auto-Resolve Based on Patterns

**Action:** `'Auto-resolve based on patterns'`

**Data Sources:**
- `resolution-patterns.json` - Learned patterns
- `exceptions.json` - Current exceptions
- `resolution-history.json` - Historical actions

**Data Transformations:**
1. Pattern matching algorithm
2. Confidence calculation
3. Risk assessment
4. Auto-resolution criteria

**Response Format:**
```
🤖 **Auto-Resolution Based on Patterns**

**Pattern Analysis:**
• Learned from 150+ historical actions
• Vendor-specific patterns: 8 patterns
• Category patterns: 5 patterns
• Amount range patterns: 12 patterns

**Auto-Resolution Criteria:**
• Pattern confidence > 80%
• Success rate > 85%
• Low risk exceptions only
```

**Follow-up Actions:**
- Execute auto-resolution
- Review patterns
- Show learning statistics
- Update criteria

### 6. Show Learning Statistics

**Action:** `'Show learning statistics'`

**Data Sources:**
- `resolution-history.json` - Historical actions
- `resolution-patterns.json` - Learned patterns
- `learning-data.json` - Model statistics

**Data Transformations:**
1. Calculate model performance metrics
2. Analyze pattern accuracy
3. Track learning progress
4. Generate statistics

**Response Format:**
```
📊 **Learning Statistics**

**Model Performance:**
• Total actions tracked: 150+
• Pattern accuracy: 87%
• Auto-resolution rate: 65%
• User acceptance rate: 82%

**Top Patterns:**
• Vendor A overpayments < $50 → Approve (95% confidence)
• Vendor B underpayments $100-200 → Reject (88% confidence)
• Category X amounts $400+ → Escalate (80% confidence)
```

**Follow-up Actions:**
- Retrain model
- Export learning data
- View pattern details
- Update algorithms

## Data Source Details

### Primary Data Files

#### bills.json
- **Purpose:** Bill information and status
- **Key Fields:** id, billNumber, totalAmount, status, vendorId, createdAt, dueDate
- **Usage:** Pending bills, outstanding balance, overdue analysis

#### payments.json
- **Purpose:** Payment records and status
- **Key Fields:** id, paymentNumber, amount, status, billId, date, method
- **Usage:** Recent payments, payment trends, balance calculations

#### customers.json
- **Purpose:** Customer information
- **Key Fields:** id, firstName, lastName, email, isActive, createdAt
- **Usage:** Customer counts, active customers, contact information

#### vendors.json
- **Purpose:** Vendor information and trust scores
- **Key Fields:** id, name, contact, isActive, trustScore, category
- **Usage:** Vendor lists, trust analysis, resolution patterns

#### exceptions.json
- **Purpose:** Exception records and status
- **Key Fields:** id, exceptionNumber, amount, category, severity, status, vendorId
- **Usage:** Exception resolution, pattern analysis, recommendations

### Derived Data Files

#### resolution-history.json
- **Purpose:** Historical resolution actions
- **Key Fields:** id, exceptionId, action, userId, timestamp, confidence
- **Usage:** Learning patterns, recommendation generation

#### resolution-patterns.json
- **Purpose:** Learned resolution patterns
- **Key Fields:** id, vendorId, category, amountRange, actionTaken, frequency, confidence
- **Usage:** Auto-resolution, recommendation engine

## Response Format Standards

### Source Indicators
All responses must start with source indicator:
- `🔵 Fallback Service` - Pattern-based responses
- `🟢 Gemini AI` - AI-generated responses
- `🧪 Test Mode` - Test/simulation responses

### Character Limits
- Text responses: Maximum 100 characters
- Table format: No character limit
- Statistics: Always in table format

### Table Format Requirements
- Headers in first row
- Separator row with `---`
- Data rows with `|` separators
- Consistent column alignment

## Follow-up Action Generation

### Contextual Follow-ups
Follow-up actions are generated based on:
1. **Response type** - Different actions for different query types
2. **Data context** - Available data determines possible actions
3. **User history** - Previous actions influence suggestions
4. **System state** - Current system state affects available actions

### Action Categories
- **Data Actions:** View details, export data, generate reports
- **Resolution Actions:** Apply resolutions, bulk operations, pattern analysis
- **Analysis Actions:** Trends, statistics, performance metrics
- **System Actions:** Debug, test, configure, export

## Performance Considerations

### Data Loading
- **Caching:** 5-minute cache for system data
- **Lazy Loading:** Load data only when needed
- **Pagination:** Limit large datasets to 10-20 records

### Response Generation
- **Fallback First:** Try pattern matching before AI
- **Timeout Handling:** 3-second timeout for AI responses
- **Error Recovery:** Graceful fallback on failures

### Memory Management
- **Session Limits:** Maximum 50 messages per session
- **Storage Cleanup:** Automatic cleanup of old data
- **Cache Management:** Intelligent cache invalidation

## Testing and Validation

### Action Testing
Each action can be tested individually through debug mode:
- **Data Loading Tests:** Verify data sources and transformations
- **Response Format Tests:** Validate output formatting
- **Follow-up Tests:** Check action generation
- **Performance Tests:** Measure response times

### Quality Assurance
- **Pattern Accuracy:** Monitor fallback service accuracy
- **AI Quality:** Track Gemini response quality
- **User Satisfaction:** Monitor feedback and ratings
- **System Performance:** Track response times and errors

---

*This documentation is maintained as part of the GenAI Assistant system and should be updated with any new actions or data source changes.*
