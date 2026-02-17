/**
 * Intelligent Customer-Specific Bundle Recommendation System
 * Based on customer classification and realistic usage patterns for serviced apartments
 */

// Customer classification data
const CUSTOMER_CLASSES = {
  'A': { 
    occupancy: 82.7, 
    apartments: 103, 
    avgRate: 248.69, 
    quality: 'premium',
    description: 'High-end serviced apartments with premium amenities'
  },
  'B': { 
    occupancy: 65.8, 
    apartments: 70, 
    avgRate: 196.40, 
    quality: 'upper-mid',
    description: 'Upper-mid tier serviced apartments with good amenities'
  },
  'C': { 
    occupancy: 47.3, 
    apartments: 55, 
    avgRate: 163.89, 
    quality: 'mid-tier',
    description: 'Mid-tier serviced apartments with standard amenities'
  },
  'D': { 
    occupancy: 25.6, 
    apartments: 22, 
    avgRate: 190.20, 
    quality: 'budget',
    description: 'Budget serviced apartments with basic amenities'
  },
  'NA': { 
    occupancy: 50, 
    apartments: 50, 
    avgRate: 200, 
    quality: 'standard',
    description: 'Standard serviced apartments (classification pending)'
  }
};

// Daily consumption per occupied room (realistic estimates for serviced apartments)
const DAILY_CONSUMPTION_PER_ROOM = {
  // Water bottles (per occupied room per day)
  water: { 
    small: 2,      // 200ml bottles
    medium: 1.5,   // 330ml bottles  
    large: 1       // 500ml+ bottles
  },
  
  // Paper products (per occupied room per day)
  tissues: { 
    small: 0.5,    // rolls
    medium: 0.3, 
    large: 0.2 
  },
  facial_tissues: { 
    small: 0.1,    // boxes
    medium: 0.05, 
    large: 0.03 
  },
  toilet_paper: { 
    small: 0.3,    // rolls
    medium: 0.2, 
    large: 0.15 
  },
  
  // Amenities (per occupied room per day)
  shampoo: { 
    small: 0.02,   // 20ml bottles
    medium: 0.015, // 30ml bottles
    large: 0.01    // 50ml+ bottles
  },
  shower_gel: { 
    small: 0.02, 
    medium: 0.015, 
    large: 0.01 
  },
  body_lotion: { 
    small: 0.01, 
    medium: 0.008, 
    large: 0.005 
  },
  soap: { 
    small: 0.01,   // 20g pieces
    medium: 0.008, // 30g pieces
    large: 0.005   // 50g+ pieces
  },
  
  // Cleaning supplies (per occupied room per day)
  cleaning_supplies: { 
    small: 0.01,   // liters
    medium: 0.008, 
    large: 0.005 
  },
  disinfectant: { 
    small: 0.005, 
    medium: 0.003, 
    large: 0.002 
  },
  
  // Other essentials
  cups: { 
    small: 0.1,    // pieces
    medium: 0.05, 
    large: 0.03 
  },
  slippers: { 
    small: 0.01,   // pairs
    medium: 0.005, 
    large: 0.003 
  },
  dental_kit: { 
    small: 0.01,   // pieces
    medium: 0.005, 
    large: 0.003 
  }
};

