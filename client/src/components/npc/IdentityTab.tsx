import { FormEvent, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RACES, CLASSES } from "@/lib/constants";
import { NpcFormValues, type Faction } from "@shared/schema";
import { useQuery } from "@tanstack/react-query";

interface IdentityTabProps {
  formValues: any;
  updateFormValues: (values: Partial<NpcFormValues>) => void;
}

export function IdentityTab({ formValues, updateFormValues }: IdentityTabProps) {
  const [portrait, setPortrait] = useState<string>(formValues.portrait || "");
  
  const { data: factions = [] } = useQuery<Faction[]>({
    queryKey: ["/api/factions"],
  });
  
  // These need to be strings not objects
  const raceOptions = RACES.map(race => race.value);
  const classOptions = CLASSES.map(cls => cls.value);

  // Handle portrait upload
  const handlePortraitChange = (e: FormEvent<HTMLInputElement>) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const portraitBase64 = reader.result as string;
        setPortrait(portraitBase64);
        updateFormValues({ portrait: portraitBase64 });
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">NPC Name</Label>
              <Input
                id="name"
                placeholder="Enter NPC name"
                value={formValues.name}
                onChange={(e) => updateFormValues({ name: e.target.value })}
                maxLength={30}
              />
              <p className="text-xs text-muted-foreground">
                Maximum 30 characters
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="race">Race</Label>
              <Select
                value={formValues.race}
                onValueChange={(value) => updateFormValues({ race: value })}
              >
                <SelectTrigger id="race">
                  <SelectValue placeholder="Select race" />
                </SelectTrigger>
                <SelectContent>
                  {raceOptions.map((race) => (
                    <SelectItem key={race} value={race}>
                      {race}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="age">Age</Label>
              <Input
                id="age"
                type="number"
                min={1}
                max={1000}
                value={formValues.age}
                onChange={(e) => updateFormValues({ age: parseInt(e.target.value) })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sex">Sex</Label>
              <Select
                value={formValues.sex}
                onValueChange={(value) => updateFormValues({ sex: value })}
              >
                <SelectTrigger id="sex">
                  <SelectValue placeholder="Select sex" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="class">Class</Label>
              <Select
                value={formValues.class}
                onValueChange={(value) => updateFormValues({ class: value })}
              >
                <SelectTrigger id="class">
                  <SelectValue placeholder="Select class" />
                </SelectTrigger>
                <SelectContent>
                  {classOptions.map((classType) => (
                    <SelectItem key={classType} value={classType}>
                      {classType}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="faction">Faction</Label>
              <Select
                value={formValues.faction}
                onValueChange={(value) => updateFormValues({ faction: value })}
              >
                <SelectTrigger id="faction">
                  <SelectValue placeholder="Select faction" />
                </SelectTrigger>
                <SelectContent>
                  {factions.map((faction) => (
                    <SelectItem key={faction.id} value={faction.name}>
                      {faction.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="portrait">Portrait</Label>
              <div className="flex items-center gap-4">
                <div className="flex-shrink-0 h-24 w-24 rounded-md overflow-hidden bg-muted flex items-center justify-center">
                  {portrait ? (
                    <img
                      src={portrait}
                      alt="Character portrait"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-muted-foreground text-xs text-center px-2">
                      No image selected
                    </span>
                  )}
                </div>
                <div className="flex-1">
                  <Input
                    id="portrait"
                    type="file"
                    accept="image/*"
                    onChange={handlePortraitChange}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Upload a portrait for your NPC
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}