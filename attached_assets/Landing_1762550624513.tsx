import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { getQueryFn } from "@/lib/queryClient";
import type { User as UserType } from "@shared/schema";

export default function Landing() {
  const [, setLocation] = useLocation();

  const userQuery = useQuery<UserType | null>({
    queryKey: ['/api/user'],
    queryFn: getQueryFn({ on401: 'returnNull' }),
    retry: false,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (!userQuery.isLoading) {
      if (userQuery.data) {
        // User is authenticated, redirect to timeline
        setLocation('/timeline');
      } else {
        // User is not authenticated, redirect to login
        setLocation('/login');
      }
    }
  }, [userQuery.isLoading, userQuery.data, setLocation]);

  // Show loading state while checking authentication
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
        <p className="mt-4 text-muted-foreground">Loading...</p>
      </div>
    </div>
  );
}