// Product mapping by category and quality tier
const PRODUCT_CATEGORIES = {
  water: {
    premium: ['مياه معبأة من افا - 500 مل × 24 عبوة', 'مياه ايفال زجاج 750 مل × 12 عبوة'],
    upper_mid: ['مياه معبأة آفا - 330 مل × 40 عبوة', 'مياه ايفال 330 مل × 40 عبوة'],
    mid_tier: ['مياه اوسكا 330 مل × 40 عبوة', 'Ava Bottled Water, 330 ml X 12 Pieces'],
    budget: ['مياه معبأة من افا - 200 مل × 48 عبوة', 'مياه اوسكا 200 مل × 48 عبوة'],
    standard: ['مياه معبأة آفا - 330 مل × 40 عبوة', 'مياه ايفال 330 مل × 40 عبوة'] // Standard quality for NA class
  },
  tissues: {
    premium: ['مناديل رول بطبقتين - 150 متر - 6 رولات', 'مناديل رول أوتو كت - منقوشة - 150 متر - 6 رولات'],
    upper_mid: ['مناديل رول حمام صغير الحجم 80 قطعة (12×4) كرتون', 'مناديل رول خشن (مضغوط) الحجم 300 متر 6 رولات'],
    mid_tier: ['ماكسي رول - 300 متر 6 رولات', 'مناديل رول بطبقتين - 120 متر - 6 لفات'],
    budget: ['مناديل رول خشن (مضغوط) الحجم 300 متر 6 رولات'],
    standard: ['مناديل رول حمام صغير الحجم 80 قطعة (12×4) كرتون', 'مناديل رول خشن (مضغوط) الحجم 300 متر 6 رولات'] // Standard quality for NA class
  },
  facial_tissues: {
    premium: ['مناديل وجه مزدوجة - ناعمة - 90 منديل', 'مشوار مناديل وجة مزدوجة ناعمة 90 منديل 6×6'],
    upper_mid: ['مناديل اس بي سي وجه 76 حبة داخل العبوة 24 عبوة داخل الكرتون'],
    mid_tier: ['منديل مزدوج للوجه ناعمه - 50 حبة في العبوة 36 علبة الكرتون'],
    budget: ['مناديل وجه سادة 100 منديل - 36 علبة الكرتون'],
    standard: ['مناديل اس بي سي وجه 76 حبة داخل العبوة 24 عبوة داخل الكرتون'] // Standard quality for NA class
  },
  amenities: {
    premium: ['Shampoo 30ml - Piece 500 شامبو 30 مل - قطعة', 'Shower gel 30ml - Piece 500 جل استحمام 30 مل - قطعة', 'Body lotion 30ml - Piece 500 كريم جسم 30 مل - قطعة'],
    upper_mid: ['Shampoo 20ml - Piece 500 شامبو 20 مل - قطعة', 'Shower gel 20ml - Piece 500 جل استحمام 20 مل - قطعة', 'Body lotion 20ml - Piece 500 كريم جسم 20 مل - قطعة'],
    mid_tier: ['Shampoo 20ml - Piece 500 شامبو 20 مل - قطعة', 'Shower gel 20ml - Piece 500 جل استحمام 20 مل - قطعة'],
    budget: ['Soap 20g  4.5 - Piece 500 صابون 20 جرام - قطعة'],
    standard: ['Shampoo 20ml - Piece 500 شامبو 20 مل - قطعة', 'Shower gel 20ml - Piece 500 جل استحمام 20 مل - قطعة'] // Standard quality for NA class
  },
  cleaning: {
    premium: ['سيڤرر صابون صحون جالون - 30 لتر', 'سيڤرر كلور جالون - 30 لتر', 'كاندوراكس مطهر للأرضيات برائحة عبق الشرق 3 لتر × 6'],
    upper_mid: ['كاندوراكس صابون الصحون - 30 لتر', 'كاندوراكس كلور مبيض 1 لتر × 18', 'كاندوراكس فلاش للمراحيض 1 لتر × 12'],
    mid_tier: ['كاندوراكس صابون الصحون - 30 لتر', 'كاندوراكس كلور مبيض 1 لتر × 18'],
    budget: ['كاندوراكس صابون الصحون - 30 لتر'],
    standard: ['كاندوراكس صابون الصحون - 30 لتر', 'كاندوراكس كلور مبيض 1 لتر × 18'] // Standard quality for NA class
  },
  personal_care: {
    premium: ['Dental kit - Piece 500 طقم فرشة اسنان  - قطعة', 'Slipper 28*11cm 3M - Piece 200 سلبر 3 ملي - قطعة'],
    upper_mid: ['Dental kit - Piece 500 طقم فرشة اسنان  - قطعة'],
    mid_tier: ['Slipper 28*11cm 3M - Piece 200 سلبر 3 ملي - قطعة'],
    budget: [],
    standard: ['Dental kit - Piece 500 طقم فرشة اسنان  - قطعة'] // Standard quality for NA class
  },
  packaging: {
    premium: ['أكياس بلدية 90 جالون 10 كيلو', 'أكياس بلدية 70 جالون 10 كيلو'],
    upper_mid: ['اكياس نفايات 50 جالون 10 كيلو', 'أكياس بلدية 30 جالون 4 كيلو'],
    mid_tier: ['أكياس بلدية 30 جالون 4 كيلو'],
    budget: ['أكياس بلدية 10 جالون 4 كيلو'],
    standard: ['اكياس نفايات 50 جالون 10 كيلو', 'أكياس بلدية 30 جالون 4 كيلو'] // Standard quality for NA class
  }
};

