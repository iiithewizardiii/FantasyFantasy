import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';

// Configure neon for WebSocket support
neonConfig.webSocketConstructor = ws;

// Create PostgreSQL pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const migrateEffectTargetField = async () => {
  const client = await pool.connect();
  
  try {
    console.log('Starting migration to add target field to ability_effects table...');
    
    // Begin transaction
    await client.query('BEGIN');
    
    // Check if the enum type exists first
    const enumCheck = await client.query(
      "SELECT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'effect_target') AS exists"
    );
    
    // Create the enum type if it doesn't exist
    if (!enumCheck.rows[0].exists) {
      console.log('Creating effect_target enum type...');
      await client.query(
        "CREATE TYPE effect_target AS ENUM ('enemy', 'self', 'party')"
      );
    }
    
    // Check if the target column already exists
    const columnCheck = await client.query(
      "SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ability_effects' AND column_name = 'target') AS exists"
    );
    
    // Add the column if it doesn't exist
    if (!columnCheck.rows[0].exists) {
      console.log('Adding target column to ability_effects table...');
      await client.query(
        "ALTER TABLE ability_effects ADD COLUMN target effect_target NOT NULL DEFAULT 'enemy'"
      );
      console.log('Column added successfully.');
    } else {
      console.log('Target column already exists.');
    }
    
    // Commit transaction
    await client.query('COMMIT');
    console.log('Migration completed successfully.');
    
  } catch (error) {
    // Rollback transaction on error
    await client.query('ROLLBACK');
    console.error('Migration failed:', error);
    throw error;
  } finally {
    // Release client back to pool
    client.release();
  }
}

// Run the migration
migrateEffectTargetField()
  .then(() => {
    console.log('Migration script completed.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration script failed:', error);
    process.exit(1);
  });