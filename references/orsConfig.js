/**
 * OpenRouteService (ORS) Configuration
 * Used for production-grade routing with traffic, turn restrictions, etc.
 * 
 * Get free API key: https://openrouteservice.org/dev/#/signup
 */

// Your ORS API key - replace with actual key from https://openrouteservice.org
// Use import.meta.env for Vite (not process.env)
export const ORS_API_KEY = import.meta.env.VITE_ORS_API_KEY || 'YOUR_ORS_API_KEY_HERE';

// ORS Base URL (no changes needed)
export const ORS_BASE_URL = 'https://api.openrouteservice.org/v2';

// ORS Routing profiles (vehicles)
export const ORS_PROFILES = {
  DRIVING: 'driving-car',        // Standard car routing
  TRUCK: 'driving-hgv',          // Heavy goods vehicle
  BIKE: 'cycling-regular',       // Bicycle
  FOOT: 'foot-walking',          // Walking
};

// ORS Optimization endpoint
export const ORS_OPTIMIZE_ENDPOINT = '/optimization/jobs';

// Default timeout for ORS requests (ms)
export const ORS_TIMEOUT = 30000; // 30 seconds

// Enable/disable ORS (switch to OSRM if false)
// ⚠️ ORS has CORS restrictions - disabled for browser use
// Set to true only if using a backend proxy
export const USE_ORS = false;

export default {
  ORS_API_KEY,
  ORS_BASE_URL,
  ORS_PROFILES,
  ORS_OPTIMIZE_ENDPOINT,
  ORS_TIMEOUT,
  USE_ORS,
};
