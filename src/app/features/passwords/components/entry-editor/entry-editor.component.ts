import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { VaultStateService } from '../../services/vault-state.service';
import { CreateVaultEntryDto } from '../../../../core/models/vault-entry.model';
import { PasswordToggleComponent } from '../../../../shared/components/password-toggle/password-toggle.component';

@Component({
  selector: 'app-entry-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, PasswordToggleComponent],
  templateUrl: './entry-editor.component.html'
})
export class EntryEditorComponent implements OnInit {
  isEditMode = signal<boolean>(false);
  isLoading = signal<boolean>(false);
  errorMessage = signal<string>('');
  showPassword = signal<boolean>(false);

  entryId: string | null = null;
  entryMetadata: { createdAt: number, updatedAt: number } | null = null;
  
  formData = {
    title: '',
    username: '',
    password: '',
    url: '',
    notes: ''
  };

  constructor(
    private vaultState: VaultStateService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    
    if (id) {
      this.isEditMode.set(true);
      this.entryId = id;
      this.loadEntry(id);
    }

    this.vaultState.resetActivity();
  }

  private loadEntry(id: string) {
    const entry = this.vaultState.getEntry(id);
    
    if (!entry) {
      this.errorMessage.set('Entry not found');
      return;
    }

    this.formData = {
      title: entry.title,
      username: entry.username || '',
      password: entry.password || '',
      url: entry.url || '',
      notes: entry.notes || ''
    };

    this.entryMetadata = {
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt
    };
  }

  async onSubmit() {
    this.errorMessage.set('');

    if (!this.formData.title.trim()) {
      this.errorMessage.set('Title is required');
      return;
    }

    this.isLoading.set(true);

    try {
      const dto: CreateVaultEntryDto = {
        title: this.formData.title.trim(),
        username: this.formData.username.trim() || undefined,
        password: this.formData.password || undefined,
        url: this.formData.url.trim() || undefined,
        notes: this.formData.notes.trim() || undefined
      };

      if (this.isEditMode() && this.entryId) {
        await this.vaultState.updateEntry({
          id: this.entryId,
          ...dto
        });
      } else {
        await this.vaultState.createEntry(dto);
      }

      this.router.navigate(['/vault']);
    } catch (error) {
      this.errorMessage.set('Failed to save entry: ' + (error as Error).message);
    } finally {
      this.isLoading.set(false);
    }
  }

  onCancel() {
    this.router.navigate(['/vault']);
  }

  onGeneratePassword() {
    const length = 16;
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';
    
    const array = new Uint8Array(length);
    crypto.getRandomValues(array);
    
    for (let i = 0; i < length; i++) {
      password += charset[array[i] % charset.length];
    }
    
    this.formData.password = password;
    this.vaultState.resetActivity();
  }

  togglePasswordVisibility() {
    this.showPassword.update(val => !val);
  }

  async copyToClipboard(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
    }
  }

  getPasswordStrength(): string {
    if (this.formData.password.length === 0) return '';
    if (this.formData.password.length < 8) return 'weak';
    if (this.formData.password.length < 12) return 'medium';
    return 'strong';
  }

  getPasswordStrengthLevel(): number {
    const strength = this.getPasswordStrength();
    if (strength === 'weak') return 2;
    if (strength === 'medium') return 3;
    if (strength === 'strong') return 4;
    return 0;
  }

  async onDeleteEntry() {
    if (!this.entryId) return;

    const confirmed = confirm(`Delete "${this.formData.title}"?`);
    if (!confirmed) return;

    try {
      await this.vaultState.deleteEntry(this.entryId);
      this.router.navigate(['/vault']);
    } catch (error) {
      this.errorMessage.set('Failed to delete entry: ' + (error as Error).message);
    }
  }
}
