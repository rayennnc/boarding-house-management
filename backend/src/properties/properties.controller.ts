import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ParseIsoDatePipe } from '../common/parse-iso-date.pipe.js';
import type { RoomDto } from '../rooms/room.dto.js';
import { PropertiesService } from './properties.service.js';
import type { PropertyDto } from './property.dto.js';

// browsing needs no sign-in (PRD US1). routes are denied by default elsewhere.
@Public()
@Controller('properties')
export class PropertiesController {
  constructor(private readonly properties: PropertiesService) {}

  @Get()
  list(): Promise<PropertyDto[]> {
    return this.properties.list();
  }

  @Get(':propertyId/rooms')
  listRooms(
    @Param('propertyId', ParseUUIDPipe) propertyId: string,
    @Query('moveIn', new ParseIsoDatePipe({ optional: true })) moveIn?: string,
  ): Promise<RoomDto[]> {
    return this.properties.listRooms(propertyId, moveIn);
  }
}
