/**
 * Daily Assignment Recommendation System - Optimized with Nearest Neighbor Clustering
 * 
 * This module provides intelligent recommendations for daily customer assignments
 * using nearest neighbor algorithm with distance constraints, exactly like MapPage route optimization.
 */

// Riyadh KSA approximate boundaries (can be adjusted)
const RIYADH_BOUNDS = {
  minLat: 24.4,
  maxLat: 25.0,
  minLng: 46.5,
  maxLng: 47.0
};

// Zone grouping precision (in degrees, ~1km per 0.01 degree)
const DEFAULT_ZONE_PRECISION = 0.01;

// Maximum route distance per day in meters: 35 kilometers as specified
const MAX_ROUTE_DISTANCE_PER_DAY = 35000; // 35 km - from nearest to farthest customer
const MAX_CUSTOMERS_PER_DAY = 12; // Realistic maximum
const AVERAGE_VISIT_TIME_MINUTES = 45; // Average time per visit including travel
const MAX_WORKING_HOURS = 8; // Maximum working hours per day

/**
 * Check if a customer location is in Riyadh KSA
 */
function isInRiyadhKSA(location) {
  if (!location || typeof location !== 'string') return false;
  
  try {
    const [lat, lng] = location.split(',').map(Number);
    if (isNaN(lat) || isNaN(lng)) return false;
    
    return lat >= RIYADH_BOUNDS.minLat && 
           lat <= RIYADH_BOUNDS.maxLat &&
           lng >= RIYADH_BOUNDS.minLng && 
           lng <= RIYADH_BOUNDS.maxLng;
  } catch {
    return false;
  }
}

/**
 * Calculate distance between two coordinates in meters using Haversine formula
 * More accurate than equirectangular approximation, especially for distances > 10km
 */
function getDistanceMeters(coord1, coord2) {
  try {
    const [lat1, lng1] = coord1.split(',').map(Number);
    const [lat2, lng2] = coord2.split(',').map(Number);
    
    // Validate coordinates
    if (isNaN(lat1) || isNaN(lng1) || isNaN(lat2) || isNaN(lng2)) {
      return Infinity;
    }
    
    // Convert to radians
    const lat1Rad = lat1 * Math.PI / 180;
    const lat2Rad = lat2 * Math.PI / 180;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    
    // Haversine formula
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1Rad) * Math.cos(lat2Rad) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = 6371000 * c; // Earth radius in meters
    
    return distance;
  } catch {
    return Infinity;
  }
}

/**
 * Get zone key for a location (groups nearby locations)
 * @param {string} location - Location string in format "lat,lng"
 * @param {number} precision - Zone precision in degrees (default: DEFAULT_ZONE_PRECISION)
 * @returns {string|null} Zone key or null if invalid
 */
function getZoneKey(location, precision = DEFAULT_ZONE_PRECISION) {
  if (!location) return null;
  try {
    const [lat, lng] = location.split(',').map(Number);
    if (isNaN(lat) || isNaN(lng)) return null;
    
    // Round to zone precision to group nearby locations
    const zoneLat = Math.round(lat / precision) * precision;
    const zoneLng = Math.round(lng / precision) * precision;
    
    return `${zoneLat.toFixed(4)},${zoneLng.toFixed(4)}`;
  } catch {
    return null;
  }
}

/**
 * Parse date string (handles multiple formats)
 * Supports: ISO format (YYYY-MM-DD), DD/MM/YYYY, MM/DD/YYYY, and standard Date.parse formats
 * FIXED: Properly handles ISO date strings to avoid day/month confusion
 */
