import { UseFormReturn } from "react-hook-form";
import { CharacterFormValues, type Faction, type Class } from "@shared/schema";
import { 
  FormField, 
  FormItem, 
  FormLabel, 
  FormControl, 
  FormMessage 
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RACES } from "@/lib/constants";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ImageSelector } from "@/components/ImageSelector";
import { useAuth } from "@/lib/auth";
import { Skeleton } from "@/components/ui/skeleton";

interface IdentityTabProps {
  form: UseFormReturn<CharacterFormValues>;
  portraitPreview: string;
  setPortraitPreview: (url: string) => void;
}

export function IdentityTab({ form, portraitPreview, setPortraitPreview }: IdentityTabProps) {
  const [nameChars, setNameChars] = useState(form.getValues("name")?.length || 0);
  const { isAdmin } = useAuth();

  const { data: factions = [] } = useQuery<Faction[]>({
    queryKey: ["/api/factions"],
  });

  const { data: classes = [], isLoading: classesLoading } = useQuery<Class[]>({
    queryKey: ["/api/classes"],
  });

  const handlePortraitChange = (imageData: string) => {
    setPortraitPreview(imageData);
    form.setValue("portrait", imageData);
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNameChars(e.target.value.length);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="col-span-1 md:col-span-2 flex flex-col md:flex-row gap-6">
        {/* Portrait Upload */}
        <div className="flex-shrink-0">
          <ImageSelector
            value={portraitPreview || ""}
            onChange={handlePortraitChange}
            category="Character"
            label="Character Portrait"
            allowUpload={isAdmin}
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
            {classesLoading ? (
              <Skeleton className="w-full h-10" />
            ) : (
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger className="w-full px-3 py-2 rounded fantasy-input font-ui" data-testid="select-class">
                    <SelectValue placeholder="Select a class" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {classes.map((characterClass) => (
                    <SelectItem key={characterClass.id} value={characterClass.name} data-testid={`select-item-class-${characterClass.slug}`}>
                      {characterClass.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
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

      {/* Character Type - Admin Only */}
      {isAdmin && (
        <FormField
          control={form.control}
          name="characterType"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-secondary font-ui text-sm">Character Type</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value || 'player'}>
                <FormControl>
                  <SelectTrigger className="w-full px-3 py-2 rounded fantasy-input font-ui" data-testid="select-character-type">
                    <SelectValue placeholder="Select character type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="player">Player Character</SelectItem>
                  <SelectItem value="admin">Admin Character</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      )}

      {/* Voice Selection - Admin Only */}
      {isAdmin && (
        <FormField
          control={form.control}
          name="voice"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-secondary font-ui text-sm">Voice (for AI Chat)</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value || 'nova'}>
                <FormControl>
                  <SelectTrigger className="w-full px-3 py-2 rounded fantasy-input font-ui" data-testid="select-voice">
                    <SelectValue placeholder="Select a voice" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="alloy">Alloy (neutral, balanced)</SelectItem>
                  <SelectItem value="echo">Echo (warm, deep)</SelectItem>
                  <SelectItem value="fable">Fable (expressive, storytelling)</SelectItem>
                  <SelectItem value="onyx">Onyx (authoritative, deep)</SelectItem>
                  <SelectItem value="nova">Nova (friendly, conversational)</SelectItem>
                  <SelectItem value="shimmer">Shimmer (soft, gentle)</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      )}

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
