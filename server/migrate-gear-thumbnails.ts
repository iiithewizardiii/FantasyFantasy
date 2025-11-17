import { db } from './db.js';
import { inventory, gearEffects } from '../shared/schema.js';
import { eq } from 'drizzle-orm';

async function migrateGearThumbnails() {
  console.log('Starting gear thumbnail migration...');
  
  try {
    // Fetch all gear items from inventory
    const allGearItems = await db
      .select()
      .from(inventory)
      .where(eq(inventory.itemType, 'gear'));
    
    console.log(`Found ${allGearItems.length} gear items in inventory`);
    
    // Fetch all gear effects to build a lookup map
    const allGearEffects = await db.select().from(gearEffects);
    
    // Create lookup map: key = "name|subsection", value = gear effect
    const effectsMap = new Map<string, typeof allGearEffects[0]>();
    allGearEffects.forEach(effect => {
      const key = `${effect.name}|${effect.subsection}`;
      effectsMap.set(key, effect);
    });
    
    console.log(`Loaded ${allGearEffects.length} gear effects for lookup`);
    
    let updatedCount = 0;
    let skippedCount = 0;
    
    // Process each gear item
    for (const item of allGearItems) {
      if (!item.gearPayload || typeof item.gearPayload !== 'object') {
        console.log(`Skipping item ${item.id}: no valid gearPayload`);
        skippedCount++;
        continue;
      }
      
      const gearPayload = item.gearPayload as any;
      
      if (!Array.isArray(gearPayload.affixes)) {
        console.log(`Skipping item ${item.id}: no affixes array`);
        skippedCount++;
        continue;
      }
      
      let modified = false;
      
      // Update each affix with thumbnailId if missing
      for (const affix of gearPayload.affixes) {
        // Skip if already has thumbnailId
        if (affix.thumbnailId !== undefined) {
          continue;
        }
        
        // Look up the gear effect
        const key = `${affix.name}|${affix.subsection}`;
        const gearEffect = effectsMap.get(key);
        
        if (gearEffect && gearEffect.thumbnailId) {
          affix.thumbnailId = gearEffect.thumbnailId;
          modified = true;
          console.log(`  Added thumbnailId ${gearEffect.thumbnailId} to affix "${affix.name}" (${affix.subsection})`);
        }
      }
      
      // Update the database if modified
      if (modified) {
        await db
          .update(inventory)
          .set({ gearPayload })
          .where(eq(inventory.id, item.id));
        
        updatedCount++;
        console.log(`Updated item ${item.id}`);
      } else {
        skippedCount++;
      }
    }
    
    console.log('\n=== Migration Complete ===');
    console.log(`Updated: ${updatedCount} items`);
    console.log(`Skipped: ${skippedCount} items`);
    console.log(`Total: ${allGearItems.length} items`);
    
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  }
}

// Run the migration
migrateGearThumbnails()
  .then(() => {
    console.log('Migration script finished successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration script failed:', error);
    process.exit(1);
  });
