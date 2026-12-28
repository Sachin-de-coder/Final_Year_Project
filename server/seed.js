require('dotenv').config();
const connectDB = require('./config/db');
const User = require('./models/User');
const FoodListing = require('./models/FoodListing');
const Donation = require('./models/Donation');
const UrgentNeed = require('./models/UrgentNeed');
const Feedback = require('./models/Feedback');
const Notification = require('./models/Notification');
const Payment = require('./models/Payment');
const Subscription = require('./models/Subscription');
const CompostListing = require('./models/CompostListing');

const seedData = async () => {
  try {
    await connectDB();

    console.log('🧹 Clearing existing collections...');
    await Promise.all([
      User.deleteMany({}),
      FoodListing.deleteMany({}),
      Donation.deleteMany({}),
      UrgentNeed.deleteMany({}),
      Feedback.deleteMany({}),
      Notification.deleteMany({}),
      Payment.deleteMany({}),
      Subscription.deleteMany({}),
      CompostListing.deleteMany({}),
    ]);

    console.log('👥 Creating demo users (1 Admin, 2 Donors, 2 NGOs, 2 Volunteers, 1 Compost Partner)...');
    const users = await User.create([
      {
        name: 'Platform Admin',
        email: 'admin@smartfood.org',
        password: 'password123',
        role: 'admin',
        phone: '9000000001',
        streetAddress: 'No. 14, MG Road',
        landmark: 'Near Trinity Metro Station',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560001',
        currentLocation: { lat: 12.9756, lng: 77.6097, updatedAt: new Date() },
        isVerified: true,
        verificationStatus: 'approved',
      },
      {
        name: 'Green Leaf Bistro',
        email: 'donor1@smartfood.org',
        password: 'password123',
        role: 'donor',
        phone: '9845010001',
        streetAddress: 'No. 42, 100 Feet Road, Indiranagar',
        landmark: 'Opposite CMH Park',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560038',
        currentLocation: { lat: 12.9784, lng: 77.6408, updatedAt: new Date() },
        isVerified: true,
        verificationStatus: 'approved',
        rating: 4.9,
        ratingCount: 12,
      },
      {
        name: 'Royal Heritage Catering',
        email: 'donor2@smartfood.org',
        password: 'password123',
        role: 'donor',
        phone: '9845010002',
        streetAddress: 'No. 18, 11th Main, Jayanagar 4th Block',
        landmark: 'Near Cool Joint',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560011',
        currentLocation: { lat: 12.9299, lng: 77.5838, updatedAt: new Date() },
        isVerified: true,
        verificationStatus: 'approved',
        rating: 4.7,
        ratingCount: 8,
      },
      {
        name: 'Hope Shelter & Orphanage',
        email: 'ngo1@smartfood.org',
        password: 'password123',
        role: 'ngo',
        phone: '9845020001',
        streetAddress: 'No. 77, 6th Block, Koramangala',
        landmark: 'Behind Bethany High School',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560095',
        currentLocation: { lat: 12.9352, lng: 77.6245, updatedAt: new Date() },
        isVerified: true,
        verificationStatus: 'approved',
      },
      {
        name: 'Care Foundation Trust',
        email: 'ngo2@smartfood.org',
        password: 'password123',
        role: 'ngo',
        phone: '9845020002',
        streetAddress: 'No. 9, 8th Cross, Malleshwaram',
        landmark: 'Near Margosa Road Circle',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560003',
        currentLocation: { lat: 13.0031, lng: 77.5703, updatedAt: new Date() },
        isVerified: true,
        verificationStatus: 'approved',
      },
      {
        name: 'Arjun Mehta',
        email: 'volunteer1@smartfood.org',
        password: 'password123',
        role: 'volunteer',
        phone: '9845030001',
        streetAddress: 'No. 5, 2nd Stage, Domlur Layout',
        landmark: 'Near Domlur Flyover',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560071',
        currentLocation: { lat: 12.9609, lng: 77.6387, updatedAt: new Date() },
        isVerified: true,
        verificationStatus: 'approved',
        points: 185,
        deliveriesCompleted: 4,
        mealsTransported: 105,
      },
      {
        name: 'Priya Nair',
        email: 'volunteer2@smartfood.org',
        password: 'password123',
        role: 'volunteer',
        phone: '9845030002',
        streetAddress: 'No. 23, Kensington Road, Ulsoor',
        landmark: 'Near Ulsoor Lake',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560008',
        currentLocation: { lat: 12.9817, lng: 77.6202, updatedAt: new Date() },
        isVerified: true,
        verificationStatus: 'approved',
        points: 120,
        deliveriesCompleted: 2,
        mealsTransported: 80,
      },
      {
        name: 'GreenEarth Bio-Gas Partner',
        email: 'compost1@smartfood.org',
        password: 'password123',
        role: 'compost_partner',
        phone: '9845040001',
        streetAddress: 'Plot 42, Peenya Industrial Area',
        landmark: 'Near Phase 2 Gate',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560058',
        currentLocation: { lat: 13.0285, lng: 77.5197, updatedAt: new Date() },
        isVerified: true,
        verificationStatus: 'approved',
      },
    ]);

    const [admin, donor1, donor2, ngo1, ngo2, vol1, vol2, compostPartner] = users;
    const now = Date.now();

    console.log('🍱 Creating sample food listings...');
    const listings = await FoodListing.create([
      {
        donorId: donor1._id,
        title: 'Fresh Veg Biryani & Raita Trays',
        description: 'Surplus lunch trays prepared hygienically. Packed in insulated foil containers.',
        category: 'cooked',
        dietaryType: 'veg',
        quantityServings: 60,
        remainingServings: 60,
        preparedAt: new Date(now - 2 * 60 * 60 * 1000),
        expiresAt: new Date(now + 6 * 60 * 60 * 1000),
        storageNote: 'Keep warm; consume within 6 hours',
        pickupAddress: {
          streetAddress: donor1.streetAddress,
          landmark: donor1.landmark,
          city: donor1.city,
          state: donor1.state,
          pincode: donor1.pincode,
        },
        contactPhone: donor1.phone,
        pickupInstructions: 'Ask for Kitchen Manager at the side service gate.',
        pickupLocation: { lat: 12.9784, lng: 77.6408, accuracy: 15, capturedAt: new Date() },
        isPriorityPickup: true,
        priorityFeePaid: true,
        deliveryFeeInr: 100,
        status: 'available',
      },
      {
        donorId: donor2._id,
        title: 'Assorted Whole Wheat Breads & Croissants',
        description: 'End-of-day bakery surplus, sealed in food-grade bags.',
        category: 'bakery',
        dietaryType: 'vegan',
        quantityServings: 45,
        remainingServings: 25,
        preparedAt: new Date(now - 3 * 60 * 60 * 1000),
        expiresAt: new Date(now + 18 * 60 * 60 * 1000),
        storageNote: 'Store in a cool, dry place',
        pickupAddress: {
          streetAddress: donor2.streetAddress,
          landmark: donor2.landmark,
          city: donor2.city,
          state: donor2.state,
          pincode: donor2.pincode,
        },
        contactPhone: donor2.phone,
        pickupInstructions: 'Ring the delivery bell at the back entrance.',
        pickupLocation: { lat: 12.9299, lng: 77.5838, accuracy: 20, capturedAt: new Date() },
        isPriorityPickup: true,
        priorityFeePaid: true,
        deliveryFeeInr: 100,
        status: 'partially_claimed',
      },
      {
        donorId: donor1._id,
        title: 'Packaged Dal Makhani & Jeera Rice Bowls',
        description: 'Sealed microwave-safe meal bowls from corporate catering.',
        category: 'packaged',
        dietaryType: 'veg',
        quantityServings: 80,
        remainingServings: 80,
        preparedAt: new Date(now - 1 * 60 * 60 * 1000),
        expiresAt: new Date(now + 10 * 60 * 60 * 1000),
        storageNote: 'Refrigerate at 4°C if not served immediately',
        pickupAddress: {
          streetAddress: donor1.streetAddress,
          landmark: donor1.landmark,
          city: donor1.city,
          state: donor1.state,
          pincode: donor1.pincode,
        },
        contactPhone: donor1.phone,
        pickupLocation: { lat: 12.9784, lng: 77.6408, accuracy: 12, capturedAt: new Date() },
        status: 'available',
      },
      {
        donorId: donor2._id,
        title: 'Event Surplus Chicken Curry & Pulav',
        description: 'Untouched banquet chafing dishes packed cleanly.',
        category: 'cooked',
        dietaryType: 'non-veg',
        quantityServings: 50,
        remainingServings: 50,
        preparedAt: new Date(now - 1 * 60 * 60 * 1000),
        expiresAt: new Date(now + 4 * 60 * 60 * 1000),
        storageNote: 'Serve hot within 4 hours',
        pickupAddress: {
          streetAddress: donor2.streetAddress,
          landmark: donor2.landmark,
          city: donor2.city,
          state: donor2.state,
          pincode: donor2.pincode,
        },
        contactPhone: donor2.phone,
        pickupLocation: { lat: 12.9299, lng: 77.5838, accuracy: 18, capturedAt: new Date() },
        status: 'available',
      },
      {
        donorId: donor1._id,
        title: 'Morning Idli & Sambar Batch (Completed)',
        description: 'Delivered to Hope Shelter earlier today.',
        category: 'cooked',
        dietaryType: 'veg',
        quantityServings: 50,
        remainingServings: 0,
        preparedAt: new Date(now - 10 * 60 * 60 * 1000),
        expiresAt: new Date(now - 2 * 60 * 60 * 1000),
        pickupAddress: {
          streetAddress: donor1.streetAddress,
          landmark: donor1.landmark,
          city: donor1.city,
          state: donor1.state,
          pincode: donor1.pincode,
        },
        contactPhone: donor1.phone,
        pickupLocation: { lat: 12.9784, lng: 77.6408, accuracy: 15, capturedAt: new Date() },
        status: 'claimed',
      },
    ]);

    console.log('🚚 Creating sample donations (1 priority task awaiting volunteer, 1 delivered)...');
    const [deliveredDonation] = await Donation.create([
      {
        listingId: listings[4]._id,
        donorId: donor1._id,
        ngoId: ngo1._id,
        volunteerId: vol1._id,
        claimedServings: 50,
        donorPhone: donor1.phone,
        ngoPhone: ngo1.phone,
        pickupAddress: listings[4].pickupAddress,
        dropAddress: {
          streetAddress: ngo1.streetAddress,
          landmark: ngo1.landmark,
          city: ngo1.city,
          state: ngo1.state,
          pincode: ngo1.pincode,
        },
        pickupLocation: { lat: 12.9784, lng: 77.6408 },
        dropLocation: { lat: 12.9352, lng: 77.6245 },
        pickupOTP: '482910',
        deliveryOTP: '930184',
        status: 'delivered',
        claimedAt: new Date(now - 9 * 60 * 60 * 1000),
        pickedUpAt: new Date(now - 8 * 60 * 60 * 1000),
        deliveredAt: new Date(now - 7 * 60 * 60 * 1000),
      },
      {
        listingId: listings[1]._id,
        donorId: donor2._id,
        ngoId: ngo2._id,
        volunteerId: null,
        claimedServings: 20,
        donorPhone: donor2.phone,
        ngoPhone: ngo2.phone,
        pickupAddress: listings[1].pickupAddress,
        dropAddress: {
          streetAddress: ngo2.streetAddress,
          landmark: ngo2.landmark,
          city: ngo2.city,
          state: ngo2.state,
          pincode: ngo2.pincode,
        },
        pickupLocation: { lat: 12.9299, lng: 77.5838 },
        dropLocation: { lat: 13.0031, lng: 77.5703 },
        pickupOTP: '517293',
        deliveryOTP: '628401',
        isPriorityPickup: true,
        deliveryFeeInr: 100,
        status: 'claimed',
        claimedAt: new Date(now - 30 * 60 * 1000),
      },
    ]);

    await Feedback.create({
      donationId: deliveredDonation._id,
      fromUserId: ngo1._id,
      toUserId: donor1._id,
      rating: 5,
      foodQualityScore: 5,
      comments: 'Warm, hygienic, and packed carefully. Thank you Green Leaf Bistro!',
    });

    console.log('📢 Creating sample urgent requirement...');
    await UrgentNeed.create({
      ngoId: ngo1._id,
      title: 'Need 40 Veg Dinner Meals for Children',
      description: 'Hosting an evening community study session and need warm vegetarian meals.',
      servingsNeeded: 40,
      dietaryType: 'veg',
      neededBy: new Date(now + 5 * 60 * 60 * 1000),
      city: ngo1.city,
      pincode: ngo1.pincode,
      contactPhone: ngo1.phone,
      status: 'open',
    });

    console.log('♻️  Creating sample compost listings...');
    const compostListings = await CompostListing.create([
      {
        donorId: donor1._id,
        title: 'Organic Kitchen Prep Scraps & Vegetable Peels',
        estimatedWeightKg: 45,
        pricePerKgInr: 8,
        totalPriceInr: 360,
        pickupAddress: {
          streetAddress: donor1.streetAddress,
          landmark: donor1.landmark,
          city: donor1.city,
          state: donor1.state,
          pincode: donor1.pincode,
        },
        contactPhone: donor1.phone,
        pickupLocation: { lat: 12.9784, lng: 77.6408 },
        status: 'available',
      },
      {
        donorId: donor2._id,
        title: 'Expired Bakery Dough & Grain Waste',
        estimatedWeightKg: 60,
        pricePerKgInr: 10,
        totalPriceInr: 600,
        pickupAddress: {
          streetAddress: donor2.streetAddress,
          landmark: donor2.landmark,
          city: donor2.city,
          state: donor2.state,
          pincode: donor2.pincode,
        },
        contactPhone: donor2.phone,
        pickupLocation: { lat: 12.9299, lng: 77.5838 },
        status: 'available',
      },
    ]);

    console.log('💳 Creating historical demo payments & subscription...');
    const subPayment = await Payment.create({
      userId: donor1._id,
      type: 'saas_subscription',
      amountInr: 999,
      platformFeeInr: 999,
      netAmountInr: 999,
      paymentMethod: 'demo_card',
      demoTransactionId: 'TXN-DEMO-SUB101',
      status: 'paid',
      receiptNumber: 'RCPT-2026-SUB101',
      donorName: donor1.name,
      donorEmail: donor1.email,
      createdAt: new Date(now - 5 * 24 * 60 * 60 * 1000),
    });

    await Subscription.create({
      donorId: donor1._id,
      plan: 'pro',
      priceInr: 999,
      billingCycle: 'monthly',
      startDate: new Date(now - 5 * 24 * 60 * 60 * 1000),
      endDate: new Date(now + 25 * 24 * 60 * 60 * 1000),
      status: 'active',
      paymentId: subPayment._id,
    });
    await User.findByIdAndUpdate(donor1._id, {
      $set: { subscriptionPlan: 'pro', subscriptionExpiresAt: new Date(now + 25 * 24 * 60 * 60 * 1000) },
    });

    await Payment.create([
      {
        userId: null,
        type: 'monetary_donation',
        amountInr: 500,
        platformFeeInr: 0,
        netAmountInr: 500,
        paymentMethod: 'demo_upi',
        demoTransactionId: 'TXN-DEMO-DON201',
        status: 'paid',
        receiptNumber: 'RCPT-2026-DON201',
        purpose: 'NGO Meals Fund',
        donorName: 'Rohan Sharma',
        donorEmail: 'rohan@example.com',
        createdAt: new Date(now - 3 * 24 * 60 * 60 * 1000),
      },
      {
        userId: donor2._id,
        type: 'delivery_fee',
        relatedEntityId: listings[1]._id,
        amountInr: 100,
        platformFeeInr: 100,
        netAmountInr: 100,
        paymentMethod: 'demo_upi',
        demoTransactionId: 'TXN-DEMO-DEL301',
        status: 'paid',
        receiptNumber: 'RCPT-2026-DEL301',
        donorName: donor2.name,
        donorEmail: donor2.email,
        createdAt: new Date(now - 2 * 24 * 60 * 60 * 1000),
      },
      {
        userId: compostPartner._id,
        type: 'compost_order',
        relatedEntityId: compostListings[0]._id,
        amountInr: 450,
        platformFeeInr: 22.5,
        netAmountInr: 427.5,
        paymentMethod: 'demo_netbanking',
        demoTransactionId: 'TXN-DEMO-CMP401',
        status: 'paid',
        receiptNumber: 'RCPT-2026-CMP401',
        donorName: compostPartner.name,
        donorEmail: compostPartner.email,
        createdAt: new Date(now - 1 * 24 * 60 * 60 * 1000),
      },
    ]);

    console.log('\n✅ Seed completed successfully!');
    console.log('-----------------------------------------');
    console.log('Demo Accounts (Password for all: password123):');
    console.log(`  Admin:      ${admin.email}`);
    console.log(`  Donor 1:    ${donor1.email}`);
    console.log(`  Donor 2:    ${donor2.email}`);
    console.log(`  NGO 1:      ${ngo1.email}`);
    console.log(`  NGO 2:      ${ngo2.email}`);
    console.log(`  Volunteer1: ${vol1.email}`);
    console.log(`  Volunteer2: ${vol2.email}`);
    console.log(`  Compost:    ${compostPartner.email}`);
    console.log('-----------------------------------------');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
};

seedData();
