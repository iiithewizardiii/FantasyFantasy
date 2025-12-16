import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles, PackagePlus, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { AuthUser, GearPercentagesConfig } from "@shared/schema";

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
  const [weaponAffixes, setWeaponAffixes] = useState<any[]>([]);
  const [weaponOneAffixPercent, setWeaponOneAffixPercent] = useState(10);
  const [weaponTwoAffixPercent, setWeaponTwoAffixPercent] = useState(20);
  const [weaponThreeAffixPercent, setWeaponThreeAffixPercent] = useState(30);
  const [weaponFourAffixPercent, setWeaponFourAffixPercent] = useState(35);
  const [weaponLegendPercent, setWeaponLegendPercent] = useState(5);
  const [weaponRadiantPercent, setWeaponRadiantPercent] = useState(0);
  
  // Armor generator state
  const [generatedArmor, setGeneratedArmor] = useState<string>("");
  const [armorAffixCount, setArmorAffixCount] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [isArmorRadiant, setIsArmorRadiant] = useState(false);
  const [isGeneratingArmor, setIsGeneratingArmor] = useState(false);
  const [armorAffixes, setArmorAffixes] = useState<any[]>([]);
  const [armorOneAffixPercent, setArmorOneAffixPercent] = useState(10);
  const [armorTwoAffixPercent, setArmorTwoAffixPercent] = useState(20);
  const [armorThreeAffixPercent, setArmorThreeAffixPercent] = useState(30);
  const [armorFourAffixPercent, setArmorFourAffixPercent] = useState(35);
  const [armorLegendPercent, setArmorLegendPercent] = useState(5);
  const [armorRadiantPercent, setArmorRadiantPercent] = useState(0);
  
  // Item generator state
  const [generatedItem, setGeneratedItem] = useState<string>("");
  const [itemAffixCount, setItemAffixCount] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [isItemRadiant, setIsItemRadiant] = useState(false);
  const [isGeneratingItem, setIsGeneratingItem] = useState(false);
  const [itemAffixes, setItemAffixes] = useState<any[]>([]);
  const [itemOneAffixPercent, setItemOneAffixPercent] = useState(10);
  const [itemTwoAffixPercent, setItemTwoAffixPercent] = useState(20);
  const [itemThreeAffixPercent, setItemThreeAffixPercent] = useState(30);
  const [itemFourAffixPercent, setItemFourAffixPercent] = useState(35);
  const [itemLegendPercent, setItemLegendPercent] = useState(5);
  const [itemRadiantPercent, setItemRadiantPercent] = useState(0);
  
  const { toast } = useToast();

  // Fetch user session to check if admin
  const { data: user } = useQuery<AuthUser>({
    queryKey: ["/api/auth/session"],
  });

  // Fetch saved gear percentages
  const { data: savedPercentages } = useQuery<GearPercentagesConfig[]>({
    queryKey: ["/api/gear/percentages"],
  });

  // Load saved percentages when data is available
  useEffect(() => {
    if (savedPercentages) {
      savedPercentages.forEach((config) => {
        if (config.section === 'weapon') {
          setWeaponOneAffixPercent(config.oneAffixPercent);
          setWeaponTwoAffixPercent(config.twoAffixPercent);
          setWeaponThreeAffixPercent(config.threeAffixPercent);
          setWeaponFourAffixPercent(config.fourAffixPercent);
          setWeaponLegendPercent(config.legendPercent);
          setWeaponRadiantPercent(config.radiantPercent);
        } else if (config.section === 'armor') {
          setArmorOneAffixPercent(config.oneAffixPercent);
          setArmorTwoAffixPercent(config.twoAffixPercent);
          setArmorThreeAffixPercent(config.threeAffixPercent);
          setArmorFourAffixPercent(config.fourAffixPercent);
          setArmorLegendPercent(config.legendPercent);
          setArmorRadiantPercent(config.radiantPercent);
        } else if (config.section === 'item') {
          setItemOneAffixPercent(config.oneAffixPercent);
          setItemTwoAffixPercent(config.twoAffixPercent);
          setItemThreeAffixPercent(config.threeAffixPercent);
          setItemFourAffixPercent(config.fourAffixPercent);
          setItemLegendPercent(config.legendPercent);
          setItemRadiantPercent(config.radiantPercent);
        } else if (config.section === 'gear') {
          setOneAffixPercent(config.oneAffixPercent);
          setTwoAffixPercent(config.twoAffixPercent);
          setThreeAffixPercent(config.threeAffixPercent);
          setFourAffixPercent(config.fourAffixPercent);
          setLegendPercent(config.legendPercent);
          setRadiantPercent(config.radiantPercent);
        }
      });
    }
  }, [savedPercentages]);

  // Save percentages mutations
  const saveWeaponPercentagesMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/gear/percentages/weapon", {
        oneAffixPercent: weaponOneAffixPercent,
        twoAffixPercent: weaponTwoAffixPercent,
        threeAffixPercent: weaponThreeAffixPercent,
        fourAffixPercent: weaponFourAffixPercent,
        legendPercent: weaponLegendPercent,
        radiantPercent: weaponRadiantPercent
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/gear/percentages"] });
      toast({ title: "Saved", description: "Weapon percentages saved successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save weapon percentages", variant: "destructive" });
    }
  });

  const saveArmorPercentagesMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/gear/percentages/armor", {
        oneAffixPercent: armorOneAffixPercent,
        twoAffixPercent: armorTwoAffixPercent,
        threeAffixPercent: armorThreeAffixPercent,
        fourAffixPercent: armorFourAffixPercent,
        legendPercent: armorLegendPercent,
        radiantPercent: armorRadiantPercent
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/gear/percentages"] });
      toast({ title: "Saved", description: "Armor percentages saved successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save armor percentages", variant: "destructive" });
    }
  });

  const saveItemPercentagesMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/gear/percentages/item", {
        oneAffixPercent: itemOneAffixPercent,
        twoAffixPercent: itemTwoAffixPercent,
        threeAffixPercent: itemThreeAffixPercent,
        fourAffixPercent: itemFourAffixPercent,
        legendPercent: itemLegendPercent,
        radiantPercent: itemRadiantPercent
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/gear/percentages"] });
      toast({ title: "Saved", description: "Item percentages saved successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save item percentages", variant: "destructive" });
    }
  });

  const saveGearPercentagesMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/gear/percentages/gear", {
        oneAffixPercent,
        twoAffixPercent,
        threeAffixPercent,
        fourAffixPercent,
        legendPercent,
        radiantPercent
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/gear/percentages"] });
      toast({ title: "Saved", description: "Gear percentages saved successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save gear percentages", variant: "destructive" });
    }
  });

  const totalPercent = oneAffixPercent + twoAffixPercent + threeAffixPercent + fourAffixPercent + legendPercent;
  const isValidTotal = totalPercent === 100;

  const weaponTotalPercent = weaponOneAffixPercent + weaponTwoAffixPercent + weaponThreeAffixPercent + weaponFourAffixPercent + weaponLegendPercent;
  const isWeaponValidTotal = weaponTotalPercent === 100;

  const armorTotalPercent = armorOneAffixPercent + armorTwoAffixPercent + armorThreeAffixPercent + armorFourAffixPercent + armorLegendPercent;
  const isArmorValidTotal = armorTotalPercent === 100;

  const itemTotalPercent = itemOneAffixPercent + itemTwoAffixPercent + itemThreeAffixPercent + itemFourAffixPercent + itemLegendPercent;
  const isItemValidTotal = itemTotalPercent === 100;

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

  // Add to inventory mutation
  const addToInventoryMutation = useMutation({
    mutationFn: async () => {
      // Find the base item (subsection: 'item') in the affixes
      const baseItemAffix = weaponAffixes.find((a: any) => a.subsection === 'item');
      
      console.log('[ADD TO INVENTORY] weaponAffixes:', JSON.stringify(weaponAffixes, null, 2));
      
      // Restructure affixes to match forge output: base item + other affixes
      const restructuredAffixes = weaponAffixes.map((affix: any) => ({
        name: affix.name,
        effects: affix.effects,
        subsection: affix.subsection,
        ...(affix.thumbnailId && { thumbnailId: affix.thumbnailId })
      }));

      console.log('[ADD TO INVENTORY] restructuredAffixes:', JSON.stringify(restructuredAffixes, null, 2));

      const payload = {
        itemType: "gear",
        itemId: 0,
        quantity: 1,
        gearPayload: {
          section: 'weapon',
          baseItemId: 0,
          affixes: restructuredAffixes
        }
      };

      console.log('[ADD TO INVENTORY] Full payload:', JSON.stringify(payload, null, 2));

      return apiRequest("POST", "/api/inventory", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      toast({ title: "Success", description: "Weapon added to inventory successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add weapon to inventory", variant: "destructive" });
    },
  });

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
      setWeaponAffixes(data.affixes || []);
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

  // Add armor to inventory mutation
  const addArmorToInventoryMutation = useMutation({
    mutationFn: async () => {
      const restructuredAffixes = armorAffixes.map((affix: any) => ({
        name: affix.name,
        effects: affix.effects,
        subsection: affix.subsection,
        ...(affix.thumbnailId && { thumbnailId: affix.thumbnailId })
      }));

      const payload = {
        itemType: "gear",
        itemId: 0,
        quantity: 1,
        gearPayload: {
          section: 'armor',
          baseItemId: 0,
          affixes: restructuredAffixes
        }
      };

      return apiRequest("POST", "/api/inventory", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      toast({ title: "Success", description: "Armor added to inventory successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add armor to inventory", variant: "destructive" });
    },
  });

  const generateArmor = async () => {
    if (!isArmorValidTotal) {
      toast({
        title: "Invalid Percentages",
        description: "The total of all affix percentages must equal 100%",
        variant: "destructive",
      });
      return;
    }

    setIsGeneratingArmor(true);
    try {
      const response = await fetch("/api/gear/generate-armor", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          oneAffixPercent: armorOneAffixPercent,
          twoAffixPercent: armorTwoAffixPercent,
          threeAffixPercent: armorThreeAffixPercent,
          fourAffixPercent: armorFourAffixPercent,
          legendPercent: armorLegendPercent,
          radiantPercent: armorRadiantPercent,
        }),
      });
      if (!response.ok) {
        throw new Error("Failed to generate armor");
      }
      const data = await response.json();
      setGeneratedArmor(data.armor);
      setArmorAffixCount(data.affixCount);
      setIsArmorRadiant(data.isRadiant || false);
      setArmorAffixes(data.affixes || []);
    } catch (error) {
      console.error("Error generating armor:", error);
      toast({
        title: "Error",
        description: "Failed to generate armor. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGeneratingArmor(false);
    }
  };

  const getArmorColorClass = () => {
    if (!armorAffixCount) return "text-primary";
    if (isArmorRadiant) return "text-red-600 dark:text-red-400";
    if (armorAffixCount === 1) return "text-gray-400 dark:text-gray-500";
    if (armorAffixCount === 2) return "text-green-600 dark:text-green-400";
    if (armorAffixCount === 3) return "text-blue-600 dark:text-blue-400";
    if (armorAffixCount === 4) return "text-purple-600 dark:text-purple-400";
    return "text-yellow-600 dark:text-yellow-400";
  };

  // Add item to inventory mutation
  const addItemToInventoryMutation = useMutation({
    mutationFn: async () => {
      const restructuredAffixes = itemAffixes.map((affix: any) => ({
        name: affix.name,
        effects: affix.effects,
        subsection: affix.subsection,
        ...(affix.thumbnailId && { thumbnailId: affix.thumbnailId })
      }));

      const payload = {
        itemType: "gear",
        itemId: 0,
        quantity: 1,
        gearPayload: {
          section: 'item',
          baseItemId: 0,
          affixes: restructuredAffixes
        }
      };

      return apiRequest("POST", "/api/inventory", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      toast({ title: "Success", description: "Item added to inventory successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add item to inventory", variant: "destructive" });
    },
  });

  const generateItem = async () => {
    if (!isItemValidTotal) {
      toast({
        title: "Invalid Percentages",
        description: "The total of all affix percentages must equal 100%",
        variant: "destructive",
      });
      return;
    }

    setIsGeneratingItem(true);
    try {
      const response = await fetch("/api/gear/generate-item", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          oneAffixPercent: itemOneAffixPercent,
          twoAffixPercent: itemTwoAffixPercent,
          threeAffixPercent: itemThreeAffixPercent,
          fourAffixPercent: itemFourAffixPercent,
          legendPercent: itemLegendPercent,
          radiantPercent: itemRadiantPercent,
        }),
      });
      if (!response.ok) {
        throw new Error("Failed to generate item");
      }
      const data = await response.json();
      setGeneratedItem(data.item);
      setItemAffixCount(data.affixCount);
      setIsItemRadiant(data.isRadiant || false);
      setItemAffixes(data.affixes || []);
    } catch (error) {
      console.error("Error generating item:", error);
      toast({
        title: "Error",
        description: "Failed to generate item. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGeneratingItem(false);
    }
  };

  const getItemColorClass = () => {
    if (!itemAffixCount) return "text-primary";
    if (isItemRadiant) return "text-red-600 dark:text-red-400";
    if (itemAffixCount === 1) return "text-gray-400 dark:text-gray-500";
    if (itemAffixCount === 2) return "text-green-600 dark:text-green-400";
    if (itemAffixCount === 3) return "text-blue-600 dark:text-blue-400";
    if (itemAffixCount === 4) return "text-purple-600 dark:text-purple-400";
    return "text-yellow-600 dark:text-yellow-400";
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-medieval text-primary">Gear Generator</h1>
        {user?.role === 'admin' && (
          <Link href="/admin/all-gear">
            <Button variant="outline" data-testid="button-all-gear">
              All Gear
            </Button>
          </Link>
        )}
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

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className={`text-sm ${isValidTotal ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  Total: {totalPercent}% {isValidTotal ? '✓' : '(Must equal 100%)'}
                </div>
                <div className="text-sm text-muted-foreground">
                  Radiant %: {radiantPercent}% (Applied only to Legend items, doesn't count toward total)
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => saveGearPercentagesMutation.mutate()}
                disabled={!isValidTotal || saveGearPercentagesMutation.isPending}
                data-testid="button-save-gear-percentages"
              >
                {saveGearPercentagesMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-1" />
                    Save %
                  </>
                )}
              </Button>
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

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className={`text-sm ${isWeaponValidTotal ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  Total: {weaponTotalPercent}% {isWeaponValidTotal ? '✓' : '(Must equal 100%)'}
                </div>
                <div className="text-sm text-muted-foreground">
                  Radiant %: {weaponRadiantPercent}% (Applied only to Legend items, doesn't count toward total)
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => saveWeaponPercentagesMutation.mutate()}
                disabled={!isWeaponValidTotal || saveWeaponPercentagesMutation.isPending}
                data-testid="button-save-weapon-percentages"
              >
                {saveWeaponPercentagesMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-1" />
                    Save %
                  </>
                )}
              </Button>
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
              <CardContent className="pt-6 space-y-4">
                <p className={`text-2xl font-medieval text-center ${getWeaponColorClass()}`} data-testid="text-generated-weapon">
                  {generatedWeapon}
                </p>
                {user && user.role === 'admin' && (
                  <Button
                    onClick={() => addToInventoryMutation.mutate()}
                    disabled={addToInventoryMutation.isPending}
                    className="w-full"
                    data-testid="button-add-weapon-inventory"
                  >
                    {addToInventoryMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Adding to Inventory...
                      </>
                    ) : (
                      <>
                        <PackagePlus className="mr-2 h-4 w-4" />
                        Add to My Inventory
                      </>
                    )}
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-secondary" />
            Generate Random Armor
          </CardTitle>
          <CardDescription>
            Generate a random piece of armor from the CMS Admin Gear database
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
                <Label htmlFor="armor-one-affix">1 Affix %</Label>
                <Input
                  id="armor-one-affix"
                  type="number"
                  min="0"
                  max="100"
                  value={armorOneAffixPercent}
                  onChange={(e) => setArmorOneAffixPercent(Number(e.target.value))}
                  data-testid="input-armor-one-affix"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="armor-two-affix">2 Affix %</Label>
                <Input
                  id="armor-two-affix"
                  type="number"
                  min="0"
                  max="100"
                  value={armorTwoAffixPercent}
                  onChange={(e) => setArmorTwoAffixPercent(Number(e.target.value))}
                  data-testid="input-armor-two-affix"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="armor-three-affix">3 Affix %</Label>
                <Input
                  id="armor-three-affix"
                  type="number"
                  min="0"
                  max="100"
                  value={armorThreeAffixPercent}
                  onChange={(e) => setArmorThreeAffixPercent(Number(e.target.value))}
                  data-testid="input-armor-three-affix"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="armor-four-affix">4 Affix %</Label>
                <Input
                  id="armor-four-affix"
                  type="number"
                  min="0"
                  max="100"
                  value={armorFourAffixPercent}
                  onChange={(e) => setArmorFourAffixPercent(Number(e.target.value))}
                  data-testid="input-armor-four-affix"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="armor-legend">Legend %</Label>
                <Input
                  id="armor-legend"
                  type="number"
                  min="0"
                  max="100"
                  value={armorLegendPercent}
                  onChange={(e) => setArmorLegendPercent(Number(e.target.value))}
                  data-testid="input-armor-legend"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="armor-radiant">Radiant %</Label>
                <Input
                  id="armor-radiant"
                  type="number"
                  min="0"
                  max="100"
                  step="0.0001"
                  value={armorRadiantPercent}
                  onChange={(e) => setArmorRadiantPercent(Number(e.target.value))}
                  data-testid="input-armor-radiant"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className={`text-sm ${isArmorValidTotal ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  Total: {armorTotalPercent}% {isArmorValidTotal ? '✓' : '(Must equal 100%)'}
                </div>
                <div className="text-sm text-muted-foreground">
                  Radiant %: {armorRadiantPercent}% (Applied only to Legend items, doesn't count toward total)
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => saveArmorPercentagesMutation.mutate()}
                disabled={!isArmorValidTotal || saveArmorPercentagesMutation.isPending}
                data-testid="button-save-armor-percentages"
              >
                {saveArmorPercentagesMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-1" />
                    Save %
                  </>
                )}
              </Button>
            </div>
          </div>

          <Button
            onClick={generateArmor}
            disabled={isGeneratingArmor || !isArmorValidTotal}
            className="w-full"
            data-testid="button-generate-armor"
          >
            {isGeneratingArmor ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Generate Armor
              </>
            )}
          </Button>

          {generatedArmor && (
            <Card className="bg-secondary/10 border-secondary">
              <CardContent className="pt-6 space-y-4">
                <p className={`text-2xl font-medieval text-center ${getArmorColorClass()}`} data-testid="text-generated-armor">
                  {generatedArmor}
                </p>
                {user && user.role === 'admin' && (
                  <Button
                    onClick={() => addArmorToInventoryMutation.mutate()}
                    disabled={addArmorToInventoryMutation.isPending}
                    className="w-full"
                    data-testid="button-add-armor-inventory"
                  >
                    {addArmorToInventoryMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Adding to Inventory...
                      </>
                    ) : (
                      <>
                        <PackagePlus className="mr-2 h-4 w-4" />
                        Add to My Inventory
                      </>
                    )}
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-secondary" />
            Generate Random Item
          </CardTitle>
          <CardDescription>
            Generate a random item from the CMS Admin Gear database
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
                <Label htmlFor="item-one-affix">1 Affix %</Label>
                <Input
                  id="item-one-affix"
                  type="number"
                  min="0"
                  max="100"
                  value={itemOneAffixPercent}
                  onChange={(e) => setItemOneAffixPercent(Number(e.target.value))}
                  data-testid="input-item-one-affix"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="item-two-affix">2 Affix %</Label>
                <Input
                  id="item-two-affix"
                  type="number"
                  min="0"
                  max="100"
                  value={itemTwoAffixPercent}
                  onChange={(e) => setItemTwoAffixPercent(Number(e.target.value))}
                  data-testid="input-item-two-affix"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="item-three-affix">3 Affix %</Label>
                <Input
                  id="item-three-affix"
                  type="number"
                  min="0"
                  max="100"
                  value={itemThreeAffixPercent}
                  onChange={(e) => setItemThreeAffixPercent(Number(e.target.value))}
                  data-testid="input-item-three-affix"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="item-four-affix">4 Affix %</Label>
                <Input
                  id="item-four-affix"
                  type="number"
                  min="0"
                  max="100"
                  value={itemFourAffixPercent}
                  onChange={(e) => setItemFourAffixPercent(Number(e.target.value))}
                  data-testid="input-item-four-affix"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="item-legend">Legend %</Label>
                <Input
                  id="item-legend"
                  type="number"
                  min="0"
                  max="100"
                  value={itemLegendPercent}
                  onChange={(e) => setItemLegendPercent(Number(e.target.value))}
                  data-testid="input-item-legend"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="item-radiant">Radiant %</Label>
                <Input
                  id="item-radiant"
                  type="number"
                  min="0"
                  max="100"
                  step="0.0001"
                  value={itemRadiantPercent}
                  onChange={(e) => setItemRadiantPercent(Number(e.target.value))}
                  data-testid="input-item-radiant"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className={`text-sm ${isItemValidTotal ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  Total: {itemTotalPercent}% {isItemValidTotal ? '✓' : '(Must equal 100%)'}
                </div>
                <div className="text-sm text-muted-foreground">
                  Radiant %: {itemRadiantPercent}% (Applied only to Legend items, doesn't count toward total)
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => saveItemPercentagesMutation.mutate()}
                disabled={!isItemValidTotal || saveItemPercentagesMutation.isPending}
                data-testid="button-save-item-percentages"
              >
                {saveItemPercentagesMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-1" />
                    Save %
                  </>
                )}
              </Button>
            </div>
          </div>

          <Button
            onClick={generateItem}
            disabled={isGeneratingItem || !isItemValidTotal}
            className="w-full"
            data-testid="button-generate-item"
          >
            {isGeneratingItem ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Generate Item
              </>
            )}
          </Button>

          {generatedItem && (
            <Card className="bg-secondary/10 border-secondary">
              <CardContent className="pt-6 space-y-4">
                <p className={`text-2xl font-medieval text-center ${getItemColorClass()}`} data-testid="text-generated-item">
                  {generatedItem}
                </p>
                {user && user.role === 'admin' && (
                  <Button
                    onClick={() => addItemToInventoryMutation.mutate()}
                    disabled={addItemToInventoryMutation.isPending}
                    className="w-full"
                    data-testid="button-add-item-inventory"
                  >
                    {addItemToInventoryMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Adding to Inventory...
                      </>
                    ) : (
                      <>
                        <PackagePlus className="mr-2 h-4 w-4" />
                        Add to My Inventory
                      </>
                    )}
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
