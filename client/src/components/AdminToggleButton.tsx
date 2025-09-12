import { Settings, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLocation } from 'wouter';

interface AdminToggleButtonProps {
  className?: string;
}

export default function AdminToggleButton({ className = '' }: AdminToggleButtonProps) {
  const [location, setLocation] = useLocation();
  
  const isInAdmin = location.startsWith('/admin');
  
  const handleToggle = () => {
    if (isInAdmin) {
      setLocation('/'); // Go back to headlines
    } else {
      setLocation('/admin'); // Go to admin panel
    }
  };

  return (
    <Button
      onClick={handleToggle}
      size="icon"
      className={`fixed bottom-4 left-4 z-[9999] h-12 w-12 rounded-full bg-brand-primary hover:bg-brand-primary/90 text-white shadow-lg hover:shadow-xl transition-all duration-200 ${className}`}
      style={{ position: 'fixed' }}
      title={isInAdmin ? 'Back to Headlines' : 'Admin Panel'}
      data-testid="button-admin-toggle"
    >
      {isInAdmin ? (
        <Home className="h-5 w-5" />
      ) : (
        <Settings className="h-5 w-5" />
      )}
    </Button>
  );
}