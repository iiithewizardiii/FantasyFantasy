import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Package, RefreshCw, Trash2, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { getGearColorClass } from "@shared/gearUtils";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";

type SortField = 'gearName' | 'affixCount' | 'section' | 'currentCount' | 'totalAdded' | 'lastAddedAt';
type SortDirection = 'asc' | 'desc' | null;

interface AllGearItem {
  gearKey: string;
  gearName: string;
  section: 'weapon' | 'armor' | 'item';
  affixCount: number;
  currentCount: number;
  totalAdded: number;
  lastAddedAt: Date;
  gearPayload?: any;
}

export function AdminAllGear() {
  const [selectedSection, setSelectedSection] = useState<'all' | 'weapon' | 'armor' | 'item'>('all');
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);
  const { toast } = useToast();

  const { data: allGear = [], isLoading, isFetching } = useQuery<AllGearItem[]>({
    queryKey: ["/api/admin/all-gear", selectedSection],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedSection !== 'all') {
        params.append('section', selectedSection);
      }
      const response = await fetch(`/api/admin/all-gear?${params.toString()}`, {
        credentials: 'include',
      });
      if (!response.ok) {
        throw new Error('Failed to fetch gear analytics');
      }
      return response.json();
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    staleTime: 0,
  });

  const deleteMutation = useMutation({
    mutationFn: async (gearKey: string) => {
      const response = await apiRequest("DELETE", `/api/admin/all-gear/${encodeURIComponent(gearKey)}`);
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/all-gear"] });
      toast({
        title: "Gear deleted",
        description: `Removed ${data.inventoryDeletedCount} instance(s) from all players.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete gear",
        variant: "destructive",
      });
    },
  });

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/admin/all-gear"] });
  };

  const getSectionBadgeVariant = (section: string) => {
    switch (section) {
      case 'weapon':
        return 'default';
      case 'armor':
        return 'secondary';
      case 'item':
        return 'outline';
      default:
        return 'default';
    }
  };

  const formatRelativeTime = (date: Date | string) => {
    try {
      const dateObj = typeof date === 'string' ? new Date(date) : date;
      return formatDistanceToNow(dateObj, { addSuffix: true });
    } catch {
      return 'Unknown';
    }
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      // Cycle through: asc -> desc -> null (unsorted)
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else if (sortDirection === 'desc') {
        setSortDirection(null);
        setSortField(null);
      }
    } else {
      // First click on a new column: sort ascending
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedGear = useMemo(() => {
    if (!sortDirection || !sortField) return allGear;

    return [...allGear].sort((a, b) => {
      let aValue: any = a[sortField];
      let bValue: any = b[sortField];

      // Handle date comparison
      if (sortField === 'lastAddedAt') {
        aValue = new Date(aValue).getTime();
        bValue = new Date(bValue).getTime();
      }

      // Handle string comparison (case-insensitive)
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [allGear, sortField, sortDirection]);

  const SortableHeader = ({ field, children, className = "" }: { field: SortField; children: React.ReactNode; className?: string }) => {
    const isActive = sortField === field;
    const icon = isActive && sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> :
                 isActive && sortDirection === 'desc' ? <ArrowDown className="h-3 w-3" /> :
                 <ArrowUpDown className="h-3 w-3 opacity-50" />;

    return (
      <TableHead className={className}>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleSort(field)}
          className={`-ml-3 h-8 hover:bg-transparent ${isActive ? 'font-bold' : ''}`}
          data-testid={`sort-header-${field}`}
        >
          {children}
          {icon}
        </Button>
      </TableHead>
    );
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <h1 className="text-3xl font-medieval text-primary mb-6">All Gear Analytics</h1>
        <p className="text-muted-foreground">Loading gear data...</p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-3xl font-medieval text-primary mb-2" data-testid="text-page-title">
            All Gear Analytics
          </h1>
          <p className="text-muted-foreground">
            Track all gear ever added to player inventories
          </p>
        </div>
        <Button 
          onClick={handleRefresh}
          disabled={isFetching}
          variant="outline"
          size="sm"
          data-testid="button-refresh-analytics"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} />
          {isFetching ? 'Refreshing...' : 'Refresh Data'}
        </Button>
      </div>

      <Tabs value={selectedSection} onValueChange={(value) => setSelectedSection(value as any)} className="w-full">
        <TabsList className="mb-4" data-testid="tabs-section-filter">
          <TabsTrigger value="all" data-testid="tab-all">All</TabsTrigger>
          <TabsTrigger value="weapon" data-testid="tab-weapons">Weapons</TabsTrigger>
          <TabsTrigger value="armor" data-testid="tab-armor">Armor</TabsTrigger>
          <TabsTrigger value="item" data-testid="tab-items">Items</TabsTrigger>
        </TabsList>

        <TabsContent value={selectedSection} className="mt-0">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                {selectedSection === 'all' ? 'All Gear' : `${selectedSection.charAt(0).toUpperCase() + selectedSection.slice(1)}s`}
                <Badge variant="secondary" data-testid="text-total-count">
                  {allGear.length} unique {allGear.length === 1 ? 'item' : 'items'}
                </Badge>
              </CardTitle>
              <CardDescription>
                {selectedSection === 'all' 
                  ? 'All unique gear pieces across all players'
                  : `All unique ${selectedSection}s across all players`
                }
              </CardDescription>
            </CardHeader>
            <CardContent>
              {allGear.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground" data-testid="text-empty-state">
                  <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No gear found</p>
                  <p className="text-sm mt-2">
                    {selectedSection === 'all' 
                      ? 'No gear has been added to any inventory yet.'
                      : `No ${selectedSection}s have been added yet.`
                    }
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table data-testid="table-all-gear">
                    <TableHeader>
                      <TableRow>
                        <SortableHeader field="gearName">Gear Name</SortableHeader>
                        <SortableHeader field="affixCount" className="text-center">Affixes</SortableHeader>
                        <SortableHeader field="section">Type</SortableHeader>
                        <SortableHeader field="currentCount" className="text-right">Current Count</SortableHeader>
                        <SortableHeader field="totalAdded" className="text-right">Total Added</SortableHeader>
                        <SortableHeader field="lastAddedAt" className="text-right">Last Added</SortableHeader>
                        <TableHead className="text-center">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedGear.map((gear) => (
                        <TableRow key={gear.gearKey} data-testid={`row-gear-${gear.gearKey}`}>
                          <TableCell>
                            <span 
                              className={`font-medium ${getGearColorClass(gear.gearPayload || { affixes: gear.gearName.split(' ').map(name => ({ name, subsection: 'item' })) })}`}
                              data-testid={`text-gear-name-${gear.gearKey}`}
                            >
                              {gear.gearName}
                            </span>
                          </TableCell>
                          <TableCell className="text-center" data-testid={`text-affix-count-${gear.gearKey}`}>
                            <Badge variant="outline" className="font-mono">
                              {gear.affixCount}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant={getSectionBadgeVariant(gear.section)}
                              data-testid={`badge-type-${gear.gearKey}`}
                            >
                              {gear.section.charAt(0).toUpperCase() + gear.section.slice(1)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right" data-testid={`text-current-count-${gear.gearKey}`}>
                            {gear.currentCount}
                          </TableCell>
                          <TableCell className="text-right font-medium" data-testid={`text-total-added-${gear.gearKey}`}>
                            {gear.totalAdded}
                          </TableCell>
                          <TableCell 
                            className="text-right text-muted-foreground"
                            data-testid={`text-last-added-${gear.gearKey}`}
                          >
                            {formatRelativeTime(gear.lastAddedAt)}
                          </TableCell>
                          <TableCell className="text-center">
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                  disabled={deleteMutation.isPending}
                                  data-testid={`delete-gear-${gear.gearKey}`}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete Unique Gear Entry?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to delete <span className="font-semibold">{gear.gearName}</span>?
                                    <br /><br />
                                    <span className="text-destructive font-medium">
                                      This will permanently delete {gear.currentCount} instance(s) from ALL player inventories.
                                    </span>
                                    <br />
                                    This action cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel data-testid={`cancel-delete-${gear.gearKey}`}>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => deleteMutation.mutate(gear.gearKey)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    data-testid={`confirm-delete-${gear.gearKey}`}
                                  >
                                    Delete All Instances
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="mt-6 p-4 bg-muted rounded-lg">
        <h3 className="font-semibold mb-2">About These Metrics</h3>
        <ul className="text-sm text-muted-foreground space-y-1">
          <li>• <strong>Affixes:</strong> Number of unique subsections in the gear (modifier, prefix, item, suffix, legendary, radiant)</li>
          <li>• <strong>Current Count:</strong> Number of this gear currently in all player inventories</li>
          <li>• <strong>Total Added:</strong> Historical count of how many times this gear was added (includes items that were later consumed/removed)</li>
          <li>• <strong>Last Added:</strong> When this gear was most recently added to any player's inventory</li>
          <li>• <strong>Rarity Colors:</strong> Gray (1 affix), Green (2), Blue (3), Purple (4), Gold (Legendary), Red (Radiant)</li>
        </ul>
      </div>
    </div>
  );
}
