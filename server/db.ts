import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "@shared/schema";

// Use Supabase connection string from environment variables
let connectionString: string;

if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
  // Construct Supabase connection string
  const supabaseUrl = process.env.SUPABASE_URL.replace('https://', '');
  const supabaseId = supabaseUrl.split('.')[0];
  connectionString = `postgresql://postgres:${process.env.SUPABASE_SERVICE_ROLE_KEY}@db.${supabaseId}.supabase.co:5432/postgres`;
} else if (process.env.DATABASE_URL) {
  // Fallback to DATABASE_URL if available
  connectionString = process.env.DATABASE_URL;
} else {
  throw new Error(
    "Either SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set, or DATABASE_URL must be set.",
  );
}

// Configure pool with better connection management
export const pool = new Pool({ 
  connectionString,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Add error handler for the pool
pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

export const db = drizzle({ client: pool, schema });
