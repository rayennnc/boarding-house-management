import type { INestApplication } from '@nestjs/common';

/** setup shared by main.ts and the end-to-end tests */
export function configureApp(app: INestApplication): void {
  // refuses cross-origins POST, PUT, PATCH and DELETE with a 403 on every route, public ones included. a web app on another origin must be listed in trustedOrigins
  app.enableCsrfProtection();
}
