import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { PlusCircle, Trash2, Pencil, Sparkles, Calendar, Check, Image as ImageIcon, Swords, Play, Clock, Images, GripVertical, ChevronUp, ChevronDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { insertEventCategorySchema, insertEventSchema, type InsertEventCategory, type InsertEvent, type EventCategory, type Event, type Scenario, type EventHighlight } from "@shared/schema";
import { ActiveBattleCountdown, isScenarioBattleActive } from "@/components/ActiveBattleCountdown";

function ExecutionCountdown({ targetDate }: { targetDate: Date | string }) {
  const [timeLeft, setTimeLeft] = useState("");
  
  useEffect(() => {
    const target = targetDate instanceof Date ? targetDate : new Date(targetDate);
    
    const updateCountdown = () => {
      const now = new Date();
      const diff = target.getTime() - now.getTime();
      
      if (diff <= 0) {
        setTimeLeft("Executing soon...");
        return;
      }
      
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      
      if (days > 0) {
        setTimeLeft(`${days}d ${hours}h ${minutes}m`);
      } else if (hours > 0) {
        setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
      } else {
        setTimeLeft(`${minutes}m ${seconds}s`);
      }
    };
    
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);
  
  return <span className="text-xs text-amber-600 font-mono">{timeLeft}</span>;
}

export default function WorldEventsPage() {
  const { toast } = useToast();
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<EventCategory | null>(null);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [aiPrompt, setAiPrompt] = useState("");
  const [generatingAI, setGeneratingAI] = useState(false);
  const [imagePreview, setImagePreview] = useState('');
  const [imageSelectDialogOpen, setImageSelectDialogOpen] = useState(false);
  const [scenarioResultsDialogOpen, setScenarioResultsDialogOpen] = useState(false);
  const [selectedEventForResults, setSelectedEventForResults] = useState<Event | null>(null);

  const { data: categories = [], isLoading: categoriesLoading } = useQuery<EventCategory[]>({
    queryKey: ["/api/event-categories"],
  });

  const { data: events = [], isLoading: eventsLoading } = useQuery<Event[]>({
    queryKey: ["/api/world-events"],
  });

  const { data: images = [] } = useQuery<any[]>({
    queryKey: ["/api/images"],
  });

  const { data: locations = [] } = useQuery<any[]>({
    queryKey: ["/api/locations"],
  });

  const { data: scenarios = [] } = useQuery<Scenario[]>({
    queryKey: ["/api/scenarios"],
  });

  const categoryForm = useForm<InsertEventCategory>({
    resolver: zodResolver(insertEventCategorySchema),
    defaultValues: {
      name: "",
      color: "#3b82f6",
      description: "",
    },
  });

  const eventForm = useForm<InsertEvent>({
    resolver: zodResolver(insertEventSchema),
    defaultValues: {
      title: "",
      year: new Date().getFullYear(),
      month: 1,
      day: 1,
      hour: 0,
      minute: 0,
      categoryId: 1,
      description: "",
      location: "",
      locationId: null,
      imageUrl: "",
      imageAltText: "",
      participants: [],
      effects: [],
      highlights: [],
      status: "draft",
      scheduledPublishAt: null,
      autoShare: false,
      aiAssistance: false,
      aiSystemPrompt: null,
      aiUserPrompt: null,
      aiResponse: null,
      scenarioId: null,
      scenarioExecuteWithPublish: true,
      scenarioExecuteAt: null,
      scenarioIsScored: true,
      scenarioDurationMinutes: 0,
    },
  });

  const [highlightImageDialogOpen, setHighlightImageDialogOpen] = useState(false);
  const [editingHighlightIndex, setEditingHighlightIndex] = useState<number | null>(null);

  const createCategoryMutation = useMutation({
    mutationFn: async (data: InsertEventCategory) => {
      return await apiRequest("POST", "/api/event-categories", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/event-categories"] });
      setCategoryDialogOpen(false);
      categoryForm.reset();
      toast({ title: "Category created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create category", variant: "destructive" });
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertEventCategory> }) => {
      return await apiRequest("PATCH", `/api/event-categories/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/event-categories"] });
      setCategoryDialogOpen(false);
      setEditingCategory(null);
      categoryForm.reset();
      toast({ title: "Category updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update category", variant: "destructive" });
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/event-categories/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/event-categories"] });
      toast({ title: "Category deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete category", variant: "destructive" });
    },
  });

  const createEventMutation = useMutation({
    mutationFn: async (data: InsertEvent) => {
      return await apiRequest("POST", "/api/world-events", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/world-events"] });
      setEventDialogOpen(false);
      eventForm.reset();
      toast({ title: "Event created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create event", variant: "destructive" });
    },
  });

  const updateEventMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertEvent> }) => {
      return await apiRequest("PATCH", `/api/world-events/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/world-events"] });
      setEventDialogOpen(false);
      setEditingEvent(null);
      eventForm.reset();
      toast({ title: "Event updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update event", variant: "destructive" });
    },
  });

  const deleteEventMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/world-events/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/world-events"] });
      toast({ title: "Event deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete event", variant: "destructive" });
    },
  });

  const executeScenarioMutation = useMutation({
    mutationFn: async (eventId: number) => {
      return await apiRequest("POST", `/api/world-events/${eventId}/execute-scenario`);
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/world-events"] });
      toast({ title: "Scenario executed successfully!" });
      if (data.event) {
        setSelectedEventForResults(data.event);
        setScenarioResultsDialogOpen(true);
      }
    },
    onError: () => {
      toast({ title: "Failed to execute scenario", variant: "destructive" });
    },
  });

  const handleGenerateEvent = async () => {
    if (!aiPrompt.trim()) {
      toast({ title: "Please enter a prompt", variant: "destructive" });
      return;
    }

    setGeneratingAI(true);
    try {
      const response: any = await apiRequest("POST", "/api/world-events/generate", { prompt: aiPrompt });
      
      eventForm.reset({
        ...response,
        aiAssistance: true,
        aiUserPrompt: aiPrompt,
        effects: response.effects || [],
        participants: response.participants || [],
        status: "draft",
      });
      
      setAiDialogOpen(false);
      setEventDialogOpen(true);
      setAiPrompt("");
      
      toast({ title: "Event generated! Review and save." });
    } catch (error) {
      toast({ title: "Failed to generate event", variant: "destructive" });
    } finally {
      setGeneratingAI(false);
    }
  };

  const openCategoryDialog = (category?: EventCategory) => {
    if (category) {
      setEditingCategory(category);
      categoryForm.reset(category);
    } else {
      setEditingCategory(null);
      categoryForm.reset({
        name: "",
        color: "#3b82f6",
        description: "",
      });
    }
    setCategoryDialogOpen(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setImagePreview(base64String);
        eventForm.setValue('imageUrl', base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSelectImage = (imageData: string) => {
    setImagePreview(imageData);
    eventForm.setValue('imageUrl', imageData);
    setImageSelectDialogOpen(false);
  };

  const openEventDialog = (event?: Event) => {
    if (event) {
      setEditingEvent(event);
      setImagePreview(event.imageUrl || '');
      eventForm.reset({
        title: event.title,
        year: event.year,
        month: event.month ?? 1,
        day: event.day ?? 1,
        hour: event.hour ?? 0,
        minute: event.minute ?? 0,
        categoryId: event.categoryId,
        description: event.description,
        location: event.location ?? "",
        locationId: event.locationId ?? null,
        imageUrl: event.imageUrl ?? "",
        imageAltText: event.imageAltText ?? "",
        participants: event.participants ?? [],
        effects: event.effects ?? [],
        highlights: event.highlights ?? [],
        status: event.status,
        scheduledPublishAt: event.scheduledPublishAt ?? null,
        autoShare: event.autoShare,
        aiAssistance: event.aiAssistance,
        aiSystemPrompt: event.aiSystemPrompt ?? null,
        aiUserPrompt: event.aiUserPrompt ?? null,
        aiResponse: event.aiResponse ?? null,
        scenarioId: event.scenarioId ?? null,
        scenarioExecuteWithPublish: event.scenarioExecuteWithPublish ?? true,
        scenarioExecuteAt: event.scenarioExecuteAt ?? null,
        scenarioIsScored: event.scenarioIsScored ?? true,
        scenarioDurationMinutes: event.scenarioDurationMinutes ?? 0,
        createdBy: event.createdBy,
      });
    } else {
      setEditingEvent(null);
      setImagePreview('');
      eventForm.reset({
        title: "",
        year: new Date().getFullYear(),
        month: 1,
        day: 1,
        hour: 0,
        minute: 0,
        categoryId: categories[0]?.id || 1,
        description: "",
        location: "",
        imageUrl: "",
        imageAltText: "",
        participants: [],
        effects: [],
        highlights: [],
        status: "draft",
        scheduledPublishAt: null,
        autoShare: false,
        aiAssistance: false,
        aiSystemPrompt: null,
        aiUserPrompt: null,
        aiResponse: null,
        scenarioId: null,
        scenarioExecuteWithPublish: true,
        scenarioExecuteAt: null,
        scenarioIsScored: true,
        scenarioDurationMinutes: 0,
      });
    }
    setEventDialogOpen(true);
  };

  return (
    <div className="container mx-auto py-8 space-y-8" data-testid="page-world-events">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold" data-testid="heading-world-events">World Events</h1>
          <p className="text-muted-foreground">Manage your fantasy world's timeline and history</p>
        </div>
        <Button onClick={() => setAiDialogOpen(true)} data-testid="button-ai-generate">
          <Sparkles className="mr-2 h-4 w-4" />
          AI Generate Event
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Timeline Events</CardTitle>
              <Button onClick={() => openEventDialog()} data-testid="button-add-event">
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Event
              </Button>
            </div>
            <CardDescription>Historical events in your world</CardDescription>
          </CardHeader>
          <CardContent>
            {eventsLoading ? (
              <p>Loading events...</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Image</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Scenario</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {events.map((event: Event) => {
                    const category = categories.find((c: EventCategory) => c.id === event.categoryId);
                    return (
                      <TableRow key={event.id} data-testid={`event-${event.id}`}>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {event.month}/{event.day}/{event.year}
                          </div>
                        </TableCell>
                        <TableCell>
                          {category && (
                            <Badge style={{ backgroundColor: category.color }}>
                              {category.name}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="font-medium">{event.title}</TableCell>
                        <TableCell>
                          {event.imageUrl ? (
                            <img
                              src={event.imageUrl}
                              alt={event.imageAltText || event.title}
                              className="h-10 w-10 rounded object-cover"
                              data-testid={`img-event-thumbnail-${event.id}`}
                            />
                          ) : (
                            <div className="h-10 w-10 rounded bg-muted flex items-center justify-center">
                              <ImageIcon className="h-4 w-4 text-muted-foreground" />
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={event.status === "published" ? "default" : "secondary"}
                            data-testid={`status-${event.id}`}
                          >
                            {event.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {event.scenarioId ? (
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-1">
                                {isScenarioBattleActive(event.scenarioExecutedAt, event.scenarioDurationMinutes) ? (
                                  <ActiveBattleCountdown 
                                    scenarioExecutedAt={event.scenarioExecutedAt} 
                                    scenarioDurationMinutes={event.scenarioDurationMinutes}
                                  />
                                ) : event.scenarioExecutedAt ? (
                                  <Badge 
                                    variant="default" 
                                    className="bg-green-600 cursor-pointer hover:bg-green-700"
                                    onClick={() => {
                                      setSelectedEventForResults(event);
                                      setScenarioResultsDialogOpen(true);
                                    }}
                                    data-testid={`badge-scenario-executed-${event.id}`}
                                  >
                                    <Check className="h-3 w-3 mr-1" />
                                    Executed
                                  </Badge>
                                ) : event.scenarioExecuteAt ? (
                                  <div className="flex items-center gap-2">
                                    <Badge variant="outline" className="text-amber-600 border-amber-600" data-testid={`badge-scenario-scheduled-${event.id}`}>
                                      <Clock className="h-3 w-3 mr-1" />
                                      Scheduled
                                    </Badge>
                                    <ExecutionCountdown targetDate={event.scenarioExecuteAt} />
                                  </div>
                                ) : (
                                  <Badge variant="secondary" data-testid={`badge-scenario-pending-${event.id}`}>
                                    <Swords className="h-3 w-3 mr-1" />
                                    Pending
                                  </Badge>
                                )}
                                {event.scenarioIsScored ? (
                                  <Badge variant="outline" className="text-yellow-600 border-yellow-600" data-testid={`badge-scenario-scored-${event.id}`}>
                                    Scored
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="text-muted-foreground border-muted" data-testid={`badge-scenario-unscored-${event.id}`}>
                                    Unscored
                                  </Badge>
                                )}
                              </div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-sm">None</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {event.scenarioId && !event.scenarioExecutedAt && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => executeScenarioMutation.mutate(event.id)}
                                disabled={executeScenarioMutation.isPending}
                                title="Execute Scenario"
                                data-testid={`button-execute-scenario-${event.id}`}
                              >
                                <Play className="h-3 w-3" />
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openEventDialog(event)}
                              data-testid={`button-edit-event-${event.id}`}
                            >
                              <Pencil className="h-3 w-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => deleteEventMutation.mutate(event.id)}
                              data-testid={`button-delete-event-${event.id}`}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Event Categories</CardTitle>
              <Button size="sm" onClick={() => openCategoryDialog()} data-testid="button-add-category">
                <PlusCircle className="h-4 w-4" />
              </Button>
            </div>
            <CardDescription>Organize events by category</CardDescription>
          </CardHeader>
          <CardContent>
            {categoriesLoading ? (
              <p>Loading categories...</p>
            ) : (
              <div className="space-y-2">
                {categories.map((category: EventCategory) => (
                  <div
                    key={category.id}
                    className="flex items-center justify-between p-2 border rounded"
                    data-testid={`category-${category.id}`}
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: category.color }}
                      />
                      <span className="font-medium">{category.name}</span>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openCategoryDialog(category)}
                        data-testid={`button-edit-category-${category.id}`}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteCategoryMutation.mutate(category.id)}
                        data-testid={`button-delete-category-${category.id}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
        <DialogContent data-testid="dialog-category">
          <DialogHeader>
            <DialogTitle>{editingCategory ? "Edit Category" : "Add Category"}</DialogTitle>
            <DialogDescription>
              {editingCategory ? "Update" : "Create a new"} event category
            </DialogDescription>
          </DialogHeader>
          <Form {...categoryForm}>
            <form
              onSubmit={categoryForm.handleSubmit((data) => {
                if (editingCategory) {
                  updateCategoryMutation.mutate({ id: editingCategory.id, data });
                } else {
                  createCategoryMutation.mutate(data);
                }
              })}
              className="space-y-4"
            >
              <FormField
                control={categoryForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g., Major Battles, Political Events" data-testid="input-category-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={categoryForm.control}
                name="color"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Color</FormLabel>
                    <FormControl>
                      <Input type="color" {...field} data-testid="input-category-color" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={categoryForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea {...field} value={field.value || ""} data-testid="input-category-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setCategoryDialogOpen(false)} data-testid="button-cancel-category">
                  Cancel
                </Button>
                <Button type="submit" disabled={createCategoryMutation.isPending || updateCategoryMutation.isPending} data-testid="button-save-category">
                  {editingCategory ? "Update" : "Create"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={eventDialogOpen} onOpenChange={setEventDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="dialog-event">
          <DialogHeader>
            <DialogTitle>{editingEvent ? "Edit Event" : "Add Event"}</DialogTitle>
            <DialogDescription>
              {editingEvent ? "Update" : "Create a new"} timeline event
            </DialogDescription>
          </DialogHeader>
          <Form {...eventForm}>
            <form
              onSubmit={eventForm.handleSubmit((data) => {
                if (editingEvent) {
                  updateEventMutation.mutate({ id: editingEvent.id, data });
                } else {
                  createEventMutation.mutate(data);
                }
              })}
              className="space-y-4"
            >
              <FormField
                control={eventForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Event title" data-testid="input-event-title" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormItem>
                  <FormLabel>Date & Time</FormLabel>
                  <FormControl>
                    <Input
                      type="datetime-local"
                      value={
                        eventForm.watch('year') && eventForm.watch('month') && eventForm.watch('day')
                          ? `${eventForm.watch('year')}-${String(eventForm.watch('month') || 1).padStart(2, '0')}-${String(eventForm.watch('day') || 1).padStart(2, '0')}T${String(eventForm.watch('hour') || 0).padStart(2, '0')}:${String(eventForm.watch('minute') || 0).padStart(2, '0')}`
                          : ''
                      }
                      onChange={(e) => {
                        const date = new Date(e.target.value);
                        if (!isNaN(date.getTime())) {
                          eventForm.setValue('year', date.getFullYear());
                          eventForm.setValue('month', date.getMonth() + 1);
                          eventForm.setValue('day', date.getDate());
                          eventForm.setValue('hour', date.getHours());
                          eventForm.setValue('minute', date.getMinutes());
                        }
                      }}
                      data-testid="input-event-datetime"
                    />
                  </FormControl>
                </FormItem>
                <FormField
                  control={eventForm.control}
                  name="locationId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Location (Optional)</FormLabel>
                      <Select 
                        onValueChange={(val) => field.onChange(val === "none" ? null : parseInt(val))} 
                        value={field.value?.toString() || "none"}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-event-location">
                            <SelectValue placeholder="Select a location" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          {locations.map((location: any) => (
                            <SelectItem key={location.id} value={location.id.toString()}>
                              {location.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={eventForm.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={val => field.onChange(parseInt(val))} value={field.value?.toString()}>
                      <FormControl>
                        <SelectTrigger data-testid="select-event-category">
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories.map((category: EventCategory) => (
                          <SelectItem key={category.id} value={category.id.toString()}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={eventForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="Brief description" rows={5} data-testid="input-event-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="space-y-4">
                <FormLabel>Event Image (Optional)</FormLabel>
                <div className="flex flex-col gap-3">
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setImageSelectDialogOpen(true)}
                      data-testid="button-open-image-selector"
                    >
                      <ImageIcon className="mr-2 h-4 w-4" />
                      Choose from Library
                    </Button>
                    <FormItem className="flex-1">
                      <FormControl>
                        <Input
                          type="file"
                          accept="image/*,video/*"
                          onChange={handleImageUpload}
                          data-testid="input-event-image-upload"
                        />
                      </FormControl>
                    </FormItem>
                  </div>
                  {imagePreview && (
                    /\.(mp4|webm|ogg|mov)$/i.test(imagePreview) || /^data:video\//i.test(imagePreview) ? (
                      <video src={imagePreview} controls autoPlay muted loop className="mt-2 w-full max-h-48 object-contain rounded border" />
                    ) : (
                      <img src={imagePreview} alt="Preview" className="mt-2 w-full max-h-48 object-contain rounded border" />
                    )
                  )}
                </div>
              </div>
              <FormField
                control={eventForm.control}
                name="imageAltText"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Image Description (Alt Text) - Optional</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} placeholder="Describe the image for accessibility" data-testid="input-event-image-alt" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={eventForm.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-event-status">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="published">Published</SelectItem>
                        <SelectItem value="archived">Archived</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {eventForm.watch("status") === "draft" && (
                <FormItem>
                  <FormLabel>Schedule Publish (Optional)</FormLabel>
                  <FormControl>
                    <Input
                      type="datetime-local"
                      value={
                        (() => {
                          const val = eventForm.watch("scheduledPublishAt");
                          if (!val) return "";
                          const date = val instanceof Date ? val : new Date(val as string);
                          const year = date.getFullYear();
                          const month = String(date.getMonth() + 1).padStart(2, '0');
                          const day = String(date.getDate()).padStart(2, '0');
                          const hours = String(date.getHours()).padStart(2, '0');
                          const minutes = String(date.getMinutes()).padStart(2, '0');
                          return `${year}-${month}-${day}T${hours}:${minutes}`;
                        })()
                      }
                      onChange={(e) => {
                        eventForm.setValue("scheduledPublishAt", e.target.value ? new Date(e.target.value) : null);
                      }}
                      data-testid="input-scheduled-publish-at"
                    />
                  </FormControl>
                  <FormDescription>
                    Automatically publish this event at the scheduled time
                  </FormDescription>
                </FormItem>
              )}

              {/* Highlights Section */}
              <div className="border rounded-lg p-4 space-y-4 bg-muted/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Images className="h-5 w-5" />
                    <h3 className="font-semibold">Highlights (Optional)</h3>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const currentHighlights = eventForm.getValues("highlights") || [];
                      const newHighlight: EventHighlight = {
                        id: crypto.randomUUID(),
                        imageId: null,
                        imageUrl: null,
                        text: "",
                        order: currentHighlights.length,
                      };
                      eventForm.setValue("highlights", [...currentHighlights, newHighlight]);
                    }}
                    data-testid="button-add-highlight"
                  >
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Highlight
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  Add ordered highlights with optional images to create a slideshow viewers can page through.
                </p>
                
                {(eventForm.watch("highlights") || []).length > 0 && (
                  <div className="space-y-3">
                    {(eventForm.watch("highlights") || []).map((highlight: EventHighlight, index: number) => (
                      <div key={highlight.id} className="flex gap-3 items-start p-3 border rounded-lg bg-background">
                        <div className="flex flex-col gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={index === 0}
                            onClick={() => {
                              const highlights = [...(eventForm.getValues("highlights") || [])];
                              if (index > 0) {
                                [highlights[index - 1], highlights[index]] = [highlights[index], highlights[index - 1]];
                                highlights.forEach((h, i) => h.order = i);
                                eventForm.setValue("highlights", highlights);
                              }
                            }}
                            data-testid={`button-move-highlight-up-${index}`}
                          >
                            <ChevronUp className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={index === (eventForm.watch("highlights") || []).length - 1}
                            onClick={() => {
                              const highlights = [...(eventForm.getValues("highlights") || [])];
                              if (index < highlights.length - 1) {
                                [highlights[index], highlights[index + 1]] = [highlights[index + 1], highlights[index]];
                                highlights.forEach((h, i) => h.order = i);
                                eventForm.setValue("highlights", highlights);
                              }
                            }}
                            data-testid={`button-move-highlight-down-${index}`}
                          >
                            <ChevronDown className="h-4 w-4" />
                          </Button>
                        </div>
                        
                        <div className="flex-shrink-0">
                          {highlight.imageUrl ? (
                            <div className="relative group">
                              <img 
                                src={highlight.imageUrl} 
                                alt="Highlight" 
                                className="w-20 h-20 object-cover rounded border"
                              />
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity w-full h-full"
                                onClick={() => {
                                  setEditingHighlightIndex(index);
                                  setHighlightImageDialogOpen(true);
                                }}
                                data-testid={`button-change-highlight-image-${index}`}
                              >
                                Change
                              </Button>
                            </div>
                          ) : (
                            <Button
                              type="button"
                              variant="outline"
                              className="w-20 h-20 flex flex-col items-center justify-center"
                              onClick={() => {
                                setEditingHighlightIndex(index);
                                setHighlightImageDialogOpen(true);
                              }}
                              data-testid={`button-add-highlight-image-${index}`}
                            >
                              <ImageIcon className="h-6 w-6 mb-1" />
                              <span className="text-xs">Add Image</span>
                            </Button>
                          )}
                        </div>
                        
                        <div className="flex-1">
                          <Textarea
                            placeholder="Enter highlight text..."
                            value={highlight.text}
                            onChange={(e) => {
                              const highlights = [...(eventForm.getValues("highlights") || [])];
                              highlights[index] = { ...highlights[index], text: e.target.value };
                              eventForm.setValue("highlights", highlights);
                            }}
                            rows={3}
                            data-testid={`input-highlight-text-${index}`}
                          />
                        </div>
                        
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const highlights = (eventForm.getValues("highlights") || []).filter((_, i) => i !== index);
                            highlights.forEach((h, i) => h.order = i);
                            eventForm.setValue("highlights", highlights);
                          }}
                          data-testid={`button-remove-highlight-${index}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Scenario Integration Section */}
              <div className="border rounded-lg p-4 space-y-4 bg-muted/30">
                <div className="flex items-center gap-2">
                  <Swords className="h-5 w-5" />
                  <h3 className="font-semibold">Scenario Integration</h3>
                </div>
                
                <FormField
                  control={eventForm.control}
                  name="scenarioId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Attached Scenario (Optional)</FormLabel>
                      <Select 
                        onValueChange={(val) => field.onChange(val === "none" ? null : parseInt(val))} 
                        value={field.value?.toString() || "none"}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-event-scenario">
                            <SelectValue placeholder="Select a scenario" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          {scenarios.map((scenario: Scenario) => (
                            <SelectItem key={scenario.id} value={scenario.id.toString()}>
                              {scenario.name} ({scenario.scenarioType})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Link a scenario to this event for automatic execution
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {eventForm.watch("scenarioId") && (
                  <>
                    <FormField
                      control={eventForm.control}
                      name="scenarioExecuteWithPublish"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between rounded-lg border p-3">
                          <div className="space-y-0.5">
                            <FormLabel>Execute with Publish</FormLabel>
                            <FormDescription>
                              Run the scenario when this event is published
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value ?? true}
                              onCheckedChange={field.onChange}
                              data-testid="switch-execute-with-publish"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={eventForm.control}
                      name="scenarioIsScored"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between rounded-lg border p-3">
                          <div className="space-y-0.5">
                            <FormLabel>Season Scored</FormLabel>
                            <FormDescription>
                              Points count toward active Season leaderboards
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value ?? true}
                              onCheckedChange={field.onChange}
                              data-testid="switch-scenario-is-scored"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={eventForm.control}
                      name="scenarioDurationMinutes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Active Battle Duration (minutes)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={0}
                              placeholder="0"
                              value={field.value ?? 0}
                              onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                              data-testid="input-scenario-duration"
                            />
                          </FormControl>
                          <FormDescription>
                            Time before results are revealed (0 = instant results)
                          </FormDescription>
                        </FormItem>
                      )}
                    />

                    {!eventForm.watch("scenarioExecuteWithPublish") && (
                      <FormItem>
                        <FormLabel>Schedule Execution</FormLabel>
                        <FormControl>
                          <Input
                            type="datetime-local"
                            value={
                              (() => {
                                const val = eventForm.watch("scenarioExecuteAt");
                                if (!val) return "";
                                const date = val instanceof Date ? val : new Date(val as string);
                                const year = date.getFullYear();
                                const month = String(date.getMonth() + 1).padStart(2, '0');
                                const day = String(date.getDate()).padStart(2, '0');
                                const hours = String(date.getHours()).padStart(2, '0');
                                const minutes = String(date.getMinutes()).padStart(2, '0');
                                return `${year}-${month}-${day}T${hours}:${minutes}`;
                              })()
                            }
                            onChange={(e) => {
                              eventForm.setValue("scenarioExecuteAt", e.target.value ? new Date(e.target.value) : null);
                            }}
                            data-testid="input-scenario-execute-at"
                          />
                        </FormControl>
                        <FormDescription>
                          Schedule when the scenario should be executed
                        </FormDescription>
                      </FormItem>
                    )}

                    {editingEvent?.scenarioExecutedAt && (
                      <div className="rounded-lg border border-green-500 bg-green-50 dark:bg-green-950 p-3">
                        <div className="flex items-center gap-2 text-green-700 dark:text-green-300">
                          <Check className="h-4 w-4" />
                          <span className="font-medium">Scenario Executed</span>
                        </div>
                        <p className="text-sm text-green-600 dark:text-green-400 mt-1">
                          Executed at: {new Date(editingEvent.scenarioExecutedAt).toLocaleString()}
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEventDialogOpen(false)} data-testid="button-cancel-event">
                  Cancel
                </Button>
                <Button type="submit" disabled={createEventMutation.isPending || updateEventMutation.isPending} data-testid="button-save-event">
                  {editingEvent ? "Update" : "Create"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={aiDialogOpen} onOpenChange={setAiDialogOpen}>
        <DialogContent data-testid="dialog-ai-generate">
          <DialogHeader>
            <DialogTitle>AI Event Generator</DialogTitle>
            <DialogDescription>
              Describe the event you want to create, and AI will generate the details
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Textarea
              placeholder="e.g., A great battle between elves and orcs in the ancient forest"
              value={aiPrompt}
              onChange={e => setAiPrompt(e.target.value)}
              rows={4}
              data-testid="input-ai-prompt"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setAiDialogOpen(false)} data-testid="button-cancel-ai">
                Cancel
              </Button>
              <Button onClick={handleGenerateEvent} disabled={generatingAI} data-testid="button-generate-ai">
                <Sparkles className="mr-2 h-4 w-4" />
                {generatingAI ? "Generating..." : "Generate"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={imageSelectDialogOpen} onOpenChange={setImageSelectDialogOpen}>
        <DialogContent className="sm:max-w-[700px]" data-testid="dialog-image-selector">
          <DialogHeader>
            <DialogTitle>Select Event Image</DialogTitle>
            <DialogDescription>
              Choose an image from the library for this event
            </DialogDescription>
          </DialogHeader>
          {images.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground">
                No images found. Upload images via the Image Manager.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3 max-h-[500px] overflow-y-auto p-1">
              {images.map((image: any) => (
                <div
                  key={image.id}
                  className="cursor-pointer rounded-lg border bg-card hover:ring-2 hover:ring-primary transition-all flex flex-col"
                  onClick={() => handleSelectImage(image.imageData)}
                  data-testid={`card-select-image-${image.id}`}
                >
                  <div className="relative aspect-square bg-muted overflow-hidden rounded-t-lg">
                    {imagePreview === image.imageData && (
                      <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full p-1 z-10">
                        <Check className="h-4 w-4" />
                      </div>
                    )}
                    <img
                      src={image.imageData}
                      alt={image.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-2">
                    <h4 className="text-sm font-medium truncate">{image.name}</h4>
                    <Badge variant="secondary" className="text-xs mt-1">
                      {image.category}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Scenario Results Dialog */}
      <Dialog open={scenarioResultsDialogOpen} onOpenChange={setScenarioResultsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" data-testid="dialog-scenario-results">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Swords className="h-5 w-5" />
              Scenario Results
            </DialogTitle>
            <DialogDescription>
              Results from the executed scenario for "{selectedEventForResults?.title}"
            </DialogDescription>
          </DialogHeader>
          {selectedEventForResults?.scenarioResults ? (
            <div className="space-y-4">
              {selectedEventForResults.scenarioExecutedAt && (
                <div className="text-sm text-muted-foreground">
                  Executed: {new Date(selectedEventForResults.scenarioExecutedAt).toLocaleString()}
                </div>
              )}
              
              {/* Leaderboard */}
              {(selectedEventForResults.scenarioResults as any)?.leaderboard && (
                <div className="space-y-2">
                  <h4 className="font-semibold">Leaderboard</h4>
                  <div className="grid gap-2">
                    {((selectedEventForResults.scenarioResults as any).leaderboard || []).map((entry: any, index: number) => (
                      <div 
                        key={index}
                        className={`flex items-center justify-between p-3 rounded-lg border ${
                          index === 0 ? 'bg-yellow-400 text-white' :
                          index === 1 ? 'bg-slate-400 text-white' :
                          index === 2 ? 'bg-orange-400 text-white' :
                          'bg-muted'
                        }`}
                        data-testid={`result-leaderboard-entry-${index}`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl font-bold drop-shadow-sm">#{index + 1}</span>
                          <span className="text-lg font-medium drop-shadow-sm">{entry.characterName || entry.character?.name || `Character ${entry.characterId}`}</span>
                        </div>
                        <span className="text-3xl font-bold drop-shadow-sm">{entry.points} pts</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Battle Results */}
              {(selectedEventForResults.scenarioResults as any)?.battles && (
                <div className="space-y-2">
                  <h4 className="font-semibold">Battle Results</h4>
                  <div className="grid gap-2">
                    {((selectedEventForResults.scenarioResults as any).battles || []).map((battle: any, index: number) => (
                      <div 
                        key={index}
                        className="p-3 rounded-lg border bg-muted"
                        data-testid={`result-battle-${index}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium">{battle.fighter1Name} vs {battle.fighter2Name}</span>
                          <Badge variant="default">
                            Winner: {battle.winnerName}
                          </Badge>
                        </div>
                        <div className="text-sm text-muted-foreground mt-1">
                          {battle.rounds} rounds
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Raw Results */}
              <details className="mt-4">
                <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">
                  View Raw Results
                </summary>
                <pre className="mt-2 p-3 rounded-lg bg-muted text-xs overflow-auto max-h-48">
                  {JSON.stringify(selectedEventForResults.scenarioResults, null, 2)}
                </pre>
              </details>
            </div>
          ) : (
            <p className="text-muted-foreground">No results available yet.</p>
          )}
        </DialogContent>
      </Dialog>

      {/* Highlight Image Selector Dialog */}
      <Dialog open={highlightImageDialogOpen} onOpenChange={setHighlightImageDialogOpen}>
        <DialogContent className="sm:max-w-[700px]" data-testid="dialog-highlight-image-selector">
          <DialogHeader>
            <DialogTitle>Select Highlight Image</DialogTitle>
            <DialogDescription>
              Choose an image from the library for this highlight
            </DialogDescription>
          </DialogHeader>
          {images.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground">
                No images found. Upload images via the Image Manager.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3 max-h-[500px] overflow-y-auto p-1">
              <div
                className="cursor-pointer rounded-lg border bg-card hover:ring-2 hover:ring-primary transition-all flex flex-col items-center justify-center aspect-square"
                onClick={() => {
                  if (editingHighlightIndex !== null) {
                    const highlights = [...(eventForm.getValues("highlights") || [])];
                    highlights[editingHighlightIndex] = {
                      ...highlights[editingHighlightIndex],
                      imageId: null,
                      imageUrl: null,
                    };
                    eventForm.setValue("highlights", highlights);
                    setHighlightImageDialogOpen(false);
                    setEditingHighlightIndex(null);
                  }
                }}
                data-testid="card-remove-highlight-image"
              >
                <Trash2 className="h-8 w-8 text-muted-foreground mb-2" />
                <span className="text-sm text-muted-foreground">No Image</span>
              </div>
              {images.map((image: any) => {
                const isSelected = editingHighlightIndex !== null && 
                  (eventForm.getValues("highlights") || [])[editingHighlightIndex]?.imageUrl === image.imageData;
                return (
                  <div
                    key={image.id}
                    className="cursor-pointer rounded-lg border bg-card hover:ring-2 hover:ring-primary transition-all flex flex-col"
                    onClick={() => {
                      if (editingHighlightIndex !== null) {
                        const highlights = [...(eventForm.getValues("highlights") || [])];
                        highlights[editingHighlightIndex] = {
                          ...highlights[editingHighlightIndex],
                          imageId: image.id,
                          imageUrl: image.imageData,
                        };
                        eventForm.setValue("highlights", highlights);
                        setHighlightImageDialogOpen(false);
                        setEditingHighlightIndex(null);
                      }
                    }}
                    data-testid={`card-select-highlight-image-${image.id}`}
                  >
                    <div className="relative aspect-square bg-muted overflow-hidden rounded-t-lg">
                      {isSelected && (
                        <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full p-1 z-10">
                          <Check className="h-4 w-4" />
                        </div>
                      )}
                      <img
                        src={image.imageData}
                        alt={image.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-2">
                      <h4 className="text-sm font-medium truncate">{image.name}</h4>
                      <Badge variant="secondary" className="text-xs mt-1">
                        {image.category}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
