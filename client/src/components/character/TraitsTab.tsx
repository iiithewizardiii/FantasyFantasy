import { UseFormReturn } from "react-hook-form";
import { CharacterFormValues } from "@shared/schema";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TRAITS } from "@/lib/constants";
import { FormLabel } from "@/components/ui/form";

interface TraitsTabProps {
  form: UseFormReturn<CharacterFormValues>;
}

export function TraitsTab({ form }: TraitsTabProps) {
  const traits = form.watch('traits') || [];

  const updateTraitAtIndex = (index: number, value: string) => {
    const newTraits = [...traits];
    
    // If value is "none" and we're removing a trait
    if (value === "none" && newTraits[index]) {
      newTraits.splice(index, 1);
      form.setValue('traits', newTraits);
      return;
    }
    
    // If we're adding a new trait
    if (value !== "none" && !newTraits[index]) {
      // Check if we already have this trait
      if (newTraits.includes(value)) {
        return; // Don't add duplicate traits
      }
      
      // Check if we have available slots
      if (newTraits.length < 3) {
        newTraits[index] = value;
        form.setValue('traits', newTraits);
      }
    }
    
    // If we're changing an existing trait
    if (value !== "none" && newTraits[index]) {
      // Check if we already have this trait
      if (newTraits.includes(value)) {
        return; // Don't add duplicate traits
      }
      
      newTraits[index] = value;
      form.setValue('traits', newTraits);
    }
  };

  return (
    <div className="mb-6">
      <h3 className="text-lg text-primary font-medieval mb-3">Character Traits (Max 3)</h3>
      <p className="text-foreground/80 font-ui text-sm mb-4">
        Select up to three traits that define your character's personality and background. Traits provide passive bonuses or special interactions.
      </p>
      
      <div className="space-y-4">
        {/* Trait 1 */}
        <div>
          <FormLabel className="block text-secondary font-ui text-sm mb-1">Trait 1</FormLabel>
          <div className="fantasy-border p-[2px] rounded-md">
            <Select 
              value={traits[0] || "none"} 
              onValueChange={(value) => updateTraitAtIndex(0, value)}
            >
              <SelectTrigger className="w-full px-3 py-2 rounded-md fantasy-input font-ui">
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {TRAITS.map((trait) => (
                  <SelectItem key={trait.value} value={trait.value} disabled={traits.includes(trait.value)}>
                    {trait.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {traits[0] && (
            <div className="mt-2 p-3 bg-background/50 rounded-md">
              <h4 className="text-secondary font-medieval">
                {TRAITS.find(t => t.value === traits[0])?.label}
              </h4>
              <p className="text-foreground/80 font-ui text-sm">
                {TRAITS.find(t => t.value === traits[0])?.description}
              </p>
            </div>
          )}
        </div>

        {/* Trait 2 */}
        <div>
          <FormLabel className="block text-secondary font-ui text-sm mb-1">Trait 2</FormLabel>
          <div className="fantasy-border p-[2px] rounded-md">
            <Select 
              value={traits[1] || "none"} 
              onValueChange={(value) => updateTraitAtIndex(1, value)}
            >
              <SelectTrigger className="w-full px-3 py-2 rounded-md fantasy-input font-ui">
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {TRAITS.map((trait) => (
                  <SelectItem key={trait.value} value={trait.value} disabled={traits.includes(trait.value)}>
                    {trait.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {traits[1] && (
            <div className="mt-2 p-3 bg-background/50 rounded-md">
              <h4 className="text-secondary font-medieval">
                {TRAITS.find(t => t.value === traits[1])?.label}
              </h4>
              <p className="text-foreground/80 font-ui text-sm">
                {TRAITS.find(t => t.value === traits[1])?.description}
              </p>
            </div>
          )}
        </div>

        {/* Trait 3 */}
        <div>
          <FormLabel className="block text-secondary font-ui text-sm mb-1">Trait 3</FormLabel>
          <div className="fantasy-border p-[2px] rounded-md">
            <Select 
              value={traits[2] || "none"} 
              onValueChange={(value) => updateTraitAtIndex(2, value)}
            >
              <SelectTrigger className="w-full px-3 py-2 rounded-md fantasy-input font-ui">
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {TRAITS.map((trait) => (
                  <SelectItem key={trait.value} value={trait.value} disabled={traits.includes(trait.value)}>
                    {trait.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {traits[2] && (
            <div className="mt-2 p-3 bg-background/50 rounded-md">
              <h4 className="text-secondary font-medieval">
                {TRAITS.find(t => t.value === traits[2])?.label}
              </h4>
              <p className="text-foreground/80 font-ui text-sm">
                {TRAITS.find(t => t.value === traits[2])?.description}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 p-4 bg-primary/10 rounded-md border border-primary/30">
        <h3 className="text-primary font-medieval mb-2">Trait Information</h3>
        <p className="text-foreground/80 font-ui text-sm">
          Traits represent your character's background and inherent characteristics. Unlike abilities, traits are always active and help define your character's role-playing identity.
        </p>
        <div className="mt-3">
          <span className="text-foreground font-ui">Traits can influence dialogue options and quest availability.</span>
        </div>
      </div>
    </div>
  );
}
