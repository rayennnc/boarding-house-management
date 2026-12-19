/** a room as the public API returns it. prices are whole rupiah */
export interface RoomDto {
    id: string;
    number: string;
    monthlyPrice: number;
}
