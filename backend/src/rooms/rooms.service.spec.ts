import type { RoomDto } from './room.dto.js';
import type { RoomsRepository } from './rooms.repository.js';
import { RoomsService } from './rooms.service.js';

const PROPERTY_ID = '00000000-0000-4000-8000-0000000000a1';
const ROOMS: RoomDto[] = [
  {
    id: '00000000-0000-4000-8000-0000000000b1',
    number: 'A1',
    monthlyPrice: 1_500_000,
    available: true,
  },
];

function setup() {
  const repository = {
    findActive: vi.fn().mockResolvedValue(ROOMS),
    findAvailableFrom: vi.fn().mockResolvedValue(ROOMS),
  };
  const service = new RoomsService(repository as unknown as RoomsRepository);
  return { repository, service };
}

describe('RoomsService', () => {
  it('lists the active rooms when no move-in date is given', async () => {
    const { repository, service } = setup();

    await expect(service.listActive(PROPERTY_ID)).resolves.toBe(ROOMS);
    expect(repository.findActive).toHaveBeenCalledWith(PROPERTY_ID);
    expect(repository.findAvailableFrom).not.toHaveBeenCalled();
  });

  it('lists only the rooms free from the move-in date when one is given', async () => {
    const { repository, service } = setup();

    await expect(service.listActive(PROPERTY_ID, '2026-12-20')).resolves.toBe(
      ROOMS,
    );
    expect(repository.findAvailableFrom).toHaveBeenCalledWith(
      PROPERTY_ID,
      '2026-12-20',
    );
    expect(repository.findActive).not.toHaveBeenCalled();
  });
});
