import { UseFormReturn } from "react-hook-form";
import { FormField, FormItem, FormLabel, FormDescription, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ImageSelector } from "@/components/ImageSelector";
import { CharacterFormValues } from "@shared/schema";
import { useAuth } from "@/lib/auth";
import { ImageIcon } from "lucide-react";

interface ImagesTabProps {
  form: UseFormReturn<CharacterFormValues>;
}

export function ImagesTab({ form }: ImagesTabProps) {
  const { isAdmin } = useAuth();
  const headerImage = form.watch("headerImage") || "";

  const getDisplayUrl = (val: string | undefined): string | undefined => {
    if (!val) return undefined;
    if (val.startsWith("imageref:")) {
      const imageId = val.replace("imageref:", "");
      return `/api/images/${imageId}/file`;
    }
    return val;
  };

  const displayUrl = getDisplayUrl(headerImage);
  const defaultHeaderImage = "https://images.unsplash.com/photo-1518562180175-34a163b1a9a6?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=200";

  return (
    <div className="space-y-6">
      <Card className="border-primary/30">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-medieval text-secondary flex items-center gap-2">
            <ImageIcon className="w-5 h-5" />
            Header Background Image
          </CardTitle>
          <CardDescription className="text-foreground/70">
            This image is used as the header background in Character Preview modals and on the character edit page.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="mb-4">
            <div className="text-sm text-muted-foreground mb-2">Suggested dimensions: 800 x 200 pixels (4:1 aspect ratio)</div>
            <div className="h-32 rounded-lg overflow-hidden border border-border bg-muted">
              <img
                src={displayUrl || defaultHeaderImage}
                alt="Header background preview"
                className="w-full h-full object-cover"
              />
            </div>
            {!headerImage && (
              <div className="text-xs text-muted-foreground mt-2 italic">
                Using default header image. Set a custom image below.
              </div>
            )}
          </div>

          {isAdmin ? (
            <FormField
              control={form.control}
              name="headerImage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-secondary font-medieval">Select Header Image</FormLabel>
                  <ImageSelector
                    value={field.value || ""}
                    onChange={field.onChange}
                    category="Character"
                    label="Header Image"
                    allowUpload={true}
                    useImageRef={true}
                  />
                  <FormDescription className="text-foreground/60">
                    Choose an image from the gallery or upload a new one. New uploads will be saved to the image library under the "Character" category.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : (
            <div className="p-4 bg-muted/50 rounded-lg border border-border">
              <p className="text-sm text-muted-foreground">
                Header image customization is available for administrators only.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
