import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { NpcFormValues } from "@shared/schema";

interface StatsTabProps {
  formValues: any;
  updateFormValues: (values: Partial<NpcFormValues>) => void;
}

export function StatsTab({ formValues, updateFormValues }: StatsTabProps) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="level">Level</Label>
              <Input
                id="level"
                type="number"
                min={1}
                max={100}
                value={formValues.level}
                onChange={(e) => 
                  updateFormValues({ level: Number(e.target.value) })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="hp">Hit Points</Label>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="currentHp" className="text-xs">Current HP</Label>
                  <Input
                    id="currentHp"
                    type="number"
                    min={0}
                    value={formValues.currentHp}
                    onChange={(e) => 
                      updateFormValues({ currentHp: Number(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="maxHp" className="text-xs">Max HP</Label>
                  <Input
                    id="maxHp"
                    type="number"
                    min={1}
                    value={formValues.maxHp}
                    onChange={(e) => 
                      updateFormValues({ maxHp: Number(e.target.value) })
                    }
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="strength">Strength: {formValues.strength}</Label>
              <Slider 
                id="strength"
                value={[Number(formValues.strength)]}
                min={1}
                max={100}
                step={1}
                onValueChange={(value) => 
                  updateFormValues({ strength: value[0] })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="intelligence">Intelligence: {formValues.intelligence}</Label>
              <Slider 
                id="intelligence"
                value={[Number(formValues.intelligence)]}
                min={1}
                max={100}
                step={1}
                onValueChange={(value) => 
                  updateFormValues({ intelligence: value[0] })
                }
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="awareness">Awareness: {formValues.awareness}</Label>
              <Slider 
                id="awareness"
                value={[Number(formValues.awareness)]}
                min={1}
                max={100}
                step={1}
                onValueChange={(value) => 
                  updateFormValues({ awareness: value[0] })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="speed">Speed: {formValues.speed}</Label>
              <Slider 
                id="speed"
                value={[Number(formValues.speed)]}
                min={1}
                max={100}
                step={1}
                onValueChange={(value) => 
                  updateFormValues({ speed: value[0] })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="charisma">Charisma: {formValues.charisma}</Label>
              <Slider 
                id="charisma"
                value={[Number(formValues.charisma)]}
                min={1}
                max={100}
                step={1}
                onValueChange={(value) => 
                  updateFormValues({ charisma: value[0] })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="accuracy">Accuracy: {formValues.accuracy}</Label>
              <Slider 
                id="accuracy"
                value={[Number(formValues.accuracy)]}
                min={1}
                max={100}
                step={1}
                onValueChange={(value) => 
                  updateFormValues({ accuracy: value[0] })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="xFactor">X-Factor: {formValues.xFactor}</Label>
              <Slider 
                id="xFactor"
                value={[Number(formValues.xFactor)]}
                min={1}
                max={100}
                step={1}
                onValueChange={(value) => 
                  updateFormValues({ xFactor: value[0] })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="constitution">Constitution: {formValues.constitution}</Label>
              <Slider 
                id="constitution"
                value={[Number(formValues.constitution)]}
                min={1}
                max={100}
                step={1}
                onValueChange={(value) => 
                  updateFormValues({ constitution: value[0] })
                }
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}