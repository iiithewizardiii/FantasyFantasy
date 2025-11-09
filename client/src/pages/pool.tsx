import { Card, CardContent } from "@/components/ui/card";
import { Waves } from "lucide-react";

export default function PoolPage() {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-4xl font-bold mb-6 flex items-center gap-3">
        <Waves className="h-10 w-10 text-blue-500" />
        The Pool
      </h1>

      <Card>
        <CardContent className="py-12 text-center">
          <div className="space-y-4">
            <Waves className="h-24 w-24 mx-auto text-blue-500/20" />
            <h2 className="text-2xl font-bold text-muted-foreground">
              Coming Soon
            </h2>
            <p className="text-muted-foreground">
              The Pool feature is currently under development.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
