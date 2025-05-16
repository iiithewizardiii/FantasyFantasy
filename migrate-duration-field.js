// Script to migrate the duration field from abilities to ability_effects
const { pool, db } = require('./server/db');
const { abilities, abilityEffects } = require('./shared/schema');
const { eq } = require('drizzle-orm');

async function migrateDurationField() {
  console.log('Starting duration field migration...');
  
  try {
    // 1. Get all abilities with their duration
    const allAbilities = await db.select().from(abilities);
    console.log(`Found ${allAbilities.length} abilities to process`);
    
    // 2. For each ability, update all of its effects with the ability's duration
    for (const ability of allAbilities) {
      const abilityDuration = ability.duration || 1;
      console.log(`Processing ability ${ability.id}: ${ability.name} with duration ${abilityDuration}`);
      
      // Get all effects for this ability
      const effects = await db.select().from(abilityEffects).where(eq(abilityEffects.abilityId, ability.id));
      console.log(`  Found ${effects.length} effects for ability ${ability.id}`);
      
      // Update each effect with the ability's duration
      for (const effect of effects) {
        await db
          .update(abilityEffects)
          .set({ duration: abilityDuration })
          .where(eq(abilityEffects.id, effect.id));
        console.log(`  Updated effect ${effect.id} with duration ${abilityDuration}`);
      }
      
      if (effects.length === 0) {
        console.log(`  No effects found for ability ${ability.id}, no updates needed`);
      }
    }
    
    console.log('Duration field migration completed successfully!');
  } catch (error) {
    console.error('Error during duration field migration:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run the migration
migrateDurationField().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});