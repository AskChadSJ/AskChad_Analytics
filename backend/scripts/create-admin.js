/**
 * Create Platform Admin User
 */

import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

// User details
const email = 'chad@askchad.net';
const name = 'Chad Lukens';
const role = 'platform_admin';

// Generate secure random password
const generatePassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';
  let password = '';
  for (let i = 0; i < 16; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
};

async function createAdmin() {
  console.log('╔═══════════════════════════════════════════════════════════╗');
  console.log('║  Creating Platform Admin User                            ║');
  console.log('╚═══════════════════════════════════════════════════════════╝\n');

  // Generate password
  const password = generatePassword();
  console.log('🔑 Generated secure password');

  // Hash password
  const saltRounds = 10;
  const password_hash = await bcrypt.hash(password, saltRounds);
  console.log('🔒 Password hashed with bcrypt');

  // Insert user
  const { data, error } = await supabase
    .from('users')
    .insert({
      email,
      password_hash,
      name,
      role
    })
    .select()
    .single();

  if (error) {
    console.error('❌ Error creating user:', error.message);

    if (error.code === '23505') {
      console.log('\n⚠️  User with this email already exists');
    }

    process.exit(1);
  }

  console.log('✅ User created successfully!\n');
  console.log('╔═══════════════════════════════════════════════════════════╗');
  console.log('║  USER CREDENTIALS                                        ║');
  console.log('╚═══════════════════════════════════════════════════════════╝');
  console.log(`📧 Email:    ${email}`);
  console.log(`👤 Name:     ${name}`);
  console.log(`🔑 Password: ${password}`);
  console.log(`👑 Role:     ${role}`);
  console.log(`🆔 ID:       ${data.id}`);
  console.log('\n⚠️  IMPORTANT: Save these credentials securely!');
  console.log('The password cannot be retrieved again.\n');
}

createAdmin();
