import { z } from 'zod';

// unknown properties are refused: the tenant comes from the session, never from the body
export const bookingSchema = z.strictObject({
  roomId: z.uuid(),
  moveIn: z.iso.date(),
});

export type NewBooking = z.infer<typeof bookingSchema>;
