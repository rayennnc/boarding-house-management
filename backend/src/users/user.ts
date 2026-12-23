export type UserRole = 'owner' | 'tenant';

/** a user as the rest of the application sees it. the password hash is not part of it */
export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}
