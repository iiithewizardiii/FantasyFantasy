import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useEffect } from "react";
import { LoginForm } from "@/components/LoginForm";
import { UserIcon } from "lucide-react";

export default function LoginPage() {
  const [, navigate] = useLocation();

  // Check if user is already authenticated
  const userQuery = useQuery({
    queryKey: ['/api/user'],
    queryFn: async () => {
      try {
        const response = await fetch('/api/user', { credentials: 'include' });
        if (response.ok) {
          return await response.json();
        }
        return null;
      } catch {
        return null;
      }
    },
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const isAuthenticated = !!userQuery.data;

  // Redirect to admin dashboard if already logged in
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/admin');
    }
  }, [isAuthenticated, navigate]);

  // Show loading state while checking authentication
  if (userQuery.isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Checking authentication...</p>
        </div>
      </div>
    );
  }

  // Don't render the form if we're authenticated and about to redirect
  if (isAuthenticated) {
    return null;
  }

  const handleAuthSuccess = () => {
    navigate('/admin');
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="flex items-center justify-center mb-4">
            <UserIcon className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold">Thornveil Lore Engine</h1>
          <p className="text-muted-foreground">Access admin tools and manage content</p>
        </div>
        <LoginForm onSuccess={handleAuthSuccess} />
      </div>
    </div>
  );
}