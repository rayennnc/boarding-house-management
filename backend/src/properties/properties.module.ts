import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { RoomsModule } from '../rooms/rooms.module.js';
import { PropertiesController } from './properties.controller.js';
import { PropertiesRepository } from './properties.repository.js';
import { PropertiesService } from './properties.service.js';

@Module({
    imports: [DatabaseModule, RoomsModule],
    controllers: [PropertiesController],
    providers: [PropertiesRepository, PropertiesService],
})
export class PropertiesModule {}
