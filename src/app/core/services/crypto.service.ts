import { Injectable } from '@angular/core';

/**
 * CryptoService provides Web Crypto API abstractions for:
 * - Key derivation from master password using PBKDF2
 * - Encryption/decryption using AES-GCM
 * - Secure hashing for master password verification
 * 
 * SECURITY DESIGN:
 * 1. Master password is NEVER stored - only a verification hash
 * 2. Encryption key is derived from master password + unique salt
 * 3. Each encryption operation uses a unique IV (initialization vector)
 * 4. PBKDF2 with 100,000 iterations provides resistance to brute-force
 * 
 * FUTURE CONSIDERATIONS:
 * - Consider migrating to Argon2 when Web Crypto API supports it
 * - For mobile (Ionic), this service can be replaced with native crypto plugins
 * - Backend sync would use server-side encryption with user-specific keys
 */
@Injectable({
  providedIn: 'root'
})
export class CryptoService {
  private readonly PBKDF2_ITERATIONS = 100000;
  private readonly AES_KEY_LENGTH = 256;
  private readonly SALT_LENGTH = 16;
  private readonly IV_LENGTH = 12;

  /**
   * Derives a cryptographic key from a master password using PBKDF2.
   * 
   * @param password - Master password (never stored)
   * @param salt - Random salt (stored with encrypted data)
   * @param iterations - PBKDF2 iterations (stored with encrypted data)
   * @returns CryptoKey for AES-GCM encryption/decryption
   */
  async deriveKey(password: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
    const encoder = new TextEncoder();
    const passwordBuffer = encoder.encode(password);

    // Import password as raw key material
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      passwordBuffer,
      'PBKDF2',
      false,
      ['deriveBits', 'deriveKey']
    );

    // Derive AES-GCM key using PBKDF2
    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: salt,
        iterations: iterations,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: this.AES_KEY_LENGTH },
      false,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Encrypts data using AES-GCM.
   * 
   * @param data - Plain text data to encrypt
   * @param key - CryptoKey derived from master password
   * @param iv - Initialization vector (must be unique per encryption)
   * @returns Encrypted data as ArrayBuffer
   */
  async encrypt(data: string, key: CryptoKey, iv: Uint8Array): Promise<ArrayBuffer> {
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(data);

    return crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      dataBuffer
    );
  }

  /**
   * Decrypts AES-GCM encrypted data.
   * 
   * @param encryptedData - Encrypted data buffer
   * @param key - CryptoKey derived from master password
   * @param iv - Initialization vector used during encryption
   * @returns Decrypted plain text string
   * @throws Error if decryption fails (wrong key or corrupted data)
   */
  async decrypt(encryptedData: ArrayBuffer, key: CryptoKey, iv: Uint8Array): Promise<string> {
    try {
      const decryptedBuffer = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv },
        key,
        encryptedData
      );

      const decoder = new TextDecoder();
      return decoder.decode(decryptedBuffer);
    } catch (error) {
      throw new Error('Decryption failed - invalid master password or corrupted data');
    }
  }

  /**
   * Creates a hash of the master password for verification purposes.
   * This hash CANNOT be used to decrypt data - only to verify password correctness.
   * 
   * @param password - Master password
   * @param salt - Random salt
   * @param iterations - PBKDF2 iterations
   * @returns Base64-encoded hash string
   */
  async hashPassword(password: string, salt: Uint8Array, iterations: number): Promise<string> {
    const encoder = new TextEncoder();
    const passwordBuffer = encoder.encode(password);

    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      passwordBuffer,
      'PBKDF2',
      false,
      ['deriveBits']
    );

    const hashBuffer = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: salt,
        iterations: iterations,
        hash: 'SHA-256'
      },
      keyMaterial,
      256
    );

    return this.arrayBufferToBase64(hashBuffer);
  }

  /**
   * Generates a cryptographically secure random salt.
   */
  generateSalt(): Uint8Array {
    return crypto.getRandomValues(new Uint8Array(this.SALT_LENGTH));
  }

  /**
   * Generates a cryptographically secure random IV.
   */
  generateIV(): Uint8Array {
    return crypto.getRandomValues(new Uint8Array(this.IV_LENGTH));
  }

  /**
   * Converts ArrayBuffer to Base64 string for storage.
   */
  arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  /**
   * Converts Base64 string back to Uint8Array.
   */
  base64ToUint8Array(base64: string): Uint8Array {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  /**
   * Returns default PBKDF2 iterations (exposed for consistency).
   */
  getDefaultIterations(): number {
    return this.PBKDF2_ITERATIONS;
  }
}
