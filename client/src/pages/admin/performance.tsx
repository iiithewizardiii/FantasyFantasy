import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Activity, Clock, AlertTriangle, Database, RefreshCw, Trash2, Zap } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface PerformanceMetric {
  path: string;
  method: string;
  duration: number;
  timestamp: string;
  statusCode: number;
}

interface QueryMetric {
  query: string;
  duration: number;
  timestamp: string;
}

interface PerformanceStats {
  api: {
    avgResponseTime: number;
    maxResponseTime: number;
    minResponseTime: number;
    requestCount: number;
    slowRequests: number;
  };
  slowEndpoints: Array<{ endpoint: string; count: number; avgDuration: number }>;
  recentSlowQueries: QueryMetric[];
  recentSlowRequests: PerformanceMetric[];
}

export function AdminPerformance() {
  const { toast } = useToast();

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/admin/performance"] });
  };

  const handleClear = async () => {
    try {
      await apiRequest("POST", "/api/admin/performance/clear");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/performance"] });
      toast({
        title: "Metrics Cleared",
        description: "All performance metrics have been reset.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to clear metrics.",
        variant: "destructive",
      });
    }
  };

  const getDurationColor = (duration: number): string => {
    if (duration < 100) return "text-green-500";
    if (duration < 500) return "text-yellow-500";
    return "text-red-500";
  };

  const getDurationBadge = (duration: number) => {
    if (duration < 100) return <Badge variant="outline" className="bg-green-500/10 text-green-500">Fast</Badge>;
    if (duration < 500) return <Badge variant="outline" className="bg-yellow-500/10 text-yellow-500">Normal</Badge>;
    return <Badge variant="destructive">Slow</Badge>;
  };

  const { data: stats, isLoading, isFetching, isError, error } = useQuery<PerformanceStats>({
    queryKey: ["/api/admin/performance"],
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    staleTime: 0,
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <div className="p-6">
        <h1 className="text-3xl font-medieval text-primary mb-6">Performance Monitor</h1>
        <p className="text-muted-foreground">Loading performance data...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-6">
        <h1 className="text-3xl font-medieval text-primary mb-6">Performance Monitor</h1>
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-destructive">
              {(error as Error)?.message || "Failed to load performance metrics. You may not have admin access."}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-3xl font-medieval text-primary mb-2">Performance Monitor</h1>
          <p className="text-muted-foreground">
            Track API response times and identify slow endpoints and queries.
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={handleRefresh}
            disabled={isFetching}
            variant="outline"
            size="sm"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} />
            {isFetching ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Button 
            onClick={handleClear}
            variant="outline"
            size="sm"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Clear Metrics
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Activity className="h-4 w-4 text-blue-500" />
              Total Requests
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.api.requestCount.toLocaleString() || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Clock className="h-4 w-4 text-green-500" />
              Avg Response Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getDurationColor(stats?.api.avgResponseTime || 0)}`}>
              {Math.round(stats?.api.avgResponseTime || 0)}ms
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Zap className="h-4 w-4 text-yellow-500" />
              Max Response Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getDurationColor(stats?.api.maxResponseTime || 0)}`}>
              {Math.round(stats?.api.maxResponseTime || 0)}ms
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-500" />
              Slow Requests
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">
              {stats?.api.slowRequests || 0}
            </div>
            <p className="text-xs text-muted-foreground">&gt;500ms</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              Slowest Endpoints
            </CardTitle>
            <CardDescription>
              Endpoints that consistently take longer than 500ms
            </CardDescription>
          </CardHeader>
          <CardContent>
            {stats?.slowEndpoints && stats.slowEndpoints.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Endpoint</TableHead>
                    <TableHead className="text-right">Count</TableHead>
                    <TableHead className="text-right">Avg Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.slowEndpoints.map((endpoint, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-mono text-xs">{endpoint.endpoint}</TableCell>
                      <TableCell className="text-right">{endpoint.count}</TableCell>
                      <TableCell className={`text-right font-bold ${getDurationColor(endpoint.avgDuration)}`}>
                        {Math.round(endpoint.avgDuration)}ms
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-muted-foreground text-center py-4">No slow endpoints detected</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5 text-purple-500" />
              Recent Slow Queries
            </CardTitle>
            <CardDescription>
              Database queries taking longer than 100ms
            </CardDescription>
          </CardHeader>
          <CardContent>
            {stats?.recentSlowQueries && stats.recentSlowQueries.length > 0 ? (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {stats.recentSlowQueries.map((query, idx) => (
                  <div key={idx} className="border rounded p-2">
                    <div className="flex justify-between items-center mb-1">
                      <span className={`font-bold ${getDurationColor(query.duration)}`}>
                        {Math.round(query.duration)}ms
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(query.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="font-mono text-xs text-muted-foreground truncate">
                      {query.query}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-4">No slow queries detected</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-blue-500" />
            Recent Slow Requests
          </CardTitle>
          <CardDescription>
            Last 20 API requests that took longer than 500ms
          </CardDescription>
        </CardHeader>
        <CardContent>
          {stats?.recentSlowRequests && stats.recentSlowRequests.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Path</TableHead>
                  <TableHead className="text-right">Status</TableHead>
                  <TableHead className="text-right">Duration</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.recentSlowRequests.map((req, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(req.timestamp).toLocaleTimeString()}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{req.method}</Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{req.path}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={req.statusCode >= 400 ? "destructive" : "outline"}>
                        {req.statusCode}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {getDurationBadge(req.duration)}
                      <span className={`ml-2 font-bold ${getDurationColor(req.duration)}`}>
                        {Math.round(req.duration)}ms
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-muted-foreground text-center py-4">No slow requests recorded yet</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default AdminPerformance;