function parseDateString(dateStr) {
  if (!dateStr) return null;
  if (dateStr instanceof Date) {
    return isNaN(dateStr.getTime()) ? null : dateStr;
  }
  
  const str = String(dateStr).trim();
  if (!str) return null;
  
  // Try ISO format first (YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss)
  // This is the most reliable format and avoids day/month confusion
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?)?/.exec(str);
  if (isoMatch) {
    const year = parseInt(isoMatch[1], 10);
    const month = parseInt(isoMatch[2], 10) - 1; // JS months are 0-indexed
    const day = parseInt(isoMatch[3], 10);
    const hour = isoMatch[4] ? parseInt(isoMatch[4], 10) : 0;
    const minute = isoMatch[5] ? parseInt(isoMatch[5], 10) : 0;
    const second = isoMatch[6] ? parseInt(isoMatch[6], 10) : 0;
    
    if (day >= 1 && day <= 31 && month >= 0 && month <= 11 && year >= 1900) {
      const date = new Date(year, month, day, hour, minute, second);
      if (!isNaN(date.getTime())) return date;
    }
  }
  
  // Try DD/MM/YYYY format (common in Arabic regions)
  const ddmmyyyy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(str);
  if (ddmmyyyy) {
    // Try DD/MM/YYYY first (more common in Arabic regions)
    const day = parseInt(ddmmyyyy[1], 10);
    const month = parseInt(ddmmyyyy[2], 10) - 1; // JS months are 0-indexed
    const year = parseInt(ddmmyyyy[3], 10);
    if (day >= 1 && day <= 31 && month >= 0 && month <= 11 && year >= 1900) {
      const date = new Date(year, month, day);
      if (!isNaN(date.getTime())) return date;
    }
    // Try MM/DD/YYYY as fallback
    const month2 = parseInt(ddmmyyyy[1], 10) - 1;
    const day2 = parseInt(ddmmyyyy[2], 10);
    if (day2 >= 1 && day2 <= 31 && month2 >= 0 && month2 <= 11 && year >= 1900) {
      const date = new Date(year, month2, day2);
      if (!isNaN(date.getTime())) return date;
    }
  }
  
  // Fallback to standard Date.parse (but be careful with this)
  const date = new Date(str);
  // Validate the date is reasonable (not too far in past/future)
  if (!isNaN(date.getTime())) {
    const now = new Date();
    const yearDiff = Math.abs(date.getFullYear() - now.getFullYear());
    // Only accept dates within reasonable range (1900-2100)
    if (date.getFullYear() >= 1900 && date.getFullYear() <= 2100) {
      return date;
    }
  }
  
  return null;
}

/**
 * Calculate customer visit statistics
 */
function getCustomerVisitStats(customer, visits, crmActivities) {
  const customerId = customer.CustomerID;
  const customerName = customer.CustomerName || customer['Customer Name'];
  
  // Filter visits for this customer
  const customerVisits = (visits || []).filter(v => 
    (v.CustomerID && v.CustomerID === customerId) ||
    (!v.CustomerID && (v.Customer === customerName || v['Customer Name'] === customerName))
  );
  
  // Filter CRM activities (calls) for this customer
  const customerCrm = (crmActivities || []).filter(a =>
    (a.CustomerID && a.CustomerID === customerId) ||
    (!a.CustomerID && (a.Customer === customerName || a['Customer Name'] === customerName))
  );
  
  // Get all interactions sorted by date
  const allInteractions = [
    ...customerVisits.map(v => ({
      type: 'visit',
      date: parseDateString(v.timestamp || v.Timestamp || v.Date),
      raw: v
    })),
    ...customerCrm.map(a => ({
      type: 'call',
      date: parseDateString(a.timestamp || a.Timestamp || a.Date),
      raw: a
    }))
  ].filter(i => i.date !== null)
   .sort((a, b) => b.date - a.date);
  
  const visitCount = customerVisits.length;
  const callCount = customerCrm.length;
  const totalInteractions = visitCount + callCount;
  const lastInteraction = allInteractions.length > 0 ? allInteractions[0].date : null;
  
  const lastVisit = customerVisits.length > 0
    ? parseDateString(customerVisits[0].timestamp || customerVisits[0].Timestamp || customerVisits[0].Date)
    : null;
  
  const lastCall = customerCrm.length > 0
    ? parseDateString(customerCrm[0].timestamp || customerCrm[0].Timestamp || customerCrm[0].Date)
    : null;
  const now = new Date();
  let daysSinceLastInteraction = null;
  if (lastInteraction) {
    const diffMs = now - lastInteraction;
    daysSinceLastInteraction = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (daysSinceLastInteraction < 0) daysSinceLastInteraction = 0;
  }
      
  let daysSinceLastVisit = null;
  if (lastVisit) {
    const diffMs = now - lastVisit;
    daysSinceLastVisit = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (daysSinceLastVisit < 0) daysSinceLastVisit = 0;
  }
  
  let daysSinceLastCall = null;
  if (lastCall) {
    const diffMs = now - lastCall;
    daysSinceLastCall = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (daysSinceLastCall < 0) daysSinceLastCall = 0;
  }
  
  return {
    visitCount,
    callCount,
    totalInteractions,
    lastInteraction,
    lastVisit: lastVisit ? lastVisit : null,
    lastCall: lastCall ? lastCall : null,
    daysSinceLastInteraction,
    daysSinceLastVisit,
    daysSinceLastCall,
    hasRecentActivity: daysSinceLastInteraction !== null && daysSinceLastInteraction <= 30
  };
}

