import { useState, useEffect } from "react";
import { CharacterFormValues, Ability, Trait } from "@shared/schema";
import { useQuery } from "@tanstack/react-query";

interface CharacterPreviewProps {
  character: CharacterFormValues;
  portraitUrl?: string;
}

// Interfaces for the resolved ability and trait names
interface ResolvedAbility {
  id: number;
  name: string;
}

interface ResolvedTrait {
  id: number;
  name: string;
}

export default function CharacterPreview({ character, portraitUrl }: CharacterPreviewProps) {
  // State for storing resolved ability and trait names
  const [resolvedAbilities, setResolvedAbilities] = useState<ResolvedAbility[]>([]);
  const [resolvedTraits, setResolvedTraits] = useState<ResolvedTrait[]>([]);

  // Fetch all abilities
  const { data: abilities = [] } = useQuery<Ability[]>({
    queryKey: ["/api/abilities"],
    staleTime: 1000 * 60, // 1 minute
  });

  // Fetch all traits
  const { data: traits = [] } = useQuery<Trait[]>({
    queryKey: ["/api/traits"],
    staleTime: 1000 * 60, // 1 minute
  });

  // Calculate HP percentage for the bar
  const hpPercentage = character.maxHp > 0 
    ? Math.max(0, Math.min(100, (character.currentHp / character.maxHp) * 100)) 
    : 0;
    
  // Resolve ability and trait names from IDs
  useEffect(() => {
    // Only run if we have abilities data and character abilities
    if (abilities.length > 0 && character.abilities) {
      // Ensure character.abilities is an array
      const abilitiesArray = Array.isArray(character.abilities) 
        ? character.abilities 
        : [];
        
      // Create a string representation of the current abilities for comparison
      const currentAbilitiesStr = JSON.stringify(abilitiesArray.sort());
      const currentAbilitiesResolved = JSON.stringify(resolvedAbilities.map(a => a.id).sort());
      
      // Only update if the abilities have changed
      if (currentAbilitiesStr !== currentAbilitiesResolved) {
        const resolved = abilitiesArray.map(id => {
          const abilityId = typeof id === 'string' ? parseInt(id, 10) : id;
          const ability = abilities.find(a => a.id === abilityId);
          return {
            id: abilityId,
            name: ability ? ability.name : `Ability #${abilityId}`
          };
        });
        setResolvedAbilities(resolved);
      }
    }
    
    // Only run if we have traits data and character traits
    if (traits.length > 0 && character.traits) {
      // Ensure character.traits is an array
      const traitsArray = Array.isArray(character.traits) 
        ? character.traits 
        : [];
      
      // Create a string representation of the current traits for comparison
      const currentTraitsStr = JSON.stringify(traitsArray.sort());
      const currentTraitsResolved = JSON.stringify(resolvedTraits.map(t => t.id).sort());
      
      // Only update if the traits have changed
      if (currentTraitsStr !== currentTraitsResolved) {
        const resolved = traitsArray.map(id => {
          const traitId = typeof id === 'string' ? parseInt(id, 10) : id;
          const trait = traits.find(t => t.id === traitId);
          return {
            id: traitId,
            name: trait ? trait.name : `Trait #${traitId}`
          };
        });
        setResolvedTraits(resolved);
      }
    }
  }, [character.abilities, character.traits, abilities, traits, resolvedAbilities, resolvedTraits]);

  // Default portrait if none is provided
  const defaultPortrait = "https://images.unsplash.com/photo-1589656966895-2f33e7653819?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=200";
  
  // Default background
  const backgroundImage = "https://images.unsplash.com/photo-1518562180175-34a163b1a9a6?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=200";

  return (
    <div className="sticky top-6">
      <h2 className="text-2xl font-medieval text-secondary mb-4">Character Preview</h2>
      <div className="fantasy-border p-[2px] rounded-lg">
        <div className="bg-background rounded-lg overflow-hidden">
          {/* Character Header */}
          <div className="relative">
            <div className="h-32 bg-cover bg-center" style={{ backgroundImage: `url('${backgroundImage}')` }}></div>
            
            <div className="absolute bottom-0 left-0 w-full p-3 bg-gradient-to-t from-background to-transparent">
              <div className="flex items-end space-x-3">
                <img 
                  className="w-20 h-20 rounded-lg border-2 border-secondary object-cover" 
                  src={portraitUrl || defaultPortrait} 
                  alt="Character portrait" 
                />
                <div>
                  <h3 className="text-xl font-medieval text-foreground">
                    {character.name || "Unnamed Character"}
                  </h3>
                  <div className="flex items-center text-sm text-foreground/80 font-ui">
                    <span>{character.race || "Unknown Race"}</span>
                    <span className="mx-1">•</span>
                    <span>{character.sex || "Male"}</span>
                    <span className="mx-1">•</span>
                    <span>{character.class || "Unknown Class"}</span>
                    <span className="mx-1">•</span>
                    <span>Lvl {character.level || 1}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Character Details */}
          <div className="p-4">
            {/* Faction Badge */}
            {character.faction && (
              <div className="mb-4 flex items-center">
                <span className="px-2 py-1 bg-primary/20 rounded text-primary text-xs font-ui">
                  <i className="fas fa-crown mr-1"></i>
                  {character.faction}
                </span>
              </div>
            )}
            
            {/* HP Bar */}
            <div className="mb-4">
              <div className="flex justify-between items-center text-xs font-ui mb-1">
                <span className="text-foreground/80">HP</span>
                <span className="text-foreground">
                  {character.currentHp || 0}/{character.maxHp || 0}
                </span>
              </div>
              <div className="w-full h-2 bg-background/50 rounded-full overflow-hidden">
                <div className="h-full bg-accent" style={{ width: `${hpPercentage}%` }}></div>
              </div>
            </div>
            
            {/* Core Stats */}
            <div className="grid grid-cols-4 gap-2 mb-4">
              <div className="text-center">
                <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                  <span className="text-primary font-medieval text-sm">{character.strength}</span>
                </div>
                <span className="text-foreground/80 text-xs font-ui">STR</span>
              </div>
              <div className="text-center">
                <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                  <span className="text-primary font-medieval text-sm">{character.intelligence}</span>
                </div>
                <span className="text-foreground/80 text-xs font-ui">INT</span>
              </div>
              <div className="text-center">
                <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                  <span className="text-primary font-medieval text-sm">{character.awareness}</span>
                </div>
                <span className="text-foreground/80 text-xs font-ui">AWR</span>
              </div>
              <div className="text-center">
                <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                  <span className="text-primary font-medieval text-sm">{character.speed}</span>
                </div>
                <span className="text-foreground/80 text-xs font-ui">SPD</span>
              </div>
            </div>
            
            {/* Secondary Stats */}
            <div className="grid grid-cols-4 gap-2 mb-4">
              <div className="text-center">
                <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                  <span className="text-primary font-medieval text-sm">{character.charisma}</span>
                </div>
                <span className="text-foreground/80 text-xs font-ui">CHA</span>
              </div>
              <div className="text-center">
                <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                  <span className="text-primary font-medieval text-sm">{character.accuracy}</span>
                </div>
                <span className="text-foreground/80 text-xs font-ui">ACC</span>
              </div>
              <div className="text-center">
                <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                  <span className="text-primary font-medieval text-sm">{character.xFactor}</span>
                </div>
                <span className="text-foreground/80 text-xs font-ui">XF</span>
              </div>
              <div className="text-center">
                <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                  <span className="text-primary font-medieval text-sm">{character.constitution}</span>
                </div>
                <span className="text-foreground/80 text-xs font-ui">CON</span>
              </div>
            </div>
            
            {/* Abilities */}
            <div className="mb-4">
              <h4 className="text-secondary font-medieval text-sm mb-2">Abilities</h4>
              {resolvedAbilities.length > 0 ? (
                <div className="space-y-2">
                  {resolvedAbilities.map((ability) => (
                    <div key={ability.id} className="p-1.5 bg-primary/10 rounded flex items-center">
                      <i className="fas fa-bolt text-primary mr-2"></i>
                      <span className="text-foreground text-sm font-ui">{ability.name}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-1.5 bg-primary/10 rounded flex items-center opacity-50">
                  <span className="text-foreground text-sm font-ui">No abilities selected</span>
                </div>
              )}
            </div>
            
            {/* Traits */}
            <div>
              <h4 className="text-secondary font-medieval text-sm mb-2">Traits</h4>
              {resolvedTraits.length > 0 ? (
                <div className="space-y-2">
                  {resolvedTraits.map((trait) => (
                    <div key={trait.id} className="p-1.5 bg-primary/10 rounded flex items-center">
                      <i className="fas fa-scroll text-primary mr-2"></i>
                      <span className="text-foreground text-sm font-ui">{trait.name}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-1.5 bg-primary/10 rounded flex items-center opacity-50">
                  <span className="text-foreground text-sm font-ui">No traits selected</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
