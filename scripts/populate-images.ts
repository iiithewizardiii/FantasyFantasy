import { db } from "../server/db";
import { characters, npcs, abilities, images } from "../shared/schema";
import { sql } from "drizzle-orm";

async function populateImages() {
  console.log("Starting to populate images library...");

  // Get all character portraits
  const characterPortraits = await db
    .select({ id: characters.id, name: characters.name, portrait: characters.portrait })
    .from(characters)
    .where(sql`${characters.portrait} IS NOT NULL AND ${characters.portrait} != ''`);

  // Get all NPC portraits
  const npcPortraits = await db
    .select({ id: npcs.id, name: npcs.name, portrait: npcs.portrait })
    .from(npcs)
    .where(sql`${npcs.portrait} IS NOT NULL AND ${npcs.portrait} != ''`);

  // Get all ability thumbnails
  const abilityThumbnails = await db
    .select({ id: abilities.id, name: abilities.name, thumbnail: abilities.thumbnail })
    .from(abilities)
    .where(sql`${abilities.thumbnail} IS NOT NULL AND ${abilities.thumbnail} != ''`);

  const imagesToInsert: Array<{ name: string; description: string; imageData: string; category: string }> = [];

  // Process character portraits
  for (const char of characterPortraits) {
    if (char.portrait) {
      imagesToInsert.push({
        name: `${char.name} Portrait`,
        description: `Portrait for character: ${char.name}`,
        imageData: char.portrait,
        category: "Character"
      });
    }
  }

  // Process NPC portraits
  for (const npc of npcPortraits) {
    if (npc.portrait) {
      imagesToInsert.push({
        name: `${npc.name} Portrait`,
        description: `Portrait for NPC: ${npc.name}`,
        imageData: npc.portrait,
        category: "NPC"
      });
    }
  }

  // Process ability thumbnails
  for (const ability of abilityThumbnails) {
    if (ability.thumbnail) {
      imagesToInsert.push({
        name: `${ability.name} Icon`,
        description: `Icon for ability: ${ability.name}`,
        imageData: ability.thumbnail,
        category: "Item"
      });
    }
  }

  // Remove duplicates based on imageData
  const uniqueImages = imagesToInsert.filter((image, index, self) =>
    index === self.findIndex((t) => t.imageData === image.imageData)
  );

  console.log(`Found ${uniqueImages.length} unique images to insert`);

  // Insert images into the database
  if (uniqueImages.length > 0) {
    await db.insert(images).values(uniqueImages);
    console.log(`Successfully inserted ${uniqueImages.length} images into the library`);
  } else {
    console.log("No images to insert");
  }

  process.exit(0);
}

populateImages().catch((error) => {
  console.error("Error populating images:", error);
  process.exit(1);
});
