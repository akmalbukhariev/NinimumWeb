/** Delivery area for now: Shahrisabz (same box as the app checkout). */
export const inArea = (lat?: number, lon?: number) => lat != null && lon != null && lat >= 39.0 && lat <= 39.15 && lon >= 66.75 && lon <= 66.95;
export type Picked = { address: string; latitude: number; longitude: number };
