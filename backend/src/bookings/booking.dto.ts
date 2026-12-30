/** a booking as the API returns it to its tenant. prices are whole rupiah */
export interface BookingDto {
  id: string;
  roomId: string;
  roomNumber: string;
  /** YYYY-MM-DD */
  moveIn: string;
  status: 'pending' | 'confirmed' | 'active' | 'ended' | 'cancelled';
  monthlyPrice: number;
  depositAmount: number;
  /** deadline of the hold, null once the booking is confirmed */
  holdExpiresAt: Date | null;
}
