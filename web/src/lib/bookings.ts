import { cookies } from 'next/headers';
import { apiUrl } from './api-url';

// mirrors backend/src/bookings/booking.dto.ts, as JSON
export type Booking = {
  id: string;
  roomId: string;
  roomNumber: string;
  moveIn: string;
  status:
    'pending' | 'confirmed' | 'active' | 'ended' | 'expired' | 'cancelled';
  monthlyPrice: number;
  depositAmount: number;
  holdExpiresAt: string | null;
};

export type MyBookings =
  | { state: 'ok'; bookings: Booking[] }
  // one member each, so that ruling them out narrows the type to 'ok'
  | { state: 'signed-out' }
  | { state: 'not-tenant' }
  | { state: 'unavailable' };

/** the signed-in tenant's bookings. reads only: it forwards the browser's cookie */
export async function getMyBookings(): Promise<MyBookings> {
  const cookieStore = await cookies();

  try {
    const response = await fetch(`${apiUrl}/bookings`, {
      headers: { cookie: cookieStore.toString() },
      cache: 'no-store',
    });
    // the API decides who this is, so the answers it gives are the states here
    if (response.status === 401) return { state: 'signed-out' };
    if (response.status === 403) return { state: 'not-tenant' };
    if (!response.ok) throw new Error(`GET /bookings: ${response.status}`);
    return { state: 'ok', bookings: (await response.json()) as Booking[] };
  } catch (error) {
    console.error(error);
    return { state: 'unavailable' };
  }
}
