import { Injectable, NotFoundException } from '@nestjs/common';
import type { RoomDto } from '../rooms/room.dto.js';
import { RoomsService } from '../rooms/rooms.service.js';
import { PropertiesRepository } from './properties.repository.js';
import type { PropertyDto } from './property.dto.js';

@Injectable()
export class PropertiesService {
  constructor(
    private readonly properties: PropertiesRepository,
    private readonly rooms: RoomsService,
  ) {}

  list(): Promise<PropertyDto[]> {
    return this.properties.findAll();
  }

  /**
   * Active rooms of a property, optionally only those free from a move-in date.
   * A property that does not exist is a 404, not an empty list, so a client can tell
   * "no such property" from "no rooms".
   */
  async listRooms(propertyId: string, moveIn?: string): Promise<RoomDto[]> {
    if (!(await this.properties.exists(propertyId))) {
      throw new NotFoundException('Property not found');
    }
    return this.rooms.listActive(propertyId, moveIn);
  }
}
