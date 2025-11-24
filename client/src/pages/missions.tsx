import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Target } from "lucide-react";

export default function MissionsPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Target className="h-8 w-8" />
          Missions
        </h1>
        <p className="text-muted-foreground mt-2">
          Complete missions to earn rewards and progress your adventure
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Missions Coming Soon</CardTitle>
          <CardDescription>
            This feature is under construction
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Missions will allow you to complete challenges and earn valuable rewards.
            Check back soon!
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
