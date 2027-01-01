import { apiUrl } from './api-url';

// mirrors backend/src/properties/property.dto.ts and backend/src/rooms/room.dto.ts
export type Property = {
  id: string;
  name: string;
  address: string;
  timezone: string;
  moveInFrom: string;
  moveInUntil: string;
};
export type Room = {
  id: string;
  number: string;
  monthlyPrice: number;
  available: boolean;
};

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`GET ${path}: ${response.status}`);
  return (await response.json()) as T;
}

/** the property the UI shows (one for now, PRD section 8), if there is one */
export async function getProperty(): Promise<Property | undefined> {
  const [property] = await getJson<Property[]>('/properties');
  return property;
}

/** that property and its active rooms, or null when no property is listed */
export async function getPropertyWithRooms() {
  const property = await getProperty();
  if (!property) return null;

  const rooms = await getJson<Room[]>(`/properties/${property.id}/rooms`);
  return { property, rooms };
}
