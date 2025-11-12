import { Injectable, signal, computed, effect } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { VaultEntry, CreateVaultEntryDto, UpdateVaultEntryDto } from '../../../core/models/vault-entry.model';
import { VaultConfig, DEFAULT_VAULT_CONFIG, EncryptedVaultData } from '../../../core/models/vault-config.model';
import { CryptoService } from '../../../core/services/crypto.service';
import { LocalVaultStorageService } from '../../../core/services/local-vault-storage.service';
import { AuthService } from '../../../core/services/auth.service';

/**
 * VaultStateService manages the in-memory vault state and coordinates
 * encryption/decryption with storage operations.
 * 
 * STATE ARCHITECTURE:
 * - Uses Angular signals for reactive state management
 * - Vault is locked by default (no master password in memory)
 * - Unlocking derives encryption key and decrypts vault into memory
 * - All CRUD operations update in-memory state + re-encrypt to storage
 * - Auto-lock timer clears encryption key after inactivity
 * 
 * SECURITY NOTES:
 * - Master password is NEVER stored in this service
 * - Encryption key (CryptoKey) is kept in memory only when unlocked
 * - Locking clears the key, making vault data inaccessible
 * - Auto-lock prevents unauthorized access on unattended devices
 * 
 * FOR IONIC MOBILE:
 * - This service is 100% reusable as-is
 * - Mobile UI components call the same methods
 * - Consider adding biometric unlock (calls unlock after fingerprint)
 * 
 * FOR BACKEND SYNC:
 * - Replace direct storage calls with API service calls
 * - Add conflict resolution for concurrent edits
 * - Implement optimistic updates with rollback on error
 * - Keep encryption client-side (zero-knowledge architecture)
 */
@Injectable({
  providedIn: 'root'
})
export class VaultStateService {
  // Reactive state signals
  private readonly _isLocked = signal<boolean>(true);
  private readonly _entries = signal<VaultEntry[]>([]);
  private readonly _config = signal<VaultConfig>(DEFAULT_VAULT_CONFIG);
  private readonly _searchQuery = signal<string>('');
  private readonly _isInitialized = signal<boolean>(false);

  // Auto-lock timer
  private autoLockTimer: number | null = null;
  private encryptionKey: CryptoKey | null = null;

  // Public readonly signals
  readonly isLocked = this._isLocked.asReadonly();
  readonly entries = this._entries.asReadonly();
  readonly config = this._config.asReadonly();
  readonly isInitialized = this._isInitialized.asReadonly();

  // Computed filtered entries based on search query
  readonly filteredEntries = computed(() => {
    const query = this._searchQuery().toLowerCase().trim();
    const allEntries = this._entries();

    if (!query) {
      return allEntries;
    }

    return allEntries.filter(entry =>
      entry.title.toLowerCase().includes(query) ||
      entry.username?.toLowerCase().includes(query) ||
      entry.url?.toLowerCase().includes(query)
    );
  });

  constructor(
    private cryptoService: CryptoService,
    private storage: LocalVaultStorageService,
    private authService: AuthService
  ) {
    // Auto-lock effect when config changes
    effect(() => {
      const config = this._config();
      if (!this._isLocked()) {
        this.resetAutoLockTimer();
      }
    });
  }

  /**
   * Initializes the vault service by loading config and checking vault existence.
   */
  async initialize(): Promise<void> {
    const user = this.authService.getCurrentUser();
    if (!user) {
      throw new Error('No authenticated user');
    }

    // Load user config
    const config = await firstValueFrom(this.storage.loadConfig(user.userId));
    if (config) {
      this._config.set(config);
    } else {
      // Save default config
      await firstValueFrom(this.storage.saveConfig(user.userId, DEFAULT_VAULT_CONFIG));
    }

    this._isInitialized.set(true);
  }

  /**
   * Checks if a master password has been set (vault exists).
   */
  async hasVault(): Promise<boolean> {
    const user = this.authService.getCurrentUser();
    if (!user) return false;

    const hash = await firstValueFrom(this.storage.loadMasterPasswordHash(user.userId));
    return hash !== null;
  }

