import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Gem, ImageIcon, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";

interface TreasureAnalyticsItem {
  id: number;
  name: string;
  thumbnailId: number | null;
  description: string | null;
  setId: number | null;
  setName: string | null;
  rarity: string;
  totalOwned: number;
  playerCount: number;
}

type SortField = 'name' | 'rarity' | 'description' | 'set' | 'number' | 'players';
type SortDirection = 'asc' | 'desc';

const RARITY_CONFIG: Record<string, { label: string; color: string; badgeClass: string; order: number }> = {
  common: { label: "Common", color: "text-gray-400", badgeClass: "bg-gray-100 text-gray-700 border-gray-300", order: 1 },
  uncommon: { label: "Uncommon", color: "text-green-600", badgeClass: "bg-green-100 text-green-700 border-green-500", order: 2 },
  rare: { label: "Rare", color: "text-blue-500", badgeClass: "bg-blue-100 text-blue-700 border-blue-500", order: 3 },
  epic: { label: "Epic", color: "text-purple-500", badgeClass: "bg-purple-100 text-purple-700 border-purple-500", order: 4 },
  legendary: { label: "Legendary", color: "text-yellow-500", badgeClass: "bg-yellow-100 text-yellow-700 border-yellow-500", order: 5 },
  radiant: { label: "Radiant", color: "text-red-500", badgeClass: "bg-red-100 text-red-700 border-red-500", order: 6 },
};

export function AdminTreasureAnalytics() {
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const { data: analytics, isLoading, error } = useQuery<TreasureAnalyticsItem[]>({
    queryKey: ['/api/treasure-analytics'],
  });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedAnalytics = useMemo(() => {
    if (!analytics) return [];
    
    return [...analytics].sort((a, b) => {
      let comparison = 0;
      
      switch (sortField) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'rarity':
          const orderA = RARITY_CONFIG[a.rarity]?.order || 0;
          const orderB = RARITY_CONFIG[b.rarity]?.order || 0;
          comparison = orderA - orderB;
          break;
        case 'description':
          comparison = (a.description || '').localeCompare(b.description || '');
          break;
        case 'set':
          comparison = (a.setName || '').localeCompare(b.setName || '');
          break;
        case 'number':
          comparison = a.totalOwned - b.totalOwned;
          break;
        case 'players':
          comparison = a.playerCount - b.playerCount;
          break;
      }
      
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [analytics, sortField, sortDirection]);

  const SortableHeader = ({ field, children, className }: { field: SortField; children: React.ReactNode; className?: string }) => {
    const isActive = sortField === field;
    return (
      <TableHead 
        className={`cursor-pointer select-none hover:bg-muted/50 ${className || ''}`}
        onClick={() => handleSort(field)}
      >
        <div className="flex items-center gap-1">
          {children}
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp className="h-4 w-4" />
            ) : (
              <ArrowDown className="h-4 w-4" />
            )
          ) : (
            <ArrowUpDown className="h-4 w-4 opacity-30" />
          )}
        </div>
      </TableHead>
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Card>
          <CardContent className="p-6">
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardContent className="p-6">
          <p className="text-red-600">Failed to load treasure analytics</p>
        </CardContent>
      </Card>
    );
  }

  const totalTreasureItems = analytics?.length || 0;
  const totalOwned = analytics?.reduce((sum, t) => sum + t.totalOwned, 0) || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Gem className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-2xl font-bold">Treasure Analytics</h1>
          <p className="text-muted-foreground">
            {totalTreasureItems} treasure types, {totalOwned} total owned by players
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Treasure Items</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Thumbnail</TableHead>
                <SortableHeader field="name">Name</SortableHeader>
                <SortableHeader field="rarity">Rarity</SortableHeader>
                <SortableHeader field="description" className="max-w-xs">Description</SortableHeader>
                <SortableHeader field="set">Set</SortableHeader>
                <SortableHeader field="number" className="text-right">Number</SortableHeader>
                <SortableHeader field="players" className="text-right">Players</SortableHeader>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedAnalytics.map((item) => {
                const rarityConfig = RARITY_CONFIG[item.rarity] || RARITY_CONFIG.common;
                return (
                  <TableRow key={item.id}>
                    <TableCell>
                      {item.thumbnailId ? (
                        <img
                          src={`/api/images/${item.thumbnailId}/file`}
                          alt={item.name}
                          className="w-10 h-10 object-cover rounded border"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded border bg-muted flex items-center justify-center">
                          <ImageIcon className="h-5 w-5 text-muted-foreground" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={rarityConfig.badgeClass}>
                        {rarityConfig.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-muted-foreground">
                      {item.description || "-"}
                    </TableCell>
                    <TableCell>
                      {item.setName ? (
                        <Badge variant="secondary">{item.setName}</Badge>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {item.totalOwned.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {item.playerCount.toLocaleString()}
                    </TableCell>
                  </TableRow>
                );
              })}
              {sortedAnalytics.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No treasure items found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
