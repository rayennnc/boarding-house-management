import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { RoomsRepository } from './rooms.repository.js';
import { RoomsService } from './rooms.service.js';

@Module({
    imports: [DatabaseModule],
    providers: [RoomsRepository, RoomsService],
    exports: [RoomsService],
})
export class RoomsModule {}
