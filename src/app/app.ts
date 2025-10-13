import { Component, signal, ViewChild, OnInit } from '@angular/core';
import { RouterOutlet, RouterModule, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { GenaiIconComponent } from './components/genai-icon/genai-icon.component';
import { GenaiChatComponent } from './components/genai-assistant/genai-chat.component';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterModule, MatIconModule, MatButtonModule, FormsModule, CommonModule, GenaiIconComponent, GenaiChatComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  @ViewChild('genaiChat') genaiChat!: GenaiChatComponent;
  
  protected readonly title = signal('Medical Billing System');
  
  // User Profile Dropdown
  showUserDropdown = false;
  
  // Authentication
  isAuthenticated = false;
  currentUser: any = null;
  
  // Search Functionality
  searchQuery = '';
  showSearchSuggestions = false;
  recentSearches: string[] = ['Pending Bills', 'Overdue Payments', 'John Smith'];

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    console.log('🔍 [APP] App component initializing');
    // Subscribe to authentication state
    this.authService.isAuthenticated$.subscribe(isAuth => {
      console.log('🔍 [APP] Authentication state changed:', isAuth);
      this.isAuthenticated = isAuth;
      if (isAuth) {
        this.currentUser = this.authService.getCurrentUser();
        console.log('🔍 [APP] Current user:', this.currentUser);
      } else {
        this.currentUser = null;
        console.log('🔍 [APP] No user authenticated');
      }
    });
  }
  
  
  // User Profile Methods
  toggleUserDropdown(): void {
    this.showUserDropdown = !this.showUserDropdown;
  }
  
  viewProfile(): void {
    console.log('View Profile clicked');
    this.showUserDropdown = false;
  }
  
  openPreferences(): void {
    console.log('Preferences clicked');
    this.showUserDropdown = false;
  }
  
  viewNotifications(): void {
    console.log('Notifications clicked');
    this.showUserDropdown = false;
  }
  
  logout(): void {
    console.log('🔍 [LOGOUT] User initiated logout');
    
    // Show loading state or feedback
    this.showUserDropdown = false;
    
    // Clear authentication
    this.authService.logout();
    
    // Navigate to login page
    this.router.navigate(['/login']);
    
    console.log('🔍 [LOGOUT] User logged out successfully');
  }

  
  // Search Methods
  onSearchInput(event: any): void {
    this.searchQuery = event.target.value;
    if (this.searchQuery.length > 2) {
      this.showSearchSuggestions = true;
    }
  }
  
  hideSearchSuggestions(): void {
    setTimeout(() => {
      this.showSearchSuggestions = false;
    }, 200);
  }
  
  clearSearch(): void {
    this.searchQuery = '';
    this.showSearchSuggestions = false;
  }
  
  selectSearchSuggestion(search: string): void {
    this.searchQuery = search;
    this.showSearchSuggestions = false;
    this.performSearch(search);
  }
  
  searchQuickFilter(filter: string): void {
    this.searchQuery = filter;
    this.showSearchSuggestions = false;
    this.performSearch(filter);
  }
  
  performSearch(query: string): void {
    console.log('Searching for:', query);
    // In a real app, this would trigger the search functionality
  }
  
  // GenAI Icon Click Handler
  onGenAIClick(): void {
    if (this.genaiChat) {
      this.genaiChat.toggleChat();
    }
  }
  
  // Check if GenAI chat is open
  get isGenAIChatOpen(): boolean {
    return this.genaiChat?.isOpen || false;
  }
}
