import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { PlusCircle, Trash2, Pencil, Play, Settings, History, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { CharacterEvent, CharacterEventSettings, CharacterEventLog, Trait } from "@shared/schema";

const CHARACTER_STATS = [
  { value: 'strength', label: 'Strength' },
  { value: 'intelligence', label: 'Intelligence' },
  { value: 'awareness', label: 'Awareness' },
  { value: 'speed', label: 'Speed' },
  { value: 'charisma', label: 'Charisma' },
  { value: 'accuracy', label: 'Accuracy' },
  { value: 'xFactor', label: 'X-Factor' },
  { value: 'constitution', label: 'Constitution' },
];

const eventFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  checkType: z.enum(["stat", "trait"]),
  checkTarget: z.string().optional(),
  checkThreshold: z.coerce.number().optional(),
  rollMin: z.coerce.number().int().min(0).default(1),
  rollMax: z.coerce.number().int().min(0).default(20),
  successPoints: z.coerce.number().default(1),
  failurePoints: z.coerce.number().default(0),
  successMessage: z.string().optional(),
  failureMessage: z.string().optional(),
  isActive: z.boolean().default(true),
});

type EventFormValues = z.infer<typeof eventFormSchema>;

export function AdminCharacterEvents() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CharacterEvent | null>(null);
  const [runResultsOpen, setRunResultsOpen] = useState(false);
  const [runResults, setRunResults] = useState<any>(null);

  const { data: events = [], isLoading } = useQuery<CharacterEvent[]>({
    queryKey: ["/api/character-events"],
  });

  const { data: settings } = useQuery<CharacterEventSettings>({
    queryKey: ["/api/character-events/settings/config"],
  });

  const { data: logs = [] } = useQuery<CharacterEventLog[]>({
    queryKey: ["/api/character-events/logs"],
  });

  const { data: traits = [] } = useQuery<Trait[]>({
    queryKey: ["/api/character-events/traits"],
  });

  const form = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      name: "",
      description: "",
      checkType: "stat",
      checkTarget: "",
      checkThreshold: 10,
      rollMin: 1,
      rollMax: 20,
      successPoints: 1,
      failurePoints: 0,
      successMessage: "",
      failureMessage: "",
      isActive: true,
    },
  });

  const checkType = form.watch("checkType");

  const createMutation = useMutation({
    mutationFn: async (data: EventFormValues) => {
      return await apiRequest("POST", "/api/character-events", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/character-events"] });
      setDialogOpen(false);
      form.reset();
      toast({ title: "Event created successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error creating event", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<EventFormValues> }) => {
      return await apiRequest("PATCH", `/api/character-events/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/character-events"] });
      setDialogOpen(false);
      setEditingEvent(null);
      form.reset();
      toast({ title: "Event updated successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error updating event", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/character-events/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/character-events"] });
      toast({ title: "Event deleted successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error deleting event", description: error.message, variant: "destructive" });
    },
  });

  const settingsMutation = useMutation({
    mutationFn: async (data: Partial<CharacterEventSettings>) => {
      return await apiRequest("PATCH", "/api/character-events/settings/config", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/character-events/settings/config"] });
      toast({ title: "Settings updated successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error updating settings", description: error.message, variant: "destructive" });
    },
  });

  const runEventsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/character-events/run", {});
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/character-events/logs"] });
      setRunResults(data);
      setRunResultsOpen(true);
      toast({ title: `Processed ${data.processed} character events` });
    },
    onError: (error: any) => {
      toast({ title: "Error running events", description: error.message, variant: "destructive" });
    },
  });

  function onSubmit(data: EventFormValues) {
    if (editingEvent) {
      updateMutation.mutate({ id: editingEvent.id, data });
    } else {
      createMutation.mutate(data);
    }
  }

  function openEditDialog(event: CharacterEvent) {
    setEditingEvent(event);
    form.reset({
      name: event.name,
      description: event.description || "",
      checkType: event.checkType as "stat" | "trait",
      checkTarget: event.checkTarget || "",
      checkThreshold: event.checkThreshold || 10,
      rollMin: event.rollMin ?? 1,
      rollMax: event.rollMax ?? 20,
      successPoints: event.successPoints || 1,
      failurePoints: event.failurePoints || 0,
      successMessage: event.successMessage || "",
      failureMessage: event.failureMessage || "",
      isActive: event.isActive ?? true,
    });
    setDialogOpen(true);
  }

  function openCreateDialog() {
    setEditingEvent(null);
    form.reset({
      name: "",
      description: "",
      checkType: "stat",
      checkTarget: "",
      checkThreshold: 10,
      rollMin: 1,
      rollMax: 20,
      successPoints: 1,
      failurePoints: 0,
      successMessage: "",
      failureMessage: "",
      isActive: true,
    });
    setDialogOpen(true);
  }

  function getTraitName(traitId: string | null): string {
    if (!traitId) return "Unknown";
    const trait = traits.find(t => t.id.toString() === traitId);
    return trait?.name || `Trait #${traitId}`;
  }

  if (isLoading) {
    return <div className="flex items-center justify-center h-full">Loading...</div>;
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Character Events (Moments)</h1>
          <p className="text-muted-foreground">
            Configure random events that characters can experience, checking stats or traits for success/failure.
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => runEventsMutation.mutate()} disabled={runEventsMutation.isPending} variant="outline">
            <Play className="h-4 w-4 mr-2" />
            {runEventsMutation.isPending ? "Running..." : "Run Now"}
          </Button>
          <Button onClick={openCreateDialog}>
            <PlusCircle className="h-4 w-4 mr-2" />
            Create Event
          </Button>
        </div>
      </div>

      <Tabs defaultValue="events">
        <TabsList>
          <TabsTrigger value="events">
            <Zap className="h-4 w-4 mr-2" />
            Events
          </TabsTrigger>
          <TabsTrigger value="settings">
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </TabsTrigger>
          <TabsTrigger value="logs">
            <History className="h-4 w-4 mr-2" />
            Logs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="events" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Event Definitions</CardTitle>
              <CardDescription>
                Events are randomly assigned to characters at configurable intervals.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Check Type</TableHead>
                    <TableHead>Check Target</TableHead>
                    <TableHead>Threshold</TableHead>
                    <TableHead>Success/Failure</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {events.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-muted-foreground">
                        No events defined yet. Create your first event!
                      </TableCell>
                    </TableRow>
                  ) : (
                    events.map((event) => (
                      <TableRow key={event.id}>
                        <TableCell className="font-medium">{event.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{event.checkType}</Badge>
                        </TableCell>
                        <TableCell>
                          {event.checkType === 'stat' 
                            ? CHARACTER_STATS.find(s => s.value === event.checkTarget)?.label || event.checkTarget
                            : getTraitName(event.checkTarget)}
                        </TableCell>
                        <TableCell>
                          {event.checkType === 'stat' ? `≥ ${event.checkThreshold}` : 'Has Trait'}
                        </TableCell>
                        <TableCell>
                          <span className="text-green-600">+{event.successPoints || 0}</span>
                          {" / "}
                          <span className="text-red-600">{event.failurePoints || 0}</span>
                        </TableCell>
                        <TableCell>
                          <Badge variant={event.isActive ? "default" : "secondary"}>
                            {event.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button size="icon" variant="ghost" onClick={() => openEditDialog(event)}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => deleteMutation.mutate(event.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Event System Settings</CardTitle>
              <CardDescription>
                Configure how often events are checked and whether the system is active.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Enable Event System</h4>
                  <p className="text-sm text-muted-foreground">
                    When enabled, events will be randomly assigned to characters at the specified interval.
                  </p>
                </div>
                <Switch
                  checked={settings?.isEnabled ?? false}
                  onCheckedChange={(checked) => settingsMutation.mutate({ isEnabled: checked })}
                />
              </div>

              <div className="space-y-2">
                <label className="font-medium">Check Frequency (minutes)</label>
                <p className="text-sm text-muted-foreground">
                  How often the system checks and assigns new events to characters.
                </p>
                <div className="flex gap-2 items-center">
                  <Input
                    type="number"
                    className="w-32"
                    value={settings?.frequencyMinutes ?? 60}
                    onChange={(e) => {
                      const value = parseInt(e.target.value);
                      if (value > 0) {
                        settingsMutation.mutate({ frequencyMinutes: value });
                      }
                    }}
                  />
                  <span className="text-muted-foreground">minutes</span>
                </div>
              </div>

              {settings?.lastRunAt && (
                <div className="text-sm text-muted-foreground">
                  Last run: {new Date(settings.lastRunAt).toLocaleString()}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Event Execution Logs</CardTitle>
              <CardDescription>
                Recent event results for all characters.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Character</TableHead>
                    <TableHead>Event</TableHead>
                    <TableHead>Result</TableHead>
                    <TableHead>Points</TableHead>
                    <TableHead>Message</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">
                        No event logs yet. Run the event check to see results.
                      </TableCell>
                    </TableRow>
                  ) : (
                    logs.slice(0, 50).map((log) => {
                      const event = events.find(e => e.id === log.eventId);
                      const details = log.checkDetails as {
                        checkType?: string;
                        checkTarget?: string;
                        checkThreshold?: number;
                        actualValue?: number | boolean;
                        rollMin?: number;
                        rollMax?: number;
                        rollResult?: number;
                        totalValue?: number;
                        traitPresent?: boolean;
                      } | null;
                      const hasRollInfo = details?.rollResult !== undefined && details?.checkType === 'stat';
                      const tooltipText = hasRollInfo 
                        ? `Roll: ${details.rollResult} (${details.rollMin ?? 1}-${details.rollMax ?? 20})\nStat (${details.checkTarget}): ${details.actualValue}\nTotal: ${details.totalValue} vs Threshold: ${details.checkThreshold}\n${(details.totalValue ?? 0) >= (details.checkThreshold ?? 0) ? '✓ Success' : '✗ Failure'}`
                        : details?.checkType === 'trait'
                          ? `Trait check: ${details.traitPresent ? 'Present' : 'Absent'}`
                          : 'No details available';
                      return (
                        <TableRow key={log.id}>
                          <TableCell className="text-sm">
                            {new Date(log.createdAt!).toLocaleString()}
                          </TableCell>
                          <TableCell>#{log.characterId}</TableCell>
                          <TableCell>{event?.name || `Event #${log.eventId}`}</TableCell>
                          <TableCell>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Badge variant={log.success ? "default" : "destructive"} className="cursor-help">
                                    {log.success ? "Success" : "Failure"}
                                  </Badge>
                                </TooltipTrigger>
                                <TooltipContent className="whitespace-pre-line max-w-xs">
                                  {tooltipText}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </TableCell>
                          <TableCell>
                            <span className={log.pointsChange > 0 ? "text-green-600" : log.pointsChange < 0 ? "text-red-600" : ""}>
                              {log.pointsChange > 0 ? `+${log.pointsChange}` : log.pointsChange}
                            </span>
                          </TableCell>
                          <TableCell className="max-w-xs truncate">{log.message}</TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingEvent ? "Edit Event" : "Create Event"}</DialogTitle>
            <DialogDescription>
              Configure an event that checks character stats or traits for success/failure.
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Event Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Brawl, Discovery, Solo Quest" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Describe this event..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="checkType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Check Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select check type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="stat">Stat Check</SelectItem>
                          <SelectItem value="trait">Trait Presence</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        {checkType === 'stat' 
                          ? "Compare a stat value to a threshold" 
                          : "Check if character has a specific trait"}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {checkType === 'stat' ? (
                  <FormField
                    control={form.control}
                    name="checkTarget"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Stat to Check</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select stat" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {CHARACTER_STATS.map((stat) => (
                              <SelectItem key={stat.value} value={stat.value}>
                                {stat.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ) : (
                  <FormField
                    control={form.control}
                    name="checkTarget"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Trait to Check</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select trait" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {traits.map((trait) => (
                              <SelectItem key={trait.id} value={trait.id.toString()}>
                                {trait.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>

              {checkType === 'stat' && (
                <>
                  <FormField
                    control={form.control}
                    name="checkThreshold"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Threshold</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} />
                        </FormControl>
                        <FormDescription>
                          The target number to meet or exceed for success
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="rollMin"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Roll Min</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} />
                          </FormControl>
                          <FormDescription>
                            Minimum dice roll value
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="rollMax"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Roll Max</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} />
                          </FormControl>
                          <FormDescription>
                            Maximum dice roll value
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground bg-muted/50 p-2 rounded">
                    Success formula: Random({form.watch("rollMin") ?? 1} to {form.watch("rollMax") ?? 20}) + Character Stat ≥ Threshold ({form.watch("checkThreshold") ?? 10})
                  </p>
                </>
              )}

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="successPoints"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Success Points</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormDescription>Points gained on success</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="failurePoints"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Failure Points</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormDescription>Points change on failure (can be negative)</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="successMessage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Success Message</FormLabel>
                      <FormControl>
                        <Input placeholder="won the brawl!" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="failureMessage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Failure Message</FormLabel>
                      <FormControl>
                        <Input placeholder="lost the brawl." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-4">
                    <div>
                      <FormLabel>Active</FormLabel>
                      <FormDescription>
                        Only active events can be randomly assigned to characters.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingEvent ? "Update" : "Create"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={runResultsOpen} onOpenChange={setRunResultsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Event Run Results</DialogTitle>
            <DialogDescription>
              {runResults?.processed || 0} events were processed.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-80 overflow-auto space-y-2">
            {runResults?.results?.map((result: any, index: number) => (
              <div key={index} className="flex items-center gap-2 text-sm border-b pb-2">
                <Badge variant={result.success ? "default" : "destructive"}>
                  {result.success ? "Success" : "Failure"}
                </Badge>
                <span className="flex-1 truncate">{result.message}</span>
                <span className={result.pointsChange > 0 ? "text-green-600" : result.pointsChange < 0 ? "text-red-600" : ""}>
                  {result.pointsChange > 0 ? `+${result.pointsChange}` : result.pointsChange}
                </span>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default AdminCharacterEvents;
