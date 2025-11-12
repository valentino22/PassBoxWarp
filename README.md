# PassBoxWarp - Production-Quality Password Manager

A secure, local-first password manager built with Angular 17+ featuring client-side encryption using Web Crypto API.

## Features

- ✅ **Local-First**: All data stored in browser localStorage with client-side encryption
- ✅ **Zero-Knowledge Architecture**: Master password never stored, only verification hash
- ✅ **Strong Encryption**: AES-GCM encryption with PBKDF2 key derivation (100,000 iterations)
- ✅ **Auto-Lock**: Configurable inactivity timeout
- ✅ **Search & Filter**: Real-time search across vault entries
- ✅ **Password Generator**: Cryptographically secure random password generation
- ✅ **Responsive Design**: Mobile-friendly UI
- ✅ **Future-Ready**: Architected for Ionic mobile app and backend integration

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- Angular CLI 17+

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm start

# Open browser at http://localhost:4200
```

### First Use

1. Create a strong master password (minimum 8 characters)
2. Start adding password entries
3. Use search to find entries quickly
4. Lock vault when done

## Architecture

### Directory Structure

```
src/app/
├── core/                    # Core business logic (reusable)
│   ├── models/             # TypeScript interfaces
│   └── services/           # Crypto, storage, auth services
├── features/passwords/     # Password management feature
│   ├── components/         # UI components
│   └── services/           # Vault state management
└── shared/                 # Shared components & pipes
```

### Key Services

- **CryptoService**: Web Crypto API wrapper for encryption/decryption
- **LocalVaultStorageService**: Browser storage implementation
- **VaultStateService**: Reactive vault state with Angular signals
- **AuthService**: Placeholder for future multi-user authentication

## Security

- Master password: PBKDF2-derived verification hash (never stored)
- Vault data: AES-GCM encrypted with unique IV per operation
- Key derivation: PBKDF2 with 100,000 iterations
- Auto-lock: Clears encryption key from memory after inactivity

## Future Enhancements

### Ionic Mobile App
```typescript
// Same core services, just replace:
- LocalVaultStorageService → CapacitorStorageService
- Add biometric unlock (fingerprint/face)
- Native UI with Ionic components
```

### Backend Sync
```typescript
// Add ApiVaultStorageService implementing VaultStorage interface
- REST API integration with HttpClient
- Conflict resolution for offline-first sync
- Keep client-side encryption (zero-knowledge)
```

### Multi-User Support
```typescript
// Replace AuthService mock with real implementation
- JWT-based authentication
- Per-user vault isolation
- Session management with token refresh
```

## Development

```bash
# Development server
npm start

# Build for production
npm run build

# Run tests
npm test
```

## License

MIT License - Free to use and modify

## Security Disclaimer

This is a demonstration application. While it uses industry-standard cryptography (Web Crypto API), it has not undergone a professional security audit. For critical passwords, use established password managers like Bitwarden, 1Password, or LastPass.

## Credits

Built with Angular 17+, TypeScript, and Web Crypto API.
