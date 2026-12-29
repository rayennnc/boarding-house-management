import { apiUrl } from './api-url';

// mirrors backend/src/properties/property.dto.ts and backend/src/rooms/room.dto.ts
export type Property = { id: string; name: string; address: string };
export type Room = { id: string; number: string; monthlyPrice: number };

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`GET ${path}: ${response.status}`);
  return (await response.json()) as T;
}

/** the property of the home page (the UI shows one, PRD section 8) and its active rooms */
export async function getPropertyWithRooms(moveIn?: string) {
  const [property] = await getJson<Property[]>('/properties');
  if (!property) return null;

  const query = moveIn ? `?moveIn=${moveIn}` : '';
  const rooms = await getJson<Room[]>(
    `/properties/${property.id}/rooms${query}`,
  );
  return { property, rooms };
}
