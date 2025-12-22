import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Save, Share2, Info } from "lucide-react";
import type { ShareConfig } from "@shared/schema";

const DEFAULT_TOWER_TEMPLATE = "I just ran the Tower and {outcome} on Level {level} after {moves} moves.";

export default function AdminShare() {
  const { toast } = useToast();
  const [textTemplate, setTextTemplate] = useState(DEFAULT_TOWER_TEMPLATE);
  const [imageUrl, setImageUrl] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [hasChanges, setHasChanges] = useState(false);

  const { data: config, isLoading } = useQuery<ShareConfig>({
    queryKey: ['/api/share-configs', 'tower'],
    queryFn: async () => {
      const response = await fetch('/api/share-configs/tower');
      if (response.status === 404) return null;
      if (!response.ok) throw new Error('Failed to fetch');
      return response.json();
    },
  });

  useEffect(() => {
    if (config) {
      setTextTemplate(config.textTemplate || DEFAULT_TOWER_TEMPLATE);
      setImageUrl(config.imageUrl || "");
      setLinkUrl(config.linkUrl || "");
    }
  }, [config]);

  const saveMutation = useMutation({
    mutationFn: async (data: { textTemplate: string; imageUrl: string; linkUrl: string }) => {
      return apiRequest("PUT", "/api/share-configs/tower", data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/share-configs', 'tower'] });
      toast({ title: "Success", description: "Share configuration saved" });
      setHasChanges(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleSave = () => {
    saveMutation.mutate({ textTemplate, imageUrl, linkUrl });
  };

  const previewText = textTemplate
    .replace("{outcome}", "won")
    .replace("{level}", "5")
    .replace("{moves}", "12");

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
        <div className="animate-pulse h-64 bg-gray-200 rounded"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Share2 className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Share Configuration</h1>
            <p className="text-muted-foreground">Configure share-to-X templates for different features</p>
          </div>
        </div>
        <Button 
          onClick={handleSave} 
          disabled={!hasChanges || saveMutation.isPending}
          data-testid="button-save-share"
        >
          <Save className="h-4 w-4 mr-2" />
          {saveMutation.isPending ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CardTitle>Tower Share Settings</CardTitle>
            <Badge variant="secondary">Feature</Badge>
          </div>
          <CardDescription>
            Configure the text, image, and link that appear when players share their Tower results to X (Twitter)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="textTemplate">Share Text Template</Label>
            <Textarea
              id="textTemplate"
              value={textTemplate}
              onChange={(e) => {
                setTextTemplate(e.target.value);
                setHasChanges(true);
              }}
              placeholder="Enter the share text template..."
              className="min-h-[100px]"
              data-testid="input-text-template"
            />
            <div className="flex items-start gap-2 text-sm text-muted-foreground">
              <Info className="h-4 w-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-medium mb-1">Available placeholders:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li><code className="bg-muted px-1 rounded">{"{outcome}"}</code> - "won" or "lost"</li>
                  <li><code className="bg-muted px-1 rounded">{"{level}"}</code> - The level number reached</li>
                  <li><code className="bg-muted px-1 rounded">{"{moves}"}</code> - Total moves made</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="imageUrl">Image URL (optional)</Label>
            <Input
              id="imageUrl"
              value={imageUrl}
              onChange={(e) => {
                setImageUrl(e.target.value);
                setHasChanges(true);
              }}
              placeholder="https://example.com/share-image.png"
              data-testid="input-image-url"
            />
            <p className="text-sm text-muted-foreground">
              URL to an image that will be included in the share. Leave empty for text-only shares.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="linkUrl">Link URL (optional)</Label>
            <Input
              id="linkUrl"
              value={linkUrl}
              onChange={(e) => {
                setLinkUrl(e.target.value);
                setHasChanges(true);
              }}
              placeholder="https://fantasyfantasy.com/tower"
              data-testid="input-link-url"
            />
            <p className="text-sm text-muted-foreground">
              URL that will be appended to the share. Users can click through to this page.
            </p>
          </div>

          <div className="pt-4 border-t">
            <Label className="text-base font-medium">Preview</Label>
            <Card className="mt-2 bg-muted/50">
              <CardContent className="p-4">
                <p className="text-sm font-medium mb-2">Share text preview:</p>
                <p className="text-sm italic" data-testid="text-preview">{previewText}</p>
                {linkUrl && (
                  <p className="text-sm text-blue-600 mt-2">{linkUrl}</p>
                )}
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
