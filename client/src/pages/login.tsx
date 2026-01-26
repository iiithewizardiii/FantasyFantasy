import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { loginAuthUserSchema, type LoginAuthUser } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import defaultLoginImage from "@assets/FF_Logo_Landscape448w_1769458430399.png";

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Fetch login image from site settings
  const { data: loginImageSetting } = useQuery<{ key: string; value: string | null }>({
    queryKey: ["/api/site-settings/login_image"],
  });

  // Convert imageref to display URL or use default
  const getLoginImageUrl = (): string => {
    const value = loginImageSetting?.value;
    if (!value) return defaultLoginImage;
    if (value.startsWith("imageref:")) {
      const imageId = value.replace("imageref:", "");
      return `/api/images/${imageId}/file`;
    }
    return value;
  };

  const form = useForm<LoginAuthUser>({
    resolver: zodResolver(loginAuthUserSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginAuthUser) => {
      return await apiRequest("POST", "/api/auth/login", data);
    },
    onSuccess: () => {
      // Clear all queries to ensure fresh data for the new user
      queryClient.clear();
      toast({
        title: "Success",
        description: "Logged in successfully!",
      });
      setLocation("/");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to login",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: LoginAuthUser) => {
    loginMutation.mutate(data);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card className="w-full max-w-md overflow-hidden">
        <img 
          src={getLoginImageUrl()} 
          alt="Fantasy Fantasy" 
          className="w-full h-auto object-cover"
        />
        <CardHeader className="pt-4">
          <CardTitle className="text-2xl font-medieval text-center">Login</CardTitle>
          <CardDescription className="text-center">
            Enter your credentials to access Fantasy Fantasy
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="TheTpwer@FantasyFantasy.io"
                {...form.register("email")}
                data-testid="input-email"
              />
              {form.formState.errors.email && (
                <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                {...form.register("password")}
                data-testid="input-password"
              />
              {form.formState.errors.password && (
                <p className="text-sm text-destructive">{form.formState.errors.password.message}</p>
              )}
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={loginMutation.isPending}
              data-testid="button-login"
            >
              {loginMutation.isPending ? "Logging in..." : "Login"}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex justify-center">
          <p className="text-sm text-muted-foreground">
            Don't have an account?{" "}
            <Link href="/signup" className="text-primary hover:underline" data-testid="link-signup">
              Sign up
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
