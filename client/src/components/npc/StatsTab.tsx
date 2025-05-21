import { UseFormReturn } from "react-hook-form";
import { NpcFormValues } from "@shared/schema";
import { FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { useState, useEffect } from "react";

interface StatItemProps {
  name: string;
  label: string;
  form: UseFormReturn<NpcFormValues>;
}

const StatItem = ({ name, label, form }: StatItemProps) => {
  return (
    <FormField
      control={form.control}
      name={name as any}
      render={({ field }) => (
        <FormItem>
          <div className="flex justify-between items-center">
            <FormLabel>{label}</FormLabel>
            <span className="text-sm font-medium">{field.value}</span>
          </div>
          <FormControl>
            <Slider
              min={1}
              max={20}
              step={1}
              defaultValue={[field.value]}
              onValueChange={(value) => field.onChange(value[0])}
              value={[field.value]}
            />
          </FormControl>
        </FormItem>
      )}
    />
  );
};

interface StatsTabProps {
  form: UseFormReturn<NpcFormValues>;
}

export function StatsTab({ form }: StatsTabProps) {
  const [pointsRemaining, setPointsRemaining] = useState(0);
  const totalPoints = 100; // Total stat points allowed
  
  // Calculate points used whenever form values change
  function calculatePointsUsed() {
    const values = form.getValues();
    const statsSum = (
      values.strength +
      values.intelligence +
      values.awareness +
      values.speed +
      values.charisma +
      values.accuracy +
      values.xFactor +
      values.constitution
    );
    
    const remaining = totalPoints - statsSum;
    setPointsRemaining(remaining);
  }
  
  // Update points whenever form changes
  useEffect(() => {
    const subscription = form.watch(() => calculatePointsUsed());
    return () => subscription.unsubscribe();
  }, [form.watch]);
  
  // Calculate initial points
  useEffect(() => {
    calculatePointsUsed();
  }, []);
  
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium">Stats</h3>
        <div className="text-sm">
          <span className={pointsRemaining < 0 ? "text-red-500 font-bold" : ""}>
            Points Remaining: {pointsRemaining}
          </span>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <StatItem name="strength" label="Strength" form={form} />
          <StatItem name="intelligence" label="Intelligence" form={form} />
          <StatItem name="awareness" label="Awareness" form={form} />
          <StatItem name="speed" label="Speed" form={form} />
        </div>
        
        <div className="space-y-4">
          <StatItem name="charisma" label="Charisma" form={form} />
          <StatItem name="accuracy" label="Accuracy" form={form} />
          <StatItem name="xFactor" label="X-Factor" form={form} />
          <StatItem name="constitution" label="Constitution" form={form} />
        </div>
      </div>
      
      {pointsRemaining < 0 && (
        <div className="text-red-500 text-sm font-medium">
          You have exceeded the maximum number of stat points. Please reduce some stats.
        </div>
      )}
    </div>
  );
}