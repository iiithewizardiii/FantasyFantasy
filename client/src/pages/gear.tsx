import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Gear() {
  const [generatedGear, setGeneratedGear] = useState<string>("");
  const [affixCount, setAffixCount] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [isRadiant, setIsRadiant] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [oneAffixPercent, setOneAffixPercent] = useState(10);
  const [twoAffixPercent, setTwoAffixPercent] = useState(20);
  const [threeAffixPercent, setThreeAffixPercent] = useState(30);
  const [fourAffixPercent, setFourAffixPercent] = useState(35);
  const [legendPercent, setLegendPercent] = useState(5);
  const [radiantPercent, setRadiantPercent] = useState(0);
  
  // Weapon generator state
  const [generatedWeapon, setGeneratedWeapon] = useState<string>("");
  const [weaponAffixCount, setWeaponAffixCount] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [isWeaponRadiant, setIsWeaponRadiant] = useState(false);
  const [isGeneratingWeapon, setIsGeneratingWeapon] = useState(false);
  const [weaponOneAffixPercent, setWeaponOneAffixPercent] = useState(10);
  const [weaponTwoAffixPercent, setWeaponTwoAffixPercent] = useState(20);
  const [weaponThreeAffixPercent, setWeaponThreeAffixPercent] = useState(30);
  const [weaponFourAffixPercent, setWeaponFourAffixPercent] = useState(35);
  const [weaponLegendPercent, setWeaponLegendPercent] = useState(5);
  const [weaponRadiantPercent, setWeaponRadiantPercent] = useState(0);
  
  const { toast } = useToast();

  const totalPercent = oneAffixPercent + twoAffixPercent + threeAffixPercent + fourAffixPercent + legendPercent;
  const isValidTotal = totalPercent === 100;

  const weaponTotalPercent = weaponOneAffixPercent + weaponTwoAffixPercent + weaponThreeAffixPercent + weaponFourAffixPercent + weaponLegendPercent;
  const isWeaponValidTotal = weaponTotalPercent === 100;

  const getGearColorClass = () => {
    if (!affixCount) return "text-primary";
    if (isRadiant) return "text-red-600 dark:text-red-400";
    if (affixCount === 1) return "text-gray-400 dark:text-gray-500";
    if (affixCount === 2) return "text-green-600 dark:text-green-400";
    if (affixCount === 3) return "text-blue-600 dark:text-blue-400";
    if (affixCount === 4) return "text-purple-600 dark:text-purple-400";
    return "text-yellow-600 dark:text-yellow-400";
  };

  const generateGear = async () => {
    if (!isValidTotal) {
      toast({
        title: "Invalid Percentages",
        description: "The total of all affix percentages must equal 100%",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch("/api/gear/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          oneAffixPercent,
          twoAffixPercent,
          threeAffixPercent,
          fourAffixPercent,
          legendPercent,
          radiantPercent,
        }),
      });
      if (!response.ok) {
        throw new Error("Failed to generate gear");
      }
      const data = await response.json();
      setGeneratedGear(data.gear);
      setAffixCount(data.affixCount);
      setIsRadiant(data.isRadiant || false);
    } catch (error) {
      console.error("Error generating gear:", error);
      toast({
        title: "Error",
        description: "Failed to generate gear. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const generateWeapon = async () => {
    if (!isWeaponValidTotal) {
      toast({
        title: "Invalid Percentages",
        description: "The total of all affix percentages must equal 100%",
        variant: "destructive",
      });
      return;
    }

    setIsGeneratingWeapon(true);
    try {
      const response = await fetch("/api/gear/generate-weapon", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          oneAffixPercent: weaponOneAffixPercent,
          twoAffixPercent: weaponTwoAffixPercent,
          threeAffixPercent: weaponThreeAffixPercent,
          fourAffixPercent: weaponFourAffixPercent,
          legendPercent: weaponLegendPercent,
          radiantPercent: weaponRadiantPercent,
        }),
      });
      if (!response.ok) {
        throw new Error("Failed to generate weapon");
      }
      const data = await response.json();
      setGeneratedWeapon(data.weapon);
      setWeaponAffixCount(data.affixCount);
      setIsWeaponRadiant(data.isRadiant || false);
    } catch (error) {
      console.error("Error generating weapon:", error);
      toast({
        title: "Error",
        description: "Failed to generate weapon. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGeneratingWeapon(false);
    }
  };

  const getWeaponColorClass = () => {
    if (!weaponAffixCount) return "text-primary";
    if (isWeaponRadiant) return "text-red-600 dark:text-red-400";
    if (weaponAffixCount === 1) return "text-gray-400 dark:text-gray-500";
    if (weaponAffixCount === 2) return "text-green-600 dark:text-green-400";
    if (weaponAffixCount === 3) return "text-blue-600 dark:text-blue-400";
    if (weaponAffixCount === 4) return "text-purple-600 dark:text-purple-400";
    return "text-yellow-600 dark:text-yellow-400";
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-medieval text-primary">Gear Generator</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-secondary" />
            Generate Random Gear
          </CardTitle>
          <CardDescription>
            Click the button below to generate a random piece of gear from the LoreEngine database
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Affix Percentages</Label>
              <p className="text-sm text-muted-foreground">
                Set the chance for gear to have 1, 2, 3, or 4 elements, or a Legend item. Must total 100%.
              </p>
            </div>

            <div className="grid grid-cols-6 gap-4">
              <div className="space-y-2">
                <Label htmlFor="one-affix">1 Affix %</Label>
                <Input
                  id="one-affix"
                  type="number"
                  min="0"
                  max="100"
                  value={oneAffixPercent}
                  onChange={(e) => setOneAffixPercent(Number(e.target.value))}
                  data-testid="input-one-affix"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="two-affix">2 Affix %</Label>
                <Input
                  id="two-affix"
                  type="number"
                  min="0"
                  max="100"
                  value={twoAffixPercent}
                  onChange={(e) => setTwoAffixPercent(Number(e.target.value))}
                  data-testid="input-two-affix"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="three-affix">3 Affix %</Label>
                <Input
                  id="three-affix"
                  type="number"
                  min="0"
                  max="100"
                  value={threeAffixPercent}
                  onChange={(e) => setThreeAffixPercent(Number(e.target.value))}
                  data-testid="input-three-affix"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="four-affix">4 Affix %</Label>
                <Input
                  id="four-affix"
                  type="number"
                  min="0"
                  max="100"
                  value={fourAffixPercent}
                  onChange={(e) => setFourAffixPercent(Number(e.target.value))}
                  data-testid="input-four-affix"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="legend">Legend %</Label>
                <Input
                  id="legend"
                  type="number"
                  min="0"
                  max="100"
                  value={legendPercent}
                  onChange={(e) => setLegendPercent(Number(e.target.value))}
                  data-testid="input-legend"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="radiant">Radiant %</Label>
                <Input
                  id="radiant"
                  type="number"
                  min="0"
                  max="100"
                  step="0.0001"
                  value={radiantPercent}
                  onChange={(e) => setRadiantPercent(Number(e.target.value))}
                  data-testid="input-radiant"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className={`text-sm ${isValidTotal ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                Total: {totalPercent}% {isValidTotal ? '✓' : '(Must equal 100%)'}
              </div>
              <div className="text-sm text-muted-foreground">
                Radiant %: {radiantPercent}% (Applied only to Legend items, doesn't count toward total)
              </div>
            </div>
          </div>

          <Button
            onClick={generateGear}
            disabled={isGenerating || !isValidTotal}
            className="w-full"
            data-testid="button-generate-gear"
          >
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Generate Gear
              </>
            )}
          </Button>

          {generatedGear && (
            <Card className="bg-secondary/10 border-secondary">
              <CardContent className="pt-6">
                <p className={`text-2xl font-medieval text-center ${getGearColorClass()}`} data-testid="text-generated-gear">
                  {generatedGear}
                </p>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-secondary" />
            Generate Random Weapon
          </CardTitle>
          <CardDescription>
            Generate a random weapon from the CMS Admin Gear database
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Affix Percentages</Label>
              <p className="text-sm text-muted-foreground">
                Set the chance for gear to have 1, 2, 3, or 4 elements, or a Legend item. Must total 100%.
              </p>
            </div>

            <div className="grid grid-cols-6 gap-4">
              <div className="space-y-2">
                <Label htmlFor="weapon-one-affix">1 Affix %</Label>
                <Input
                  id="weapon-one-affix"
                  type="number"
                  min="0"
                  max="100"
                  value={weaponOneAffixPercent}
                  onChange={(e) => setWeaponOneAffixPercent(Number(e.target.value))}
                  data-testid="input-weapon-one-affix"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="weapon-two-affix">2 Affix %</Label>
                <Input
                  id="weapon-two-affix"
                  type="number"
                  min="0"
                  max="100"
                  value={weaponTwoAffixPercent}
                  onChange={(e) => setWeaponTwoAffixPercent(Number(e.target.value))}
                  data-testid="input-weapon-two-affix"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="weapon-three-affix">3 Affix %</Label>
                <Input
                  id="weapon-three-affix"
                  type="number"
                  min="0"
                  max="100"
                  value={weaponThreeAffixPercent}
                  onChange={(e) => setWeaponThreeAffixPercent(Number(e.target.value))}
                  data-testid="input-weapon-three-affix"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="weapon-four-affix">4 Affix %</Label>
                <Input
                  id="weapon-four-affix"
                  type="number"
                  min="0"
                  max="100"
                  value={weaponFourAffixPercent}
                  onChange={(e) => setWeaponFourAffixPercent(Number(e.target.value))}
                  data-testid="input-weapon-four-affix"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="weapon-legend">Legend %</Label>
                <Input
                  id="weapon-legend"
                  type="number"
                  min="0"
                  max="100"
                  value={weaponLegendPercent}
                  onChange={(e) => setWeaponLegendPercent(Number(e.target.value))}
                  data-testid="input-weapon-legend"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="weapon-radiant">Radiant %</Label>
                <Input
                  id="weapon-radiant"
                  type="number"
                  min="0"
                  max="100"
                  step="0.0001"
                  value={weaponRadiantPercent}
                  onChange={(e) => setWeaponRadiantPercent(Number(e.target.value))}
                  data-testid="input-weapon-radiant"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className={`text-sm ${isWeaponValidTotal ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                Total: {weaponTotalPercent}% {isWeaponValidTotal ? '✓' : '(Must equal 100%)'}
              </div>
              <div className="text-sm text-muted-foreground">
                Radiant %: {weaponRadiantPercent}% (Applied only to Legend items, doesn't count toward total)
              </div>
            </div>
          </div>

          <Button
            onClick={generateWeapon}
            disabled={isGeneratingWeapon || !isWeaponValidTotal}
            className="w-full"
            data-testid="button-generate-weapon"
          >
            {isGeneratingWeapon ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Generate Weapon
              </>
            )}
          </Button>

          {generatedWeapon && (
            <Card className="bg-secondary/10 border-secondary">
              <CardContent className="pt-6">
                <p className={`text-2xl font-medieval text-center ${getWeaponColorClass()}`} data-testid="text-generated-weapon">
                  {generatedWeapon}
                </p>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
