import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { firstValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    const isAuth = this.authService.isAuthenticated();
    console.log('🔍 [AUTH GUARD] Checking authentication for route:', state.url, 'Auth status:', isAuth);
    
    if (isAuth) {
      console.log('🔍 [AUTH GUARD] User is authenticated, allowing access');
      return true;
    }

    console.log('🔍 [AUTH GUARD] User not authenticated, redirecting to login');
    // Store the attempted URL for redirecting after login
    this.router.navigate(['/login'], { 
      queryParams: { returnUrl: state.url } 
    });
    return false;
  }
}
