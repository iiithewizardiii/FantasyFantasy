import { UseFormReturn } from "react-hook-form";
import { CharacterFormValues, Ability } from "@shared/schema";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormLabel } from "@/components/ui/form";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";

interface AbilitiesTabProps {
  form: UseFormReturn<CharacterFormValues>;
}

export function AbilitiesTab({ form }: AbilitiesTabProps) {
  const [availablePoints, setAvailablePoints] = useState(3);
  const [classFilter, setClassFilter] = useState<string | null>(null);
  const [isAbilitiesReady, setIsAbilitiesReady] = useState(false);
  const abilities = form.watch('abilities') || [];
  const characterClass = form.watch('class');
  
  // Debug - display abilities
  useEffect(() => {
    console.log('Current abilities:', abilities);
  }, [abilities]);

  // Update class filter when character class changes
  useEffect(() => {
    if (characterClass) {
      // Handle different formats of class data
      let classValue = '';
      
      try {
        // If it's a string (already the value we need)
        if (typeof characterClass === 'string') {
          classValue = characterClass;
          console.log('Character class (string):', classValue);
        } 
        // If it might be an object with a value property (from UI components)
        else if (typeof characterClass === 'object') {
          // @ts-ignore - we're handling type checking dynamically
          classValue = characterClass.value || characterClass;
          console.log('Character class (object):', classValue);
        }
      } catch (err) {
        console.error('Error processing character class:', err);
        // Fallback to string conversion
        classValue = String(characterClass);
      }
      
      // If the class has changed AND this is the initial component mount...
      if (classFilter !== classValue) {
        console.log(`Class filter changed from ${classFilter} to ${classValue}`);
        
        // Update our class filter
        setClassFilter(classValue);
        
        // Reset the abilities ready state when class changes
        setIsAbilitiesReady(false);
        
        // Only clear abilities if this is a new character or if explicitly changing class
        // Don't clear when editing an existing character - abilities should be preserved
        const isNewCharacter = form.formState.isSubmitted === false && 
                             !form.getValues('id');
        
        if (isNewCharacter && classFilter !== null) {
          console.log("New character or class change, clearing abilities");
          form.setValue('abilities', []);
        } else {
          console.log("Preserving existing abilities for character edit");
        }
      }
    }
  }, [characterClass, classFilter, form]);

  // Fetch abilities from the API based on character class
  const { data: dbAbilities, isLoading } = useQuery<Ability[]>({
    queryKey: ['/api/abilities/class', classFilter],
    queryFn: async () => {
      if (!classFilter) {
        return [];
      }
      console.log(`Fetching abilities for class: ${classFilter}`);
      const response = await fetch(`/api/abilities/class/${classFilter}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch abilities for class ${classFilter}`);
      }
      const data = await response.json();
      console.log('Loaded abilities:', data);
      return data;
    },
    enabled: !!classFilter,
    staleTime: 30000, // Cache results for 30 seconds
  });
  
  // Effect to track when abilities are successfully loaded
  useEffect(() => {
    if (dbAbilities && dbAbilities.length > 0) {
      console.log('Abilities loaded successfully:', dbAbilities);
      setIsAbilitiesReady(true);
      
      // Validate existing abilities against available ones
      if (abilities.length > 0) {
        // Get the IDs of available abilities as strings
        const availableIds = dbAbilities.map(a => a.id.toString());
        
        // Filter out any abilities that aren't available for this class
        const validAbilities = abilities.filter(abilityId => 
          availableIds.includes(abilityId)
        );
        
        // Update if we filtered anything out
        if (validAbilities.length !== abilities.length) {
          console.log("Removing abilities not available to this class");
          console.log("Before:", abilities);
          console.log("After:", validAbilities);
          form.setValue('abilities', validAbilities);
        }
      }
    }
  }, [dbAbilities, abilities]);

  // Update available ability points based on level (1 point per 5 levels)
  useEffect(() => {
    const level = form.watch('level') || 1;
    const points = Math.max(3, Math.floor(level / 5) + 3); // Minimum 3 points
    setAvailablePoints(points);
  }, [form.watch('level')]);

  const updateAbilityAtIndex = (index: number, value: string) => {
    console.log(`Updating ability at index ${index} to ${value}`);
    console.log('Current abilities before update:', abilities);
    
    // Create a fresh copy of the abilities array
    const newAbilities = [...abilities];
    
    // If value is "none" we're removing an ability
    if (value === "none") {
      // Check if we have an ability at this index
      if (index < newAbilities.length) {
        // Remove the ability at this index
        console.log(`Removing ability at index ${index}`);
        newAbilities.splice(index, 1);
        console.log('Abilities after removal:', newAbilities);
        form.setValue('abilities', newAbilities);
      }
      return;
    }
    
    // If we're adding a new ability
    if (value !== "none") {
      // Check if we already have this ability
      if (newAbilities.includes(value)) {
        console.log(`Ability ${value} already exists in list, not adding duplicate`);
        return; // Don't add duplicate abilities
      }
      
      // Check if we have available slots
      if (newAbilities.length < 3) {
        // If the index exists, update it
        if (index < newAbilities.length) {
          newAbilities[index] = value;
        } 
        // Otherwise add to the end
        else {
          newAbilities.push(value);
        }
        
        console.log('Abilities after addition:', newAbilities);
        form.setValue('abilities', newAbilities);
      } else {
        console.log('Maximum abilities reached, cannot add more');
      }
    }
  };

  // Helper function to get ability details
  const getAbilityDetails = (abilityId: string) => {
    if (!dbAbilities || !abilityId) return null;
    
    const abilityIdString = abilityId.toString();
    return dbAbilities.find((a) => a.id.toString() === abilityIdString);
  };

  // UI for loading state when waiting for abilities data
  const renderLoadingState = () => (
    <div className="space-y-4">
      <div className="border rounded p-4 bg-secondary/5">
        <Skeleton className="h-6 w-1/3 mb-4" />
        <Skeleton className="h-12 w-full" />
      </div>
      <div className="border rounded p-4 bg-secondary/5">
        <Skeleton className="h-6 w-1/3 mb-4" />
        <Skeleton className="h-12 w-full" />
      </div>
      <div className="border rounded p-4 bg-secondary/5">
        <Skeleton className="h-6 w-1/3 mb-4" />
        <Skeleton className="h-12 w-full" />
      </div>
    </div>
  );

  // UI for displaying ability details
  const renderAbilityDetails = (abilityId: string) => {
    const ability = getAbilityDetails(abilityId);
    
    if (!ability) {
      return (
        <div className="mt-2 p-3 bg-background/50 rounded-md border border-muted">
          <p className="text-muted-foreground italic">Ability details loading...</p>
        </div>
      );
    }
    
    return (
      <div className="mt-2 p-3 bg-background/50 rounded-md border border-primary/20">
        <div className="flex gap-3">
          {ability.thumbnail && (
            <div className="flex-shrink-0 w-16 h-16 rounded-md overflow-hidden border bg-muted/30">
              <img 
                src={ability.thumbnail} 
                alt={`${ability.name} thumbnail`} 
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="flex-1">
            <h4 className="text-secondary font-medieval">{ability.name}</h4>
            <p className="text-foreground/80 font-ui text-sm mt-1">{ability.description}</p>
            <div className="mt-2 text-xs text-foreground/70">
              <span className="inline-block px-2 py-1 bg-primary/10 rounded mr-2">
                {ability.type}
              </span>
              {ability.duration > 1 && (
                <span className="inline-block px-2 py-1 bg-primary/10 rounded">
                  {ability.duration} rounds
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="mb-6">
      <h3 className="text-lg text-primary font-medieval mb-3">Character Abilities (Max 3)</h3>
      <p className="text-foreground/80 font-ui text-sm mb-4">
        Select up to three special abilities for your character. Each ability grants unique powers or skills.
      </p>
      
      {!characterClass ? (
        <div className="p-4 bg-secondary/10 rounded-md border border-secondary/30 mb-4">
          <p className="text-secondary font-ui">Please select a character class to view available abilities.</p>
        </div>
      ) : isLoading ? (
        renderLoadingState()
      ) : !dbAbilities || dbAbilities.length === 0 ? (
        <div className="p-4 bg-secondary/10 rounded-md border border-secondary/30 mb-4">
          <p className="text-secondary font-ui">No abilities available for the {classFilter} class. Please check with your Game Master.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Ability 1 */}
          <div>
            <FormLabel className="block text-secondary font-ui text-sm mb-1">Ability 1</FormLabel>
            <div className="fantasy-border p-[2px] rounded-md">
              <Select 
                value={abilities[0] || "none"} 
                onValueChange={(value) => updateAbilityAtIndex(0, value)}
              >
                <SelectTrigger className="w-full px-3 py-2 rounded-md fantasy-input font-ui">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {dbAbilities?.map((ability: Ability) => (
                    <SelectItem 
                      key={ability.id.toString()} 
                      value={ability.id.toString()} 
                      disabled={abilities.includes(ability.id.toString())}
                    >
                      {ability.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {abilities[0] && renderAbilityDetails(abilities[0])}
          </div>

          {/* Ability 2 */}
          <div>
            <FormLabel className="block text-secondary font-ui text-sm mb-1">Ability 2</FormLabel>
            <div className="fantasy-border p-[2px] rounded-md">
              <Select 
                value={abilities[1] || "none"} 
                onValueChange={(value) => updateAbilityAtIndex(1, value)}
              >
                <SelectTrigger className="w-full px-3 py-2 rounded-md fantasy-input font-ui">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {dbAbilities?.map((ability: Ability) => (
                    <SelectItem 
                      key={ability.id.toString()} 
                      value={ability.id.toString()} 
                      disabled={abilities.includes(ability.id.toString())}
                    >
                      {ability.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {abilities[1] && renderAbilityDetails(abilities[1])}
          </div>

          {/* Ability 3 */}
          <div>
            <FormLabel className="block text-secondary font-ui text-sm mb-1">Ability 3</FormLabel>
            <div className="fantasy-border p-[2px] rounded-md">
              <Select 
                value={abilities[2] || "none"} 
                onValueChange={(value) => updateAbilityAtIndex(2, value)}
              >
                <SelectTrigger className="w-full px-3 py-2 rounded-md fantasy-input font-ui">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {dbAbilities?.map((ability: Ability) => (
                    <SelectItem 
                      key={ability.id.toString()} 
                      value={ability.id.toString()} 
                      disabled={abilities.includes(ability.id.toString())}
                    >
                      {ability.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {abilities[2] && renderAbilityDetails(abilities[2])}
          </div>
        </div>
      )}

      <div className="mt-6 p-4 bg-primary/10 rounded-md border border-primary/30">
        <h3 className="text-primary font-medieval mb-2">Ability Points</h3>
        <p className="text-foreground/80 font-ui text-sm">
          Your character level determines how many abilities you can unlock. Each ability costs ability points to activate during gameplay.
        </p>
        <div className="mt-3">
          <span className="text-foreground font-ui">
            Available Ability Points: <span className="text-secondary font-bold">{availablePoints}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