  /**
   * Sets up a new vault with a master password.
   * This is called on first use.
   */
  async setupVault(masterPassword: string): Promise<void> {
    const user = this.authService.getCurrentUser();
    if (!user) {
      throw new Error('No authenticated user');
    }

    // Generate salt and hash password for verification
    const salt = this.cryptoService.generateSalt();
    const iterations = this.cryptoService.getDefaultIterations();
    const hash = await this.cryptoService.hashPassword(masterPassword, salt, iterations);

    // Save master password hash
    await firstValueFrom(this.storage.saveMasterPasswordHash(user.userId, {
      hash,
      salt: this.cryptoService.arrayBufferToBase64(salt),
      iterations
    }));

    // Initialize empty vault
    await this.saveEncryptedVault(masterPassword, []);

    // Unlock with the new password
    await this.unlock(masterPassword);
  }

  /**
   * Unlocks the vault with the master password.
   * Derives encryption key and decrypts vault data into memory.
   */
  async unlock(masterPassword: string): Promise<void> {
    const user = this.authService.getCurrentUser();
    if (!user) {
      throw new Error('No authenticated user');
    }

    // Verify master password
    const storedHash = await firstValueFrom(this.storage.loadMasterPasswordHash(user.userId));
    if (!storedHash) {
      throw new Error('No master password set');
    }

    const salt = this.cryptoService.base64ToUint8Array(storedHash.salt);
    const computedHash = await this.cryptoService.hashPassword(
      masterPassword,
      salt,
      storedHash.iterations
    );

    if (computedHash !== storedHash.hash) {
      throw new Error('Invalid master password');
    }

    // Load and decrypt vault data
    const encryptedData = await firstValueFrom(this.storage.loadVaultData(user.userId));
    
    if (!encryptedData) {
      // No vault data yet (new vault)
      this._entries.set([]);
    } else {
      // Derive encryption key
      const keySalt = this.cryptoService.base64ToUint8Array(encryptedData.salt);
      this.encryptionKey = await this.cryptoService.deriveKey(
        masterPassword,
        keySalt,
        encryptedData.iterations
      );

      // Decrypt vault
      const iv = this.cryptoService.base64ToUint8Array(encryptedData.iv);
      const encryptedBuffer = this.cryptoService.base64ToUint8Array(encryptedData.encrypted);
      const decryptedJson = await this.cryptoService.decrypt(
        encryptedBuffer.buffer,
        this.encryptionKey,
        iv
      );

      const entries: VaultEntry[] = JSON.parse(decryptedJson);
      this._entries.set(entries);
    }

    this._isLocked.set(false);
    this.resetAutoLockTimer();
  }

  /**
   * Locks the vault, clearing encryption key from memory.
   */
  lock(): void {
    this.encryptionKey = null;
    this._entries.set([]);
    this._isLocked.set(true);
    this.clearAutoLockTimer();
  }

  /**
   * Creates a new vault entry.
   */
  async createEntry(dto: CreateVaultEntryDto): Promise<VaultEntry> {
    if (this._isLocked()) {
      throw new Error('Vault is locked');
    }

    const user = this.authService.getCurrentUser();
    if (!user) {
      throw new Error('No authenticated user');
    }

    const now = Date.now();
    const entry: VaultEntry = {
      ...dto,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now
    };

    const updatedEntries = [...this._entries(), entry];
    await this.saveAndUpdateEntries(updatedEntries, user.userId);
    this.resetAutoLockTimer();

    return entry;
  }

  /**
   * Updates an existing vault entry.
   */
  async updateEntry(dto: UpdateVaultEntryDto): Promise<VaultEntry> {
    if (this._isLocked()) {
      throw new Error('Vault is locked');
    }

    const user = this.authService.getCurrentUser();
    if (!user) {
      throw new Error('No authenticated user');
    }

    const entries = this._entries();
    const index = entries.findIndex(e => e.id === dto.id);
    
    if (index === -1) {
      throw new Error('Entry not found');
    }

    const updatedEntry: VaultEntry = {
      ...entries[index],
      ...dto,
      updatedAt: Date.now()
    };

    const updatedEntries = [...entries];
    updatedEntries[index] = updatedEntry;

    await this.saveAndUpdateEntries(updatedEntries, user.userId);
    this.resetAutoLockTimer();

    return updatedEntry;
  }

