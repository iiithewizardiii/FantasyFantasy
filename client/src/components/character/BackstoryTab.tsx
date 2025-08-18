import { UseFormReturn } from "react-hook-form";
import { CharacterFormValues } from "@shared/schema";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface BackstoryTabProps {
  form: UseFormReturn<CharacterFormValues>;
}

export function BackstoryTab({ form }: BackstoryTabProps) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <i className="fas fa-book text-primary"></i>
            Character Backstory
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormField
            control={form.control}
            name="backstory"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-base font-medieval">
                  Tell Your Character's Story
                </FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    placeholder="Write your character's backstory here... Where did they come from? What are their motivations? What important events shaped their life? What are their goals and dreams?"
                    className="min-h-[300px] resize-y font-serif text-base leading-relaxed"
                    rows={12}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <div className="text-sm text-muted-foreground bg-muted/50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">Backstory Writing Tips:</h4>
            <ul className="space-y-1 list-disc list-inside">
              <li>Include your character's origin and family background</li>
              <li>Describe formative experiences that shaped their personality</li>
              <li>Explain how they learned their skills and abilities</li>
              <li>Define their goals, motivations, and fears</li>
              <li>Consider relationships with other characters or factions</li>
              <li>Think about how they fit into the larger world</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}