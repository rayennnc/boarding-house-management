/** a property as the public API returns it. owner and other internal columns stay out */
export interface PropertyDto {
  id: string;
  name: string;
  address: string;
  /** IANA time zone name, so a client can show times on the property's clock */
  timezone: string;
  /** the first and last move-in date a booking accepts today: YYYY-MM-DD, property-local */
  moveInFrom: string;
  moveInUntil: string;
}