/**
 * Determine customer status based on interactions, class, and activity
 */
function getCustomerStatus(customer, visitStats, formsData) {
  const { totalInteractions, daysSinceLastInteraction, hasRecentActivity } = visitStats;
  const customerClass = customer.Class || customer.class || 'NA';
  
  // Check for orders
  const customerOrders = (formsData || []).filter(f => 
    (f.CustomerID && f.CustomerID === customer.CustomerID) ||
    (f.Customer && f.Customer === (customer.CustomerName || customer['Customer Name']))
  );
  const hasOrders = customerOrders.length > 0;

  // High engagement: 5+ interactions, recent activity, has orders
  if (totalInteractions >= 5 && hasRecentActivity && hasOrders) {
    return {
      status: 'high-engagement',
      priority: 5, // Lowest priority (already engaged)
      label: 'High Engagement',
      icon: '⭐'
    };
  }
  
  // Active: Recent activity, 2+ interactions
  if (hasRecentActivity && totalInteractions >= 2) {
    return {
      status: 'active',
      priority: 4,
      label: 'Active',
      icon: '✓'
    };
  }
  
  // Potential: Class A/B, some interactions but not recent
  if (['A', 'B'].includes(customerClass) && totalInteractions > 0 && !hasRecentActivity) {
    return {
      status: 'potential',
      priority: 1, // Highest priority
      label: 'Potential',
      icon: '💎'
    };
  }
  
  // New: Few or no interactions
  if (totalInteractions === 0 || (totalInteractions === 1 && daysSinceLastInteraction > 30)) {
    return {
      status: 'new',
      priority: 2,
      label: 'New',
      icon: '🆕'
    };
  }
  
  // Idle: No recent activity, last interaction >60 days ago
  if (!hasRecentActivity && totalInteractions > 0 && daysSinceLastInteraction > 60) {
    return {
      status: 'idle',
      priority: 3,
      label: 'Idle',
      icon: '⏸️'
    };
  }
  
  // Default: Regular
  return {
    status: 'regular',
    priority: 4,
    label: 'Regular',
    icon: '•'
  };
}

/**
 * Calculate total route distance by summing distances between consecutive customers
 * This gives a more realistic estimate of total travel distance
 * Returns the distance in meters
 */
function calculateRouteDistance(customers) {
  if (!customers || customers.length === 0) return 0;
  if (customers.length === 1) return 0; // Single customer, no travel needed
  
  // Filter customers with valid locations (only visits, not calls)
  const customersWithLocation = customers.filter(c => {
    if (c.recommendedType === 'call') return false; // Calls don't require travel
    const loc = c.location || c.CustomerLocation || c['Customer Location'];
    return loc && isInRiyadhKSA(loc);
  });
  
  if (customersWithLocation.length <= 1) return 0;
  
  // Calculate total distance by summing distances between consecutive customers
  let totalDistance = 0;
  for (let i = 0; i < customersWithLocation.length - 1; i++) {
    const currentLocation = customersWithLocation[i].location || 
                           customersWithLocation[i].CustomerLocation || 
                           customersWithLocation[i]['Customer Location'];
    const nextLocation = customersWithLocation[i + 1].location || 
                        customersWithLocation[i + 1].CustomerLocation || 
                        customersWithLocation[i + 1]['Customer Location'];
    
    if (currentLocation && nextLocation) {
      const distance = getDistanceMeters(currentLocation, nextLocation);
      if (distance !== Infinity) {
        totalDistance += distance;
      }
    }
  }
  
  return totalDistance;
}

/**
 * Estimate total time needed for a route (travel + visits)
 * Returns time in minutes
 */