  /**
   * Deletes a vault entry.
   */
  async deleteEntry(id: string): Promise<void> {
    if (this._isLocked()) {
      throw new Error('Vault is locked');
    }

    const user = this.authService.getCurrentUser();
    if (!user) {
      throw new Error('No authenticated user');
    }

    const updatedEntries = this._entries().filter(e => e.id !== id);
    await this.saveAndUpdateEntries(updatedEntries, user.userId);
    this.resetAutoLockTimer();
  }

  /**
   * Gets a single entry by ID.
   */
  getEntry(id: string): VaultEntry | undefined {
    return this._entries().find(e => e.id === id);
  }

  /**
   * Sets search query for filtering entries.
   */
  setSearchQuery(query: string): void {
    this._searchQuery.set(query);
  }

  /**
   * Updates vault configuration.
   */
  async updateConfig(config: Partial<VaultConfig>): Promise<void> {
    const user = this.authService.getCurrentUser();
    if (!user) {
      throw new Error('No authenticated user');
    }

    const updatedConfig = { ...this._config(), ...config };
    this._config.set(updatedConfig);
    await firstValueFrom(this.storage.saveConfig(user.userId, updatedConfig));
  }

  /**
   * Clears all vault data (irreversible).
   */
  async clearAllData(): Promise<void> {
    const user = this.authService.getCurrentUser();
    if (!user) {
      throw new Error('No authenticated user');
    }

    await firstValueFrom(this.storage.deleteVaultData(user.userId));
    this.lock();
    this._entries.set([]);
  }

  /**
   * Resets activity on user interaction.
   * Call this from UI components on any user action.
   */
  resetActivity(): void {
    if (!this._isLocked()) {
      this.resetAutoLockTimer();
    }
  }

  // Private helper methods

  private async saveAndUpdateEntries(entries: VaultEntry[], userId: string): Promise<void> {
    if (!this.encryptionKey) {
      throw new Error('No encryption key available');
    }

    // Encrypt and save
    const json = JSON.stringify(entries);
    const iv = this.cryptoService.generateIV();
    const encryptedBuffer = await this.cryptoService.encrypt(json, this.encryptionKey, iv);

    // Get salt from current encrypted data or generate new one
    const currentData = await firstValueFrom(this.storage.loadVaultData(userId));
    const salt = currentData
      ? this.cryptoService.base64ToUint8Array(currentData.salt)
      : this.cryptoService.generateSalt();

    const encryptedData: EncryptedVaultData = {
      encrypted: this.cryptoService.arrayBufferToBase64(encryptedBuffer),
      iv: this.cryptoService.arrayBufferToBase64(iv),
      salt: this.cryptoService.arrayBufferToBase64(salt),
      iterations: this.cryptoService.getDefaultIterations()
    };

    await firstValueFrom(this.storage.saveVaultData(userId, encryptedData));
    this._entries.set(entries);
  }

  private async saveEncryptedVault(masterPassword: string, entries: VaultEntry[]): Promise<void> {
    const user = this.authService.getCurrentUser();
    if (!user) {
      throw new Error('No authenticated user');
    }

    const salt = this.cryptoService.generateSalt();
    const iterations = this.cryptoService.getDefaultIterations();
    const key = await this.cryptoService.deriveKey(masterPassword, salt, iterations);

    const json = JSON.stringify(entries);
    const iv = this.cryptoService.generateIV();
    const encryptedBuffer = await this.cryptoService.encrypt(json, key, iv);

    const encryptedData: EncryptedVaultData = {
      encrypted: this.cryptoService.arrayBufferToBase64(encryptedBuffer),
      iv: this.cryptoService.arrayBufferToBase64(iv),
      salt: this.cryptoService.arrayBufferToBase64(salt),
      iterations
    };

    await firstValueFrom(this.storage.saveVaultData(user.userId, encryptedData));
  }

  private resetAutoLockTimer(): void {
    this.clearAutoLockTimer();

    const timeoutMs = this._config().autoLockTimeoutMinutes * 60 * 1000;
    this.autoLockTimer = window.setTimeout(() => {
      this.lock();
    }, timeoutMs);
  }

  private clearAutoLockTimer(): void {
    if (this.autoLockTimer !== null) {
      clearTimeout(this.autoLockTimer);
      this.autoLockTimer = null;
    }
  }
}
