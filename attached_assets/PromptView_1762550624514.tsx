import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, MessageSquare, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type { Event } from "@shared/schema";

export default function PromptView() {
  const { eventId } = useParams<{ eventId: string }>();
  const [, setLocation] = useLocation();

  // Fetch event data to get AI prompts and responses
  const { data: event, isLoading, error } = useQuery<Event>({
    queryKey: ['/api/events', eventId],
    enabled: !!eventId,
  });

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center space-x-2 mb-6">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
          <span>Loading event prompts...</span>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <p className="text-muted-foreground mb-4">
                {error ? "Error loading event data." : "Event not found."}
              </p>
              <Button 
                onClick={() => setLocation(`/admin?edit=${eventId}`)}
                data-testid="button-back-to-admin"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Admin
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Check if this is an AI-assisted event
  if (!event.ai_assistance) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <p className="text-muted-foreground mb-4">
                This event was not generated using AI assistance.
              </p>
              <Button 
                onClick={() => setLocation(`/admin?edit=${eventId}`)}
                data-testid="button-back-to-admin"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Admin
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <MessageSquare className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">AI Generation Details</h1>
          <Badge variant="secondary" className="flex items-center space-x-1">
            <MessageSquare className="h-3 w-3" />
            <span>AI Assisted</span>
          </Badge>
        </div>
        <Button 
          variant="outline"
          onClick={() => setLocation(`/admin?edit=${eventId}`)}
          data-testid="button-exit-prompt-view"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Admin
        </Button>
      </div>

      {/* Event Title */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>Event:</span>
            <span className="text-primary">{event.title}</span>
          </CardTitle>
        </CardHeader>
      </Card>

      {/* User Prompt */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <User className="h-5 w-5 text-green-500" />
            <span>Prompt</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            value={event.ai_user_prompt || "No user prompt available"}
            readOnly
            className="min-h-[120px] resize-none bg-muted/50 text-sm text-slate-900 dark:text-slate-100"
            data-testid="textarea-user-prompt"
          />
        </CardContent>
      </Card>

      <Separator className="my-6" />

      {/* AI Response */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <MessageSquare className="h-5 w-5 text-purple-500" />
            <span>AI Response</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            value={event.ai_response || "No AI response available"}
            readOnly
            className="min-h-[200px] resize-none bg-muted/50 text-sm text-slate-900 dark:text-slate-100"
            data-testid="textarea-ai-response"
          />
        </CardContent>
      </Card>

      {/* Footer Actions */}
      <div className="flex justify-center pt-4">
        <Button 
          variant="default"
          onClick={() => setLocation(`/admin?edit=${eventId}`)}
          data-testid="button-done-viewing"
          className="px-8"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Done Viewing
        </Button>
      </div>
    </div>
  );
}