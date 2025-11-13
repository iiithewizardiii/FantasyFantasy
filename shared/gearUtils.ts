/**
 * Shared utility functions for gear name generation and identification
 * Used by both frontend (Collection, All Gear pages) and backend (analytics, storage)
 * 
 * COMPATIBILITY: Handles both legacy forge gear and new CMS gear formats
 */

export interface GearAffix {
  subsection?: 'modifier' | 'prefix' | 'item' | 'suffix' | 'legendary' | 'radiant';
  type?: 'modifier' | 'prefix' | 'item' | 'suffix' | 'legendary' | 'radiant';
  name: string;
  effects?: any;
}

export interface GearPayload {
  section?: 'weapon' | 'armor' | 'item';
  category?: 'weapon' | 'armor' | 'item';
  baseItemId?: number;
  affixes: GearAffix[];
}

/**
 * Normalizes gear payload to handle both legacy and new formats
 * Legacy format: { section: "weapon", affixes: [{ subsection: "item", ... }] }
 * New format: { category: "weapon", affixes: [{ type: "modifier", ... }] }
 */
function normalizeGearPayload(gearPayload: any): any {
  if (!gearPayload) return null;
  
  return {
    ...gearPayload,
    section: gearPayload.section || gearPayload.category,
    affixes: (gearPayload.affixes || []).map((affix: any) => ({
      ...affix,
      subsection: affix.subsection || affix.type
    }))
  };
}

/**
 * Constructs a display name for gear from its affixes
 * Examples:
 * - 1 affix: "Sword" (just item name)
 * - 2+ affixes: "+1 Balanced Bastard Sword of Poison"
 * - Legendary: "Radiant? Legendary" (e.g., "Forgiveness" or "Radiant Forgiveness")
 */
export function getGearName(gearPayload: any): string {
  console.log('[getGearName] Input gearPayload:', JSON.stringify(gearPayload));
  const normalized = normalizeGearPayload(gearPayload);
  console.log('[getGearName] Normalized:', JSON.stringify(normalized));
  if (!normalized || !normalized.affixes || normalized.affixes.length === 0) {
    console.log('[getGearName] Returning Unknown Gear - normalized:', !!normalized, 'has affixes:', !!normalized?.affixes, 'affix count:', normalized?.affixes?.length);
    return 'Unknown Gear';
  }
  
  const affixes = normalized.affixes;
  
  // Separate affixes by type
  const modifiers = affixes.filter((a: any) => a.subsection === 'modifier');
  const prefixes = affixes.filter((a: any) => a.subsection === 'prefix');
  const items = affixes.filter((a: any) => a.subsection === 'item');
  const suffixes = affixes.filter((a: any) => a.subsection === 'suffix');
  const legendaries = affixes.filter((a: any) => a.subsection === 'legendary');
  const radiants = affixes.filter((a: any) => a.subsection === 'radiant');
  
  // Build name based on affix types
  const parts: string[] = [];
  
  // Radiant comes first if exists
  if (radiants.length > 0) parts.push(radiants[0].name);
  
  // Legendary items (just the legendary name)
  if (legendaries.length > 0) {
    parts.push(legendaries[0].name);
    return parts.join(' ');
  }
  
  // Regular gear: modifier + prefix + item + suffix
  if (modifiers.length > 0) parts.push(modifiers[0].name);
  if (prefixes.length > 0) parts.push(prefixes[0].name);
  if (items.length > 0) parts.push(items[0].name);
  if (suffixes.length > 0) parts.push(suffixes[0].name);
  
  const finalName = parts.length > 0 ? parts.join(' ') : 'Unknown Gear';
  console.log('[getGearName] Returning:', finalName);
  return finalName;
}

/**
 * Generates a deterministic key for gear based on its affixes and section
 * This key is used to group identical gear across all users
 * Examples:
 * - "weapon:+1:Balanced:Bastard Sword:of Poison"
 * - "armor:Sturdy:Plate Mail"
 * - "weapon:Legendary:Forgiveness"
 * 
 * CRITICAL: Must be fully deterministic to prevent identical gear from fragmenting
 * Sorts by subsection first, then by name within each subsection
 */
