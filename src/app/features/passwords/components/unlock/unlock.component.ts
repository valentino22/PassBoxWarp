import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { VaultStateService } from '../../services/vault-state.service';

/**
 * UnlockComponent handles both initial vault setup and subsequent unlocking.
 * 
 * MODES:
 * - Setup mode: First-time user sets a master password
 * - Unlock mode: Returning user enters master password
 * 
 * SECURITY UX:
 * - Password strength indicator for setup
 * - Confirmation field to prevent typos on setup
 * - Clear error messages for invalid password
 * - No password hints (security best practice)
 */
@Component({
  selector: 'app-unlock',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './unlock.component.html'
})
export class UnlockComponent implements OnInit {
  masterPassword = '';
  confirmPassword = '';
  isSetupMode = signal<boolean>(false);
  isLoading = signal<boolean>(false);
  errorMessage = signal<string>('');
  showPassword = signal<boolean>(false);

  constructor(
    private vaultState: VaultStateService,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.vaultState.initialize();
    const hasVault = await this.vaultState.hasVault();
    this.isSetupMode.set(!hasVault);
  }

  async onSubmit() {
    this.errorMessage.set('');

    if (!this.masterPassword) {
      this.errorMessage.set('Please enter a master password');
      return;
    }

    if (this.isSetupMode()) {
      if (this.masterPassword.length < 8) {
        this.errorMessage.set('Master password must be at least 8 characters');
        return;
      }

      if (this.masterPassword !== this.confirmPassword) {
        this.errorMessage.set('Passwords do not match');
        return;
      }

      await this.setupVault();
    } else {
      await this.unlockVault();
    }
  }

  private async setupVault() {
    this.isLoading.set(true);
    try {
      await this.vaultState.setupVault(this.masterPassword);
      this.router.navigate(['/vault']);
    } catch (error) {
      this.errorMessage.set('Failed to create vault: ' + (error as Error).message);
    } finally {
      this.isLoading.set(false);
    }
  }

  private async unlockVault() {
    this.isLoading.set(true);
    try {
      await this.vaultState.unlock(this.masterPassword);
      this.router.navigate(['/vault']);
    } catch (error) {
      this.errorMessage.set('Invalid master password');
    } finally {
      this.isLoading.set(false);
      this.masterPassword = ''; // Clear password on failure
    }
  }

  togglePasswordVisibility() {
    this.showPassword.update(val => !val);
  }

  getPasswordStrength(): string {
    if (this.masterPassword.length === 0) return '';
    if (this.masterPassword.length < 8) return 'weak';
    if (this.masterPassword.length < 12) return 'medium';
    return 'strong';
  }

  getPasswordStrengthLevel(): number {
    const strength = this.getPasswordStrength();
    if (strength === 'weak') return 2;
    if (strength === 'medium') return 3;
    if (strength === 'strong') return 4;
    return 0;
  }
}
