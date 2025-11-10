import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";

interface FeedItem {
  id: number;
  title: string;
  timestamp: string;
}

const placeholderFeed: FeedItem[] = [
  { id: 1, title: "Welcome to Fantasy Fantasy!", timestamp: "Just now" },
  { id: 2, title: "Your character has been created", timestamp: "2 minutes ago" },
  { id: 3, title: "New quest available", timestamp: "1 hour ago" },
];

export function Feed() {
  return (
    <Card className="flex flex-col h-full" data-testid="feed-panel">
      <CardHeader>
        <CardTitle>Feed</CardTitle>
      </CardHeader>
      <CardContent className="p-0 flex-1 min-h-0">
        <ScrollArea className="h-full">
          <div className="p-6 space-y-4">
            {placeholderFeed.map((item) => (
              <div key={item.id} className="border-b pb-4" data-testid={`feed-item-${item.id}`}>
                <p className="text-sm">
                  <span className="font-semibold">System:</span> {item.title}
                </p>
                <p className="text-xs text-muted-foreground mt-1">{item.timestamp}</p>
              </div>
            ))}
            <div className="text-sm text-muted-foreground">
              More activity will appear here as you play
            </div>
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
