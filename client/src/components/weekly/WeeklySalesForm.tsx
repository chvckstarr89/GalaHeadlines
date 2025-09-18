import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { TrendingUp, TrendingDown, Save, BarChart3, Building2, Camera, Video } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

// Sales form validation schema
const salesFormSchema = z.record(z.string(), z.coerce.number().min(0, 'Deal count must be 0 or greater'));

type SalesFormData = z.infer<typeof salesFormSchema>;

interface WeeklyPeriod {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  status: string;
  isActive: boolean;
  year: number;
  weekNumber: number;
}

interface SalesSection {
  id: string;
  label: string;
  category: 'service' | 'venue';
  goal: number;
  actual: number;
  year: number;
  market?: 'mn' | 'national';
  visible: boolean;
  colorToken: string;
  iconKey: string;
}

interface WeeklySalesSnapshot {
  id: string;
  weekId: string;
  salesSectionId: string;
  dealCount: number;
  createdAt: string;
  updatedAt: string;
}

interface SalesTrendData {
  currentWeek: WeeklySalesSnapshot[];
  previousWeek: WeeklySalesSnapshot[];
}

const getCategoryIcon = (category: string, iconKey: string) => {
  if (category === 'venue') return Building2;
  if (iconKey === 'photography') return Camera;
  if (iconKey === 'video') return Video;
  return BarChart3;
};

