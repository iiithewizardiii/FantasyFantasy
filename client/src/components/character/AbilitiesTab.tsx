import { UseFormReturn } from "react-hook-form";
import { CharacterFormValues } from "@shared/schema";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ABILITIES } from "@/lib/constants";
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { useEffect, useState } from "react";

interface AbilitiesTabProps {
  form: UseFormReturn<CharacterFormValues>;
}

export function AbilitiesTab({ form }: AbilitiesTabProps) {
  const [availablePoints, setAvailablePoints] = useState(3);
  const abilities = form.watch('abilities') || [];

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
                {ABILITIES.map((ability) => (
                  <SelectItem key={ability.value} value={ability.value} disabled={abilities.includes(ability.value)}>
                    {ability.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {abilities[0] && (
            <div className="mt-2 p-3 bg-background/50 rounded-md">
              <h4 className="text-secondary font-medieval">
                {ABILITIES.find(a => a.value === abilities[0])?.label}
              </h4>
              <p className="text-foreground/80 font-ui text-sm">
                {ABILITIES.find(a => a.value === abilities[0])?.description}
              </p>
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
                {ABILITIES.map((ability) => (
                  <SelectItem key={ability.value} value={ability.value} disabled={abilities.includes(ability.value)}>
                    {ability.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {abilities[1] && (
            <div className="mt-2 p-3 bg-background/50 rounded-md">
              <h4 className="text-secondary font-medieval">
                {ABILITIES.find(a => a.value === abilities[1])?.label}
              </h4>
              <p className="text-foreground/80 font-ui text-sm">
                {ABILITIES.find(a => a.value === abilities[1])?.description}
              </p>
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
                {ABILITIES.map((ability) => (
                  <SelectItem key={ability.value} value={ability.value} disabled={abilities.includes(ability.value)}>
                    {ability.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {abilities[2] && (
            <div className="mt-2 p-3 bg-background/50 rounded-md">
              <h4 className="text-secondary font-medieval">
                {ABILITIES.find(a => a.value === abilities[2])?.label}
              </h4>
              <p className="text-foreground/80 font-ui text-sm">
                {ABILITIES.find(a => a.value === abilities[2])?.description}
              </p>
            </div>
          )}
        </div>
      </div>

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
