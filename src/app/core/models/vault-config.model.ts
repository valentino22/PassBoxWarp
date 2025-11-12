/**
 * VaultConfig contains user preferences for vault behavior.
 * Stored separately from vault data for easy access without decryption.
 */
export interface VaultConfig {
  autoLockTimeoutMinutes: number; // Minutes of inactivity before auto-lock
  userId: string; // Future: associate config with user account
}

/**
 * Default configuration values
 */
export const DEFAULT_VAULT_CONFIG: VaultConfig = {
  autoLockTimeoutMinutes: 5,
  userId: 'local-user'
};

/**
 * StoredMasterPassword contains the verification hash.
 * Used to validate master password without storing it in plain text.
 * 
 * SECURITY NOTE: This uses PBKDF2 with a unique salt for each user.
 * The hash cannot be used to decrypt data - only for verification.
 */
export interface StoredMasterPassword {
  hash: string; // Base64-encoded PBKDF2 hash
  salt: string; // Base64-encoded random salt
  iterations: number;
}

/**
 * EncryptedVaultData is the structure stored in localStorage/IndexedDB.
 * All sensitive data is encrypted using AES-GCM with the master password.
 */
export interface EncryptedVaultData {
  encrypted: string; // Base64-encoded encrypted JSON of VaultEntry[]
  iv: string; // Base64-encoded initialization vector
  salt: string; // Base64-encoded salt for key derivation
  iterations: number;
}
