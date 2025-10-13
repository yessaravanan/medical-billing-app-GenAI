import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  username: string = '';
  password: string = '';
  isLoading: boolean = false;
  errorMessage: string = '';
  showPassword: boolean = false;

  private authService = inject(AuthService);
  private router = inject(Router);

  ngOnInit(): void {
    console.log('🔍 [LOGIN] Login component initializing');
    // Check if user is already logged in
    const isAuth = this.authService.isAuthenticated();
    console.log('🔍 [LOGIN] Authentication status:', isAuth);
    if (isAuth) {
      console.log('🔍 [LOGIN] User already authenticated, redirecting to landing');
      this.router.navigate(['/landing']);
    } else {
      console.log('🔍 [LOGIN] User not authenticated, showing login form');
    }
  }

  onLogin(): void {
    if (!this.username || !this.password) {
      this.errorMessage = 'Please enter both username and password';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    // Simulate login API call
    setTimeout(() => {
      if (this.authService.login(this.username, this.password)) {
        this.router.navigate(['/landing']);
      } else {
        this.errorMessage = 'Invalid username or password';
        this.isLoading = false;
      }
    }, 1000);
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  onKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      this.onLogin();
    }
  }

  clearSession(): void {
    console.log('🔍 [LOGIN] Clearing session data');
    this.authService.logout();
    this.username = '';
    this.password = '';
    this.errorMessage = '';
    console.log('🔍 [LOGIN] Session cleared successfully');
  }
}
