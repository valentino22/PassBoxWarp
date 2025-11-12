import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { VaultStateService } from '../../services/vault-state.service';
import { VaultEntry } from '../../../../core/models/vault-entry.model';

@Component({
  selector: 'app-vault-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './vault-list.component.html'
})
export class VaultListComponent implements OnInit {
  searchQuery = '';
  showSettings = signal<boolean>(false);
  deleteConfirmId = signal<string | null>(null);
  autoLockTimeout = signal<number>(5);
  
  constructor(
    public vaultState: VaultStateService,
    private router: Router
  ) {}

  ngOnInit() {
    this.autoLockTimeout.set(this.vaultState.config().autoLockTimeoutMinutes);
  }

  onSearchChange() {
    this.vaultState.setSearchQuery(this.searchQuery);
    this.vaultState.resetActivity();
  }

  onCreateNew() {
    this.vaultState.resetActivity();
    this.router.navigate(['/vault/new']);
  }

  onEditEntry(entry: VaultEntry) {
    this.vaultState.resetActivity();
    this.router.navigate(['/vault/edit', entry.id]);
  }

  onDeleteEntry(entry: VaultEntry) {
    this.deleteConfirmId.set(entry.id);
    this.vaultState.resetActivity();
  }

  async confirmDelete() {
    const id = this.deleteConfirmId();
    if (!id) return;

    try {
      await this.vaultState.deleteEntry(id);
      this.deleteConfirmId.set(null);
    } catch (error) {
      alert('Failed to delete entry: ' + (error as Error).message);
    }
  }

  cancelDelete() {
    this.deleteConfirmId.set(null);
  }

  onLock() {
    this.vaultState.lock();
    this.router.navigate(['/unlock']);
  }

  toggleSettings() {
    this.showSettings.update(val => !val);
    this.vaultState.resetActivity();
  }

  async onSaveSettings() {
    try {
      await this.vaultState.updateConfig({
        autoLockTimeoutMinutes: this.autoLockTimeout()
      });
      this.showSettings.set(false);
    } catch (error) {
      alert('Failed to save settings: ' + (error as Error).message);
    }
  }

  async onClearAllData() {
    const confirmed = confirm(
      '⚠️ WARNING: This will permanently delete ALL vault data including your master password. This action cannot be undone.\n\nAre you absolutely sure?'
    );

    if (!confirmed) return;

    const doubleConfirm = confirm(
      'This is your last chance. All data will be PERMANENTLY DELETED. Continue?'
    );

    if (!doubleConfirm) return;

    try {
      await this.vaultState.clearAllData();
      this.router.navigate(['/unlock']);
    } catch (error) {
      alert('Failed to clear data: ' + (error as Error).message);
    }
  }

  getEntryPreview(entry: VaultEntry): string {
    return entry.username || 'No username';
  }

  getInitials(title: string): string {
    if (!title) return '';
    const words = title.trim().split(/\s+/);
    if (words.length === 1) {
      return words[0].substring(0, 2).toUpperCase();
    }
    return (words[0][0] + words[1][0]).toUpperCase();
  }
}
