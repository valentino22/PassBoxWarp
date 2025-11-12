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
  templateUrl: './entry-editor.component.html',
  styleUrls: ['./entry-editor.component.scss']
})
export class EntryEditorComponent implements OnInit {
  isEditMode = signal<boolean>(false);
  isLoading = signal<boolean>(false);
  errorMessage = signal<string>('');

  entryId: string | null = null;
  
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
}