/**
 * Generate intelligent customer-specific bundle recommendations
 * @param {Object} customerData - Customer information including class
 * @param {Array} products - All available products
 * @param {Array} selectedCompanies - Currently selected companies
 * @param {string} frequency - 'weekly' or 'monthly'
 * @returns {Array} Customer-specific bundle recommendations
 */
export function generateCustomerSpecificBundles(customerData, products, selectedCompanies = [], frequency = 'monthly') {
  if (!customerData) {
    return [];
  }

  // Use provided Class or default to 'NA' for customers without classification
  const customerClassKey = customerData.Class || 'NA';
  const customerClass = CUSTOMER_CLASSES[customerClassKey] || CUSTOMER_CLASSES['NA'];
  const multiplier = frequency === 'weekly' ? 1 : 4; // Monthly = 4 weeks

  // Generate bundles based on customer class and usage patterns
  const bundles = [];

  // 1. Essential Daily Bundle
  const essentialBundle = generateEssentialBundle(customerClass, Math.round((customerClass.occupancy / 100) * customerClass.apartments), multiplier, products, selectedCompanies);
  if (essentialBundle) bundles.push(essentialBundle);

  // 2. Premium Amenities Bundle (for Class A & B)
  if (['A', 'B'].includes(customerClassKey)) {
    const premiumBundle = generatePremiumAmenitiesBundle(customerClass, Math.round((customerClass.occupancy / 100) * customerClass.apartments), multiplier, products, selectedCompanies);
    if (premiumBundle) bundles.push(premiumBundle);
  }

  // 3. Complete Cleaning Solution
  const cleaningBundle = generateCleaningBundle(customerClass, Math.round((customerClass.occupancy / 100) * customerClass.apartments), multiplier, products, selectedCompanies);
  if (cleaningBundle) bundles.push(cleaningBundle);

  // 4. Water & Beverages Bundle
  const waterBundle = generateWaterBundle(customerClass, Math.round((customerClass.occupancy / 100) * customerClass.apartments), multiplier, products, selectedCompanies);
  if (waterBundle) bundles.push(waterBundle);

  // 5. Paper Products Bundle
  const paperBundle = generatePaperBundle(customerClass, Math.round((customerClass.occupancy / 100) * customerClass.apartments), multiplier, products, selectedCompanies);
  if (paperBundle) bundles.push(paperBundle);

  // 6. Complete Hospitality Bundle (for Class A)
  if (customerClassKey === 'A') {
    const hospitalityBundle = generateCompleteHospitalityBundle(customerClass, Math.round((customerClass.occupancy / 100) * customerClass.apartments), multiplier, products, selectedCompanies);
    if (hospitalityBundle) bundles.push(hospitalityBundle);
  }

  const filteredBundles = bundles.filter(bundle => bundle && bundle.products.length > 0);

  // If no valid bundles were generated, try to create at least one basic bundle
  if (filteredBundles.length === 0 && products.length > 0) {
    console.log('⚠️ No valid bundles generated, creating fallback bundle');
    const fallbackBundle = createFallbackBundle(customerClass, dailyOccupiedRooms, multiplier, products);
    if (fallbackBundle) {
      filteredBundles.push(fallbackBundle);
    }
  }

  return filteredBundles;
}

