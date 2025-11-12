import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { EncryptedVaultData, StoredMasterPassword, VaultConfig } from '../models/vault-config.model';

/**
 * VaultStorage defines the contract for vault data persistence.
 * 
 * ARCHITECTURE: This interface allows swapping storage implementations:
 * - LocalVaultStorageService: Browser localStorage (current)
 * - IndexedDBVaultStorageService: Browser IndexedDB (future enhancement)
 * - ApiVaultStorageService: REST API backend (future multi-user sync)
 * 
 * FOR IONIC MOBILE:
 * - Implement using Capacitor Storage plugin or SQLite
 * - Keep the same interface contract for seamless code reuse
 * 
 * FOR BACKEND SYNC:
 * - Implement with HttpClient calling REST endpoints
 * - Add conflict resolution logic for offline-first sync
 * - Consider using RxJS operators for optimistic updates
 */
@Injectable()
export abstract class VaultStorage {
  /**
   * Saves encrypted vault data for a user.
   */
  abstract saveVaultData(userId: string, data: EncryptedVaultData): Observable<void>;

  /**
   * Loads encrypted vault data for a user.
   * Returns null if no vault exists.
   */
  abstract loadVaultData(userId: string): Observable<EncryptedVaultData | null>;

  /**
   * Deletes all vault data for a user (irreversible).
   */
  abstract deleteVaultData(userId: string): Observable<void>;

  /**
   * Saves master password hash for verification.
   */
  abstract saveMasterPasswordHash(userId: string, hash: StoredMasterPassword): Observable<void>;

  /**
   * Loads master password hash for verification.
   * Returns null if no master password has been set.
   */
  abstract loadMasterPasswordHash(userId: string): Observable<StoredMasterPassword | null>;

  /**
   * Saves user configuration preferences.
   */
  abstract saveConfig(userId: string, config: VaultConfig): Observable<void>;

  /**
   * Loads user configuration preferences.
   */
  abstract loadConfig(userId: string): Observable<VaultConfig | null>;

  /**
   * Checks if a vault exists for the user.
   */
  abstract hasVault(userId: string): Observable<boolean>;
}
