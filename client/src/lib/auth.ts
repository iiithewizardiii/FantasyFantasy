import { useQuery } from "@tanstack/react-query";
import type { AuthUser } from "@shared/schema";

type AuthUserWithoutPassword = Omit<AuthUser, "passwordHash">;

// Extended session type with faction data from server-side join
export type AuthSession = AuthUserWithoutPassword & {
  factionName: string | null;
  factionThumbnail: string | null;
};

interface AuthState {
  user: AuthSession | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
}

export function useAuth(): AuthState {
  const { data: user, isLoading } = useQuery<AuthSession>({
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
