import { UseFormReturn } from "react-hook-form";
import { CharacterFormValues, type Faction } from "@shared/schema";
import { 
  FormField, 
  FormItem, 
  FormLabel, 
  FormControl, 
  FormMessage 
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CLASSES, RACES } from "@/lib/constants";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

interface IdentityTabProps {
  form: UseFormReturn<CharacterFormValues>;
  portraitPreview: string;
  setPortraitPreview: (url: string) => void;
}

export function IdentityTab({ form, portraitPreview, setPortraitPreview }: IdentityTabProps) {
  const [nameChars, setNameChars] = useState(form.getValues("name")?.length || 0);

  const { data: factions = [] } = useQuery<Faction[]>({
    queryKey: ["/api/factions"],
  });

  const handlePortraitChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        setPortraitPreview(result);
        form.setValue("portrait", result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNameChars(e.target.value.length);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="col-span-1 md:col-span-2 flex flex-col md:flex-row gap-6">
        {/* Portrait Upload */}
        <div className="flex flex-col items-center space-y-3">
          <div 
            className="w-40 h-40 rounded-lg overflow-hidden fantasy-border relative cursor-pointer"
            onClick={() => document.getElementById('portrait-upload')?.click()}
          >
            <img 
              className="w-full h-full object-cover" 
              src={portraitPreview || "https://images.unsplash.com/photo-1589656966895-2f33e7653819?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400&q=80"} 
              alt="Character portrait" 
            />
            <div className="absolute inset-0 bg-background/50 flex items-center justify-center opacity-0 hover:opacity-100 transition">
              <span className="text-sm text-foreground font-ui">Click to change</span>
            </div>
          </div>
          <label 
            htmlFor="portrait-upload" 
            className="px-3 py-1.5 bg-background border border-secondary text-secondary rounded text-sm hover:bg-secondary/10 transition cursor-pointer font-ui"
          >
            <i className="fas fa-upload mr-1"></i> Upload Portrait
          </label>
          <input 
            id="portrait-upload" 
            type="file" 
            accept="image/*" 
            className="hidden" 
            onChange={handlePortraitChange}
          />
        </div>

        {/* Basic Info */}
        <div className="flex-1 space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-secondary font-ui text-sm">Character Name</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="Enter character name" 
                    className="w-full px-3 py-2 rounded fantasy-input font-ui" 
                    maxLength={30}
                    {...field}
                    onChange={(e) => {
                      field.onChange(e);
                      handleNameChange(e);
                    }}
                  />
                </FormControl>
                <div className="flex justify-end mt-1">
                  <span className="text-xs text-foreground/60 font-ui">{nameChars}/30</span>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField
              control={form.control}
              name="race"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-secondary font-ui text-sm">Race</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full px-3 py-2 rounded fantasy-input font-ui">
                        <SelectValue placeholder="Select a race" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {RACES.map((race) => (
                        <SelectItem key={race.value} value={race.value}>
                          {race.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sex"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-secondary font-ui text-sm">Sex</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value || "Male"}>
                    <FormControl>
                      <SelectTrigger className="w-full px-3 py-2 rounded fantasy-input font-ui">
                        <SelectValue placeholder="Select sex" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="age"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-secondary font-ui text-sm">Age</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      placeholder="Enter age" 
                      className="w-full px-3 py-2 rounded fantasy-input font-ui" 
                      {...field}
                      onChange={(e) => field.onChange(e.target.valueAsNumber)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>
      </div>

      <FormField
        control={form.control}
        name="class"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-secondary font-ui text-sm">Class</FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value}>
              <FormControl>
                <SelectTrigger className="w-full px-3 py-2 rounded fantasy-input font-ui">
                  <SelectValue placeholder="Select a class" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {CLASSES.map((characterClass) => (
                  <SelectItem key={characterClass.value} value={characterClass.value}>
                    {characterClass.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="faction"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-secondary font-ui text-sm">Faction</FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value}>
              <FormControl>
                <SelectTrigger className="w-full px-3 py-2 rounded fantasy-input font-ui">
                  <SelectValue placeholder="Select a faction" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {factions.map((faction) => (
                  <SelectItem key={faction.id} value={faction.name}>
                    {faction.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField
          control={form.control}
          name="level"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-secondary font-ui text-sm">Level</FormLabel>
              <FormControl>
                <Input 
                  type="number" 
                  min={1}
                  max={999}
                  placeholder="Enter level" 
                  className="w-full px-3 py-2 rounded fantasy-input font-ui" 
                  {...field}
                  onChange={(e) => field.onChange(e.target.valueAsNumber)}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div>
          <FormLabel className="text-secondary font-ui text-sm">XP (total earned)</FormLabel>
          <Input 
            type="text" 
            disabled 
            className="w-full px-3 py-2 rounded fantasy-input font-ui bg-background/50 text-foreground/60" 
            placeholder="Calculated from level" 
          />
        </div>
      </div>

      <div className="col-span-1 md:col-span-2">
        <FormLabel className="block text-secondary font-ui text-sm mb-1">HP (current / max)</FormLabel>
        <div className="flex items-center space-x-2">
          <FormField
            control={form.control}
            name="currentHp"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormControl>
                  <Input 
                    type="number" 
                    placeholder="Current HP" 
                    className="w-full px-3 py-2 rounded fantasy-input font-ui" 
                    {...field}
                    onChange={(e) => field.onChange(e.target.valueAsNumber)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <span className="text-secondary">/</span>
          <FormField
            control={form.control}
            name="maxHp"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormControl>
                  <Input 
                    type="number" 
                    placeholder="Max HP" 
                    className="w-full px-3 py-2 rounded fantasy-input font-ui" 
                    {...field}
                    onChange={(e) => field.onChange(e.target.valueAsNumber)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>
    </div>
  );
}
