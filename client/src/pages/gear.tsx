import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Gear() {
  const [generatedGear, setGeneratedGear] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  const generateGear = async () => {
    setIsGenerating(true);
    try {
      const response = await fetch("/api/gear/generate");
      if (!response.ok) {
        throw new Error("Failed to generate gear");
      }
      const data = await response.json();
      setGeneratedGear(data.gear);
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
        <CardContent className="space-y-4">
          <Button
            onClick={generateGear}
            disabled={isGenerating}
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
                <p className="text-2xl font-medieval text-center text-primary" data-testid="text-generated-gear">
                  {generatedGear}
                </p>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
