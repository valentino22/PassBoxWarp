import { Injectable, signal } from '@angular/core';
import { Observable, of } from 'rxjs';
import { User, MOCK_LOCAL_USER } from '../models/user.model';

/**
 * AuthService manages user authentication and session state.
 * 
 * CURRENT IMPLEMENTATION: Single-user mock for local-only mode
 * - Always returns the same mock user
 * - No actual authentication logic
 * 
 * FUTURE BACKEND INTEGRATION:
 * 
 * 1. Replace with real authentication:
 *    - login(email, password) -> calls POST /api/auth/login
 *    - Returns JWT token, stores in localStorage/sessionStorage
 *    - Sets currentUser signal from token payload
 * 
 * 2. Add registration:
 *    - register(email, password, displayName) -> POST /api/auth/register
 * 
 * 3. Session management:
 *    - Implement token refresh logic
 *    - Add HTTP interceptor to attach JWT to requests
 *    - Handle 401 responses with auto-logout
 * 
 * 4. Multi-user support:
 *    - Each user gets separate vault in backend database
 *    - VaultStateService uses currentUser().userId for API calls
 * 
 * 5. For Ionic mobile:
 *    - Add biometric authentication (fingerprint/face)
 *    - Use Capacitor SecureStorage for token storage
 *    - Same AuthService interface, platform-specific implementations
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  // Signal-based reactive user state
  private readonly _currentUser = signal<User | null>(MOCK_LOCAL_USER);
  
  // Public readonly signal
  readonly currentUser = this._currentUser.asReadonly();

  /**
   * Gets the current user synchronously.
   * For now, always returns mock user.
   * Future: returns user from JWT or null if not authenticated.
   */
  getCurrentUser(): User | null {
    return this._currentUser();
  }

  /**
   * Checks if user is authenticated.
   * For now, always true (mock user).
   * Future: check for valid JWT token.
   */
  isAuthenticated(): boolean {
    return this._currentUser() !== null;
  }

  /**
   * Mock login - immediately returns mock user.
   * Future: call backend API, validate credentials, store JWT.
   */
  login(email: string, password: string): Observable<User> {
    this._currentUser.set(MOCK_LOCAL_USER);
    return of(MOCK_LOCAL_USER);
  }

  /**
   * Mock logout - clears user state.
   * Future: invalidate JWT, clear storage, redirect to login.
   */
  logout(): void {
    this._currentUser.set(null);
  }

  /**
   * Mock registration.
   * Future: POST to /api/auth/register
   */
  register(email: string, password: string, displayName?: string): Observable<User> {
    return of(MOCK_LOCAL_USER);
  }
}
