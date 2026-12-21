import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://Nelson:W9qVs0r44OFqa3n8@cluster0.pg9c7ou.mongodb.net/afrochinatrade';

// Define User Schema
const UserSchema = new mongoose.Schema({
  name: String,
  email: { type: String, lowercase: true },
  password: String,
  phone: String,
  role: String,
  status: String,
  emailVerified: Boolean,
  createdAt: Date,
  updatedAt: Date,
}, { strict: false });

const User = mongoose.models.User || mongoose.model('User', UserSchema);

async function checkAdminAccount() {
  try {
    console.log('🔍 Connecting to production MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to production database\n');

    // Find admin user
    const admin = await User.findOne({ email: 'admin@afrochinatrade.com' });

    if (!admin) {
      console.log('❌ NO ADMIN ACCOUNT FOUND!');
      console.log('   Email: admin@afrochinatrade.com does not exist in database\n');
      
      // Check if there are ANY admin users
      const anyAdmins = await User.find({ role: 'admin' });
      if (anyAdmins.length > 0) {
        console.log(`📋 Found ${anyAdmins.length} admin account(s) with different emails:`);
        anyAdmins.forEach(a => {
          console.log(`   - ${a.email} (status: ${a.status})`);
        });
      } else {
        console.log('📋 No admin accounts found in database at all');
      }
      return;
    }

    console.log('✅ ADMIN ACCOUNT FOUND');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`   Email:    ${admin.email}`);
    console.log(`   Name:     ${admin.name}`);
    console.log(`   Role:     ${admin.role}`);
    console.log(`   Status:   ${admin.status}`);
    console.log(`   Verified: ${admin.emailVerified}`);
    console.log(`   Created:  ${admin.createdAt}`);
    console.log(`   ID:       ${admin._id}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // Test password
    const testPassword = 'Admin123!@#';
    console.log(`🔐 Testing password: "${testPassword}"`);
    
    const isMatch = await bcrypt.compare(testPassword, admin.password);
    
    if (isMatch) {
      console.log('✅ PASSWORD MATCHES! Admin can login with this password\n');
    } else {
      console.log('❌ PASSWORD DOES NOT MATCH!');
      console.log('   The stored password hash does not match "Admin123!@#"\n');
      
      // Offer to reset password
      console.log('🔧 Would you like to reset the admin password?');
      console.log('   Run this script with --reset flag to reset password\n');
      
      if (process.argv.includes('--reset')) {
        console.log('🔨 Resetting admin password...');
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(testPassword, salt);
        
        await User.updateOne(
          { email: 'admin@afrochinatrade.com' },
          { 
            password: hashedPassword,
            status: 'active',
            emailVerified: true,
            updatedAt: new Date()
          }
        );
        
        console.log('✅ Password reset successfully!');
        console.log('   Admin can now login with: Admin123!@#\n');
      }
    }

    // Check if there are multiple accounts with same email (case issue)
    const duplicates = await User.find({ email: /admin@afrochinatrade\.com/i });
    if (duplicates.length > 1) {
      console.log(`⚠️  Found ${duplicates.length} accounts with similar email (case variations):`);
      duplicates.forEach(d => {
        console.log(`   - ${d.email} (${d._id})`);
      });
    }

  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from database');
  }
}

// Run the check
checkAdminAccount()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Failed:', error);
    process.exit(1);
  });
