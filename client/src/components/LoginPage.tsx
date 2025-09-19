import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LogIn, Building } from "lucide-react";

export default function LoginPage() {
  const handleLogin = () => {
    // Redirect to the auth login endpoint which will initiate OIDC flow
    window.location.href = '/api/login';
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/20 via-background to-secondary/20">
      <div className="w-full max-w-md px-4">
        <Card className="shadow-lg border-border/50">
          <CardHeader className="text-center space-y-6">
            <div className="mx-auto w-16 h-16 bg-primary rounded-full flex items-center justify-center">
              <Building className="w-8 h-8 text-primary-foreground" />
            </div>
            <div>
              <CardTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                Bellagala Weekly Headlines
              </CardTitle>
              <CardDescription className="mt-2 text-base">
                Internal company communication platform
              </CardDescription>
            </div>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div className="text-center text-sm text-muted-foreground">
              <p>Access weekly company highlights, sales performance,</p>
              <p>team achievements, and client reviews.</p>
            </div>
            
            <Button 
              onClick={handleLogin}
              className="w-full h-12 text-base font-medium"
              size="lg"
              data-testid="button-login"
            >
              <LogIn className="w-5 h-5 mr-2" />
              Sign in with Google
            </Button>
            
            <div className="text-center text-xs text-muted-foreground">
              <p>This application is for authorized Bellagala employees only.</p>
              <p>Please use your Google account to access the platform.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}