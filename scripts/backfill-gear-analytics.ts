import { db } from "../server/db";
import { inventory, gearAnalytics } from "../shared/schema";
import { getGearKey, getGearName, getGearSection } from "../shared/gearUtils";
import { eq, sql } from "drizzle-orm";

/**
 * Backfill script to populate gearKey and gear_analytics for existing inventory rows
 * 
 * This script is idempotent and safe to run multiple times.
 * It will:
 * 1. Find all inventory rows where itemType='gear' and gearKey is null
 * 2. Compute gearKey for each row and update it
 * 3. Aggregate inventory by gearKey and upsert into gear_analytics
 */
async function backfillGearAnalytics() {
  console.log("=== Starting Gear Analytics Backfill ===\n");

  try {
    // Step 1: Find all gear inventory rows without gearKey
    console.log("Step 1: Fetching inventory rows with itemType='gear'...");
    const gearInventory = await db
      .select()
      .from(inventory)
      .where(eq(inventory.itemType, 'gear'));

    console.log(`Found ${gearInventory.length} gear inventory rows\n`);

    if (gearInventory.length === 0) {
      console.log("No gear inventory rows to process. Exiting.");
      process.exit(0);
    }

    // Variables for summary reporting
    let updatedCount = 0;
    let skippedCount = 0;
    let uniqueGearCount = 0;
    let analyticsUpdated = 0;

    // Wrap ALL mutations in a single transaction for atomicity
    console.log("Starting transaction...\n");
    await db.transaction(async (tx) => {
      // Step 2: Update gearKey for each inventory row
      console.log("Step 2: Computing and updating gearKey for each row...");

      for (const row of gearInventory) {
        // Skip if already has gearKey
        if (row.gearKey) {
          skippedCount++;
          continue;
        }

        // Compute gearKey from gearPayload
        if (!row.gearPayload) {
          console.warn(`  ⚠️  Row ${row.id} has no gearPayload, skipping`);
          skippedCount++;
          continue;
        }

        const gearKey = getGearKey(row.gearPayload);

        // Update the row with computed gearKey using transaction
        await tx
          .update(inventory)
          .set({ gearKey })
          .where(eq(inventory.id, row.id));

        updatedCount++;
        if (updatedCount % 10 === 0) {
          console.log(`  Updated ${updatedCount} rows...`);
        }
      }

      console.log(`✓ Updated ${updatedCount} inventory rows with gearKey`);
      console.log(`  Skipped ${skippedCount} rows (already had gearKey or missing gearPayload)\n`);

      // Step 3: Fetch all gear inventory rows again (now with gearKey)
      console.log("Step 3: Aggregating gear by gearKey for analytics...");
      const allGearInventory = await tx
        .select()
        .from(inventory)
        .where(eq(inventory.itemType, 'gear'));

      // Group by gearKey and compute analytics
      const gearByKey = new Map<string, {
        gearPayload: any;
        totalQuantity: number;
        lastUpdatedAt: Date;
      }>();

      for (const row of allGearInventory) {
        if (!row.gearKey || !row.gearPayload) continue;

        const existing = gearByKey.get(row.gearKey);
        if (!existing) {
          gearByKey.set(row.gearKey, {
            gearPayload: row.gearPayload,
            totalQuantity: row.quantity,
            lastUpdatedAt: row.updatedAt,
          });
        } else {
          existing.totalQuantity += row.quantity;
          if (row.updatedAt > existing.lastUpdatedAt) {
            existing.lastUpdatedAt = row.updatedAt;
          }
        }
      }

      uniqueGearCount = gearByKey.size;
      console.log(`Found ${uniqueGearCount} unique gear items\n`);

      // Step 4: Upsert into gear_analytics
      console.log("Step 4: Upserting into gear_analytics table...");

      for (const [gearKey, data] of gearByKey.entries()) {
        const gearName = getGearName(data.gearPayload);
        const section = getGearSection(data.gearPayload);

        // Check if this gearKey already exists in gear_analytics
        const existing = await tx
          .select()
          .from(gearAnalytics)
          .where(eq(gearAnalytics.gearKey, gearKey))
          .limit(1);

        if (existing.length > 0) {
          // Update existing record
          await tx
            .update(gearAnalytics)
            .set({
              totalAdded: data.totalQuantity,
              lastAddedAt: data.lastUpdatedAt,
              gearName,
              section,
              gearPayload: data.gearPayload,
            })
            .where(eq(gearAnalytics.gearKey, gearKey));
        } else {
          // Insert new record
          await tx
            .insert(gearAnalytics)
            .values({
              gearKey,
              gearName,
              section,
              gearPayload: data.gearPayload,
              totalAdded: data.totalQuantity,
              lastAddedAt: data.lastUpdatedAt,
            });
        }

        analyticsUpdated++;
        if (analyticsUpdated % 10 === 0) {
          console.log(`  Processed ${analyticsUpdated} unique gear items...`);
        }
      }

      console.log(`✓ Upserted ${analyticsUpdated} records into gear_analytics\n`);
    });

    // Transaction completed successfully
    console.log("✓ Transaction committed successfully\n");

    // Summary
    console.log("=== Backfill Complete ===");
    console.log(`Summary:`);
    console.log(`  - Inventory rows updated: ${updatedCount}`);
    console.log(`  - Inventory rows skipped: ${skippedCount}`);
    console.log(`  - Unique gear items: ${uniqueGearCount}`);
    console.log(`  - Analytics records upserted: ${analyticsUpdated}`);
    console.log(`  - All changes committed atomically`);

    process.exit(0);
  } catch (error) {
    console.error("\n❌ Fatal error during backfill:", error);
    console.error("⚠️  Transaction rolled back - no changes were made to the database");
    process.exit(1);
  }
}

backfillGearAnalytics().catch((error) => {
  console.error("Unhandled error:", error);
  process.exit(1);
});
