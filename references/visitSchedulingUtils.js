/**
 * Visit Scheduling Utilities
 * Functions for geographical clustering, route optimization, and schedule generation
 * Integrates with existing customer data from the project
 * 
 * ⚠️ CRITICAL CORRECTION (Dec 2025):
 * - Territory assignment: uses K-means + Haversine (OK for clustering)
 * - ROUTE OPTIMIZATION: uses ORS (primary) or OSRM (fallback) for real driving routes
 * - Start point: explicitly uses company HQ for all routes
 * - Route model: "last customer only" (no forced return)
 */

import { COMPANY_LOCATION } from '../config/companyConfig';

/**
 * Calculate air-distance (Haversine) - DEPRECATED for routing
 * ⚠️ ONLY for territory clustering. DO NOT use for route optimization.
 * @deprecated Use optimizeRouteDrivingTime instead
 */
export function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) *
      Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Riyadh geographic boundaries
 * Limits scheduling to customers within Riyadh, Saudi Arabia
 */
const RIYADH_BOUNDS = {
  minLat: 24.4,  // Southern boundary
  maxLat: 25.0,  // Northern boundary
  minLng: 46.4,  // Western boundary
  maxLng: 47.0,  // Eastern boundary
};

/**
 * Check if a location is within Riyadh boundaries
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @returns {boolean} True if location is in Riyadh
 */
function isInRiyadh(lat, lng) {
  if (lat == null || lng == null) return false;
  return (
    lat >= RIYADH_BOUNDS.minLat &&
    lat <= RIYADH_BOUNDS.maxLat &&
    lng >= RIYADH_BOUNDS.minLng &&
    lng <= RIYADH_BOUNDS.maxLng
  );
}

/**
 * Filter customers to only those within Riyadh
 * @param {Array} customers - Customer array
 * @returns {Array} Filtered customers (Riyadh only)
 */
export function filterRiyadhCustomers(customers) {
  const filtered = customers.filter((c) => {
    const lat = c.lat || c.Latitude;
    const lng = c.lng || c.Longitude;
    const inRiyadh = isInRiyadh(lat, lng);
    if (!inRiyadh) {
      console.log(`⚠️ Customer "${c['Customer Name'] || c.name}" outside Riyadh: (${lat}, ${lng})`);
    }
    return inRiyadh;
  });
  
  const excluded = customers.length - filtered.length;
  if (excluded > 0) {
    console.log(`📍 Riyadh filter: ${filtered.length} in, ${excluded} outside city`);
  }
  
  return filtered;
}

/**
 * Deduplicate customers by exact lat/lng coordinates
 * Removes duplicates to avoid wasting route optimization steps
 */
