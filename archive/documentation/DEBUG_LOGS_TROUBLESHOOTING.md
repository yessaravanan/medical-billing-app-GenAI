# Debug Logs Troubleshooting Guide

## 🔍 **Step-by-Step Testing:**

### **1. Open Browser DevTools**
- Press `F12` or right-click → "Inspect"
- Go to **Console** tab
- Keep it open to see debug messages

### **2. Test Debug Mode Toggle**
1. Open GenAI assistant
2. Click **🐛 button** to enable debug mode
3. **Check Console** - You should see:
   ```
   DEBUG LOG: [12:30:15 AM] Debug mode: ON
   Debug logs array length: 1
   Debug logs array: ["[12:30:15 AM] Debug mode: ON"]
   ```
4. **Check Debug Panel** - Should show "Debug Logs (1 entries):"

### **3. Test Run Tests Button**
1. Click **"Run Tests"** button in debug panel
2. **Check Console** - You should see multiple debug messages
3. **Check Debug Panel** - Should show "Debug Logs (10+ entries):"

### **4. Test Ask a Question**
1. Type any question in the input field
2. Click send
3. **Check Console** - Should see debug logs for query processing
4. **Check Debug Panel** - Should see additional logs

## 🚨 **If Debug Logs Still Don't Show:**

### **Check Console First:**
- Are you seeing the console.log messages?
- If NO → The `logDebug` method isn't being called
- If YES → The issue is with the HTML template

### **Check HTML Template:**
- Look for "Debug Logs (X entries):" in the debug panel
- If you see "Array length: 0" → The array is empty
- If you see "Array length: 5" but no logs → HTML issue

### **Check CSS:**
- Are the debug logs hidden by CSS?
- Try inspecting the element in DevTools
- Look for `display: none` or `visibility: hidden`

## 🎯 **Quick Debug Test:**

### **Test 1: Console Logs**
```javascript
// In browser console, type:
console.log('Test message');
```
If this works, console logging is fine.

### **Test 2: Component State**
```javascript
// In browser console, type:
// (This won't work directly, but shows the concept)
```
Check if the component is properly initialized.

### **Test 3: Force Debug Log**
1. Click 🐛 button
2. Click "Run Tests" button
3. Check console for debug messages
4. Check debug panel for log entries

## 📊 **Expected Results:**

### **Console Output:**
```
DEBUG LOG: [12:30:15 AM] Debug mode: ON
Debug logs array length: 1
Debug logs array: ["[12:30:15 AM] Debug mode: ON"]
Debug logs after timeout: 1
```

### **Debug Panel:**
```
📋 Debug Logs (1 entries):
Array length: 1
Debug mode: true
Test mode: false
1. [12:30:15 AM] Debug mode: ON
```

## 🔧 **If Still Not Working:**

1. **Hard Refresh** - Press `Ctrl+F5` (or `Cmd+Shift+R` on Mac)
2. **Clear Browser Cache** - Clear all cached data
3. **Check Network Tab** - Make sure the component is loading
4. **Check Elements Tab** - Inspect the debug panel HTML

The debug logs should now be working! If you're still having issues, check the console first to see if the `logDebug` method is being called. 🚀
