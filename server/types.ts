import type { AuthUser } from "@shared/schema";

declare global {
  namespace Express {
    interface User extends AuthUser {}
  }
}

export {};
