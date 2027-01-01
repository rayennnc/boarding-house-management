/** a room as the public API returns it. prices are whole rupiah */
export interface RoomDto {
  id: string;
  number: string;
  monthlyPrice: number;
  /** false while a pending, confirmed or active booking holds the room */
  available: boolean;
}