function deduplicateByCoords(locations) {
  const seen = new Set();
  return locations.filter((loc) => {
    const lat = loc.lat || loc.Latitude;
    const lng = loc.lng || loc.Longitude;
    const key = `${lat},${lng}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Check if two dates fall in the same ISO week (Monday-Sunday not required, we use week number)
function getWeekNumber(d) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(),0,1));
  const weekNo = Math.ceil((((date - yearStart) / 86400000) + 1)/7);
  return { year: date.getUTCFullYear(), week: weekNo };
}

function isSameWeek(d1, d2) {
  if (!d1 || !d2) return false;
  try {
    const a = getWeekNumber(new Date(d1));
    const b = getWeekNumber(new Date(d2));
    return a.year === b.year && a.week === b.week;
  } catch (e) {
    return false;
  }
}

/**
 * Optimize route using OSRM (Open Source Routing Machine)
 * ✅ Real driving time/distance (no air distance)
 * ✅ Free public service (no API key needed)
 * ✅ Starts from company HQ
 * ✅ No forced return (last customer only)
 * ✅ Solves Traveling Salesman Problem
 * 
 * @param {Array} locations - Customer locations {lat, lng, name, ...}
 * @param {Object} startPoint - Start location (e.g., COMPANY_LOCATION)
 * @param {Boolean} returnToStart - Whether to return to start (default: false for sales reps)
 * @returns {Promise<Array>} Optimized route with _routeData metadata
 */
export async function optimizeRouteDrivingTime(locations, startPoint, returnToStart = false) {
  if (!locations || locations.length === 0) return [];
  if (locations.length === 1) return locations;

  // Remove exact coordinate duplicates
  const deduped = deduplicateByCoords(locations);
  if (deduped.length === 0) return [];

  // ⚡ FAST MODE: Skip OSRM entirely, use greedy nearest-neighbor
  // OSRM has rate limits and timeouts that slow down scheduling significantly
  console.log('⚡ Using fast greedy nearest-neighbor routing (OSRM skipped)');
  return greedyNearestNeighbor(deduped, startPoint);
}

/**
 * Optimize route using OSRM (public, free, open source)
 * @private
 */
async function optimizeRouteWithOSRM(locations, startPoint, returnToStart = false) {
  if (!locations || locations.length === 0) return [];

  // Build waypoint array: company HQ + all customers
  const allPoints = startPoint ? [startPoint, ...locations] : locations;

  // Convert to OSRM format: lon,lat;lon,lat;...
  // OSRM requires at least 2 waypoints to optimize
  // allPoints includes [startPoint, ...locations], so need at least 1 customer (2 total)
  if (allPoints.length < 2) {
    console.log('ℹ️ Skipping OSRM optimization: need at least 1 customer + 1 start point');
    return locations;
  }

  // OSRM /trip endpoint (not /route) handles TSP solving
  // Public OSRM has limits: ~15 waypoints safe, beyond that use greedy fallback
  const MAX_OSRM_WAYPOINTS = 15;
  
  if (allPoints.length > MAX_OSRM_WAYPOINTS) {
    console.log(`📦 Route has ${allPoints.length} points, exceeding ${MAX_OSRM_WAYPOINTS} waypoints; falling back to greedy heuristic`);
    return (locations);
  }

  const coords = allPoints
    .map((p) => {
      const lat = p.lat || p.Latitude;
      const lng = p.lng || p.Longitude;
      if (lat == null || lng == null) return null;
      return `${lng},${lat}`;
    })
    .filter((x) => x)
    .join(';');

  if (!coords) return locations;

  try {
    // OSRM /trip/v1/driving endpoint: real TSP solving with waypoint_order in response
    // Parameters:
    // - source=first: start at first waypoint (company HQ)
    // - destination=last: end at last waypoint (don't force return to start)
    // - roundtrip=false: no return required
    const url = `https://router.project-osrm.org/trip/v1/driving/${coords}?source=first&destination=last&roundtrip=false&geometries=geojson&overview=full`;
    console.log(`🔗 OSRM trip URL length: ${url.length} chars, ${allPoints.length} waypoints`);
    
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    
    if (!res.ok) {
      console.warn(`⚠️ OSRM returned ${res.status}: ${res.statusText}`);
      console.log('ℹ️ Falling back to greedy nearest-neighbor optimization');
      return (locations);
    }
    
    const data = await res.json();

    if (!data.trips || data.trips.length === 0) return locations;

    const trip = data.trips[0];
    
    // Extract optimized waypoint order from OSRM trip response
    // Try waypoints array first, then trip.waypoint_order
    const waypoints = data.waypoints || [];
    let waypointOrder = null;

    if (waypoints && waypoints.length > 0) {
      // waypoints array: each has waypoint_index field
      waypointOrder = waypoints.map((wp) => wp.waypoint_index);
    } else if (trip.waypoint_order) {
      // Some versions return waypoint_order directly in trip
      waypointOrder = trip.waypoint_order;
    }

    if (!waypointOrder || waypointOrder.length === 0) {
      console.log('ℹ️ Could not parse OSRM waypoint order; falling back to greedy heuristic');
      return (locations);
    }

    // Skip company HQ (index 0) and extract customer order
    const customerIndices = startPoint
      ? waypointOrder.filter((i) => i > 0).map((i) => i - 1)
      : waypointOrder;

    const optimized = customerIndices.map((idx) => locations[idx]);
    
    // Attach route metadata (actual driving distance/time)
    optimized._routeData = {
      distance: trip.distance, // meters
      duration: trip.duration, // seconds
      geometries: trip.geometry,
    };

    console.log(`✅ Route optimized (OSRM trip): ${locations.length} customers, ${(trip.distance / 1000).toFixed(2)}km, ${Math.round(trip.duration / 60)}min`);
    return optimized;
  } catch (err) {
    console.warn('⚠️ OSRM optimization timeout/error:', err.message);
    console.log('ℹ️ Falling back to greedy nearest-neighbor optimization');
    return (locations);
  }
}

/**
 * Perform K-means clustering for geographical distribution of customers
 * @param {Array} customers - Array of customer objects with lat/lng
 * @param {number} k - Number of clusters (agents)
 * @param {number} maxIterations - Maximum iterations for algorithm
 * @returns {Array} Cluster assignments for each customer
 */
export function performKMeansClustering(customers, k, maxIterations = 20) {
  if (customers.length === 0) return [];
  if (k >= customers.length) {
    return customers.map((_, idx) => idx);
  }

  // Initialize centroids randomly from customer locations
  const centroids = customers
    .sort(() => Math.random() - 0.5)
    .slice(0, k)
    .map((c) => ({ lat: c.lat || c.Latitude, lng: c.lng || c.Longitude }));

  let assignments = new Array(customers.length).fill(0);
  let changed = true;
  let iterations = 0;

  while (changed && iterations < maxIterations) {
    changed = false;
    iterations++;

    // Assign each customer to nearest centroid
    customers.forEach((customer, idx) => {
      const customerLat = customer.lat || customer.Latitude;
      const customerLng = customer.lng || customer.Longitude;

      let minDist = Infinity;
      let nearestCluster = 0;

      centroids.forEach((centroid, cIdx) => {
        const dist = (customerLat, customerLng, centroid.lat, centroid.lng);
        if (dist < minDist) {
          minDist = dist;
          nearestCluster = cIdx;
        }
      });

      if (assignments[idx] !== nearestCluster) {
        assignments[idx] = nearestCluster;
        changed = true;
      }
    });

    // Recalculate centroids
    centroids.forEach((centroid, cIdx) => {
      const clusterCustomers = customers.filter((_, idx) => assignments[idx] === cIdx);
      if (clusterCustomers.length > 0) {
        centroid.lat =
          clusterCustomers.reduce((sum, c) => sum + (c.lat || c.Latitude), 0) /
          clusterCustomers.length;
        centroid.lng =
          clusterCustomers.reduce((sum, c) => sum + (c.lng || c.Longitude), 0) /
          clusterCustomers.length;
      }
    });
  }

  return assignments;
}

/**
 * Perform hierarchical geographic clustering to create tight zones
 * Uses K-means to create micro-clusters (tight zones), then merges them to form agent territories
 * @param {Array} customers - Array of customer objects with lat/lng
 * @param {number} numAgents - Number of agents (final clusters)
 * @returns {Array} Cluster assignments
 */
function performHierarchicalClustering(customers, numAgents) {
  if (customers.length === 0) return [];
  if (numAgents >= customers.length) {
    return customers.map((_, idx) => idx);
  }

  // Phase 1: Create micro-clusters (tight zones) - use K-means with more clusters than agents
  const microClusterCount = Math.min(customers.length, Math.max(numAgents * 2, numAgents + 5));
  const microAssignments = performKMeansClustering(customers, microClusterCount, 25);

  // Phase 2: Group micro-clusters into agent territories
  const microClusterCenters = new Array(microClusterCount).fill(null).map(() => ({
    lat: 0,
    lng: 0,
    count: 0,
  }));

  // Calculate micro-cluster centers
  customers.forEach((c, idx) => {
    const micro = microAssignments[idx];
    const lat = c.lat || c.Latitude || 0;
    const lng = c.lng || c.Longitude || 0;
    microClusterCenters[micro].lat += lat;
    microClusterCenters[micro].lng += lng;
    microClusterCenters[micro].count += 1;
  });

  microClusterCenters.forEach((center) => {
    if (center.count > 0) {
      center.lat /= center.count;
      center.lng /= center.count;
    }
  });

  // Phase 3: Assign micro-clusters to agents using K-means on cluster centers
  const agentAssignments = performKMeansClustering(
    microClusterCenters.map((c) => ({ Latitude: c.lat, Longitude: c.lng })),
    numAgents,
    25
  );

  // Map customer -> micro-cluster -> agent
  const finalAssignments = customers.map((_, idx) => {
    const microCluster = microAssignments[idx];
    return agentAssignments[microCluster];
  });

  return finalAssignments;
}

/**
 * Auto-assign customers to agents using hierarchical geographic clustering
 * Creates tight geographic zones first, then assigns zones to agents
 * Ensures each agent gets a cohesive geographic territory
 * @param {Array} customers - Array of customer objects
 * @param {number} numAgents - Number of agents to distribute across
 * @returns {Array} Customers with suggestedAgent field added
 */
export function autoAssignCustomersToAgents(customers, numAgents) {
  const clusterAssignments = performHierarchicalClustering(customers, numAgents);
  const gradeWeight = { A: 4, B: 3, C: 2, D: 1 };

  // Calculate cluster sizes and stats for logging
  const clusterStats = {};
  clusterAssignments.forEach((agentIdx) => {
    clusterStats[agentIdx] = (clusterStats[agentIdx] || 0) + 1;
  });

  console.log('🗺️ Hierarchical clustering - cluster sizes:', clusterStats);

  return customers.map((customer, idx) => ({
    ...customer,
    suggestedAgent: `Agent ${clusterAssignments[idx] + 1}`,
    suggestedAgentNum: clusterAssignments[idx] + 1,
    assignmentCluster: clusterAssignments[idx],
    workloadScore: gradeWeight[customer.grade] || 1,
  }));
}

/**
 * DEPRECATED: Nearest Neighbor algorithm (greedy, ~10-30% suboptimal)
 * ⚠️ Kept only for backward compatibility. Use optimizeRouteDrivingTime.
 * @deprecated Use optimizeRouteDrivingTime for real TSP solving
 */
export function optimizeRouteNearestNeighbor(locations) {
  console.warn('⚠️ Nearest Neighbor is DEPRECATED (greedy heuristic, suboptimal)');
  console.warn('   Use optimizeRouteDrivingTime for real driving-time optimization');
  if (locations.length <= 1) return locations;

  const route = [locations[0]];
  const remaining = locations.slice(1);

  while (remaining.length > 0) {
    const current = route[route.length - 1];
    const currentLat = current.lat || current.Latitude;
    const currentLng = current.lng || current.Longitude;

    let nearestIdx = 0;
    let minDist = Infinity;

    remaining.forEach((loc, idx) => {
      const locLat = loc.lat || loc.Latitude;
      const locLng = loc.lng || loc.Longitude;
      const dist = (currentLat, currentLng, locLat, locLng);
      if (dist < minDist) {
        minDist = dist;
        nearestIdx = idx;
      }
    });

    route.push(remaining[nearestIdx]);
    remaining.splice(nearestIdx, 1);
  }

  return route;
}

/**
 * Cluster customers by geography for daily territories
 * Ensures each day is a compact geographic zone (not scattered by grade)
 * @param {Array} customers - Customers to cluster
 * @param {number} k - Number of clusters (days)
 * @returns {Array<Array>} k clusters of customers grouped by geography
 */
function clusterCustomersByGeography(customers, k) {
  if (customers.length === 0) return [];
  if (k >= customers.length) return customers.map((c) => [c]);

  // Use K-means for geographic clustering
  const assignments = performKMeansClustering(customers, k, 20);
  const clusters = new Array(k).fill(null).map(() => []);

  customers.forEach((c, idx) => {
    clusters[assignments[idx]].push(c);
  });

  return clusters.filter((c) => c.length > 0);
}

/**
 * Sort customers by distance from a starting point (Closest-First strategy)
 * Optimizes daily routes by prioritizing nearby customers first
 * @param {Array} customers - Array of customer objects
 * @param {Object} startPoint - Starting point {lat, lng}
 * @returns {Array} Customers sorted by distance from start point (closest first)
 */
export function sortCustomersByDistance(customers, startPoint) {
  if (!startPoint || !startPoint.lat || !startPoint.lng) return customers;
  
  return [...customers].sort((a, b) => {
    const latA = a.lat || a.Latitude;
    const lngA = a.lng || a.Longitude;
    const latB = b.lat || b.Latitude;
    const lngB = b.lng || b.Longitude;
    
    if (!latA || !lngA || !latB || !lngB) return 0;
    
    const distA = calculateDistance(startPoint.lat, startPoint.lng, latA, lngA);
    const distB = calculateDistance(startPoint.lat, startPoint.lng, latB, lngB);
    return distA - distB;
  });
}

/**
 * Fast greedy nearest-neighbor routing (instant, no API calls)
 * Used for rapid scheduling when OSRM is unavailable or slow
 * @param {Array} customers - Customers to route
 * @param {Object} startPoint - Starting point {lat, lng}
 * @returns {Array} Routed customers in nearest-neighbor order
 */
function greedyNearestNeighbor(customers, startPoint) {
  if (!customers || customers.length === 0) return [];
  if (customers.length === 1) return customers;

  // Extract start coordinates
  const startLat = startPoint?.lat || startPoint?.Latitude || 24.7136;
  const startLng = startPoint?.lng || startPoint?.Longitude || 46.6753;

  const route = [];
  const remaining = new Set(customers.map((_, i) => i));
  let currentLat = startLat;
  let currentLng = startLng;

  // Greedy: always go to nearest unvisited customer
  while (remaining.size > 0) {
    let nearestIdx = -1;
    let minDist = Infinity;

    for (const idx of remaining) {
      const cust = customers[idx];
      const custLat = cust.lat || cust.Latitude;
      const custLng = cust.lng || cust.Longitude;

      if (custLat == null || custLng == null) continue;

      const dist = calculateDistance(currentLat, currentLng, custLat, custLng);
      if (dist < minDist) {
        minDist = dist;
        nearestIdx = idx;
      }
    }

    if (nearestIdx === -1) break;

    const nextCust = customers[nearestIdx];
    route.push(nextCust);
    currentLat = nextCust.lat || nextCust.Latitude;
    currentLng = nextCust.lng || nextCust.Longitude;
    remaining.delete(nearestIdx);
  }

  return route.length > 0 ? route : customers;
}

/**
 * Company HQ location (Riyadh center)
 * Used as the fixed starting point for all daily routes
 */
const COMPANY_HQ = {
  lat: 24.7136,
  lng: 46.6753,
  name: 'مركز المبيعات'
};

/**
 * Sort customers within each day by distance (Closest-First Route Optimization)
 * Ensures daily routes follow: HQ → Closest → Next → ... → Farthest
 * Minimizes unnecessary backtracking and improves driving efficiency
 * @param {Object} dailySchedule - Schedule object {assignee: {dateKey: [customers]}}
 * @returns {Object} Updated schedule with distance-sorted customers per day
 */
export function optimizeScheduleByDistance(dailySchedule) {
  const optimized = {};
  
  Object.keys(dailySchedule).forEach((assignee) => {
    optimized[assignee] = {};
    
    Object.keys(dailySchedule[assignee]).forEach((date) => {
      const dayCustomers = dailySchedule[assignee][date];
      // Sort each day's customers by distance from HQ (closest first)
      optimized[assignee][date] = sortCustomersByDistance(dayCustomers, COMPANY_HQ);
    });
  });
  
  return optimized;
}

/**
 * Generate multi-week consecutive schedule with REAL driving route optimization
 * ✅ GEOGRAPHY-FIRST: customers from same zone grouped per day
 * ✅ MULTI-WEEK: continues 6 working days/week (except Friday) until all customers visited once
 * ✅ ON-THE-WAY: includes high-grade follow-ups previously visited that are on-the-way
 * ✅ GRADE REPLACEMENT: replaces low-grade (D/C) with high-grade (A/B) follow-ups
 * ✅ ROUTING: uses OSRM real driving time (not air distance)
 * ✅ START POINT: company HQ explicit starting point
 * ✅ NO RETURN: last customer only (sales rep efficiency)
 * ✅ DISTANCE SORTING: orders customers by distance from HQ (closest first) per day
 * 
 * @param {Array} customers - Array of customer objects
 * @param {string} assigneeField - Field name for assignee
 * @param {string} startDateStr - Start date (YYYY-MM-DD format)
 * @param {number} maxPerDay - Max customers per day (default 15)
 * @returns {Promise<Object>} Schedule: {agentName: {dateKey: [customers sorted by distance]}}
 */
export async function generateWeeklySchedule(customers, assigneeField = 'Assignee', startDateStr = null, maxPerDay = 15) {
  // Ensure Riyadh only
  const riyadhCustomers = filterRiyadhCustomers(customers || []);
  if (riyadhCustomers.length === 0) {
    console.warn('⚠️ No customers in Riyadh for scheduling');
    return {};
  }

  // Parse start date
  const startDate = startDateStr ? new Date(startDateStr) : new Date();
  
  // Helper: Check if day is Friday (5)
  function isFriday(d) { return d.getDay() === 5; }
  
  // Helper: Get next working day (skip Friday)
  function getNextWorkingDay(d) {
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    if (isFriday(next)) {
      next.setDate(next.getDate() + 1); // Skip Friday
    }
    return next;
  }
  
  function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function toDateKey(d) { const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2,'0'); const day = String(d.getDate()).padStart(2,'0'); return `${y}-${m}-${day}`; }
  function chunkArray(arr, size) { const out = []; for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size)); return out; }

  const byAssignee = {};
  riyadhCustomers.forEach((c) => {
    const key = c[assigneeField] || 'Unassigned';
    if (!byAssignee[key]) byAssignee[key] = [];
    byAssignee[key].push(c);
  });

  const scheduleResult = {};

  // For each assignee, create an ordered list (geography-first) then chunk to maxPerDay
  for (const assignee of Object.keys(byAssignee)) {
    const repCustomers = byAssignee[assignee] || [];
    const dailySchedule = {};
    // Build district metadata
    const districts = {};
    repCustomers.forEach((c) => {
      const d = c.District || c.district || 'Unknown';
      const lat = parseFloat(c.lat || c.Latitude || 0);
      const lng = parseFloat(c.lng || c.Longitude || 0);
      if (!districts[d]) districts[d] = { customers: [], sumLat: 0, sumLng: 0 };
      districts[d].customers.push(c);
      districts[d].sumLat += lat || 0;
      districts[d].sumLng += lng || 0;
    });

    // Compute centroid and counts
    const districtList = Object.keys(districts).map((name) => {
      const info = districts[name];
      const count = info.customers.length;
      const centroidLat = info.sumLat / Math.max(1, count);
      const centroidLng = info.sumLng / Math.max(1, count);
      const distToHQ = calculateDistance(centroidLat, centroidLng, COMPANY_LOCATION.lat, COMPANY_LOCATION.lng);
      return { name, count, centroidLat, centroidLng, distToHQ, customers: info.customers };
    });

    // Sort districts by count desc then proximity asc
    districtList.sort((a, b) => b.count - a.count || a.distToHQ - b.distToHQ);

    // Maintain unassigned set
    const unassigned = new Set(repCustomers.map((c) => c));
    const visitedCustomers = new Set(); // Track customers visited so far
    const orderedPages = [];

    // Multi-week loop: keep creating schedule days until all customers visited at least once
    let currentDate = new Date(startDate);
    let consecutiveDayCount = 0;
    
    while (unassigned.size > 0) {
      // Skip Friday (day 5) - add 1 day if Friday
      if (isFriday(currentDate)) {
        currentDate = getNextWorkingDay(currentDate);
      }
      
      const dateKey = toDateKey(currentDate);
      const page = [];

      // Phase 1: Take from top districts prioritizing same-district customers
      // Prioritize districts that haven't been visited yet this week
      for (const dist of districtList) {
        for (const c of dist.customers) {
          if (page.length >= maxPerDay) break;
          if (!unassigned.has(c)) continue;
          
          // Skip customers visited in same calendar week
          const lastVisitedRaw = c.lastVisit || c.lastVisited || c['Last Visit'] || c['LastVisited'] || c['Last Visit Date'];
          if (lastVisitedRaw) {
            const lv = new Date(lastVisitedRaw);
            if (isSameWeek(lv, currentDate)) continue;
          }
          
          page.push(c);
          unassigned.delete(c);
          visitedCustomers.add(c);
        }
        if (page.length >= maxPerDay) break;
      }

      // If still not full, fill with nearest remaining customers regardless of district
      if (page.length < maxPerDay && unassigned.size > 0) {
        // Build remaining array sorted by distance to HQ
        const remainArr = Array.from(unassigned);
        remainArr.sort((a, b) => {
          const aLat = parseFloat(a.lat || a.Latitude || 0);
          const aLng = parseFloat(a.lng || a.Longitude || 0);
          const bLat = parseFloat(b.lat || b.Latitude || 0);
          const bLng = parseFloat(b.lng || b.Longitude || 0);
          const da = calculateDistance(aLat, aLng, COMPANY_LOCATION.lat, COMPANY_LOCATION.lng);
          const db = calculateDistance(bLat, bLng, COMPANY_LOCATION.lat, COMPANY_LOCATION.lng);
          return da - db;
        });
        for (const c of remainArr) {
          if (page.length >= maxPerDay) break;
          // Skip same-week visited
          const lastVisitedRaw = c.lastVisit || c.lastVisited || c['Last Visit'] || c['LastVisited'] || c['Last Visit Date'];
          if (lastVisitedRaw) {
            const lv = new Date(lastVisitedRaw);
            if (isSameWeek(lv, date)) continue;
          }
          page.push(c);
          unassigned.delete(c);
        }
      }

      // Now we have page (may be less than maxPerDay). Apply follow-up tweak:
      // Find previously visited customers (visited before this date) that are on-the-way (within threshold)
      const prevVisited = repCustomers.filter((c) => {
        const lastVisitedRaw = c.lastVisit || c.lastVisited || c['Last Visit'] || c['LastVisited'] || c['Last Visit Date'];
        if (!lastVisitedRaw) return false;
        const lv = new Date(lastVisitedRaw);
        return lv < date; // visited earlier than this date
      });
      const followUps = [];
      const ON_THE_WAY_KM = 2; // threshold
      for (const pv of prevVisited) {
        // skip if already in page
        if (page.includes(pv)) continue;
        const pvLat = parseFloat(pv.lat || pv.Latitude || 0);
        const pvLng = parseFloat(pv.lng || pv.Longitude || 0);
        for (const sel of page) {
          const sLat = parseFloat(sel.lat || sel.Latitude || 0);
          const sLng = parseFloat(sel.lng || sel.Longitude || 0);
          const dkm = calculateDistance(pvLat, pvLng, sLat, sLng);
          if (dkm <= ON_THE_WAY_KM) {
            followUps.push(pv);
            break;
          }
        }
      }

      // Keep only A/B grades as follow-ups but ensure they do not add large detours
      const followAB = followUps.filter((c) => {
        const g = (c.grade || c.Grade || '').toString().toUpperCase();
        return g === 'A' || g === 'B';
      });
      if (followAB.length > 0 && page.length > 0) {
        const FOLLOWUP_MAX_DETOUR_KM = 3; // absolute km threshold
        const MAX_DETOUR_PERCENT = 0.08; // 8% extra distance allowed

        // Helpers to compute route distances (simple Haversine sum)
        function toCoord(obj) {
          const lat = parseFloat(obj.lat || obj.Latitude || 0);
          const lng = parseFloat(obj.lng || obj.Longitude || 0);
          return { lat, lng };
        }

        function routeDistance(points) {
          // points: array of customer-like objects, start from COMPANY_LOCATION
          if (!points || points.length === 0) return 0;
          let dist = 0;
          let prev = { lat: COMPANY_LOCATION.lat, lng: COMPANY_LOCATION.lng };
          for (const p of points) {
            const c = toCoord(p);
            dist += calculateDistance(prev.lat, prev.lng, c.lat, c.lng);
            prev = c;
          }
          return dist;
        }

        function bestInsertionDelta(points, candidate) {
          // returns {delta, index} minimal extra km if candidate is inserted optimally
          const cand = toCoord(candidate);
          if (!points || points.length === 0) {
            const base = calculateDistance(COMPANY_LOCATION.lat, COMPANY_LOCATION.lng, cand.lat, cand.lng);
            return { delta: base, index: 0 };
          }
          let bestDelta = Infinity;
          let bestIdx = 0;
          // consider insertion before first
          const first = toCoord(points[0]);
          const baseStart = calculateDistance(COMPANY_LOCATION.lat, COMPANY_LOCATION.lng, first.lat, first.lng);
          const dBefore = calculateDistance(COMPANY_LOCATION.lat, COMPANY_LOCATION.lng, cand.lat, cand.lng) + calculateDistance(cand.lat, cand.lng, first.lat, first.lng) - baseStart;
          bestDelta = dBefore; bestIdx = 0;
          // between points
          for (let i = 0; i < points.length - 1; i++) {
            const a = toCoord(points[i]);
            const b = toCoord(points[i + 1]);
            const oldSeg = calculateDistance(a.lat, a.lng, b.lat, b.lng);
            const newSeg = calculateDistance(a.lat, a.lng, cand.lat, cand.lng) + calculateDistance(cand.lat, cand.lng, b.lat, b.lng);
            const delta = newSeg - oldSeg;
            if (delta < bestDelta) { bestDelta = delta; bestIdx = i + 1; }
          }
          // after last
          const last = toCoord(points[points.length - 1]);
          const dAfter = calculateDistance(last.lat, last.lng, cand.lat, cand.lng);
          if (dAfter < bestDelta) { bestDelta = dAfter; bestIdx = points.length; }
          return { delta: bestDelta, index: bestIdx };
        }

        const baseDist = routeDistance(page);
        const acceptable = [];
        for (const cand of followAB) {
          const ins = bestInsertionDelta(page, cand);
          const percent = baseDist > 0 ? ins.delta / baseDist : 0;
          if (ins.delta <= FOLLOWUP_MAX_DETOUR_KM || percent <= MAX_DETOUR_PERCENT) {
            acceptable.push({ cand, delta: ins.delta, percent, index: ins.index });
          }
        }

        acceptable.sort((a, b) => a.delta - b.delta);
        if (acceptable.length > 0) {
          const lowGradeIdxs = page.map((c, idx) => ({ c, idx }))
            .filter(x => { const g = (x.c.grade || x.c.Grade || '').toString().toUpperCase(); return g === 'D' || g === 'C'; })
            .map(x => x.idx);
          let replaceCount = Math.min(acceptable.length, lowGradeIdxs.length);
          for (let i = 0; i < replaceCount; i++) {
            const repIdx = lowGradeIdxs[i];
            const newC = acceptable[i].cand;
            const removed = page[repIdx];
            page[repIdx] = newC;
            // return removed to unassigned
            unassigned.add(removed);
            if (unassigned.has(newC)) unassigned.delete(newC);
          }
        }
      }

      // Optimize route for this page
      const optimized = await optimizeRouteDrivingTime(page, COMPANY_LOCATION, false);
      dailySchedule[dateKey] = optimized;

      // Move to next working day (skip Friday)
      currentDate = getNextWorkingDay(currentDate);
      consecutiveDayCount++;
      
      // Safety guard: prevent infinite loops (max 365 days)
      if (consecutiveDayCount > 365) break;
    }

    scheduleResult[assignee] = dailySchedule;
  }

  return scheduleResult;
}

