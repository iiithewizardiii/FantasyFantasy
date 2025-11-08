import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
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
import { PlusCircle, Trash2, Pencil, Sparkles, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { insertEventCategorySchema, insertEventSchema, type InsertEventCategory, type InsertEvent, type EventCategory, type Event } from "@shared/schema";

export default function WorldEventsPage() {
  const { toast } = useToast();
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<EventCategory | null>(null);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [aiPrompt, setAiPrompt] = useState("");
  const [generatingAI, setGeneratingAI] = useState(false);

  const { data: categories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ["/api/event-categories"],
  });

  const { data: events = [], isLoading: eventsLoading } = useQuery({
    queryKey: ["/api/world-events"],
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
      categoryId: 1,
      description: "",
      longDescription: "",
      effects: {
        characters: [],
        realms: [],
        races: [],
        factions: [],
      },
      participants: [],
      locations: [],
      status: "draft",
      aiGenerated: false,
      aiPrompt: null,
      generatedAt: null,
    },
  });

  const createCategoryMutation = useMutation({
    mutationFn: async (data: InsertEventCategory) => {
      return await apiRequest("/api/event-categories", "POST", data);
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
      return await apiRequest(`/api/event-categories/${id}`, "PATCH", data);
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
      return await apiRequest(`/api/event-categories/${id}`, "DELETE");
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
      return await apiRequest("/api/world-events", "POST", data);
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
      return await apiRequest(`/api/world-events/${id}`, "PATCH", data);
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
      return await apiRequest(`/api/world-events/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/world-events"] });
      toast({ title: "Event deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete event", variant: "destructive" });
    },
  });

  const handleGenerateEvent = async () => {
    if (!aiPrompt.trim()) {
      toast({ title: "Please enter a prompt", variant: "destructive" });
      return;
    }

    setGeneratingAI(true);
    try {
      const response = await apiRequest("/api/world-events/generate", "POST", { prompt: aiPrompt });
      
      eventForm.reset({
        ...response,
        aiGenerated: true,
        aiPrompt: aiPrompt,
        generatedAt: new Date().toISOString(),
        effects: response.effects || {
          characters: [],
          realms: [],
          races: [],
          factions: [],
        },
        participants: [],
        locations: [],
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

  const openEventDialog = (event?: Event) => {
    if (event) {
      setEditingEvent(event);
      eventForm.reset(event);
    } else {
      setEditingEvent(null);
      eventForm.reset({
        title: "",
        year: new Date().getFullYear(),
        month: 1,
        day: 1,
        categoryId: categories[0]?.id || 1,
        description: "",
        longDescription: "",
        effects: {
          characters: [],
          realms: [],
          races: [],
          factions: [],
        },
        participants: [],
        locations: [],
        status: "draft",
        aiGenerated: false,
        aiPrompt: null,
        generatedAt: null,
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
                    <TableHead>Title</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Status</TableHead>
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
                            {event.year}/{event.month}/{event.day}
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">{event.title}</TableCell>
                        <TableCell>
                          {category && (
                            <Badge style={{ backgroundColor: category.color }}>
                              {category.name}
                            </Badge>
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
                          <div className="flex gap-1">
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
              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={eventForm.control}
                  name="year"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Year</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value))} data-testid="input-event-year" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={eventForm.control}
                  name="month"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Month</FormLabel>
                      <FormControl>
                        <Input type="number" min="1" max="12" {...field} onChange={e => field.onChange(parseInt(e.target.value))} data-testid="input-event-month" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={eventForm.control}
                  name="day"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Day</FormLabel>
                      <FormControl>
                        <Input type="number" min="1" max="31" {...field} onChange={e => field.onChange(parseInt(e.target.value))} data-testid="input-event-day" />
                      </FormControl>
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
                      <Textarea {...field} placeholder="Brief description" rows={3} data-testid="input-event-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={eventForm.control}
                name="longDescription"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Long Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea {...field} value={field.value || ""} placeholder="Extended details" rows={5} data-testid="input-event-long-description" />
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
    </div>
  );
}
