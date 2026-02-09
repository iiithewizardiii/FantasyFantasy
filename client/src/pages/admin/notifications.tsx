import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Bell, Plus, Pencil, Trash2, Users, Globe, ChevronLeft, ChevronRight, Search, Loader2 } from "lucide-react";
import type { Notification } from "@shared/schema";

const ITEMS_PER_PAGE = 20;

interface SimpleUser {
  id: number;
  username: string;
}

export default function AdminNotifications() {
  const { toast } = useToast();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingNotification, setEditingNotification] = useState<Notification | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const [formType, setFormType] = useState<'system' | 'player'>('system');
  const [formHeadline, setFormHeadline] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [formCriteria, setFormCriteria] = useState('');

  const [selectedPlayerIds, setSelectedPlayerIds] = useState<number[]>([]);
  const [playerSearch, setPlayerSearch] = useState('');

  const { data: notifications = [], isLoading } = useQuery<Notification[]>({
    queryKey: ["/api/admin/notifications"],
  });

  const { data: allUsers = [] } = useQuery<SimpleUser[]>({
    queryKey: ["/api/admin/users-list"],
    enabled: formType === 'player',
  });

  const createMutation = useMutation({
    mutationFn: async (data: { type: string; headline: string; message: string; active: boolean; criteria: string | null; targetUserIds?: number[] }) => {
      return await apiRequest("POST", "/api/admin/notifications", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/notifications"] });
      setIsCreateDialogOpen(false);
      resetForm();
      toast({ title: "Success", description: "Notification created successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      return await apiRequest("PUT", `/api/admin/notifications/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/notifications"] });
      setEditingNotification(null);
      resetForm();
      toast({ title: "Success", description: "Notification updated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/admin/notifications/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/notifications"] });
      setDeleteConfirmId(null);
      toast({ title: "Success", description: "Notification deleted" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormType('system');
    setFormHeadline('');
    setFormMessage('');
    setFormActive(true);
    setFormCriteria('');
    setSelectedPlayerIds([]);
    setPlayerSearch('');
  };

  const openEditDialog = (notification: Notification) => {
    setEditingNotification(notification);
    setFormType(notification.type as 'system' | 'player');
    setFormHeadline(notification.headline);
    setFormMessage(notification.message || '');
    setFormActive(notification.active);
    setFormCriteria(notification.criteria || '');
    setSelectedPlayerIds([]);
  };

  const handleSubmit = () => {
    if (formType === 'player' && formCriteria === 'manual' && selectedPlayerIds.length === 0) {
      toast({ title: "Error", description: "Please select at least one player for manual targeting.", variant: "destructive" });
      return;
    }

    const data: any = {
      type: formType,
      headline: formHeadline,
      message: formMessage,
      active: formActive,
      criteria: formType === 'player' ? formCriteria : null,
    };

    if (formType === 'player' && formCriteria === 'manual') {
      data.targetUserIds = selectedPlayerIds;
    }

    if (editingNotification) {
      updateMutation.mutate({ id: editingNotification.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const totalPages = Math.ceil(notifications.length / ITEMS_PER_PAGE);
  const paginatedNotifications = notifications.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const filteredUsers = allUsers.filter(u =>
    u.username.toLowerCase().includes(playerSearch.toLowerCase())
  );

  const allSelected = filteredUsers.length > 0 && filteredUsers.every(u => selectedPlayerIds.includes(u.id));

  const toggleAllPlayers = () => {
    if (allSelected) {
      setSelectedPlayerIds(prev => prev.filter(id => !filteredUsers.some(u => u.id === id)));
    } else {
      const newIds = new Set([...selectedPlayerIds, ...filteredUsers.map(u => u.id)]);
      setSelectedPlayerIds(Array.from(newIds));
    }
  };

  const togglePlayer = (userId: number) => {
    setSelectedPlayerIds(prev =>
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/4" />
          <div className="h-64 bg-muted rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Bell className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Notifications</h1>
            <p className="text-muted-foreground">Create and manage player notifications</p>
          </div>
        </div>
        <Button onClick={() => { resetForm(); setIsCreateDialogOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />
          Create Notification
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Notification Log</CardTitle>
          <CardDescription>All notifications ever created ({notifications.length} total)</CardDescription>
        </CardHeader>
        <CardContent>
          {notifications.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              No notifications created yet. Click "Create Notification" to get started.
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20">Type</TableHead>
                    <TableHead>Headline</TableHead>
                    <TableHead className="w-24">Status</TableHead>
                    <TableHead className="w-40">Created</TableHead>
                    <TableHead className="w-28 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedNotifications.map((notification) => (
                    <TableRow key={notification.id}>
                      <TableCell>
                        {notification.type === 'system' ? (
                          <Badge variant="secondary" className="gap-1">
                            <Globe className="h-3 w-3" />
                            System
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="gap-1">
                            <Users className="h-3 w-3" />
                            Player
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">{notification.headline}</TableCell>
                      <TableCell>
                        <Badge variant={notification.active ? "default" : "secondary"}>
                          {notification.active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {formatDate(notification.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openEditDialog(notification)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleteConfirmId(notification.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    Page {currentPage} of {totalPages}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={isCreateDialogOpen || !!editingNotification} onOpenChange={(open) => {
        if (!open) {
          setIsCreateDialogOpen(false);
          setEditingNotification(null);
          resetForm();
        }
      }}>
        <DialogContent className="sm:max-w-[550px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingNotification ? "Edit Notification" : "Create Notification"}
            </DialogTitle>
            <DialogDescription>
              {editingNotification 
                ? "Update the notification details below."
                : "Create a new notification to send to players."
              }
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="type">Type</Label>
              <Select value={formType} onValueChange={(value: 'system' | 'player') => setFormType(value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="system">
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4" />
                      System (All Players)
                    </div>
                  </SelectItem>
                  <SelectItem value="player">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Player (Specific Players)
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {formType === 'system' 
                  ? "This notification will be sent to all players."
                  : "This notification will be sent to players matching specific criteria."
                }
              </p>
            </div>

            {formType === 'player' && (
              <div className="space-y-2">
                <Label htmlFor="criteria">Criteria</Label>
                <Select value={formCriteria} onValueChange={(val) => { setFormCriteria(val); if (val !== 'manual') setSelectedPlayerIds([]); }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select criteria" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Players</SelectItem>
                    <SelectItem value="did_battle">Did Battle</SelectItem>
                    <SelectItem value="manual">Manual</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {formCriteria === 'manual'
                    ? "Manually choose which players receive this notification."
                    : formCriteria === 'did_battle'
                    ? "Players who participated in a battle (coming soon)."
                    : "Target players based on criteria."}
                </p>
              </div>
            )}

            {formType === 'player' && formCriteria === 'manual' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Target Players</Label>
                  {selectedPlayerIds.length > 0 && (
                    <Badge variant="secondary">{selectedPlayerIds.length} selected</Badge>
                  )}
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by username..."
                    value={playerSearch}
                    onChange={(e) => setPlayerSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <div className="flex items-center gap-2 px-1">
                  <Checkbox
                    id="select-all"
                    checked={allSelected}
                    onCheckedChange={toggleAllPlayers}
                  />
                  <Label htmlFor="select-all" className="text-sm font-medium cursor-pointer">
                    Select All ({filteredUsers.length})
                  </Label>
                </div>
                <ScrollArea className="h-[180px] border rounded-md">
                  <div className="p-2 space-y-1">
                    {filteredUsers.length === 0 ? (
                      <div className="text-center py-6 text-muted-foreground text-sm">
                        {playerSearch ? "No players match your search." : "No players found."}
                      </div>
                    ) : (
                      filteredUsers.map(user => (
                        <div
                          key={user.id}
                          className="flex items-center gap-3 px-2 py-1.5 rounded-md hover:bg-muted/50 cursor-pointer"
                          onClick={() => togglePlayer(user.id)}
                        >
                          <Checkbox
                            checked={selectedPlayerIds.includes(user.id)}
                            onCheckedChange={() => togglePlayer(user.id)}
                          />
                          <span className="text-sm">{user.username}</span>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="headline">Headline *</Label>
              <Input
                id="headline"
                value={formHeadline}
                onChange={(e) => setFormHeadline(e.target.value)}
                placeholder="Enter notification headline..."
              />
              <p className="text-xs text-muted-foreground">
                This is the title players will see in their notification feed.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                value={formMessage}
                onChange={(e) => setFormMessage(e.target.value)}
                placeholder="Enter additional details..."
                rows={4}
              />
              <p className="text-xs text-muted-foreground">
                Additional information shown when players click on the notification.
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="active">Active</Label>
                <p className="text-xs text-muted-foreground">
                  Only active notifications are distributed to players.
                </p>
              </div>
              <Switch
                id="active"
                checked={formActive}
                onCheckedChange={setFormActive}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setIsCreateDialogOpen(false);
              setEditingNotification(null);
              resetForm();
            }}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={!formHeadline.trim() || createMutation.isPending || updateMutation.isPending || (formType === 'player' && !formCriteria)}
            >
              {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editingNotification ? "Save Changes" : "Create Notification"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={deleteConfirmId !== null} onOpenChange={(open) => !open && setDeleteConfirmId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Notification</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this notification? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirmId(null)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={() => deleteConfirmId && deleteMutation.mutate(deleteConfirmId)}
              disabled={deleteMutation.isPending}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
