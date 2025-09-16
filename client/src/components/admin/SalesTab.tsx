import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Plus,
  Target,
  TrendingUp,
  Users,
  MapPin,
  Loader2,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useSalesSections, useUpdateSalesSection } from '@/hooks/useData';
import type { SalesSection } from '@shared/schema';

const SalesTab = () => {
  const { toast } = useToast();
  const [activeView, setActiveView] = useState<'services' | 'venues'>('services');
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  
  // Fetch real data from API with proper typing
  const { data: salesSections, isLoading, error } = useSalesSections({
    category: activeView === 'services' ? 'service' : 'venue',
    year: 2025,
    market: activeView === 'services' ? 'mn' : undefined, // Only services have market
  });
  
  const updateMutation = useUpdateSalesSection();

  const currentData: SalesSection[] = salesSections || [];

  const calculateProgress = (actual: number, goal: number) => {
    return goal > 0 ? (actual / goal) * 100 : 0;
  };

  // Inline editing handlers
  const handleStartEdit = (item: SalesSection) => {
    setEditingItem(item.id);
    setEditingValue(item.actual.toString());
  };

  const handleSaveEdit = async (itemId: string) => {
    if (isSaving || !editingValue.trim()) {
      // Handle empty value by reverting to original value
      if (!editingValue.trim()) {
        const originalItem = currentData.find(item => item.id === itemId);
        if (originalItem) {
          setEditingValue(originalItem.actual.toString());
          toast({
            title: "Empty Value",
            description: "Value cannot be empty, reverted to original",
            variant: "destructive",
          });
        }
      }
      return;
    }
    
    const newActual = parseInt(editingValue, 10);
    if (isNaN(newActual) || newActual < 0) {
      toast({
        title: "Invalid Value",
        description: "Please enter a valid positive number",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);

    try {
      await updateMutation.mutateAsync({
        id: itemId,
        updates: { actual: newActual }
      });
      
      toast({
        title: "Updated Successfully",
        description: "Actual value has been updated",
      });
      
      setEditingItem(null);
      setEditingValue('');
    } catch (error) {
      toast({
        title: "Update Failed",
        description: "Failed to update the actual value",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingItem(null);
    setEditingValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent, itemId: string) => {
    if (e.key === 'Enter') {
      e.preventDefault(); // Prevent blur from firing
      handleSaveEdit(itemId);
    } else if (e.key === 'Escape') {
      handleCancelEdit();
    }
  };

  // Show loading state
  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-center min-h-64">
          <div className="flex items-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span className="text-muted-foreground">Loading sales data...</span>
          </div>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-center min-h-64">
          <div className="text-center space-y-2">
            <p className="text-destructive">Failed to load sales data</p>
            <p className="text-sm text-muted-foreground">{error.message}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Sales & Goals Management</h2>
          <p className="text-muted-foreground mt-1">
            Configure sales sections, set weekly goals, and update actual numbers.
          </p>
        </div>
      </div>

      {/* Category Toggle */}
      <div className="flex items-center gap-4">
        <div className="flex bg-muted rounded-lg p-1">
          <Button
            variant={activeView === 'services' ? 'default' : 'ghost'}
            onClick={() => setActiveView('services')}
            className="px-6"
            data-testid="button-services-view"
          >
            <Target className="w-4 h-4 mr-2" />
            Bellagala Services
          </Button>
          <Button
            variant={activeView === 'venues' ? 'default' : 'ghost'}
            onClick={() => setActiveView('venues')}
            className="px-6"
            data-testid="button-venues-view"
          >
            <MapPin className="w-4 h-4 mr-2" />
            Bellagala Venues
          </Button>
        </div>
        
        <div className="flex items-center gap-2 ml-auto">
          <Badge variant="outline" className="text-sm">
            2025
          </Badge>
          {activeView === 'services' && (
            <Badge variant="outline" className="text-sm">
              <MapPin className="w-3 h-3 mr-1" />
              Minnesota
            </Badge>
          )}
          <Button 
            size="sm" 
            className="ml-4"
            data-testid={`button-add-${activeView === 'services' ? 'service' : 'venue'}`}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add {activeView === 'services' ? 'Service' : 'Venue'}
          </Button>
        </div>
      </div>

      <Separator />

      {/* Data Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-semibold">
            {activeView === 'services' ? 'BELLAGALA SERVICES' : 'BELLAGALA VENUES'}
          </h3>
          <p className="text-sm text-muted-foreground">
            Manage weekly performance for {activeView} by market and year.
          </p>
        </div>

        {/* Data Grid */}
        <div className="grid gap-4">
          {currentData.map((item) => {
            const progress = calculateProgress(item.actual, item.goal);
            const isOnTrack = progress >= 90;
            const isOverPerforming = progress > 100;
            
            return (
              <Card key={item.id} className="hover-elevate transition-all duration-200">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-3 h-3 rounded-full bg-brand-primary"></div>
                      <div>
                        <h4 className="font-medium text-lg">{item.label}</h4>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <span>{activeView === 'services' ? (item as any).market?.toUpperCase() : `venue_${item.year}`}</span>
                          <span>•</span>
                          <span>{item.year}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-8">
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground mb-1">GOAL</p>
                        <p className="font-semibold text-lg">{item.goal}</p>
                      </div>
                      
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground mb-1">ACTUAL</p>
                        {editingItem === item.id ? (
                          <div className="flex items-center gap-1">
                            <Input
                              type="number"
                              min="0"
                              value={editingValue}
                              onChange={(e) => setEditingValue(e.target.value)}
                              onKeyDown={(e) => handleKeyDown(e, item.id)}
                              onBlur={() => !isSaving && handleSaveEdit(item.id)}
                              disabled={isSaving}
                              className="w-20 text-center font-semibold"
                              autoFocus
                              data-testid={`input-actual-${item.id}`}
                            />
                          </div>
                        ) : (
                          <p 
                            className="font-semibold text-lg cursor-pointer hover:bg-muted rounded px-2 py-1 transition-colors" 
                            title="Click to edit"
                            onClick={() => handleStartEdit(item)}
                            data-testid={`text-actual-${item.id}`}
                          >
                            {item.actual}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${isOverPerforming ? 'bg-green-500' : isOnTrack ? 'bg-yellow-500' : 'bg-red-500'}`}></div>
                        <span className={`text-sm font-medium ${isOverPerforming ? 'text-green-600' : isOnTrack ? 'text-yellow-600' : 'text-red-600'}`}>
                          {progress.toFixed(0)}%
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleStartEdit(item)}
                          data-testid={`button-edit-${item.id}`}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-700"
                          data-testid={`button-delete-${item.id}`}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid md:grid-cols-3 gap-6 mt-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Target className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Goal</p>
                <p className="text-2xl font-bold">
                  {currentData.reduce((sum, item) => sum + item.goal, 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Actual</p>
                <p className="text-2xl font-bold">
                  {currentData.reduce((sum, item) => sum + item.actual, 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Performance</p>
                <p className="text-2xl font-bold">
                  {(
                    (currentData.reduce((sum, item) => sum + item.actual, 0) /
                    currentData.reduce((sum, item) => sum + item.goal, 0)) * 100
                  ).toFixed(0)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SalesTab;