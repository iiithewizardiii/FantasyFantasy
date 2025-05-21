import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { NpcFormValues } from "@shared/schema";
import { IdentityTab } from "./IdentityTab";
import { StatsTab } from "./StatsTab";
import { AbilitiesTab } from "./AbilitiesTab";
import { TraitsTab } from "./TraitsTab";
import { NpcPreview } from "./NpcPreview";

interface NpcFormProps {
  defaultValues?: any;
  isEditing: boolean;
  onSubmit: (data: NpcFormValues) => void;
  isSubmitting: boolean;
}

export function NpcForm({ defaultValues, isEditing, onSubmit, isSubmitting }: NpcFormProps) {
  const [activeTab, setActiveTab] = useState("identity");
  const [formValues, setFormValues] = useState<any>({
    name: defaultValues?.name || "",
    portrait: defaultValues?.portrait || "",
    race: defaultValues?.race || "",
    age: defaultValues?.age || 30,
    sex: defaultValues?.sex || "Male",
    class: defaultValues?.class || "",
    faction: defaultValues?.faction || "",
    level: defaultValues?.level || 1,
    currentHp: defaultValues?.currentHp || 20,
    maxHp: defaultValues?.maxHp || 20,
    strength: defaultValues?.strength || 10,
    intelligence: defaultValues?.intelligence || 10,
    awareness: defaultValues?.awareness || 10,
    speed: defaultValues?.speed || 10,
    charisma: defaultValues?.charisma || 10,
    accuracy: defaultValues?.accuracy || 10,
    xFactor: defaultValues?.xFactor || 10,
    constitution: defaultValues?.constitution || 10,
    abilities: defaultValues?.abilities || [],
    traits: defaultValues?.traits || [],
  });

  // Update form values
  const updateFormValues = (updates: Partial<NpcFormValues>) => {
    setFormValues((prev: any) => ({ ...prev, ...updates }));
  };

  // Handle form submission
  const handleSubmit = () => {
    onSubmit(formValues as NpcFormValues);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Form tabs */}
      <div className="lg:col-span-2 space-y-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="identity">Identity</TabsTrigger>
            <TabsTrigger value="stats">Stats</TabsTrigger>
            <TabsTrigger value="abilities">Abilities</TabsTrigger>
            <TabsTrigger value="traits">Traits</TabsTrigger>
          </TabsList>
          
          <TabsContent value="identity" className="space-y-4 mt-4">
            <IdentityTab 
              formValues={formValues} 
              updateFormValues={updateFormValues} 
            />
          </TabsContent>
          
          <TabsContent value="stats" className="space-y-4 mt-4">
            <StatsTab
              formValues={formValues}
              updateFormValues={updateFormValues}
            />
          </TabsContent>
          
          <TabsContent value="abilities" className="space-y-4 mt-4">
            <AbilitiesTab
              npcId={defaultValues?.id}
              formValues={formValues}
              updateFormValues={updateFormValues}
            />
          </TabsContent>
          
          <TabsContent value="traits" className="space-y-4 mt-4">
            <TraitsTab
              npcId={defaultValues?.id}
              formValues={formValues}
              updateFormValues={updateFormValues}
            />
          </TabsContent>
        </Tabs>
        
        <div className="flex justify-end space-x-4">
          <Button
            type="submit"
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isEditing ? "Update NPC" : "Create NPC"}
          </Button>
        </div>
      </div>
      
      {/* Preview panel */}
      <div className="hidden lg:block">
        <div className="sticky top-6">
          <h3 className="text-lg font-semibold mb-4">Preview</h3>
          <NpcPreview npc={formValues} />
        </div>
      </div>
    </div>
  );
}