import { UseFormReturn } from "react-hook-form";
import { CharacterFormValues } from "@shared/schema";
import { FormField, FormItem, FormControl } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";

interface StatItemProps {
  name: string;
  label: string;
  form: UseFormReturn<CharacterFormValues>;
}

const StatItem = ({ name, label, form }: StatItemProps) => {
  const value = form.watch(name as any);

  const handleIncrement = () => {
    const currentPoints = calculatePointsUsed();
    if (currentPoints < 20) {
      form.setValue(name as any, value + 1);
    }
  };

  const handleDecrement = () => {
    if (value > 1) {
      form.setValue(name as any, value - 1);
    }
  };

  return (
    <div className="fantasy-border p-[2px] rounded-md">
      <div className="bg-background p-3 rounded-md">
        <div className="flex flex-col items-center">
          <span className="text-secondary font-medieval">{label}</span>
          <div className="my-2 w-16 h-16 rounded-full bg-background border-2 border-primary flex items-center justify-center">
            <FormField
              control={form.control}
              name={name as any}
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <input 
                      type="number" 
                      className="w-12 h-12 bg-transparent text-center text-xl text-primary font-medieval focus:outline-none" 
                      {...field}
                      value={field.value}
                      onChange={(e) => field.onChange(parseInt(e.target.value) || 10)}
                      readOnly
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
          <div className="mt-1 flex justify-center">
            <Button 
              type="button"
              onClick={handleDecrement}
              className="w-8 h-8 rounded-full bg-background border border-secondary text-secondary hover:bg-secondary/10 transition mr-2 p-0"
            >
              -
            </Button>
            <Button 
              type="button"
              onClick={handleIncrement}
              className="w-8 h-8 rounded-full bg-background border border-secondary text-secondary hover:bg-secondary/10 transition p-0"
              disabled={calculatePointsUsed() >= 20}
            >
              +
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  function calculatePointsUsed() {
    const stats = [
      form.watch('strength'),
      form.watch('intelligence'),
      form.watch('awareness'),
      form.watch('speed'),
      form.watch('charisma'),
      form.watch('accuracy'),
      form.watch('xFactor'),
      form.watch('constitution')
    ];
    
    // Calculate points used (total of all stats minus 80, as each stat starts at 10)
    return stats.reduce((sum, stat) => sum + (stat - 10), 0);
  }
};

interface StatsTabProps {
  form: UseFormReturn<CharacterFormValues>;
}

export function StatsTab({ form }: StatsTabProps) {
  const calculatePointsUsed = () => {
    const stats = [
      form.getValues('strength'),
      form.getValues('intelligence'),
      form.getValues('awareness'),
      form.getValues('speed'),
      form.getValues('charisma'),
      form.getValues('accuracy'),
      form.getValues('xFactor'),
      form.getValues('constitution')
    ];
    
    // Calculate points used (total of all stats minus 80, as each stat starts at 10)
    return stats.reduce((sum, stat) => sum + (stat - 10), 0);
  };

  const [pointsUsed, setPointsUsed] = useState(calculatePointsUsed());

  // Recalculate points used whenever any stat changes
  useEffect(() => {
    const subscription = form.watch(() => {
      setPointsUsed(calculatePointsUsed());
    });
    
    return () => subscription.unsubscribe();
  }, [form]);

  const handleResetStats = () => {
    form.setValue('strength', 10);
    form.setValue('intelligence', 10);
    form.setValue('awareness', 10);
    form.setValue('speed', 10);
    form.setValue('charisma', 10);
    form.setValue('accuracy', 10);
    form.setValue('xFactor', 10);
    form.setValue('constitution', 10);
  };

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <StatItem name="strength" label="Strength" form={form} />
        <StatItem name="intelligence" label="Intelligence" form={form} />
        <StatItem name="awareness" label="Awareness" form={form} />
        <StatItem name="speed" label="Speed" form={form} />
        <StatItem name="charisma" label="Charisma" form={form} />
        <StatItem name="accuracy" label="Accuracy" form={form} />
        <StatItem name="xFactor" label="XFactor" form={form} />
        <StatItem name="constitution" label="Constitution" form={form} />
      </div>

      <div className="mt-6 p-4 bg-primary/10 rounded-md border border-primary/30">
        <h3 className="text-primary font-medieval mb-2">Stat Distribution</h3>
        <p className="text-foreground/80 font-ui text-sm">
          Assign points to your character's stats. Each stat determines your character's capabilities in different situations.
        </p>
        <div className="mt-3 flex justify-between items-center">
          <span className="text-foreground font-ui">
            Points Remaining: <span className="text-secondary font-bold">{20 - pointsUsed}</span>
          </span>
          <Button
            type="button"
            onClick={handleResetStats}
            className="px-3 py-1 bg-primary/20 text-primary text-sm rounded hover:bg-primary/30 transition font-ui"
          >
            Reset Stats
          </Button>
        </div>
      </div>
    </div>
  );
}
