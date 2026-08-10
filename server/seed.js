require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Service = require('./models/Service');

const services = [
  { name: 'Full Home Cleaning', category: 'Cleaning', basePrice: 599, icon: '🧹', description: 'Deep cleaning for your entire home including all rooms, kitchen, and bathrooms.', estimatedDuration: '3-4 hours' },
  { name: 'Kitchen Cleaning', category: 'Cleaning', basePrice: 349, icon: '🍳', description: 'Thorough kitchen cleaning including appliances, tiles, and sink.', estimatedDuration: '1-2 hours' },
  { name: 'Bathroom Cleaning', category: 'Cleaning', basePrice: 249, icon: '🚿', description: 'Deep bathroom scrub including toilet, tiles, mirror, and fixtures.', estimatedDuration: '1 hour' },
  { name: 'Pipe Leak Repair', category: 'Plumbing', basePrice: 399, icon: '🔧', description: 'Fix leaking pipes, joints, and connections.', estimatedDuration: '1-2 hours' },
  { name: 'Tap / Faucet Repair', category: 'Plumbing', basePrice: 249, icon: '🚰', description: 'Repair or replace dripping taps, faucets, and mixers.', estimatedDuration: '30-60 mins' },
  { name: 'Drain Unclogging', category: 'Plumbing', basePrice: 349, icon: '🪣', description: 'Clear blocked drains in kitchen, bathroom, or floor.', estimatedDuration: '1-2 hours' },
  { name: 'Fan / Switch Repair', category: 'Electrical', basePrice: 299, icon: '💡', description: 'Repair ceiling fans, switches, sockets, and wiring issues.', estimatedDuration: '1-2 hours' },
  { name: 'AC Service & Gas Refill', category: 'AC Service', basePrice: 799, icon: '❄️', description: 'Full AC servicing including filter cleaning, coil wash, and gas refill.', estimatedDuration: '2-3 hours' },
  { name: 'AC Installation', category: 'AC Service', basePrice: 999, icon: '🌬️', description: 'Professional AC installation with testing and optimization.', estimatedDuration: '3-4 hours' },
  { name: 'Garden Trimming', category: 'Gardening', basePrice: 449, icon: '🌿', description: 'Lawn mowing, hedge trimming, and garden cleanup.', estimatedDuration: '2-3 hours' },
  { name: 'Wall Painting', category: 'Painting', basePrice: 1499, icon: '🎨', description: 'Professional interior wall painting with premium paints.', estimatedDuration: '1-2 days' },
  { name: 'Door / Window Repair', category: 'Carpentry', basePrice: 399, icon: '🚪', description: 'Fix squeaky hinges, broken locks, and damaged frames.', estimatedDuration: '1-2 hours' },
  { name: 'Sofa / Mattress Cleaning', category: 'Cleaning', basePrice: 499, icon: '🛋️', description: 'Steam cleaning for sofas, mattresses, and upholstery.', estimatedDuration: '2-3 hours' },
  { name: 'Inverter / Battery Service', category: 'Electrical', basePrice: 349, icon: '🔋', description: 'Inverter troubleshooting, battery check, and maintenance.', estimatedDuration: '1-2 hours' },
  { name: 'Pest Control', category: 'Pest Control', basePrice: 699, icon: '🪲', description: 'Comprehensive pest control treatment for all household pests.', estimatedDuration: '2-3 hours' },
  { name: 'CCTV Installation', category: 'Electrical', basePrice: 1299, icon: '📷', description: 'Install and configure CCTV cameras with remote access setup.', estimatedDuration: '3-4 hours' },
];

const workers = [
  { name: 'Rajesh Kumar', email: 'rajesh@worker.com', password: 'worker123', role: 'worker', phone: '9876543210', serviceCategory: 'Cleaning', rating: 4.8, totalJobs: 142, hourlyRate: 250, bio: '5+ years in professional home cleaning. Reliable and thorough.', experience: 5 },
  { name: 'Suresh Babu', email: 'suresh@worker.com', password: 'worker123', role: 'worker', phone: '9876543211', serviceCategory: 'Plumbing', rating: 4.7, totalJobs: 98, hourlyRate: 350, bio: 'Expert plumber with 4 years of experience. Quick and reliable.', experience: 4 },
  { name: 'Vikram Singh', email: 'vikram@worker.com', password: 'worker123', role: 'worker', phone: '9876543212', serviceCategory: 'Electrical', rating: 4.9, totalJobs: 215, hourlyRate: 400, bio: 'Certified electrician. Safety-first approach with 7 years experience.', experience: 7 },
  { name: 'Mohan Das', email: 'mohan@worker.com', password: 'worker123', role: 'worker', phone: '9876543213', serviceCategory: 'AC Service', rating: 4.6, totalJobs: 76, hourlyRate: 450, bio: 'AC specialist. Expert in all brands — Samsung, LG, Daikin, Voltas.', experience: 3 },
  { name: 'Priya Nair', email: 'priya@worker.com', password: 'worker123', role: 'worker', phone: '9876543214', serviceCategory: 'Cleaning', rating: 4.9, totalJobs: 189, hourlyRate: 280, bio: 'Detail-oriented cleaner. Specializes in deep cleaning and sanitization.', experience: 6 },
  { name: 'Amit Sharma', email: 'amit@worker.com', password: 'worker123', role: 'worker', phone: '9876543215', serviceCategory: 'Painting', rating: 4.7, totalJobs: 63, hourlyRate: 500, bio: 'Professional painter with expertise in interior and exterior painting.', experience: 5 },
  { name: 'Deepak Yadav', email: 'deepak@worker.com', password: 'worker123', role: 'worker', phone: '9876543216', serviceCategory: 'Carpentry', rating: 4.5, totalJobs: 54, hourlyRate: 380, bio: 'Skilled carpenter. Expert in furniture repair and custom woodwork.', experience: 4 },
  { name: 'Lakshmi Devi', email: 'lakshmi@worker.com', password: 'worker123', role: 'worker', phone: '9876543217', serviceCategory: 'Gardening', rating: 4.8, totalJobs: 87, hourlyRate: 300, bio: 'Passionate gardener. Keeps your garden healthy and beautiful.', experience: 6 },
];

const testUser = {
  name: 'Test User',
  email: 'user@test.com',
  password: 'user123',
  role: 'user',
  phone: '9000000001',
};

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await Service.deleteMany({});
    await User.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // Seed services
    await Service.insertMany(services);
    console.log(`✅ Seeded ${services.length} services`);

    // Seed workers (passwords will be hashed via pre-save hook)
    for (const w of workers) {
      await User.create(w);
    }
    console.log(`✅ Seeded ${workers.length} workers`);

    // Seed test user
    await User.create(testUser);
    console.log('✅ Created test user');

    console.log('\n📋 Test Credentials:');
    console.log('   User  → email: user@test.com     | password: user123');
    console.log('   Worker→ email: rajesh@worker.com | password: worker123');
    console.log('\n🎉 Seed complete!\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  }
};

seed();