/**
 * Create a fallback bundle when no specific bundles can be generated
 */
function createFallbackBundle(customerClass, dailyOccupiedRooms, multiplier, products) {
  const quality = customerClass.quality;
  const bundleProducts = [];
  let totalValue = 0;

  // Take the first few products that are available, regardless of category
  const availableProducts = products.slice(0, 5); // Take first 5 products

  availableProducts.forEach(product => {
    const quantity = Math.ceil(2 * dailyOccupiedRooms * multiplier / availableProducts.length); // Distribute quantity
    bundleProducts.push({
      product: product.product,
      product_code: product.product_code,
      company: product.company,
      price: parseFloat(product.price) || 0,
      quantity: quantity,
      category: 'mixed'
    });
    totalValue += (parseFloat(product.price) || 0) * quantity;
  });

  if (bundleProducts.length === 0) {
    return null;
  }

  return {
    id: `fallback-${customerClass.quality}`,
    name: `Basic Bundle - ${customerClass.quality.charAt(0).toUpperCase() + customerClass.quality.slice(1)}`,
    products: bundleProducts.map(p => p.product),
    companies: [...new Set(bundleProducts.map(p => p.company))],
    estimatedValue: Math.round(totalValue),
    confidence: 0.3,
    type: 'fallback',
    category: 'mixed',
    description: `Basic product bundle for ${dailyOccupiedRooms} occupied rooms`,
    customerClass: customerClass.quality,
    frequency: multiplier === 1 ? 'weekly' : 'monthly',
    occupiedRooms: dailyOccupiedRooms,
    productDetails: bundleProducts
  };
}

/**
 * Generate essential daily bundle
 */
function generateEssentialBundle(customerClass, dailyOccupiedRooms, multiplier, products, selectedCompanies) {
  const quality = customerClass.quality;
  const consumption = DAILY_CONSUMPTION_PER_ROOM;
  
  const bundleProducts = [];
  let totalValue = 0;
  
  // Water bottles
  const waterProducts = getProductsByCategory('water', quality, products, selectedCompanies);
  if (waterProducts.length > 0) {
    const waterConsumption = consumption.water[quality === 'premium' ? 'large' : quality === 'budget' ? 'small' : 'medium'];
    const waterQuantity = Math.ceil(waterConsumption * dailyOccupiedRooms * multiplier);
    bundleProducts.push({
      product: waterProducts[0].product,
      product_code: waterProducts[0].product_code,
      company: waterProducts[0].company,
      price: parseFloat(waterProducts[0].price) || 0,
      quantity: waterQuantity,
      category: 'water'
    });
    totalValue += (parseFloat(waterProducts[0].price) || 0) * waterQuantity;
  }
  
  // Tissues
  const tissueProducts = getProductsByCategory('tissues', quality, products, selectedCompanies);
  if (tissueProducts.length > 0) {
    const tissueConsumption = consumption.tissues[quality === 'premium' ? 'large' : quality === 'budget' ? 'small' : 'medium'];
    const tissueQuantity = Math.ceil(tissueConsumption * dailyOccupiedRooms * multiplier);
    bundleProducts.push({
      product: tissueProducts[0].product,
      product_code: tissueProducts[0].product_code,
      company: tissueProducts[0].company,
      price: parseFloat(tissueProducts[0].price) || 0,
      quantity: tissueQuantity,
      category: 'tissues'
    });
    totalValue += (parseFloat(tissueProducts[0].price) || 0) * tissueQuantity;
  }
  
  // Facial tissues
  const facialProducts = getProductsByCategory('facial_tissues', quality, products, selectedCompanies);
  if (facialProducts.length > 0) {
    const facialConsumption = consumption.facial_tissues[quality === 'premium' ? 'large' : quality === 'budget' ? 'small' : 'medium'];
    const facialQuantity = Math.ceil(facialConsumption * dailyOccupiedRooms * multiplier);
    bundleProducts.push({
      product: facialProducts[0].product,
      product_code: facialProducts[0].product_code,
      company: facialProducts[0].company,
      price: parseFloat(facialProducts[0].price) || 0,
      quantity: facialQuantity,
      category: 'facial_tissues'
    });
    totalValue += (parseFloat(facialProducts[0].price) || 0) * facialQuantity;
  }
  
  // Basic amenities (for all classes)
  const amenityProducts = getProductsByCategory('amenities', quality, products, selectedCompanies);
  if (amenityProducts.length > 0) {
    const amenityConsumption = consumption.shampoo[quality === 'premium' ? 'large' : quality === 'budget' ? 'small' : 'medium'];
    const amenityQuantity = Math.ceil(amenityConsumption * dailyOccupiedRooms * multiplier);
    bundleProducts.push({
      product: amenityProducts[0].product,
      product_code: amenityProducts[0].product_code,
      company: amenityProducts[0].company,
      price: parseFloat(amenityProducts[0].price) || 0,
      quantity: amenityQuantity,
      category: 'amenities'
    });
    totalValue += (parseFloat(amenityProducts[0].price) || 0) * amenityQuantity;
  }
  
  return {
    id: `essential-${customerClass.quality}`,
    name: `Essential Daily Bundle - ${customerClass.quality.charAt(0).toUpperCase() + customerClass.quality.slice(1)}`,
    products: bundleProducts.map(p => p.product),
    companies: [...new Set(bundleProducts.map(p => p.company))],
    estimatedValue: Math.round(totalValue),
    confidence: 0.95,
    type: 'customer_specific',
    category: 'essential',
    description: `Essential daily supplies for ${dailyOccupiedRooms} occupied rooms (${customerClass.occupancy}% occupancy)`,
    customerClass: customerClass.quality,
    frequency: multiplier === 1 ? 'weekly' : 'monthly',
    occupiedRooms: dailyOccupiedRooms,
    productDetails: bundleProducts
  };
}