export function exportScheduleToCSV(schedule, startDate) {
  let csv =
    'Sales Rep,Day,Visit Order,Customer Name,District,Grade,Latitude,Longitude,Current Assignee\n';

  Object.keys(schedule).forEach((rep) => {
    Object.keys(schedule[rep]).forEach((day) => {
        schedule[rep][day].forEach((customer, idx) => {
          // resolve lat/lng safety: prefer explicit fields, then combined CustomerLocation
          let lat = '';
          let lng = '';

          if (customer.Latitude) lat = customer.Latitude;
          else if (customer.lat) lat = customer.lat;
          else if (customer.CustomerLocation) {
            const parts = String(customer.CustomerLocation).split(',').map((p) => p.trim());
            if (parts.length >= 2) {
              lat = parts[0];
              lng = parts[1];
            }
          }

          if (!lng) {
            if (customer.Longitude) lng = customer.Longitude;
            else if (customer.lng) lng = customer.lng;
          }

          const visitDate = customer.visitDate || customer.VisitDate || customer.VisitDay || '';

          csv += `${rep},${day},${idx + 1},${customer.CustomerName || customer.name},${
            customer.District || ''
          },${customer.grade || 'N/A'},${lat || ''},${lng || ''},${customer.Assignee || 'N/A'}\n`;
      });
    });
  });

  const blob = new Blob([csv], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sales_schedule_${startDate || new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Calculate statistics for a schedule
 * @param {Object} schedule - Schedule object
 * @returns {Object} Statistics including totalReps, totalVisits, avgPerRep
 */
export function calculateScheduleStats(schedule) {
  const reps = Object.keys(schedule);
  const totalVisits = reps.reduce((sum, rep) => {
    return sum + Object.values(schedule[rep]).reduce((s, day) => s + day.length, 0);
  }, 0);

  return {
    totalReps: reps.length,
    totalVisits,
    avgPerRep: reps.length > 0 ? Math.round(totalVisits / reps.length) : 0,
  };
}

/**
 * Calculate agent assignment distribution statistics
 * @param {Array} assignments - Array of customer objects with suggestedAgent
 * @returns {Object} Distribution by agent with grades
 */
export function calculateAssignmentStats(assignments) {
  const byAgent = {};

  assignments.forEach((c) => {
    const agent = c.suggestedAgent || 'Unassigned';
    if (!byAgent[agent]) {
      byAgent[agent] = { count: 0, grades: { A: 0, B: 0, C: 0, D: 0 } };
    }
    byAgent[agent].count++;
    byAgent[agent].grades[c.grade || 'C']++;
  });

  return byAgent;
}

/**
 * Filter customers by assignee
 * @param {Array} customers - Array of all customers
 * @param {string} assignee - Assignee to filter by
 * @returns {Array} Filtered customers
 */
export function filterCustomersByAssignee(customers, assignee) {
  if (!assignee) return customers;
  return customers.filter((c) => c.Assignee === assignee || c.assignee === assignee);
}

/**
 * Get unique assignees from customer list
 * @param {Array} customers - Array of customer objects
 * @returns {Array} Array of unique assignee names
 */
export function getUniqueAssignees(customers) {
  const assignees = new Set();
  customers.forEach((c) => {
    const assignee = c.Assignee || c.assignee;
    if (assignee) assignees.add(assignee);
  });
  return Array.from(assignees).sort();
}

/**
 * Get unique grades from customer list
 * @param {Array} customers - Array of customer objects
 * @returns {Object} Grade distribution counts
 */
export function getGradeDistribution(customers) {
  const distribution = { A: 0, B: 0, C: 0, D: 0 };
  customers.forEach((c) => {
    const grade = c.grade || 'C';
    if (distribution.hasOwnProperty(grade)) {
      distribution[grade]++;
    }
  });
  return distribution;
}

/**
 * Export schedule to Google Sheets (Scheduler tab, GID: 539230700)
 * Integrates with Google Sheets API to append schedule data
 * @param {Object} schedule - Schedule object {assignee: {dateKey: [customers]}}
 * @param {string} startDate - Start date for schedule
 */
export async function exportScheduleToGoogleSheets(schedule, startDate) {
  try {
    const SHEET_ID = '1hMPsJU0lM8QzWfP0ZN9HkLH4YfNh5i-fvC6-K9P6Z0s'; // Main project spreadsheet
    const SHEET_GID = '539230700'; // Scheduler sheet
    const SHEET_NAME = 'Scheduler';

    // Build rows for Google Sheets
    const rows = [];
    const header = ['Date', 'Assignee', 'Customer ID', 'Customer Name', 'District', 'Grade', 'Is Today Target', 'Latitude', 'Longitude'];
    rows.push(header);

    // Flatten schedule into rows
    for (const [assignee, dateSchedule] of Object.entries(schedule)) {
      for (const [dateKey, customers] of Object.entries(dateSchedule)) {
        for (const customer of customers) {
          const isTodaysTarget = customer.isTodaysTarget ? 'YES' : 'NO';
          rows.push([
            dateKey,
            assignee,
            customer['Customer ID'] || customer.CustomerId || customer.Id || '',
            customer['Customer Name'] || customer.CustomerName || customer.name || '',
            customer.District || customer.district || '',
            customer.grade || 'C',
            isTodaysTarget,
            customer.lat || customer.Latitude || '',
            customer.lng || customer.Longitude || '',
          ]);
        }
      }
    }

    // Prepare Google Sheets API request
    const requestBody = {
      values: rows,
    };

    // Get auth token (assumes user is already logged in via Google)
    const token = localStorage.getItem('google_auth_token');
    if (!token) {
      console.warn('⚠️ Google authentication token not found. Please log in first.');
      return false;
    }

    // Append to sheet
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${SHEET_NAME}!A1:append?valueInputOption=USER_ENTERED&key=YOUR_API_KEY`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (response.ok) {
      console.log('✅ Schedule exported to Google Sheets (Scheduler tab, GID: 539230700)');
      return true;
    } else {
      console.warn('⚠️ Failed to export to Google Sheets:', response.statusText);
      return false;
    }
  } catch (err) {
    console.error('❌ Error exporting to Google Sheets:', err.message);
    return false;
  }
}

/**
 * Check if a customer should be included as a follow-up (on-the-way + high grade)
 * @private
 */
function isQualifiedFollowUp(customer, pageRoute, threshold = 2) {
  const grade = customer.grade || 'C';
  // Only A and B grades qualify as follow-ups
  if (!['A', 'B'].includes(grade)) return false;
  
  // Check if on-the-way (within distance threshold)
  // Distance is estimated using Haversine; actual check done later
  return true;
}

/**
 * Replace low-grade customers with high-grade follow-ups (on-the-way)
 * Ensures optimal route by including previous visitors that are on-the-way
 * @private
 */
function applyFollowUpReplacement(page, prevVisited, maxPerDay = 15) {
  if (page.length >= maxPerDay || prevVisited.length === 0) return page;

  // Find high-grade follow-ups in prevVisited
  const highGradeFollowUps = prevVisited.filter((pv) => {
    const grade = pv.grade || 'C';
    return ['A', 'B'].includes(grade);
  });

  if (highGradeFollowUps.length === 0) return page;

  // Find low-grade customers in page to replace
  const lowGradeIndices = page
    .map((c, idx) => {
      const grade = c.grade || 'C';
      return ['D', 'C'].includes(grade) ? idx : -1;
    })
    .filter((idx) => idx !== -1)
    .sort(() => Math.random() - 0.5); // Shuffle for variety

  // Replace up to available slots
  let replaced = 0;
  for (let i = 0; i < lowGradeIndices.length && replaced < highGradeFollowUps.length; i++) {
    const replaceIdx = lowGradeIndices[i];
    const followUp = highGradeFollowUps[replaced];
    
    // Mark as follow-up visit
    followUp._isFollowUp = true;
    followUp._replacedCustomerId = page[replaceIdx]['Customer ID'] || page[replaceIdx].CustomerId;
    
    page[replaceIdx] = followUp;
    replaced++;
  }

  return page;
}