export function getGearKey(gearPayload: any): string {
  const normalized = normalizeGearPayload(gearPayload);
  if (!normalized || !normalized.affixes || normalized.affixes.length === 0) {
    return 'unknown';
  }
  
  const section = normalized.section || 'unknown';
  const affixes = normalized.affixes;
  
  // Sort affixes deterministically: first by subsection, then by name within subsection
  const subsectionOrder = ['radiant', 'legendary', 'modifier', 'prefix', 'item', 'suffix'];
  const sortedAffixes = [...affixes].sort((a, b) => {
    const aIndex = subsectionOrder.indexOf(a.subsection);
    const bIndex = subsectionOrder.indexOf(b.subsection);
    
    // First compare by subsection order
    if (aIndex !== bIndex) {
      return aIndex - bIndex;
    }
    
    // If same subsection, sort by name for deterministic ordering
    return (a.name || '').localeCompare(b.name || '');
  });
  
  // Build key from section and affix names
  const affixNames = sortedAffixes.map((a: any) => a.name);
  return `${section}:${affixNames.join(':')}`;
}

/**
 * Gets the gear section (weapon/armor/item) from gearPayload
 */
export function getGearSection(gearPayload: any): 'weapon' | 'armor' | 'item' | 'unknown' {
  const normalized = normalizeGearPayload(gearPayload);
  return normalized?.section || 'unknown';
}

/**
 * Counts the number of affix subsections present in the gearPayload
 * Each unique subsection counts as +1:
 * - modifier (if present, +1)
 * - prefix (if present, +1)
 * - item (always present, +1)
 * - suffix (if present, +1)
 * - legendary (if present, counts as 5 for rarity)
 * - radiant (if present, counts as 5 for rarity)
 * - radiant + legendary (both present, counts as 6 for rarity)
 * 
 * Examples:
 * - "Bastard Sword" → 1 (item only)
 * - "Battleaxe of Poison" → 2 (item + suffix)
 * - "+1 Balanced Bastard Sword of Poison" → 4 (modifier + prefix + item + suffix)
 * - "Forgiveness" (legendary) → 5 (legendary rarity)
 * - "Radiant Forgiveness" (radiant + legendary) → 6 (radiant legendary rarity)
 */
export function getAffixCount(gearPayload: any): number {
  const normalized = normalizeGearPayload(gearPayload);
  if (!normalized || !normalized.affixes || normalized.affixes.length === 0) {
    return 0;
  }
  
  const affixes = normalized.affixes;
  const hasRadiant = affixes.some((a: any) => a.subsection === 'radiant');
  const hasLegendary = affixes.some((a: any) => a.subsection === 'legendary');
  
  // Radiant Legendary items (both radiant and legendary) are considered to have 6 affixes
  if (hasRadiant && hasLegendary) {
    return 6;
  }
  
  // Legendary OR Radiant items are considered to have 5 affixes for rarity purposes
  if (hasRadiant || hasLegendary) {
    return 5;
  }
  
  const uniqueSubsections = new Set(affixes.map((a: any) => a.subsection));
  
  return uniqueSubsections.size;
}

/**
 * Gets the rarity color class based on affix count
 * Used for consistent color coding across the app
 * 
 * Color Specification:
 * - 1 affix → Gray (text-gray-400)
 * - 2 affixes → Green (text-green-600)
 * - 3 affixes → Blue (text-blue-500)
 * - 4 affixes → Purple (text-purple-500)
 * - 5 affixes with legendary → Gold (text-yellow-500)
 * - 5 affixes with radiant → Red (text-red-500)
 * - 6 affixes (radiant + legendary) → Red (text-red-500)
 */
export function getGearColorClass(gearPayload: any): string {
  const normalized = normalizeGearPayload(gearPayload);
  if (!normalized || !normalized.affixes) {
    return 'text-gray-400';
  }
  
  const affixes = normalized.affixes;
  const hasRadiant = affixes.some((a: any) => a.subsection === 'radiant');
  const hasLegendary = affixes.some((a: any) => a.subsection === 'legendary');
  const affixCount = getAffixCount(gearPayload);
  
  // Radiant Legendary (5 affixes with radiant subsection)
  if (hasRadiant) return 'text-red-500';
  
  // Legendary (5 affixes with legendary subsection)
  if (hasLegendary || affixCount === 5) return 'text-yellow-500';
  
  // Standard affix counts
  if (affixCount === 1) return 'text-gray-400';
  if (affixCount === 2) return 'text-green-600';
  if (affixCount === 3) return 'text-blue-500';
  if (affixCount === 4) return 'text-purple-500';
  
  // Fallback for any other count
  return 'text-gray-400';
}

/**
 * Gets the rarity level as a number (1-6)
 * Useful for sorting by rarity
 */
export function getGearRarity(gearPayload: any): number {
  const normalized = normalizeGearPayload(gearPayload);
  if (!normalized || !normalized.affixes) return 0;
  
  const affixes = normalized.affixes;
  const hasRadiant = affixes.some((a: any) => a.subsection === 'radiant');
  
  if (hasRadiant) return 6; // Radiant (rarest)
  return Math.min(affixes.length, 5); // 1-5 based on affix count
}
