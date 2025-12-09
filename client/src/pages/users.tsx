import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trash2, Shield, User as UserIcon, ArrowUpDown, ArrowUp, ArrowDown, BarChart3 } from "lucide-react";
import { Link } from "wouter";

type AuthUser = {
  id: number;
  email: string;
  username: string;
  role: "admin" | "default";
  gold: number;
  level: number;
  characterCount: number;
};

type SortColumn = 'id' | 'email' | 'username' | 'role' | 'gold' | 'level' | 'characterCount';
type SortDirection = 'asc' | 'desc';

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const [userToDelete, setUserToDelete] = useState<AuthUser | null>(null);
  const [sortColumn, setSortColumn] = useState<SortColumn>('id');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const { data: users, isLoading } = useQuery<AuthUser[]>({
    queryKey: ["/api/auth/users"],
  });

  // Sorting logic
  const sortedUsers = users ? [...users].sort((a, b) => {
    const aValue = a[sortColumn];
    const bValue = b[sortColumn];
    
    // Handle different data types
    if (typeof aValue === 'string' && typeof bValue === 'string') {
      const comparison = aValue.localeCompare(bValue);
      return sortDirection === 'asc' ? comparison : -comparison;
    }
    
    if (typeof aValue === 'number' && typeof bValue === 'number') {
      return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
    }
    
    return 0;
  }) : [];

  // Handle column header click
  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      // Toggle direction if same column
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // Set new column and default to ascending
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  // Get sort icon for column
  const getSortIcon = (column: SortColumn) => {
    if (sortColumn !== column) {
      return <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />;
    }
    return sortDirection === 'asc' 
      ? <ArrowUp className="ml-2 h-4 w-4" />
      : <ArrowDown className="ml-2 h-4 w-4" />;
  };

  const updateRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: number; role: "admin" | "default" }) => {
      const res = await apiRequest("PATCH", `/api/auth/users/${userId}`, { role });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/users"] });
      toast({
        title: "Success",
        description: "User role updated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: number) => {
      const res = await apiRequest("DELETE", `/api/auth/users/${userId}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/users"] });
      setUserToDelete(null);
      toast({
        title: "Success",
        description: "User deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleRoleChange = (userId: number, role: "admin" | "default") => {
    updateRoleMutation.mutate({ userId, role });
  };

  const handleDeleteUser = (user: AuthUser) => {
    setUserToDelete(user);
  };

  const confirmDelete = () => {
    if (userToDelete) {
      deleteUserMutation.mutate(userToDelete.id);
    }
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">User Management</CardTitle>
          <CardDescription>
            Manage user accounts and roles. Admin users have full access to all features.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 p-0 font-medium hover:bg-transparent"
                    onClick={() => handleSort('id')}
                    data-testid="sort-id"
                  >
                    ID
                    {getSortIcon('id')}
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 p-0 font-medium hover:bg-transparent"
                    onClick={() => handleSort('email')}
                    data-testid="sort-email"
                  >
                    Email
                    {getSortIcon('email')}
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 p-0 font-medium hover:bg-transparent"
                    onClick={() => handleSort('username')}
                    data-testid="sort-username"
                  >
                    Username
                    {getSortIcon('username')}
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 p-0 font-medium hover:bg-transparent"
                    onClick={() => handleSort('role')}
                    data-testid="sort-role"
                  >
                    Role
                    {getSortIcon('role')}
                  </Button>
                </TableHead>
                <TableHead className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 p-0 font-medium hover:bg-transparent"
                    onClick={() => handleSort('gold')}
                    data-testid="sort-gold"
                  >
                    Gold
                    {getSortIcon('gold')}
                  </Button>
                </TableHead>
                <TableHead className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 p-0 font-medium hover:bg-transparent"
                    onClick={() => handleSort('level')}
                    data-testid="sort-level"
                  >
                    Level
                    {getSortIcon('level')}
                  </Button>
                </TableHead>
                <TableHead className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 p-0 font-medium hover:bg-transparent"
                    onClick={() => handleSort('characterCount')}
                    data-testid="sort-characters"
                  >
                    Characters
                    {getSortIcon('characterCount')}
                  </Button>
                </TableHead>
                <TableHead className="w-24">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedUsers.map((user) => (
                <TableRow key={user.id} data-testid={`row-user-${user.id}`}>
                  <TableCell className="font-mono text-sm" data-testid={`text-user-id-${user.id}`}>
                    {user.id}
                  </TableCell>
                  <TableCell data-testid={`text-user-email-${user.id}`}>
                    {user.email}
                    {currentUser?.id === user.id && (
                      <Badge variant="outline" className="ml-2">
                        You
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell data-testid={`text-user-username-${user.id}`}>
                    {user.username}
                  </TableCell>
                  <TableCell>
                    <Select
                      value={user.role}
                      onValueChange={(value: "admin" | "default") =>
                        handleRoleChange(user.id, value)
                      }
                      disabled={currentUser?.id === user.id || updateRoleMutation.isPending}
                      data-testid={`select-role-${user.id}`}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">
                          <div className="flex items-center gap-2">
                            <Shield className="w-4 h-4" />
                            Admin
                          </div>
                        </SelectItem>
                        <SelectItem value="default">
                          <div className="flex items-center gap-2">
                            <UserIcon className="w-4 h-4" />
                            Default
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-right" data-testid={`text-user-gold-${user.id}`}>
                    {user.gold}
                  </TableCell>
                  <TableCell className="text-right" data-testid={`text-user-level-${user.id}`}>
                    {user.level}
                  </TableCell>
                  <TableCell className="text-right" data-testid={`text-user-characters-${user.id}`}>
                    {user.characterCount}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Link href={`/users/${user.id}/analytics`}>
                        <Button
                          variant="ghost"
                          size="icon"
                          data-testid={`button-analytics-${user.id}`}
                          title="View user analytics"
                        >
                          <BarChart3 className="w-4 h-4 text-blue-500" />
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteUser(user)}
                        disabled={currentUser?.id === user.id || deleteUserMutation.isPending}
                        data-testid={`button-delete-${user.id}`}
                        title={
                          currentUser?.id === user.id
                            ? "Cannot delete your own account"
                            : "Delete user"
                        }
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {sortedUsers.length === 0 && !isLoading && (
            <div className="text-center py-12 text-muted-foreground">
              No users found
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={!!userToDelete} onOpenChange={() => setUserToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the user account for{" "}
              <strong>{userToDelete?.email}</strong>. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
              data-testid="button-confirm-delete"
            >
              Delete User
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
