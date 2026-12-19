import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { PropertiesModule } from './properties/properties.module.js';

@Module({
  imports: [DatabaseModule, HealthModule, PropertiesModule],
})
export class AppModule {}
