import { cookies } from 'next/headers';
import { apiUrl } from './api-url';

// mirrors backend/src/users/user.ts
export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'tenant';
};

/** the signed-in user, or null. reads only: it forwards the browser's cookie to GET /me */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const cookieStore = await cookies();
  // without a session cookie there is nobody to look up
  if (!cookieStore.has('__Host-sid')) return null;

  try {
    const response = await fetch(`${apiUrl}/me`, {
      headers: { cookie: cookieStore.toString() },
      cache: 'no-store',
    });
    return response.ok ? ((await response.json()) as CurrentUser) : null;
  } catch (error) {
    console.error(error);
    return null;
  }
}
