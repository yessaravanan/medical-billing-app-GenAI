# Debug Yearly Data Issue

## Problem
The AI assistant is still only showing 2025 data even though we have data for 2023, 2024, 2025, and 2026.

## Debug Steps Added

### 1. **Enhanced Debug Logging in `getSystemDataForLLM()`**
```typescript
console.log('🔍 DEBUG: Total bills found:', bills.length);
console.log('🔍 DEBUG: Total payments found:', payments.length);
console.log('🔍 DEBUG: Bills by year:', Object.keys(billsByYear));
console.log('🔍 DEBUG: Payments by year:', Object.keys(paymentsByYear));
console.log('🔍 DEBUG: Yearly stats:', yearlyStats);
```

### 2. **Enhanced Debug Logging in `buildPrompt()`**
```typescript
console.log('🔍 DEBUG: SystemData received:', JSON.stringify(systemData, null, 2));
console.log('🔍 DEBUG: Yearly stats:', systemData.yearlyStats);
console.log('🔍 DEBUG: Years available:', systemData.yearlyStats ? Object.keys(systemData.yearlyStats) : 'No yearly stats');
console.log('🔍 DEBUG: Full prompt being sent to Gemini:');
```

## What to Check

### 1. **Browser Console Logs**
When you ask "show me bills paid by year in table format", look for these debug messages:

```
🔍 DEBUG: Total bills found: 284
🔍 DEBUG: Total payments found: 298
🔍 DEBUG: Bills by year: ['2023', '2024', '2025', '2026']
🔍 DEBUG: Payments by year: ['2023', '2024', '2025', '2026']
🔍 DEBUG: Yearly stats: { 2023: {...}, 2024: {...}, 2025: {...}, 2026: {...} }
```

### 2. **Gemini Service Logs**
Look for:
```
🔍 DEBUG: Years available: ['2023', '2024', '2025', '2026']
🔍 DEBUG: Full prompt being sent to Gemini:
```

### 3. **Expected Yearly Breakdown in Prompt**
The prompt should contain:
```
**Yearly Breakdown:**
**2023:**
- Bills: 1 (Revenue: $601.09)
- Payments: 10 (Collected: $2073.00)
- Outstanding: $601.09

**2024:**
- Bills: 107 (Revenue: $133492.81)
- Payments: 121 (Collected: $22606.00)
- Outstanding: $40571.87

**2025:**
- Bills: 113 (Revenue: $145277.46)
- Payments: 99 (Collected: $39968.00)
- Outstanding: $42687.24

**2026:**
- Bills: 63 (Revenue: $105696.77)
- Payments: 68 (Collected: $23382.00)
- Outstanding: $15334.37
```

## Possible Issues

### 1. **Data Not Loading**
If you see:
```
🔍 DEBUG: Total bills found: 0
🔍 DEBUG: Total payments found: 0
```
The data services are not loading the JSON files properly.

### 2. **Year Grouping Issue**
If you see:
```
🔍 DEBUG: Bills by year: ['2025']
🔍 DEBUG: Payments by year: ['2025']
```
The year grouping logic is not working correctly.

### 3. **Yearly Stats Not Generated**
If you see:
```
🔍 DEBUG: Yearly stats: {}
```
The yearly statistics calculation is failing.

### 4. **Gemini Not Receiving Data**
If you see:
```
🔍 DEBUG: Years available: No yearly stats
```
The yearly stats are not being passed to Gemini.

## Next Steps

1. **Check Browser Console** for debug logs
2. **Verify Data Loading** - ensure bills and payments are loaded
3. **Check Year Grouping** - ensure multiple years are detected
4. **Verify Gemini Prompt** - ensure yearly breakdown is in the prompt
5. **Test with Debug Mode** - enable debug mode to see all logs

## Expected Result

The AI assistant should now show a table with data for all 4 years (2023-2026) instead of just 2025.
