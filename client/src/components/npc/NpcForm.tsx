import { useState, useEffect } from "react";
import { useForm, UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { npcSchema, type NpcFormValues } from "@shared/schema";
import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { IdentityTab } from "./IdentityTab";
import { StatsTab } from "./StatsTab";
import { AbilitiesTab } from "./AbilitiesTab";
import { TraitsTab } from "./TraitsTab";
import { NpcPreview } from "./NpcPreview";

type TabType = "identity" | "stats" | "abilities" | "traits";

interface NpcFormProps {
  defaultValues?: NpcFormValues;
  isEditing?: boolean;
  onSubmit: (data: NpcFormValues) => void;
  isSubmitting?: boolean;
}

export function NpcForm({ 
  defaultValues, 
  isEditing = false,
  onSubmit,
  isSubmitting = false
}: NpcFormProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<TabType>("identity");
  const [portraitPreview, setPortraitPreview] = useState<string>("");

  // Set up form with validation
  const form = useForm<NpcFormValues>({
    resolver: zodResolver(npcSchema),
    defaultValues: defaultValues || {
      id: 0,
      name: "",
      portrait: "",
      race: "",
      age: 20,
      sex: "Male",
      class: "",
      faction: "",
      level: 1,
      currentHp: 10,
      maxHp: 10,
      strength: 10,
      intelligence: 10,
      awareness: 10,
      speed: 10,
      charisma: 10,
      accuracy: 10,
      xFactor: 10,
      constitution: 10,
      abilities: [],
      traits: [],
    },
  });

  // Update portrait preview when form value changes
  useEffect(() => {
    const portrait = form.watch("portrait");
    if (portrait) {
      setPortraitPreview(portrait);
    }
  }, [form.watch("portrait")]);

  // Set portrait preview when default values are provided
  useEffect(() => {
    if (defaultValues?.portrait) {
      setPortraitPreview(defaultValues.portrait);
    }
  }, [defaultValues]);

  // Handle tab changes
  const handleTabChange = (value: string) => {
    setActiveTab(value as TabType);
  };

  // Check if form is valid
  const isFormValid = () => {
    return Object.keys(form.formState.errors).length === 0;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Form */}
      <div className="lg:col-span-2">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Tabs value={activeTab} onValueChange={handleTabChange}>
              <TabsList className="grid grid-cols-4">
                <TabsTrigger value="identity">Identity</TabsTrigger>
                <TabsTrigger value="stats">Stats</TabsTrigger>
                <TabsTrigger value="abilities">Abilities</TabsTrigger>
                <TabsTrigger value="traits">Traits</TabsTrigger>
              </TabsList>

              <TabsContent value="identity" className="space-y-4 pt-4">
                <IdentityTab 
                  form={form} 
                  portraitPreview={portraitPreview}
                  setPortraitPreview={setPortraitPreview}
                />
              </TabsContent>

              <TabsContent value="stats" className="space-y-4 pt-4">
                <StatsTab form={form} />
              </TabsContent>

              <TabsContent value="abilities" className="space-y-4 pt-4">
                <AbilitiesTab form={form} />
              </TabsContent>

              <TabsContent value="traits" className="space-y-4 pt-4">
                <TraitsTab form={form} />
              </TabsContent>
            </Tabs>

            <div className="flex justify-end space-x-2">
              <Button
                type="submit"
                disabled={isSubmitting}
              >
                {isEditing ? "Update NPC" : "Create NPC"}
              </Button>
            </div>
          </form>
        </Form>
      </div>

      {/* Preview panel */}
      <div className="lg:col-span-1">
        <NpcPreview npc={form.getValues()} portraitUrl={portraitPreview} />
      </div>
    </div>
  );
}