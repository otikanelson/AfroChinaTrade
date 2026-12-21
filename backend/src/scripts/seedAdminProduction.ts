import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// MongoDB connection string - USE YOUR PRODUCTION DATABASE
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://Nelson:W9qVs0r44OFqa3n8@cluster0.pg9c7ou.mongodb.net/afrochinatrade';

const adminUser = {
  name: 'System Administrator',
  email: 'admin@afrochinatrade.com',
  password: 'Admin123!@#',
  phone: '+1234567890',
  role: 'admin',
  status: 'active',
  emailVerified: true,
  addresses: [
    {
      type: 'billing',
      fullName: 'System Administrator',
      phone: '+1234567890',
      street: '123 Admin Street',
      city: 'Admin City',
      state: 'Admin State',
      country: 'Admin Country',
      postalCode: '12345',
      isDefault: true
    }
  ],
};

// Define User Schema inline (to avoid import issues)
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  phone: String,
  role: { type: String, enum: ['customer', 'seller', 'admin', 'super_admin'], default: 'customer' },
  status: { type: String, enum: ['active', 'inactive', 'suspended', 'blocked', 'deleted'], default: 'active' },
  emailVerified: { type: Boolean, default: false },
  addresses: [
    {
      type: { type: String, enum: ['shipping', 'billing'] },
      fullName: String,
      phone: String,
      street: String,
      city: String,
      state: String,
      country: String,
      postalCode: String,
      isDefault: Boolean,
    }
  ],
  avatar: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Hash password before saving
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error: any) {
    next(error);
  }
});

const User = mongoose.models.User || mongoose.model('User', UserSchema);

async function seedAdminToProduction() {
  try {
    console.log('🌱 Connecting to production MongoDB...');
    console.log(`   Database: ${MONGODB_URI.split('@')[1]?.split('?')[0]}`);
    
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to production database');

    // Check if admin user already exists
    const existingAdmin = await User.findOne({ email: adminUser.email });

    if (existingAdmin) {
      console.log(`⚠️  Admin user already exists:`);
      console.log(`   - Email: ${existingAdmin.email}`);
      console.log(`   - Role: ${existingAdmin.role}`);
      console.log(`   - Status: ${existingAdmin.status}`);
      console.log(`   - Created: ${existingAdmin.createdAt}`);
      console.log('\n✅ No action needed - admin user is already in production database');
      return;
    }

    console.log('\n🔨 Creating admin user in production...');

    // Create admin user (password will be hashed by pre-save hook)
    const admin = new User(adminUser);
    await admin.save();

    console.log('\n✅ Successfully created admin user in PRODUCTION');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('   📧 Email:    admin@afrochinatrade.com');
    console.log('   🔑 Password: Admin123!@#');
    console.log('   👤 Role:     admin');
    console.log('   ✅ Status:   active');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n⚠️  IMPORTANT: You can now log in with these credentials!');

  } catch (error) {
    console.error('\n❌ Error seeding admin user:', error);
    throw error;
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from database');
  }
}

// Run the seeding
seedAdminToProduction()
  .then(() => {
    console.log('\n🎉 Admin user seeding completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Admin user seeding failed:', error);
    process.exit(1);
  });