/**
 * Generate premium amenities bundle for Class A & B
 */
function generatePremiumAmenitiesBundle(customerClass, dailyOccupiedRooms, multiplier, products, selectedCompanies) {
  const quality = customerClass.quality;
  const consumption = DAILY_CONSUMPTION_PER_ROOM;
  
  const bundleProducts = [];
  let totalValue = 0;
  
  // Premium amenities
  const amenityProducts = getProductsByCategory('amenities', quality, products, selectedCompanies);
  amenityProducts.slice(0, 3).forEach(amenity => {
    const amenityConsumption = consumption.shampoo[quality === 'premium' ? 'large' : 'medium'];
    const amenityQuantity = Math.ceil(amenityConsumption * dailyOccupiedRooms * multiplier);
    bundleProducts.push({
      product: amenity.product,
      product_code: amenity.product_code,
      company: amenity.company,
      price: parseFloat(amenity.price) || 0,
      quantity: amenityQuantity,
      category: 'amenities'
    });
    totalValue += parseFloat(amenity.price) || 0 * amenityQuantity;
  });
  
  // Personal care items
  const personalCareProducts = getProductsByCategory('personal_care', quality, products, selectedCompanies);
  if (personalCareProducts.length > 0) {
    const personalConsumption = consumption.dental_kit[quality === 'premium' ? 'large' : 'medium'];
    const personalQuantity = Math.ceil(personalConsumption * dailyOccupiedRooms * multiplier);
    bundleProducts.push({
      product: personalCareProducts[0].product,
      product_code: personalCareProducts[0].product_code,
      company: personalCareProducts[0].company,
      price: parseFloat(personalCareProducts[0].price) || 0,
      quantity: personalQuantity,
      category: 'personal_care'
    });
    totalValue += (parseFloat(personalCareProducts[0].price) || 0) * personalQuantity;
  }
  
  return {
    id: `premium-amenities-${customerClass.quality}`,
    name: `Premium Amenities Bundle - ${customerClass.quality.charAt(0).toUpperCase() + customerClass.quality.slice(1)}`,
    products: bundleProducts.map(p => p.product),
    companies: [...new Set(bundleProducts.map(p => p.company))],
    estimatedValue: Math.round(totalValue),
    confidence: 0.9,
    type: 'customer_specific',
    category: 'premium_amenities',
    description: `Premium amenities for ${dailyOccupiedRooms} occupied rooms`,
    customerClass: customerClass.quality,
    frequency: multiplier === 1 ? 'weekly' : 'monthly',
    occupiedRooms: dailyOccupiedRooms,
    productDetails: bundleProducts
  };
}

