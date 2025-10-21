import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { Flame, Coins, User, Plus, Sparkles, Settings } from "lucide-react";
import type { User as UserType, Image } from "@shared/schema";

export default function TavernGamesPage() {
  const { toast } = useToast();
  const { isAdmin } = useAuth();
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [showUserSelect, setShowUserSelect] = useState(true);
  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const { data: users, isLoading: loadingUsers } = useQuery<UserType[]>({
    queryKey: ["/api/users"],
  });

  const { data: selectedUser } = useQuery<UserType>({
    queryKey: [`/api/users/${selectedUserId}`],
    enabled: !!selectedUserId,
  });

  // Fetch header image from database
  const { data: images } = useQuery<Image[]>({
    queryKey: ["/api/images"],
  });

  const tavernHeaderImage = images?.find(img => img.name === "Tavern Games Header")?.imageData;

  const createUserMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/users", {
        username: newUsername,
        password: newPassword,
      });
      return await res.json();
    },
    onSuccess: (newUser: UserType) => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setSelectedUserId(newUser.id);
      setShowUserSelect(false);
      setCreateUserOpen(false);
      setNewUsername("");
      setNewPassword("");
      toast({
        title: "User Created",
        description: `Welcome ${newUser.username}! You start with ${newUser.gold} gold.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create user",
        variant: "destructive",
      });
    },
  });

  const handleUserSelect = (user: UserType) => {
    setSelectedUserId(user.id);
    setShowUserSelect(false);
  };

  const handleCreateUser = () => {
    if (!newUsername || !newPassword) {
      toast({
        title: "Invalid Input",
        description: "Please enter both username and password",
        variant: "destructive",
      });
      return;
    }
    createUserMutation.mutate();
  };

  if (showUserSelect || !selectedUserId) {
    return (
      <div className="container mx-auto p-6">
        {/* Header Image */}
        {tavernHeaderImage && (
          <div className="mb-6 rounded-lg overflow-hidden">
            <img 
              src={tavernHeaderImage} 
              alt="Tavern Games Header" 
              className="w-full h-auto object-cover"
              data-testid="img-tavern-header"
            />
          </div>
        )}

        <div className="mb-6 flex items-start justify-between">
          <div>
            <h1 className="text-4xl font-bold text-primary mb-2">Tavern Games</h1>
            <p className="text-muted-foreground">Select or create a user to start playing</p>
          </div>
          {isAdmin && (
            <Link href="/admin">
              <Button variant="outline" data-testid="button-cms-admin">
                <Settings className="h-4 w-4 mr-2" />
                CMS Admin
              </Button>
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loadingUsers ? (
            Array(3).fill(0).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-32 w-full" />
                </CardContent>
              </Card>
            ))
          ) : (
            <>
              {users?.map((user) => (
                <Card
                  key={user.id}
                  className="cursor-pointer hover:border-primary transition-colors"
                  onClick={() => handleUserSelect(user)}
                  data-testid={`card-user-${user.id}`}
                >
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      {user.username}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2">
                      <Coins className="h-5 w-5 text-yellow-500" />
                      <span className="text-2xl font-bold" data-testid={`text-user-gold-${user.id}`}>
                        {user.gold}
                      </span>
                      <span className="text-muted-foreground">gold</span>
                    </div>
                  </CardContent>
                </Card>
              ))}

              <Dialog open={createUserOpen} onOpenChange={setCreateUserOpen}>
                <DialogTrigger asChild>
                  <Card className="cursor-pointer hover:border-primary transition-colors border-dashed" data-testid="card-create-user">
                    <CardContent className="flex flex-col items-center justify-center p-6 h-full min-h-[200px]">
                      <Plus className="h-12 w-12 text-muted-foreground mb-2" />
                      <p className="text-lg font-semibold">Create New User</p>
                    </CardContent>
                  </Card>
                </DialogTrigger>
                <DialogContent data-testid="dialog-create-user">
                  <DialogHeader>
                    <DialogTitle>Create New User</DialogTitle>
                    <DialogDescription>
                      Create a new user account. You'll start with 500 gold.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="username">Username</Label>
                      <Input
                        id="username"
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        placeholder="Enter username"
                        data-testid="input-username"
                      />
                    </div>
                    <div>
                      <Label htmlFor="password">Password</Label>
                      <Input
                        id="password"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter password"
                        data-testid="input-password"
                      />
                    </div>
                    <Button
                      onClick={handleCreateUser}
                      disabled={createUserMutation.isPending}
                      className="w-full"
                      data-testid="button-create-user"
                    >
                      {createUserMutation.isPending ? "Creating..." : "Create User"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      {/* Header Image */}
      {tavernHeaderImage && (
        <div className="mb-6 rounded-lg overflow-hidden">
          <img 
            src={tavernHeaderImage} 
            alt="Tavern Games Header" 
            className="w-full h-auto object-cover"
            data-testid="img-tavern-header"
          />
        </div>
      )}

      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-primary mb-2">Tavern Games</h1>
          <p className="text-muted-foreground">Test your luck and skill with these tavern favorites</p>
        </div>
        <div className="flex items-start gap-4">
          {isAdmin && (
            <Link href="/admin">
              <Button variant="outline" data-testid="button-cms-admin">
                <Settings className="h-4 w-4 mr-2" />
                CMS Admin
              </Button>
            </Link>
          )}
          <div className="text-right">
            <div className="flex items-center gap-2 mb-2">
              <User className="h-5 w-5" />
              <span className="font-semibold" data-testid="text-current-username">
                {selectedUser?.username}
              </span>
            </div>
            <div className="flex items-center gap-2 justify-end">
              <Coins className="h-6 w-6 text-yellow-500" />
              <span className="text-3xl font-bold" data-testid="text-current-gold">
                {selectedUser?.gold}
              </span>
              <span className="text-muted-foreground">gold</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowUserSelect(true)}
              className="mt-2"
              data-testid="button-change-user"
            >
              Change User
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-orange-500" />
              Embers
            </CardTitle>
            <CardDescription>
              A fantasy card game where you recruit a party to beat the House without exceeding 21
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href={`/tavern-games/embers?userId=${selectedUserId}`}>
              <Button className="w-full" data-testid="button-play-embers">
                Play Embers
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-purple-500" />
              Chase
            </CardTitle>
            <CardDescription>
              A high-fantasy dice game where you track and capture a cunning dragon using magical runes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href={`/tavern-games/chase?userId=${selectedUserId}`}>
              <Button className="w-full" data-testid="button-play-chase">
                Play Chase
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
