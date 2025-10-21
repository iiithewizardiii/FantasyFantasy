import { useQuery } from "@tanstack/react-query";
import type { AuthUser } from "@shared/schema";

type AuthUserWithoutPassword = Omit<AuthUser, "passwordHash">;

interface AuthState {
  user: AuthUserWithoutPassword | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
}

export function useAuth(): AuthState {
  const { data: user, isLoading } = useQuery<AuthUserWithoutPassword>({
    queryKey: ["/api/auth/session"],
    retry: false,
  });

  return {
    user: user || null,
    isAuthenticated: !!user,
    isAdmin: user?.role === "admin",
    isLoading,
  };
}