/**
 * Generate cleaning supplies bundle
 */
function generateCleaningBundle(customerClass, dailyOccupiedRooms, multiplier, products, selectedCompanies) {
  const quality = customerClass.quality;
  const consumption = DAILY_CONSUMPTION_PER_ROOM;
  
  const bundleProducts = [];
  let totalValue = 0;
  
  const cleaningProducts = getProductsByCategory('cleaning', quality, products, selectedCompanies);
  cleaningProducts.slice(0, 3).forEach(cleaning => {
    const cleaningConsumption = consumption.cleaning_supplies[quality === 'premium' ? 'large' : quality === 'budget' ? 'small' : 'medium'];
    const cleaningQuantity = Math.ceil(cleaningConsumption * dailyOccupiedRooms * multiplier);
    bundleProducts.push({
      product: cleaning.product,
      product_code: cleaning.product_code,
      company: cleaning.company,
      price: parseFloat(cleaning.price) || 0,
      quantity: cleaningQuantity,
      category: 'cleaning'
    });
    totalValue += parseFloat(cleaning.price) || 0 * cleaningQuantity;
  });
  
  return {
    id: `cleaning-${customerClass.quality}`,
    name: `Complete Cleaning Solution - ${customerClass.quality.charAt(0).toUpperCase() + customerClass.quality.slice(1)}`,
    products: bundleProducts.map(p => p.product),
    companies: [...new Set(bundleProducts.map(p => p.company))],
    estimatedValue: Math.round(totalValue),
    confidence: 0.85,
    type: 'customer_specific',
    category: 'cleaning',
    description: `Complete cleaning supplies for ${dailyOccupiedRooms} occupied rooms`,
    customerClass: customerClass.quality,
    frequency: multiplier === 1 ? 'weekly' : 'monthly',
    occupiedRooms: dailyOccupiedRooms,
    productDetails: bundleProducts
  };
}

/**
 * Generate water bundle
 */
function generateWaterBundle(customerClass, dailyOccupiedRooms, multiplier, products, selectedCompanies) {
  const quality = customerClass.quality;
  const consumption = DAILY_CONSUMPTION_PER_ROOM;
  
  const bundleProducts = [];
  let totalValue = 0;
  
  const waterProducts = getProductsByCategory('water', quality, products, selectedCompanies);
  waterProducts.slice(0, 2).forEach(water => {
    const waterConsumption = consumption.water[quality === 'premium' ? 'large' : quality === 'budget' ? 'small' : 'medium'];
    const waterQuantity = Math.ceil(waterConsumption * dailyOccupiedRooms * multiplier);
    bundleProducts.push({
      product: water.product,
      product_code: water.product_code,
      company: water.company,
      price: parseFloat(water.price) || 0,
      quantity: waterQuantity,
      category: 'water'
    });
    totalValue += parseFloat(water.price) || 0 * waterQuantity;
  });
  
  return {
    id: `water-${customerClass.quality}`,
    name: `Water & Beverages Bundle - ${customerClass.quality.charAt(0).toUpperCase() + customerClass.quality.slice(1)}`,
    products: bundleProducts.map(p => p.product),
    companies: [...new Set(bundleProducts.map(p => p.company))],
    estimatedValue: Math.round(totalValue),
    confidence: 0.9,
    type: 'customer_specific',
    category: 'water',
    description: `Water and beverages for ${dailyOccupiedRooms} occupied rooms`,
    customerClass: customerClass.quality,
    frequency: multiplier === 1 ? 'weekly' : 'monthly',
    occupiedRooms: dailyOccupiedRooms,
    productDetails: bundleProducts
  };
}

