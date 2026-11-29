export interface MapProviderConfig {
  id: 'openfreemap';
  styleUrl: string;
  attribution: string;
  defaultCenter: [number, number]; // [lng, lat]
  defaultZoom: number;
}

/**
 * Central Map Provider Adapter.
 * Uses OpenFreeMap public instance + OpenStreetMap data (zero API key, zero cost).
 * Can be swapped in one place without touching UI components.
 */
export const ACTIVE_MAP_PROVIDER: MapProviderConfig = {
  id: 'openfreemap',
  styleUrl: 'https://tiles.openfreemap.org/styles/liberty',
  attribution: '© OpenFreeMap © OpenStreetMap contributors',
  defaultCenter: [46.6753, 24.7136], // Riyadh, Saudi Arabia
  defaultZoom: 5,
};