export default function WeeklySalesForm() {
  const [savedData, setSavedData] = useState<Record<string, number>>({});
  const [activeServiceYear, setActiveServiceYear] = useState<number>(2025);
  const [activeVenueYear, setActiveVenueYear] = useState<number>(2025);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<SalesFormData>({
    resolver: zodResolver(salesFormSchema),
    defaultValues: {},
  });

  // Get current week
  const { data: currentWeek, isLoading: weekLoading } = useQuery<WeeklyPeriod>({
    queryKey: ['/api/weekly/current'],
  });

  // Get active sales sections (services and venues)
  const { data: salesSections = [], isLoading: sectionsLoading } = useQuery<SalesSection[]>({
    queryKey: ['/api/sales-sections?visible=true'],
  });

  // Get existing sales snapshots for current week
  const { data: existingSnapshots = [], isLoading: snapshotsLoading } = useQuery<WeeklySalesSnapshot[]>({
    queryKey: [`/api/weekly/sales-snapshots?weekId=${currentWeek?.id}`],
    enabled: !!currentWeek?.id,
  });

  // Get week-over-week trends
  const { data: weekOverWeekTrends, isLoading: trendsLoading } = useQuery<SalesTrendData>({
    queryKey: [`/api/weekly/sales-trends/week-over-week?weekId=${currentWeek?.id}`],
    enabled: !!currentWeek?.id,
  });

  // Initialize form with existing data
  useEffect(() => {
    if (existingSnapshots.length > 0 && salesSections.length > 0) {
      const formData: Record<string, number> = {};
      const savedFormData: Record<string, number> = {};
      
      salesSections.forEach(section => {
        const snapshot = existingSnapshots.find(s => s.salesSectionId === section.id);
        const dealCount = snapshot?.dealCount || 0;
        formData[section.id] = dealCount;
        savedFormData[section.id] = dealCount;
      });
      
      form.reset(formData);
      setSavedData(savedFormData);
    }
  }, [existingSnapshots, salesSections, form]);

  // Save sales data mutation
  const saveSalesData = useMutation({
    mutationFn: async (data: SalesFormData) => {
      if (!currentWeek?.id) {
        throw new Error('No current week found');
      }

      const promises = Object.entries(data).map(([salesSectionId, dealCount]) =>
        apiRequest('POST', '/api/weekly/sales-snapshots', {
          weekId: currentWeek.id,
          salesSectionId,
          dealCount,
        })
      );

      return Promise.all(promises);
    },
    onSuccess: () => {
      // Invalidate both the snapshots query and trends query
      queryClient.invalidateQueries({ queryKey: ['/api/weekly/sales-snapshots'], type: 'all' });
      queryClient.invalidateQueries({ queryKey: ['/api/weekly/sales-trends'], type: 'all' });
      
      // Update saved data to current form values
      const currentData = form.getValues();
      setSavedData({ ...currentData });
      
      toast({
        title: 'Sales Data Saved',
        description: 'Weekly sales performance data has been saved successfully.',
      });
    },
    onError: (error) => {
      console.error('Error saving sales data:', error);
      toast({
        title: 'Error',
        description: 'Failed to save sales data. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const handleSave = () => {
    const data = form.getValues();
    saveSalesData.mutate(data);
  };

  const getTrendIndicator = (sectionId: string) => {
    if (!weekOverWeekTrends) return null;
    
    const current = weekOverWeekTrends.currentWeek.find(s => s.salesSectionId === sectionId);
    const previous = weekOverWeekTrends.previousWeek.find(s => s.salesSectionId === sectionId);
    
    if (!current || !previous) return null;
    
    const change = current.dealCount - previous.dealCount;
    const isPositive = change > 0;
    const isNegative = change < 0;
    
    if (change === 0) return null;
    
    return (
      <div className={`flex items-center gap-1 text-xs ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
        {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
        <span>{isPositive ? '+' : ''}{change}</span>
      </div>
    );
  };

  const getProgressTowardGoal = (section: SalesSection, currentValue: number) => {
    if (section.goal <= 0) return 0;
    return Math.min((currentValue / section.goal) * 100, 100);
  };

  const hasUnsavedChanges = () => {
    const currentData = form.getValues();
    return Object.keys(currentData).some(key => currentData[key] !== (savedData[key] || 0));
  };

  if (weekLoading || sectionsLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground">Loading sales form...</div>
        </CardContent>
      </Card>
    );
  }

  if (!currentWeek) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground">No active week found</div>
        </CardContent>
      </Card>
    );
  }

  // Separate services and venues with year filtering
  const services = salesSections.filter(s => s.category === 'service' && s.year === activeServiceYear);
  const venues = salesSections.filter(s => s.category === 'venue' && s.year === activeVenueYear);

  // Get available years for each category
  const availableServiceYears = [...new Set(salesSections.filter(s => s.category === 'service').map(s => s.year))].sort();
  const availableVenueYears = [...new Set(salesSections.filter(s => s.category === 'venue').map(s => s.year))].sort();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-brand-primary" />
            Weekly Sales Performance
          </CardTitle>
          <CardDescription>
            Enter deal counts for each service and venue for {currentWeek.title}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSave)} className="space-y-6">
              {/* Services Section */}
              {availableServiceYears.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold flex items-center gap-2">
                      <Camera className="w-5 h-5" />
                      Services
                    </h3>
                    {availableServiceYears.length > 1 && (
                      <div className="flex gap-1 p-1 bg-muted rounded-lg">
                        {availableServiceYears.map((year) => (
                          <Button
                            key={year}
                            variant={activeServiceYear === year ? "default" : "ghost"}
                            size="sm"
                            onClick={() => setActiveServiceYear(year)}
                            className="h-8 px-3 text-sm font-medium transition-all duration-200"
                            data-testid={`button-service-year-${year}`}
                          >
                            {year}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {services.map((section) => {
                      const IconComponent = getCategoryIcon(section.category, section.iconKey);
                      const currentValue = form.watch(section.id) || 0;
                      const progress = getProgressTowardGoal(section, currentValue);
                      
                      return (
                        <Card key={section.id} className="p-4">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <IconComponent className="w-4 h-4" />
                              <span className="font-medium text-sm">{section.label}</span>
                            </div>
                            {getTrendIndicator(section.id)}
                          </div>
                          
                          <FormField
                            control={form.control}
                            name={section.id}
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <Input
                                    {...field}
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    className="text-center"
                                    data-testid={`input-deals-${section.id}`}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          {section.goal > 0 && (
                            <div className="mt-2">
                              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                                <span>Annual Goal</span>
                                <span>{Math.round(progress)}%</span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-1.5">
                                <div 
                                  className="bg-brand-primary h-1.5 rounded-full transition-all duration-300"
                                  style={{ width: `${Math.min(progress, 100)}%` }}
                                />
                              </div>
                              <div className="text-xs text-muted-foreground mt-1 text-right">
                                Target: {section.goal}
                              </div>
                            </div>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}

              {availableServiceYears.length > 0 && availableVenueYears.length > 0 && <Separator />}

              {/* Venues Section */}
              {availableVenueYears.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold flex items-center gap-2">
                      <Building2 className="w-5 h-5" />
                      Venues
                    </h3>
                    {availableVenueYears.length > 1 && (
                      <div className="flex gap-1 p-1 bg-muted rounded-lg">
                        {availableVenueYears.map((year) => (
                          <Button
                            key={year}
                            variant={activeVenueYear === year ? "default" : "ghost"}
                            size="sm"
                            onClick={() => setActiveVenueYear(year)}
                            className="h-8 px-3 text-sm font-medium transition-all duration-200"
                            data-testid={`button-venue-year-${year}`}
                          >
                            {year}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {venues.map((section) => {
                      const IconComponent = getCategoryIcon(section.category, section.iconKey);
                      const currentValue = form.watch(section.id) || 0;
                      const progress = getProgressTowardGoal(section, currentValue);
                      
                      return (
                        <Card key={section.id} className="p-4">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <IconComponent className="w-4 h-4" />
                              <span className="font-medium text-sm">{section.label}</span>
                            </div>
                            {getTrendIndicator(section.id)}
                          </div>
                          
                          <FormField
                            control={form.control}
                            name={section.id}
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <Input
                                    {...field}
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    className="text-center"
                                    data-testid={`input-deals-${section.id}`}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          {section.goal > 0 && (
                            <div className="mt-2">
                              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                                <span>Annual Goal</span>
                                <span>{Math.round(progress)}%</span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-1.5">
                                <div 
                                  className="bg-brand-primary h-1.5 rounded-full transition-all duration-300"
                                  style={{ width: `${Math.min(progress, 100)}%` }}
                                />
                              </div>
                              <div className="text-xs text-muted-foreground mt-1 text-right">
                                Target: {section.goal}
                              </div>
                            </div>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-4">
                <Button
                  type="button"
                  onClick={handleSave}
                  disabled={saveSalesData.isPending || !hasUnsavedChanges()}
                  className="min-w-[120px]"
                  data-testid="button-save-sales-data"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saveSalesData.isPending ? 'Saving...' : 'Save Data'}
                </Button>
                
                {hasUnsavedChanges() && (
                  <Badge variant="secondary">
                    Unsaved changes
                  </Badge>
                )}
                
                {!hasUnsavedChanges() && savedData && Object.keys(savedData).length > 0 && (
                  <Badge variant="outline" className="text-green-600">
                    Data saved
                  </Badge>
                )}
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}