function estimateRouteTime(customers) {
  const visitCustomers = customers.filter(c => c.recommendedType === 'visit');
  const callCustomers = customers.filter(c => c.recommendedType === 'call');
  
  // Calculate travel time (assuming average 30 km/h in city traffic)
  const totalDistanceKm = calculateRouteDistance(customers) / 1000;
  const travelTimeMinutes = (totalDistanceKm / 30) * 60; // 30 km/h average
  
  // Calculate visit time (45 min per visit on average)
  const visitTimeMinutes = visitCustomers.length * AVERAGE_VISIT_TIME_MINUTES;
  
  // Calls take less time (10 min per call on average)
  const callTimeMinutes = callCustomers.length * 10;
  
  return travelTimeMinutes + visitTimeMinutes + callTimeMinutes;
}

/**
 * Nearest Neighbor Clustering - Groups customers starting from nearest and expanding
 * Uses same approach as MapPage route optimization
 * 
 * @param {Array} customers - Array of customers with location data
 * @param {number} maxClusterDistance - Max distance between nearest and farthest customer (in meters)
 * @param {string} assignee - Assignee filter
 * @param {string} district - District preference for grouping
 * @returns {Array} Array of customer clusters
 */
function clusterCustomersByNearestNeighbor(customers, maxClusterDistance = MAX_ROUTE_DISTANCE_PER_DAY, assignee = null, district = null) {
  if (!customers || customers.length === 0) return [];

  // Filter by assignee and district if provided
  let filteredCustomers = customers.filter(c => {
    const custAssignee = c.Assignee || c['Assignee'] || c.assignee;
    if (assignee && custAssignee !== assignee) return false;
    if (district) {
      const custDistrict = c.District || c['District'];
      return custDistrict === district;
    }
    return true;
  }).filter(c => {
    const location = c.CustomerLocation || c['Customer Location'] || c.location;
    return location && typeof location === 'string' && location.includes(',');
  });

  if (filteredCustomers.length === 0) return [];
  if (filteredCustomers.length === 1) return [[filteredCustomers[0]]];

  // Sort by priority first (higher priority customers first)
  filteredCustomers.sort((a, b) => {
    const priorityA = a.status?.priority || 999;
    const priorityB = b.status?.priority || 999;
    if (priorityA !== priorityB) return priorityA - priorityB;
    // Then by days since interaction (more days = higher priority)
    const daysA = a.visitStats?.daysSinceLastInteraction ?? -1;
    const daysB = b.visitStats?.daysSinceLastInteraction ?? -1;
    return daysB - daysA;
  });

  const clusters = [];
  const remaining = [...filteredCustomers];

  while (remaining.length > 0) {
    const cluster = [];
    // Start cluster with first (highest priority) customer
    const start = remaining.shift();
    cluster.push(start);

    const startLoc = start.CustomerLocation || start['Customer Location'] || start.location;
    let clusterDistance = 0;

    // Add nearest neighbors until distance limit or max customers
    while (remaining.length > 0 && cluster.length < MAX_CUSTOMERS_PER_DAY) {
      let nearestIdx = -1;
      let minDistance = Infinity;
      let wouldExceedLimit = false;

      // Find nearest customer that doesn't exceed distance limit
      for (let i = 0; i < remaining.length; i++) {
        const custLoc = remaining[i].CustomerLocation || remaining[i]['Customer Location'] || remaining[i].location;
        try {
          const distance = getDistanceMeters(startLoc, custLoc);
          
          // Check if adding this customer would exceed the 35km limit
          const newTotalDistance = clusterDistance + distance;
          if (newTotalDistance <= maxClusterDistance && distance < minDistance) {
            minDistance = distance;
            nearestIdx = i;
            wouldExceedLimit = false;
          }
        } catch (e) {
          console.error('Distance calculation error:', e);
        }
      }

      if (nearestIdx === -1) break; // No more customers can be added without exceeding limit

      const nextCustomer = remaining[nearestIdx];
      cluster.push(nextCustomer);
      clusterDistance += minDistance;
      remaining.splice(nearestIdx, 1);
    }

    if (cluster.length > 0) {
      clusters.push(cluster);
    }
  }

  return clusters;
}

/**
 * Generate daily assignment recommendations
 * 
 * @param {Object} params - Configuration parameters
 * @param {Array} params.customers - Array of customer objects
 * @param {Array} params.visits - Array of visit records
 * @param {Array} params.crmActivities - Array of CRM activity (call) records
 * @param {Array} params.formsData - Array of order/form records
 * @param {string} params.targetDate - Target date for assignment (YYYY-MM-DD format)
 * @param {number} params.customersPerDay - Number of customers per day (default: 15-20)
 * @param {string} params.assignee - Optional: filter by specific assignee
 * @returns {Object} Recommendation results
 */
