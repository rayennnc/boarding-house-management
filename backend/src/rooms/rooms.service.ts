import { Injectable } from '@nestjs/common';
import type { RoomDto } from './room.dto.js';
import { RoomsRepository } from './rooms.repository.js';

@Injectable()
export class RoomsService {
  constructor(private readonly rooms: RoomsRepository) {}

  /**
   * active rooms of a property. with a move-in date (YYYY-MM-DD), only the rooms that
   * are free from that date onward
   */
  listActive(propertyId: string, moveIn?: string): Promise<RoomDto[]> {
    return moveIn === undefined
      ? this.rooms.findActive(propertyId)
      : this.rooms.findAvailableFrom(propertyId, moveIn);
  }
}
