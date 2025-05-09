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
      
      setClassFilter(classValue);
    }
  }, [characterClass]);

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
      return response.json();
    },
    enabled: !!classFilter,
  });

  // Update available ability points based on level (1 point per 5 levels)
  useEffect(() => {
    const level = form.watch('level') || 1;
    const points = Math.max(3, Math.floor(level / 5) + 3); // Minimum 3 points
    setAvailablePoints(points);
  }, [form.watch('level')]);

  const updateAbilityAtIndex = (index: number, value: string) => {
    const newAbilities = [...abilities];
    
    // If value is "none" and we're removing an ability
    if (value === "none" && newAbilities[index]) {
      newAbilities.splice(index, 1);
      form.setValue('abilities', newAbilities);
      return;
    }
    
    // If we're adding a new ability
    if (value !== "none" && !newAbilities[index]) {
      // Check if we already have this ability
      if (newAbilities.includes(value)) {
        return; // Don't add duplicate abilities
      }
      
      // Check if we have available slots
      if (newAbilities.length < 3) {
        newAbilities[index] = value;
        form.setValue('abilities', newAbilities);
      }
    }
    
    // If we're changing an existing ability
    if (value !== "none" && newAbilities[index]) {
      // Check if we already have this ability
      if (newAbilities.includes(value)) {
        return; // Don't add duplicate abilities
      }
      
      newAbilities[index] = value;
      form.setValue('abilities', newAbilities);
    }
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
        <div className="space-y-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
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
            {abilities[0] && (
              <div className="mt-2 p-3 bg-background/50 rounded-md">
                <h4 className="text-secondary font-medieval">
                  {dbAbilities?.find((a: Ability) => a.id.toString() === abilities[0])?.name}
                </h4>
                <p className="text-foreground/80 font-ui text-sm">
                  {dbAbilities?.find((a: Ability) => a.id.toString() === abilities[0])?.description}
                </p>
                <div className="mt-2 text-xs text-foreground/70">
                  <span className="inline-block px-2 py-1 bg-primary/10 rounded mr-2">
                    {dbAbilities?.find((a: Ability) => a.id.toString() === abilities[0])?.type}
                  </span>
                </div>
              </div>
            )}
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
            {abilities[1] && (
              <div className="mt-2 p-3 bg-background/50 rounded-md">
                <h4 className="text-secondary font-medieval">
                  {dbAbilities?.find((a: Ability) => a.id.toString() === abilities[1])?.name}
                </h4>
                <p className="text-foreground/80 font-ui text-sm">
                  {dbAbilities?.find((a: Ability) => a.id.toString() === abilities[1])?.description}
                </p>
                <div className="mt-2 text-xs text-foreground/70">
                  <span className="inline-block px-2 py-1 bg-primary/10 rounded mr-2">
                    {dbAbilities?.find((a: Ability) => a.id.toString() === abilities[1])?.type}
                  </span>
                </div>
              </div>
            )}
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
            {abilities[2] && (
              <div className="mt-2 p-3 bg-background/50 rounded-md">
                <h4 className="text-secondary font-medieval">
                  {dbAbilities?.find((a: Ability) => a.id.toString() === abilities[2])?.name}
                </h4>
                <p className="text-foreground/80 font-ui text-sm">
                  {dbAbilities?.find((a: Ability) => a.id.toString() === abilities[2])?.description}
                </p>
                <div className="mt-2 text-xs text-foreground/70">
                  <span className="inline-block px-2 py-1 bg-primary/10 rounded mr-2">
                    {dbAbilities?.find((a: Ability) => a.id.toString() === abilities[2])?.type}
                  </span>
                </div>
              </div>
            )}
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