export function generateDailyRecommendations({
  customers = [],
  visits = [],
  crmActivities = [],
  formsData = [],
        targetDate = null,
        customersPerDay = { min: 8, max: 12 }, // More realistic: 8-12 customers per day
        assignee = null
}) {
  try {
    // Validate inputs
    if (!Array.isArray(customers)) {
      customers = [];
    }
    if (!Array.isArray(visits)) {
      visits = [];
    }
    if (!Array.isArray(crmActivities)) {
      crmActivities = [];
    }
    if (!Array.isArray(formsData)) {
      formsData = [];
    }
    
    // Step 1: Filter customers in Riyadh KSA only
    const riyadhCustomers = customers.filter(customer => {
      if (!customer) return false;
      const location = customer.CustomerLocation || customer['Customer Location'];
      return isInRiyadhKSA(location);
    });
  
    // Step 2: Filter by assignee first
    let customersToProcess = riyadhCustomers;
    if (assignee) {
      customersToProcess = riyadhCustomers.filter(customer => {
        const customerAssignee = customer.Assignee || customer['Assignee'] || customer.assignee;
        return customerAssignee === assignee;
      });
    }
    
    // Step 3: Enrich customers with visit stats and status
    const enrichedCustomers = customersToProcess.map(customer => {
      const visitStats = getCustomerVisitStats(customer, visits, crmActivities);
      const status = getCustomerStatus(customer, visitStats, formsData);
      
      return {
        ...customer,
        visitStats,
        status,
        zoneKey: getZoneKey(customer.CustomerLocation || customer['Customer Location']),
        location: customer.CustomerLocation || customer['Customer Location'],
        assignee: customer.Assignee || customer['Assignee'] || customer.assignee || 'Unassigned',
        district: customer.District || customer['District'] || 'Unknown'
      };
    });
    
    // Step 4: Group by district, then use nearest neighbor clustering within each district
    // Priority: same district + within 35km
    const customersByDistrict = {};
    enrichedCustomers.forEach(customer => {
      const district = customer.district;
      if (!customersByDistrict[district]) {
        customersByDistrict[district] = [];
      }
      customersByDistrict[district].push(customer);
    });

    // Step 5: Use nearest neighbor clustering for each district
    const dailyAssignments = [];
    const todaysTargetIds = [];

    Object.keys(customersByDistrict).forEach(district => {
      const districtCustomers = customersByDistrict[district];
      
      // Cluster by nearest neighbor with 35km distance constraint
      const clusters = clusterCustomersByNearestNeighbor(
        districtCustomers,
        MAX_ROUTE_DISTANCE_PER_DAY,
        assignee,
        district
      );

      // If we run out of customers in current district, add from nearby districts
      let remaining = enrichedCustomers.filter(c => c.district !== district);
      
      clusters.forEach((cluster, clusterIdx) => {
        // For each cluster, ensure it stays under 35km limit
        let finalCluster = [...cluster];
        let totalDistance = calculateRouteDistance(finalCluster);

        // Try to add customers from other districts if space available
        while (remaining.length > 0 && 
               finalCluster.length < MAX_CUSTOMERS_PER_DAY &&
               totalDistance < MAX_ROUTE_DISTANCE_PER_DAY) {
          
          let addedAny = false;
          for (let i = remaining.length - 1; i >= 0; i--) {
            const candidate = remaining[i];
            const testCluster = [...finalCluster, candidate];
            const testDistance = calculateRouteDistance(testCluster);
            
            if (testDistance <= MAX_ROUTE_DISTANCE_PER_DAY && testCluster.length <= MAX_CUSTOMERS_PER_DAY) {
              finalCluster.push(candidate);
              totalDistance = testDistance;
              remaining.splice(i, 1);
              addedAny = true;
              break;
            }
          }
          
          if (!addedAny) break;
        }

        // Add customers with recommended type
        const assignmentCustomers = finalCluster.map(c => ({
          ...c,
          recommendedType: c.visitStats.daysSinceLastVisit === null ? 'visit' : 'visit'
        }));

        if (assignmentCustomers.length > 0) {
          dailyAssignments.push({
            day: dailyAssignments.length + 1,
            date: targetDate ? new Date(targetDate) : null,
            customers: assignmentCustomers,
            zones: Array.from(new Set(assignmentCustomers.map(c => c.zoneKey).filter(Boolean))),
            districts: [district],
            count: assignmentCustomers.length,
            routeDistance: totalDistance,
            estimatedTime: estimateRouteTime(assignmentCustomers)
          });

          assignmentCustomers.forEach(c => {
            todaysTargetIds.push(c.CustomerID || c['Customer ID'] || c.customerId || c.CustomerName || c['Customer Name']);
          });
        }
      });
    });
    
    // Build summary with all required fields
    const summaryCustomersByStatus = {
      potential: enrichedCustomers.filter(c => c.status?.status === 'potential').length,
      new: enrichedCustomers.filter(c => c.status?.status === 'new').length,
      idle: enrichedCustomers.filter(c => c.status?.status === 'idle').length,
      active: enrichedCustomers.filter(c => c.status?.status === 'active').length,
      'high-engagement': enrichedCustomers.filter(c => c.status?.status === 'high-engagement').length
    };
    
    return {
      dailyAssignments,
      todaysTargetCustomerIds: todaysTargetIds,
      summary: {
        totalCustomers: enrichedCustomers.length,
        riyadhCustomers: riyadhCustomers.length,
        assignedCustomers: todaysTargetIds.length,
        daysCount: dailyAssignments.length,
        districtCount: Object.keys(customersByDistrict).length,
        totalZones: dailyAssignments.length > 0 ? dailyAssignments.reduce((acc, d) => acc + d.zones.length, 0) : 0,
        totalDays: dailyAssignments.length,
        customersByStatus: summaryCustomersByStatus,
        customersByType: {
          visit: enrichedCustomers.filter(c => c.location).length,
          call: enrichedCustomers.filter(c => !c.location).length
        }
      },
      success: true
    };
  } catch (error) {
    console.error('Error generating daily recommendations:', error);
    return {
      dailyAssignments: [],
      todaysTargetCustomerIds: [],
      summary: { 
        totalCustomers: 0,
        riyadhCustomers: 0,
        assignedCustomers: 0,
        daysCount: 0,
        districtCount: 0,
        totalZones: 0,
        totalDays: 0,
        customersByStatus: {
          potential: 0,
          new: 0,
          idle: 0,
          active: 0,
          'high-engagement': 0
        },
        customersByType: { visit: 0, call: 0 },
        error: error.message 
      },
      success: false
    };
  }
}
  
