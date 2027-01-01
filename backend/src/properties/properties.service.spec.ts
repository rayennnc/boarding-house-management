import { NotFoundException } from '@nestjs/common';
import type { RoomDto } from '../rooms/room.dto.js';
import type { RoomsService } from '../rooms/rooms.service.js';
import type { PropertiesRepository } from './properties.repository.js';
import { PropertiesService } from './properties.service.js';
import type { PropertyDto } from './property.dto.js';

const PROPERTY_ID = '00000000-0000-4000-8000-0000000000a1';
const PROPERTIES: PropertyDto[] = [
  {
    id: PROPERTY_ID,
    name: 'Kost Contoh',
    address: 'Jl. Contoh No. 1',
    timezone: 'Asia/Jakarta',
    moveInFrom: '2026-12-20',
    moveInUntil: '2027-01-19',
  },
];
const ROOMS: RoomDto[] = [
  {
    id: '00000000-0000-4000-8000-0000000000b1',
    number: 'A1',
    monthlyPrice: 1_500_000,
    available: true,
  },
];

function setup(propertyExists = true) {
  const properties = {
    findAll: vi.fn().mockResolvedValue(PROPERTIES),
    exists: vi.fn().mockResolvedValue(propertyExists),
  };
  const rooms = { listActive: vi.fn().mockResolvedValue(ROOMS) };
  const service = new PropertiesService(
    properties as unknown as PropertiesRepository,
    rooms as unknown as RoomsService,
  );
  return { properties, rooms, service };
}

describe('PropertiesService', () => {
  it('lists the properties', async () => {
    const { service } = setup();

    await expect(service.list()).resolves.toBe(PROPERTIES);
  });

  describe('listRooms', () => {
    it('returns the rooms of an existing property', async () => {
      const { properties, rooms, service } = setup();

      await expect(service.listRooms(PROPERTY_ID)).resolves.toBe(ROOMS);
      expect(properties.exists).toHaveBeenCalledWith(PROPERTY_ID);
      expect(rooms.listActive).toHaveBeenCalledWith(PROPERTY_ID, undefined);
    });

    it('forwards the move-in date to the rooms', async () => {
      const { rooms, service } = setup();

      await service.listRooms(PROPERTY_ID, '2026-12-20');

      expect(rooms.listActive).toHaveBeenCalledWith(PROPERTY_ID, '2026-12-20');
    });

    it('throws NotFoundException for a property that does not exist, without reading rooms', async () => {
      const { rooms, service } = setup(false);

      await expect(service.listRooms(PROPERTY_ID)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(rooms.listActive).not.toHaveBeenCalled();
    });
  });
});
