import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly AUTH_TOKEN_KEY = 'medfees_auth_token';
  private readonly USER_KEY = 'medfees_user';
  
  // Demo credentials
  private readonly DEMO_USERNAME = 'medfees_demo';
  private readonly DEMO_PASSWORD = 'x,x>Xi=g;r3T3.**';
  
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  constructor() {
    // Check authentication status on service initialization
    console.log('🔍 [AUTH DEBUG] AuthService constructor called');
    this.debugLocalStorage();
    const isAuth = this.checkAuthStatus();
    console.log('🔍 [AUTH DEBUG] Initial auth status:', isAuth);
    this.isAuthenticatedSubject.next(isAuth);
  }

  /**
   * Attempt to login with username and password
   */
  login(username: string, password: string): boolean {
    if (username === this.DEMO_USERNAME && password === this.DEMO_PASSWORD) {
      // Store authentication data
      const authData = {
        token: this.generateToken(),
        user: {
          username: username,
          loginTime: new Date().toISOString(),
          role: 'demo'
        }
      };
      
      localStorage.setItem(this.AUTH_TOKEN_KEY, authData.token);
      localStorage.setItem(this.USER_KEY, JSON.stringify(authData.user));
      
      this.isAuthenticatedSubject.next(true);
      return true;
    }
    
    return false;
  }

  /**
   * Logout the current user
   */
  logout(): void {
    console.log('🔍 [AUTH DEBUG] Logging out user');
    
    // Clear authentication data
    localStorage.removeItem(this.AUTH_TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    
    // Update authentication state
    this.isAuthenticatedSubject.next(false);
    
    console.log('🔍 [AUTH DEBUG] User logged out successfully');
  }

  /**
   * Check if user is currently authenticated
   */
  isAuthenticated(): boolean {
    return this.checkAuthStatus();
  }

  /**
   * Get current user information
   */
  getCurrentUser(): any {
    const userData = localStorage.getItem(this.USER_KEY);
    console.log('🔍 [AUTH DEBUG] getCurrentUser called, userData:', userData);
    return userData ? JSON.parse(userData) : null;
  }

  /**
   * Get authentication token
   */
  getToken(): string | null {
    return localStorage.getItem(this.AUTH_TOKEN_KEY);
  }

  /**
   * Check if user has specific role
   */
  hasRole(role: string): boolean {
    const user = this.getCurrentUser();
    return user && user.role === role;
  }

  /**
   * Check authentication status from localStorage
   */
  private checkAuthStatus(): boolean {
    const token = localStorage.getItem(this.AUTH_TOKEN_KEY);
    const user = localStorage.getItem(this.USER_KEY);
    
    console.log('🔍 [AUTH DEBUG] Checking auth status:', { 
      token: !!token, 
      user: !!user,
      tokenValue: token,
      userValue: user
    });
    
    if (token && user) {
      try {
        const userData = JSON.parse(user);
        console.log('🔍 [AUTH DEBUG] User data parsed successfully:', userData);
        // Check if token is not expired (demo tokens don't expire, but we can add logic here)
        return true;
      } catch (error) {
        console.log('🔍 [AUTH DEBUG] Error parsing user data:', error);
        // Invalid user data, clear storage
        this.clearAuthData();
        return false;
      }
    }
    
    console.log('🔍 [AUTH DEBUG] No token or user data found');
    return false;
  }

  /**
   * Generate a simple token for demo purposes
   */
  private generateToken(): string {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2);
    return btoa(`${timestamp}-${random}-medfees-demo`);
  }

  /**
   * Clear all authentication data
   */
  private clearAuthData(): void {
    localStorage.removeItem(this.AUTH_TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
  }

  /**
   * Get demo credentials for display
   */
  getDemoCredentials(): { username: string; password: string } {
    return {
      username: this.DEMO_USERNAME,
      password: this.DEMO_PASSWORD
    };
  }

  /**
   * Debug method to check localStorage contents
   */
  debugLocalStorage(): void {
    console.log('🔍 [AUTH DEBUG] localStorage contents:');
    console.log('🔍 [AUTH DEBUG] AUTH_TOKEN_KEY:', localStorage.getItem(this.AUTH_TOKEN_KEY));
    console.log('🔍 [AUTH DEBUG] USER_KEY:', localStorage.getItem(this.USER_KEY));
    console.log('🔍 [AUTH DEBUG] All localStorage keys:', Object.keys(localStorage));
  }
}