/**
 * Generate paper products bundle
 */
function generatePaperBundle(customerClass, dailyOccupiedRooms, multiplier, products, selectedCompanies) {
  const quality = customerClass.quality;
  const consumption = DAILY_CONSUMPTION_PER_ROOM;
  
  const bundleProducts = [];
  let totalValue = 0;
  
  // Tissues
  const tissueProducts = getProductsByCategory('tissues', quality, products, selectedCompanies);
  if (tissueProducts.length > 0) {
    const tissueConsumption = consumption.tissues[quality === 'premium' ? 'large' : quality === 'budget' ? 'small' : 'medium'];
    const tissueQuantity = Math.ceil(tissueConsumption * dailyOccupiedRooms * multiplier);
    bundleProducts.push({
      product: tissueProducts[0].product,
      product_code: tissueProducts[0].product_code,
      company: tissueProducts[0].company,
      price: parseFloat(tissueProducts[0].price) || 0,
      quantity: tissueQuantity,
      category: 'tissues'
    });
    totalValue += (parseFloat(tissueProducts[0].price) || 0) * tissueQuantity;
  }
  
  // Facial tissues
  const facialProducts = getProductsByCategory('facial_tissues', quality, products, selectedCompanies);
  if (facialProducts.length > 0) {
    const facialConsumption = consumption.facial_tissues[quality === 'premium' ? 'large' : quality === 'budget' ? 'small' : 'medium'];
    const facialQuantity = Math.ceil(facialConsumption * dailyOccupiedRooms * multiplier);
    bundleProducts.push({
      product: facialProducts[0].product,
      product_code: facialProducts[0].product_code,
      company: facialProducts[0].company,
      price: parseFloat(facialProducts[0].price) || 0,
      quantity: facialQuantity,
      category: 'facial_tissues'
    });
    totalValue += (parseFloat(facialProducts[0].price) || 0) * facialQuantity;
  }
  
  return {
    id: `paper-${customerClass.quality}`,
    name: `Paper Products Bundle - ${customerClass.quality.charAt(0).toUpperCase() + customerClass.quality.slice(1)}`,
    products: bundleProducts.map(p => p.product),
    companies: [...new Set(bundleProducts.map(p => p.company))],
    estimatedValue: Math.round(totalValue),
    confidence: 0.85,
    type: 'customer_specific',
    category: 'paper',
    description: `Paper products for ${dailyOccupiedRooms} occupied rooms`,
    customerClass: customerClass.quality,
    frequency: multiplier === 1 ? 'weekly' : 'monthly',
    occupiedRooms: dailyOccupiedRooms,
    productDetails: bundleProducts
  };
}

/**
 * Generate complete hospitality bundle for Class A
 */
