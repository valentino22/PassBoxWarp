/**
 * VaultEntry represents a single password record in the vault.
 * All fields except id and title are optional to support various use cases.
 */
export interface VaultEntry {
  id: string;
  title: string;
  username?: string;
  password?: string;
  url?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

/**
 * CreateVaultEntryDto omits system-generated fields
 */
export type CreateVaultEntryDto = Omit<VaultEntry, 'id' | 'createdAt' | 'updatedAt'>;

/**
 * UpdateVaultEntryDto allows partial updates
 */
export type UpdateVaultEntryDto = Partial<CreateVaultEntryDto> & { id: string };
