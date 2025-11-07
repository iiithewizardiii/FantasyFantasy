import { useAuth } from "@/lib/auth";

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div>
      <h1 className="text-3xl font-medieval text-secondary mb-6">
        {user?.username}'s Dashboard
      </h1>
      
      {/* Dashboard content will be added here later */}
      <div className="fantasy-border p-[2px] rounded-lg">
        <div className="bg-background rounded-lg p-6 text-center">
          <p className="text-foreground/60 font-ui">
            Your personal dashboard content will appear here soon.
          </p>
        </div>
      </div>
    </div>
  );
}