function generateCompleteHospitalityBundle(customerClass, dailyOccupiedRooms, multiplier, products, selectedCompanies) {
  const quality = customerClass.quality;
  const consumption = DAILY_CONSUMPTION_PER_ROOM;
  
  const bundleProducts = [];
  let totalValue = 0;
  
  // Combine all categories for premium experience
  const categories = ['water', 'tissues', 'facial_tissues', 'amenities', 'personal_care', 'cleaning'];
  
  categories.forEach(category => {
    const categoryProducts = getProductsByCategory(category, quality, products, selectedCompanies);
    if (categoryProducts.length > 0) {
      const categoryConsumption = consumption[category] || consumption.cleaning_supplies;
      const consumptionKey = quality === 'premium' ? 'large' : quality === 'budget' ? 'small' : 'medium';
      const quantity = Math.ceil(categoryConsumption[consumptionKey] * dailyOccupiedRooms * multiplier);
      
      bundleProducts.push({
        product: categoryProducts[0].product,
        product_code: categoryProducts[0].product_code,
        company: categoryProducts[0].company,
        price: parseFloat(categoryProducts[0].price) || 0,
        quantity: quantity,
        category: category
      });
      totalValue += (parseFloat(categoryProducts[0].price) || 0) * quantity;
    }
  });
  
  return {
    id: `complete-hospitality-${customerClass.quality}`,
    name: `Complete Hospitality Bundle - ${customerClass.quality.charAt(0).toUpperCase() + customerClass.quality.slice(1)}`,
    products: bundleProducts.map(p => p.product),
    companies: [...new Set(bundleProducts.map(p => p.company))],
    estimatedValue: Math.round(totalValue),
    confidence: 0.95,
    type: 'customer_specific',
    category: 'complete_hospitality',
    description: `Complete hospitality solution for ${dailyOccupiedRooms} occupied rooms`,
    customerClass: customerClass.quality,
    frequency: multiplier === 1 ? 'weekly' : 'monthly',
    occupiedRooms: dailyOccupiedRooms,
    productDetails: bundleProducts
  };
}


/**
 * Get products by category and quality tier
 */
function getProductsByCategory(category, quality, products, selectedCompanies) {
  // Define keyword mappings for categories
  const categoryKeywords = {
    water: ['مياه', 'ماء', 'water', 'aqua', 'mineral'],
    tissues: ['مناديل', 'تيشو', 'tissue', 'facial', 'napkin'],
    facial_tissues: ['مناديل وجه', 'tissue facial', 'facial tissue'],
    amenities: ['شامبو', 'جل استحمام', 'لوشن', 'صابون', 'shampoo', 'shower gel', 'body lotion', 'soap'],
    cleaning: ['منظف', 'كلور', 'صابون صحون', 'cleaner', 'disinfectant', 'detergent'],
    personal_care: ['فرشة أسنان', 'سليبر', 'dental', 'slipper', 'toothbrush']
  };

  const keywords = categoryKeywords[category] || [];

  const filteredProducts = products.filter(product => {
    // Normalize product names for better matching
    const normalizeText = (text) => text.toLowerCase().replace(/[^\w\u0600-\u06FF]/g, '').trim();
    const normalizedProductName = normalizeText(product.product);

    // Check if product matches category using keywords
    const matchesCategory = keywords.some(keyword => {
      const normalizedKeyword = normalizeText(keyword);
      return (
        normalizedProductName.includes(normalizedKeyword) ||
        normalizedKeyword.includes(normalizedProductName.split(' ').find(word => word.length > 2) || '')
      );
    });

    // Check if product is from selected companies (if any)
    const matchesCompany = selectedCompanies.length === 0 || selectedCompanies.includes(product.company);


    return matchesCategory && matchesCompany;
  });

  return filteredProducts;
}

/**
 * Get customer class information
 */
export function getCustomerClassInfo(customerClass) {
  return CUSTOMER_CLASSES[customerClass] || CUSTOMER_CLASSES['NA'];
}

/**
 * Calculate daily consumption for a customer
 */
export function calculateDailyConsumption(customerData, frequency = 'monthly') {
  if (!customerData) {
    return null;
  }

  // Use provided Class or default to 'NA' for customers without classification
  const customerClassKey = customerData.Class || 'NA';
  const customerClass = CUSTOMER_CLASSES[customerClassKey] || CUSTOMER_CLASSES['NA'];
  const dailyOccupiedRooms = Math.round((customerClass.occupancy / 100) * customerClass.apartments);
  const multiplier = frequency === 'weekly' ? 1 : 4;

  return {
    customerClass: customerClass.quality,
    occupancy: customerClass.occupancy,
    apartments: customerClass.apartments,
    dailyOccupiedRooms,
    frequency,
    totalRooms: Math.round(dailyOccupiedRooms * multiplier)
  };
}