/**
 * Get recommendations organized by District and Assignee
 * Returns a structured summary showing zones, assignees, and customer counts
 * @param {Array} customers - Array of customers
 * @param {Array} visits - Array of visits
 * @param {Array} crmActivities - Array of CRM activities
 * @param {Array} formsData - Array of forms
 * @param {Object} currentUser - Optional: current user for permission filtering {role, email}
 */
export function getRecommendationsByDistrictAndAssignee(customers = [], visits = [], crmActivities = [], formsData = [], currentUser = null) {
  try {
    // Filter Riyadh customers
    let riyadhCustomers = customers.filter(customer => {
      if (!customer) return false;
      const location = customer.CustomerLocation || customer['Customer Location'];
      return isInRiyadhKSA(location);
    });

    // Apply permission-based filtering if currentUser provided
    if (currentUser) {
      const role = (currentUser.role || '').toLowerCase();
      const userEmail = (currentUser.email || '').trim().toLowerCase();
      
      // Only Admin/Manager can see all customers
      // Regular users see only their assigned customers
      if (role !== 'admin' && role !== 'manager') {
        riyadhCustomers = riyadhCustomers.filter(c => {
          const assignee = (c.Assignee || c['Assignee'] || '').trim().toLowerCase();
          return assignee === userEmail;
        });
      }
    }

    // Enrich customers
    const enrichedCustomers = riyadhCustomers.map(customer => {
      const visitStats = getCustomerVisitStats(customer, visits, crmActivities);
      const status = getCustomerStatus(customer, visitStats, formsData);
      
      return {
        ...customer,
        visitStats,
        status,
        zoneKey: getZoneKey(customer.CustomerLocation || customer['Customer Location']),
        location: customer.CustomerLocation || customer['Customer Location'],
        assignee: customer.Assignee || customer['Assignee'] || customer.assignee || 'Unassigned',
        district: customer.District || customer['District'] || 'Unknown'
      };
    });

    // Group by District -> Assignee -> Customers
    const groupedData = {};
    enrichedCustomers.forEach(customer => {
      const district = customer.district;
      const assignee = customer.assignee;

      if (!groupedData[district]) {
        groupedData[district] = {};
      }
      if (!groupedData[district][assignee]) {
        groupedData[district][assignee] = [];
      }
      groupedData[district][assignee].push(customer);
    });

    // Transform to organized structure
    const districtGroups = Object.entries(groupedData).map(([districtName, assignees]) => ({
      district: districtName,
      totalCustomers: Object.values(assignees).reduce((sum, arr) => sum + arr.length, 0),
      assignees: Object.entries(assignees).map(([assigneeName, districtCustomers]) => {
        // Cluster customers by nearest neighbor
        const clusters = clusterCustomersByNearestNeighbor(
          districtCustomers,
          MAX_ROUTE_DISTANCE_PER_DAY,
          assigneeName,
          districtName
        );

        return {
          name: assigneeName,
          totalCustomers: districtCustomers.length,
          clusters: clusters.map((cluster, idx) => ({
            id: `${districtName}-${assigneeName}-${idx}`,
            index: idx + 1,
            count: cluster.length,
            distance: calculateRouteDistance(cluster),
            time: estimateRouteTime(cluster),
            customers: cluster,
            zones: Array.from(new Set(cluster.map(c => c.zoneKey).filter(Boolean)))
          }))
        };
      })
    }));

    return {
      success: true,
      districts: districtGroups,
      summary: {
        totalDistricts: districtGroups.length,
        totalAssignees: Array.from(new Set(enrichedCustomers.map(c => c.assignee))).length,
        totalCustomers: enrichedCustomers.length,
        totalClusters: districtGroups.reduce((sum, d) => 
          sum + d.assignees.reduce((s, a) => s + a.clusters.length, 0), 0
        )
      }
    };
  } catch (error) {
    console.error('Error getting district/assignee recommendations:', error);
    return {
      success: false,
      districts: [],
      summary: { totalDistricts: 0, totalAssignees: 0, totalCustomers: 0, totalClusters: 0 },
      error: error.message
    };
  }
}

