import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { VaultStorage } from './storage.service';
import { EncryptedVaultData, StoredMasterPassword, VaultConfig } from '../models/vault-config.model';

/**
 * LocalVaultStorageService implements VaultStorage using browser localStorage.
 * 
 * STORAGE KEYS:
 * - `passboxwarp_vault_{userId}` - Encrypted vault data
 * - `passboxwarp_master_{userId}` - Master password verification hash
 * - `passboxwarp_config_{userId}` - User configuration
 * 
 * LIMITATIONS:
 * - localStorage has ~5-10MB limit (sufficient for thousands of entries)
 * - Data is not encrypted at rest by browser (relies on OS-level encryption)
 * - Synchronous API wrapped in Observables for interface consistency
 * 
 * FUTURE MIGRATION TO IndexedDB:
 * - Create IndexedDBVaultStorageService implementing same interface
 * - Larger storage capacity (hundreds of MB)
 * - Better performance for large datasets
 * - Same Observable-based API for seamless swap
 * 
 * FOR IONIC:
 * - Replace with Capacitor Preferences or SQLite
 * - Keep same interface, just change implementation
 */
@Injectable({
  providedIn: 'root'
})
export class LocalVaultStorageService extends VaultStorage {
  private readonly VAULT_KEY_PREFIX = 'passboxwarp_vault_';
  private readonly MASTER_KEY_PREFIX = 'passboxwarp_master_';
  private readonly CONFIG_KEY_PREFIX = 'passboxwarp_config_';

  saveVaultData(userId: string, data: EncryptedVaultData): Observable<void> {
    try {
      localStorage.setItem(
        this.VAULT_KEY_PREFIX + userId,
        JSON.stringify(data)
      );
      return of(void 0);
    } catch (error) {
      throw new Error('Failed to save vault data: ' + (error as Error).message);
    }
  }

  loadVaultData(userId: string): Observable<EncryptedVaultData | null> {
    try {
      const data = localStorage.getItem(this.VAULT_KEY_PREFIX + userId);
      return of(data ? JSON.parse(data) : null);
    } catch (error) {
      console.error('Failed to load vault data:', error);
      return of(null);
    }
  }

  deleteVaultData(userId: string): Observable<void> {
    try {
      localStorage.removeItem(this.VAULT_KEY_PREFIX + userId);
      localStorage.removeItem(this.MASTER_KEY_PREFIX + userId);
      localStorage.removeItem(this.CONFIG_KEY_PREFIX + userId);
      return of(void 0);
    } catch (error) {
      throw new Error('Failed to delete vault data: ' + (error as Error).message);
    }
  }

  saveMasterPasswordHash(userId: string, hash: StoredMasterPassword): Observable<void> {
    try {
      localStorage.setItem(
        this.MASTER_KEY_PREFIX + userId,
        JSON.stringify(hash)
      );
      return of(void 0);
    } catch (error) {
      throw new Error('Failed to save master password hash: ' + (error as Error).message);
    }
  }

  loadMasterPasswordHash(userId: string): Observable<StoredMasterPassword | null> {
    try {
      const data = localStorage.getItem(this.MASTER_KEY_PREFIX + userId);
      return of(data ? JSON.parse(data) : null);
    } catch (error) {
      console.error('Failed to load master password hash:', error);
      return of(null);
    }
  }

  saveConfig(userId: string, config: VaultConfig): Observable<void> {
    try {
      localStorage.setItem(
        this.CONFIG_KEY_PREFIX + userId,
        JSON.stringify(config)
      );
      return of(void 0);
    } catch (error) {
      throw new Error('Failed to save config: ' + (error as Error).message);
    }
  }

  loadConfig(userId: string): Observable<VaultConfig | null> {
    try {
      const data = localStorage.getItem(this.CONFIG_KEY_PREFIX + userId);
      return of(data ? JSON.parse(data) : null);
    } catch (error) {
      console.error('Failed to load config:', error);
      return of(null);
    }
  }

  hasVault(userId: string): Observable<boolean> {
    return of(localStorage.getItem(this.VAULT_KEY_PREFIX + userId) !== null);
  }
}
