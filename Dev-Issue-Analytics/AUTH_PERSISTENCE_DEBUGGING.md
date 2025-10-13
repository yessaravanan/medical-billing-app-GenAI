# Authentication Persistence Debugging

## Issue
Users are being asked to login on every page refresh, indicating that authentication state is not persisting properly.

## Debugging Approach

### 1. Enhanced Logging
Added comprehensive console logging throughout the authentication flow:

**AuthService Constructor:**
```typescript
constructor() {
  console.log('🔍 [AUTH DEBUG] AuthService constructor called');
  this.debugLocalStorage();
  const isAuth = this.checkAuthStatus();
  console.log('🔍 [AUTH DEBUG] Initial auth status:', isAuth);
  this.isAuthenticatedSubject.next(isAuth);
}
```

**Auth Guard:**
```typescript
canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
  const isAuth = this.authService.isAuthenticated();
  console.log('🔍 [AUTH GUARD] Checking authentication for route:', state.url, 'Auth status:', isAuth);
  // ... rest of guard logic
}
```

**App Component:**
```typescript
ngOnInit(): void {
  console.log('🔍 [APP] App component initializing');
  this.authService.isAuthenticated$.subscribe(isAuth => {
    console.log('🔍 [APP] Authentication state changed:', isAuth);
    // ... rest of subscription logic
  });
}
```

### 2. localStorage Debugging
Added `debugLocalStorage()` method to inspect localStorage contents:

```typescript
debugLocalStorage(): void {
  console.log('🔍 [AUTH DEBUG] localStorage contents:');
  console.log('🔍 [AUTH DEBUG] AUTH_TOKEN_KEY:', localStorage.getItem(this.AUTH_TOKEN_KEY));
  console.log('🔍 [AUTH DEBUG] USER_KEY:', localStorage.getItem(this.USER_KEY));
  console.log('🔍 [AUTH DEBUG] All localStorage keys:', Object.keys(localStorage));
}
```

### 3. Enhanced checkAuthStatus
Added detailed logging to see what's being checked:

```typescript
private checkAuthStatus(): boolean {
  const token = localStorage.getItem(this.AUTH_TOKEN_KEY);
  const user = localStorage.getItem(this.USER_KEY);
  
  console.log('🔍 [AUTH DEBUG] Checking auth status:', { 
    token: !!token, 
    user: !!user,
    tokenValue: token,
    userValue: user
  });
  // ... rest of method
}
```

## Potential Issues Identified

### 1. Service Provider Configuration
**Issue:** AuthService might not be properly provided at the root level
**Fix:** Added AuthService to app.config.ts providers

### 2. BehaviorSubject Initialization
**Issue:** BehaviorSubject was initialized with `this.checkAuthStatus()` in declaration, then called again in constructor
**Fix:** Initialize with `false` and set value in constructor

### 3. Timing Issues
**Issue:** AuthGuard might be called before AuthService is fully initialized
**Status:** Added comprehensive logging to identify timing issues

## Testing Steps

### 1. Login and Check Console
1. Open browser console
2. Login with credentials: `medfees_demo` / `x,x>Xi=g;r3T3.**`
3. Check console for authentication logs
4. Navigate to different pages
5. Check if authentication persists

### 2. Refresh Test
1. Login successfully
2. Navigate to `/landing` or any protected route
3. Refresh the page (F5 or Ctrl+R)
4. Check console logs for:
   - AuthService constructor being called
   - localStorage contents
   - Authentication status
   - AuthGuard behavior

### 3. Expected Console Output
```
🔍 [AUTH DEBUG] AuthService constructor called
🔍 [AUTH DEBUG] localStorage contents:
🔍 [AUTH DEBUG] AUTH_TOKEN_KEY: [token value]
🔍 [AUTH DEBUG] USER_KEY: [user data]
🔍 [AUTH DEBUG] All localStorage keys: [array of keys]
🔍 [AUTH DEBUG] Checking auth status: { token: true, user: true, tokenValue: "...", userValue: "..." }
🔍 [AUTH DEBUG] User data parsed successfully: { username: "medfees_demo", role: "admin" }
🔍 [AUTH DEBUG] Initial auth status: true
🔍 [APP] App component initializing
🔍 [APP] Authentication state changed: true
🔍 [APP] Current user: { username: "medfees_demo", role: "admin" }
```

## Files Modified

### 1. `src/app/services/auth.service.ts`
- Fixed BehaviorSubject initialization
- Added comprehensive debugging
- Added `debugLocalStorage()` method
- Enhanced `checkAuthStatus()` logging

### 2. `src/app/guards/auth.guard.ts`
- Added detailed logging for route protection
- Enhanced debugging for authentication checks

### 3. `src/app/app.ts`
- Added authentication state change logging
- Enhanced user data logging

### 4. `src/app/pages/login/login.component.ts`
- Added login component initialization logging
- Enhanced authentication status checking

### 5. `src/app/app.config.ts`
- Added AuthService to providers array
- Ensured proper service registration

## Next Steps

1. **Test the application** with the enhanced logging
2. **Check console output** during login and refresh
3. **Identify the specific point** where authentication fails
4. **Apply targeted fixes** based on console output
5. **Remove debug logging** once issue is resolved

## Expected Resolution

With the enhanced logging, we should be able to identify:
- Whether localStorage is being cleared unexpectedly
- If the AuthService is being re-initialized
- If there are timing issues with the authentication flow
- Whether the issue is in the service, guard, or component logic

The comprehensive logging will provide clear visibility into the authentication persistence issue and guide the final fix.
