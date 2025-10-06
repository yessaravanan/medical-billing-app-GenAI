# Debug Logs Testing Guide

## 🔍 **How to Test Debug Logs:**

### **Step 1: Enable Debug Mode**
1. Open the GenAI assistant
2. Click the **🐛 button** to enable debug mode
3. You should see "Debug Logs (0 entries):" in the debug panel

### **Step 2: Test Debug Log Visibility**
1. **Toggle Debug Mode** - Click the 🐛 button again
2. You should see "Debug Logs (1 entries):" and a log entry
3. The log should show: "Debug mode: ON" and "🔍 Debug logs are working! This is a test message."

### **Step 3: Run Tests to See More Logs**
1. Click **"Run Tests"** button in the debug panel
2. You should see the debug logs counter increase: "Debug Logs (X entries):"
3. Watch the logs appear in real-time as the tests run

### **Step 4: Ask a Question to Generate Logs**
1. Type any question in the input field
2. Click send
3. You should see debug logs appear for the query processing

## 🎯 **What You Should See:**

### **Debug Panel Header:**
```
📋 Debug Logs (X entries):
```

### **Sample Debug Logs:**
```
[12:30:15 AM] Debug mode: ON
[12:30:15 AM] 🔍 Debug logs are working! This is a test message.
[12:30:15 AM] Testing Gemini connection...
[12:30:16 AM] ✅ Gemini connection test successful
[12:30:20 AM] 🧪 Running AI Assistant tests...
[12:30:20 AM] ✅ runTests method called successfully
[12:30:20 AM] 🔍 Testing debug log visibility - this should appear in the debug panel!
[12:30:20 AM] 🧪 Test mode enabled - using hardcoded responses to avoid rate limiting
[12:30:20 AM] Testing query: Show me the pending variance work queue
[12:30:20 AM] ✅ Query test successful: Show me the pending variance work queue
```

## 🚨 **Troubleshooting:**

### **If Debug Logs Don't Show:**
1. **Check Console** - Open browser DevTools (F12) and look at Console tab
2. **Verify Debug Mode** - Make sure the 🐛 button shows debug panel
3. **Check Array Length** - The counter should show "Debug Logs (X entries):"
4. **Try Different Actions** - Click "Run Tests" or ask a question

### **If Still No Logs:**
1. **Hard Refresh** - Press Ctrl+F5 (or Cmd+Shift+R on Mac)
2. **Check Browser Console** - Look for any JavaScript errors
3. **Verify Component** - Make sure you're in the GenAI assistant component

## 📊 **Expected Behavior:**

- **Debug Mode OFF**: No debug panel visible
- **Debug Mode ON**: Debug panel shows with "Debug Logs (0 entries):"
- **After Toggle**: Should show "Debug Logs (2 entries):" with test messages
- **After Run Tests**: Should show "Debug Logs (10+ entries):" with detailed test logs
- **After Query**: Should show additional logs for query processing

## 🎯 **Quick Test Sequence:**

1. **🐛** → Should show "Debug Logs (0 entries):"
2. **🐛** (toggle) → Should show "Debug Logs (2 entries):" with test messages
3. **"Run Tests"** → Should show "Debug Logs (10+ entries):" with test logs
4. **Ask a question** → Should show additional logs

The debug logs should now be visible and working! 🚀
