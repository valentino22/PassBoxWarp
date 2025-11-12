/**
 * User model designed for future multi-user authentication.
 * Currently used as a placeholder with a single mock user.
 * 
 * FUTURE: When backend authentication is implemented:
 * - userId will come from JWT token or session
 * - email will be the primary identifier
 * - Additional fields (roles, preferences) can be added
 */
export interface User {
  userId: string;
  email: string;
  displayName?: string;
}

/**
 * Mock user for single-user local mode.
 * Replace with real user from auth service when backend is ready.
 */
export const MOCK_LOCAL_USER: User = {
  userId: 'local-user',
  email: 'local@passboxwarp.app',
  displayName: 'Local User'
};
