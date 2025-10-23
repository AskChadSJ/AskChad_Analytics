/**
 * AskChad Analytics - Database Migration Deployment Script
 *
 * Uses Supabase exec_sql function to deploy migrations
 * Based on Networking 360 V2 deployment approach
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

// Validate environment variables
if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ Error: Missing Supabase credentials in .env file');
  console.error('Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

// Initialize Supabase client with service role key
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

/**
 * Execute SQL using Supabase exec_sql function
 * IMPORTANT: Parameter name is "query" not "sql"
 */
async function executeSql(sql) {
  console.log('📤 Sending SQL to Supabase...');

  const { data, error } = await supabase.rpc('exec_sql', { query: sql });

  if (error) {
    throw new Error(`Supabase error: ${error.message || JSON.stringify(error)}`);
  }

  return data;
}

/**
 * Deploy a single migration file
 */
async function deployMigration(filename) {
  const migrationPath = path.join(__dirname, '../migrations', filename);

  if (!fs.existsSync(migrationPath)) {
    throw new Error(`Migration file not found: ${filename}`);
  }

  console.log(`\n📄 Reading migration: ${filename}`);
  const sql = fs.readFileSync(migrationPath, 'utf8');

  console.log(`📊 SQL length: ${sql.length} characters`);
  console.log(`🚀 Deploying ${filename}...`);

  try {
    const result = await executeSql(sql);
    console.log(`✅ ${filename} deployed successfully`);

    if (result && result.status) {
      console.log(`   ${result.status}`);
    }

    return true;
  } catch (error) {
    console.error(`❌ Failed to deploy ${filename}`);
    throw error;
  }
}

/**
 * Main deployment function
 */
async function deployMigrations() {
  console.log('╔═══════════════════════════════════════════════════════════╗');
  console.log('║  AskChad Analytics - Database Migration Deployment       ║');
  console.log('╚═══════════════════════════════════════════════════════════╝\n');

  console.log(`🔗 Supabase URL: ${process.env.NEXT_PUBLIC_SUPABASE_URL}`);
  console.log(`🔑 Using service role key: ${process.env.SUPABASE_SERVICE_ROLE_KEY.substring(0, 20)}...\n`);

  // List of migrations to deploy (in order)
  const migrations = [
    '001_initial_schema.sql'
  ];

  console.log(`📋 Migrations to deploy: ${migrations.length}\n`);

  let successCount = 0;
  let failCount = 0;

  for (const migration of migrations) {
    try {
      await deployMigration(migration);
      successCount++;
    } catch (error) {
      console.error(`\n❌ Error in ${migration}:`);
      console.error(error.message);
      failCount++;

      // Stop on first error
      console.log('\n⚠️  Stopping deployment due to error');
      break;
    }
  }

  // Summary
  console.log('\n╔═══════════════════════════════════════════════════════════╗');
  console.log('║  Deployment Summary                                       ║');
  console.log('╚═══════════════════════════════════════════════════════════╝');
  console.log(`✅ Successful: ${successCount}`);
  console.log(`❌ Failed: ${failCount}`);
  console.log(`📊 Total: ${migrations.length}\n`);

  if (failCount > 0) {
    console.log('⚠️  Some migrations failed. Please check the errors above.');
    process.exit(1);
  } else {
    console.log('🎉 All migrations deployed successfully!\n');
    process.exit(0);
  }
}

// Run deployment
deployMigrations().catch(error => {
  console.error('\n💥 Unexpected error:');
  console.error(error);
  process.exit(1);
});