/**
 * Generate assignments for selected districts and assignees
 * @param {Array} customers - All customers
 * @param {Array} visits - Visit records
 * @param {Array} crmActivities - CRM activities
 * @param {Array} formsData - Forms data
 * @param {Array} selectedAssignments - Array of {district, assignee, clusterId}
 * @param {string} targetDate - Target date for assignment
 * @returns {Object} Final assignment result
 */
export function generateAssignmentsFromSelection(
  { customers = [], visits = [], crmActivities = [], formsData = [], selectedAssignments = [], targetDate = null }
) {
  try {
    // Get all grouped data
    const grouped = getRecommendationsByDistrictAndAssignee(customers, visits, crmActivities, formsData);
    
    if (!grouped.success) {
      return { success: false, error: 'Failed to get grouped recommendations' };
    }

    // Track which customers have been assigned to prevent duplicates
    const assignedCustomerIds = new Set();
    const dailyAssignments = [];
    const todaysTargetIds = [];

    // Process each selected assignment
    selectedAssignments.forEach(({ district, assignee, clusterId }, orderIndex) => {
      // Find the cluster
      const districtGroup = grouped.districts.find(d => d.district === district);
      if (!districtGroup) return;

      const assigneeGroup = districtGroup.assignees.find(a => a.name === assignee);
      if (!assigneeGroup) return;

      const cluster = assigneeGroup.clusters.find(c => c.id === clusterId);
      if (!cluster) return;

      // Filter out already assigned customers
      const uniqueCustomers = cluster.customers.filter(c => {
        const custId = String(c.CustomerID || c['Customer ID'] || c.customerId || c.CustomerName || c['Customer Name']);
        if (assignedCustomerIds.has(custId)) {
          return false; // Skip if already assigned today
        }
        assignedCustomerIds.add(custId);
        return true;
      });

      if (uniqueCustomers.length > 0) {
        const assignment = {
          day: dailyAssignments.length + 1,
          date: targetDate ? new Date(targetDate) : null,
          district,
          assignee,
          customers: uniqueCustomers.map(c => ({
            ...c,
            recommendedType: 'visit'
          })),
          zones: cluster.zones,
          count: uniqueCustomers.length,
          routeDistance: calculateRouteDistance(uniqueCustomers),
          estimatedTime: estimateRouteTime(uniqueCustomers),
          order: orderIndex + 1
        };

        dailyAssignments.push(assignment);
        uniqueCustomers.forEach(c => {
          todaysTargetIds.push(c.CustomerID || c['Customer ID'] || c.customerId || c.CustomerName || c['Customer Name']);
        });
      }
    });

    // Build summary
    const allAssignedCustomers = Array.from(assignedCustomerIds);
    const summaryCustomersByStatus = {
      potential: allAssignedCustomers.filter(custId => {
        const cust = customers.find(c => 
          (c.CustomerID || c['Customer ID'] || c.customerId || c.CustomerName || c['Customer Name']) === custId
        );
        return cust?.status?.status === 'potential';
      }).length,
      new: allAssignedCustomers.filter(custId => {
        const cust = customers.find(c => 
          (c.CustomerID || c['Customer ID'] || c.customerId || c.CustomerName || c['Customer Name']) === custId
        );
        return cust?.status?.status === 'new';
      }).length,
      idle: allAssignedCustomers.filter(custId => {
        const cust = customers.find(c => 
          (c.CustomerID || c['Customer ID'] || c.customerId || c.CustomerName || c['Customer Name']) === custId
        );
        return cust?.status?.status === 'idle';
      }).length,
      active: allAssignedCustomers.filter(custId => {
        const cust = customers.find(c => 
          (c.CustomerID || c['Customer ID'] || c.customerId || c.CustomerName || c['Customer Name']) === custId
        );
        return cust?.status?.status === 'active';
      }).length,
      'high-engagement': allAssignedCustomers.filter(custId => {
        const cust = customers.find(c => 
          (c.CustomerID || c['Customer ID'] || c.customerId || c.CustomerName || c['Customer Name']) === custId
        );
        return cust?.status?.status === 'high-engagement';
      }).length
    };

    return {
      dailyAssignments,
      todaysTargetCustomerIds: todaysTargetIds,
      summary: {
        totalCustomers: customers.length,
        riyadhCustomers: customers.filter(c => isInRiyadhKSA(c.CustomerLocation || c['Customer Location'])).length,
        assignedCustomers: allAssignedCustomers.length,
        daysCount: dailyAssignments.length,
        districtCount: new Set(dailyAssignments.map(d => d.district)).size,
        totalZones: dailyAssignments.reduce((acc, d) => acc + d.zones.length, 0),
        totalDays: dailyAssignments.length,
        customersByStatus: summaryCustomersByStatus,
        customersByType: { visit: allAssignedCustomers.length, call: 0 }
      },
      success: true
    };
  } catch (error) {
    console.error('Error generating assignments from selection:', error);
    return {
      dailyAssignments: [],
      todaysTargetCustomerIds: [],
      summary: {
        totalCustomers: 0,
        riyadhCustomers: 0,
        assignedCustomers: 0,
        daysCount: 0,
        districtCount: 0,
        totalZones: 0,
        totalDays: 0,
        customersByStatus: { potential: 0, new: 0, idle: 0, active: 0, 'high-engagement': 0 },
        customersByType: { visit: 0, call: 0 }
      },
      success: false,
      error: error.message
    };
  }
}

/**
 * Get recommendations for a specific day
 */
export function getDayRecommendations(recommendations, dayNumber) {
  const day = recommendations.dailyAssignments.find(d => d.day === dayNumber);
  if (!day) return null;
  
  return {
    ...day,
    visitCustomers: day.customers.filter(c => c.recommendedType === 'visit'),
    callCustomers: day.customers.filter(c => c.recommendedType === 'call')
  };
}

/**
 * Get recommendations for a specific assignee
 */
export function getAssigneeRecommendations(recommendations, assignee) {
  return recommendations.dailyAssignments.map(day => ({
    ...day,
    customers: day.customers.filter(c => {
      const customerAssignee = c.Assignee || c['Assignee'] || c.assignee;
      return customerAssignee === assignee;
    })
  })).filter(day => day.customers.length > 0);
}

