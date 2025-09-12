import { useState, useMemo } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import {
  BarChart3,
  Plus,
  Edit,
  Trash2,
  Search,
  Eye,
  EyeOff,
  Calendar,
  TrendingUp,
  TrendingDown,
  Minus,
  Target,
  DollarSign,
  Users,
  Award,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { insertSalesMetricSchema } from '@shared/schema';
import { z } from 'zod';

// Form validation schema extending the base insert schema
const metricFormSchema = insertSalesMetricSchema;

type MetricFormData = z.infer<typeof metricFormSchema>;

interface SalesMetric {
  id: string;
  title: string;
  value: number;
  target?: number;
  format: 'currency' | 'number' | 'percentage';
  trend: 'up' | 'down' | 'neutral';
  trendValue: number;
  description?: string;
  category: 'revenue' | 'bookings' | 'leads' | 'performance';
  period?: string;
  visible: boolean;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
}

const MetricsTab = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState<SalesMetric | null>(null);
  const { toast } = useToast();

  // Fetch metrics with admin visibility (includes hidden items)
  const { data: metrics = [], isLoading } = useQuery<SalesMetric[]>({
    queryKey: ['/api/metrics', { visible: undefined, limit: 100 }],
  });

  // Filter metrics based on search and category
  const filteredMetrics = useMemo(() => {
    return metrics.filter(metric => {
      const matchesSearch = searchQuery === '' || 
        metric.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (metric.description && metric.description.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory = categoryFilter === 'all' || metric.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [metrics, searchQuery, categoryFilter]);

  // Create metric mutation
  const createMutation = useMutation({
    mutationFn: (data: MetricFormData) => apiRequest('/api/metrics', {
      method: 'POST',
      body: data,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/metrics'] });
      setIsCreateDialogOpen(false);
      toast({
        title: "Success",
        description: "Metric created successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create metric.",
        variant: "destructive",
      });
    },
  });

  // Update metric mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<MetricFormData> }) => 
      apiRequest(`/api/metrics/${id}`, {
        method: 'PATCH',
        body: data,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/metrics'] });
      setIsEditDialogOpen(false);
      setSelectedMetric(null);
      toast({
        title: "Success",
        description: "Metric updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update metric.",
        variant: "destructive",
      });
    },
  });

  // Delete metric mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/metrics/${id}`, {
      method: 'DELETE',
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/metrics'] });
      setIsDeleteDialogOpen(false);
      setSelectedMetric(null);
      toast({
        title: "Success",
        description: "Metric deleted successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete metric.",
        variant: "destructive",
      });
    },
  });

  // Toggle visibility mutation
  const toggleVisibilityMutation = useMutation({
    mutationFn: ({ id, visible }: { id: string; visible: boolean }) => 
      apiRequest(`/api/metrics/${id}`, {
        method: 'PATCH',
        body: { visible },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/metrics'] });
      toast({
        title: "Success",
        description: "Visibility updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update visibility.",
        variant: "destructive",
      });
    },
  });

  // Form setup
  const createForm = useForm<MetricFormData>({
    resolver: zodResolver(metricFormSchema),
    defaultValues: {
      title: '',
      value: 0,
      target: 0,
      format: 'number',
      trend: 'neutral',
      trendValue: 0,
      description: '',
      category: 'performance',
      period: 'month',
      visible: true,
      orderIndex: 0,
    },
  });

  const editForm = useForm<MetricFormData>({
    resolver: zodResolver(metricFormSchema),
    defaultValues: {
      title: '',
      value: 0,
      target: 0,
      format: 'number',
      trend: 'neutral',
      trendValue: 0,
      description: '',
      category: 'performance',
      period: 'month',
      visible: true,
      orderIndex: 0,
    },
  });

  const handleCreate = (data: MetricFormData) => {
    createMutation.mutate(data);
  };

  const handleEdit = (metric: SalesMetric) => {
    setSelectedMetric(metric);
    editForm.reset({
      title: metric.title,
      value: metric.value,
      target: metric.target || 0,
      format: metric.format,
      trend: metric.trend,
      trendValue: metric.trendValue,
      description: metric.description || '',
      category: metric.category,
      period: metric.period || 'month',
      visible: metric.visible,
      orderIndex: metric.orderIndex,
    });
    setIsEditDialogOpen(true);
  };

  const handleEditSubmit = (data: MetricFormData) => {
    if (selectedMetric) {
      updateMutation.mutate({ id: selectedMetric.id, data });
    }
  };

  const handleDelete = (metric: SalesMetric) => {
    setSelectedMetric(metric);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (selectedMetric) {
      deleteMutation.mutate(selectedMetric.id);
    }
  };

  const handleToggleVisibility = (metric: SalesMetric) => {
    toggleVisibilityMutation.mutate({ 
      id: metric.id, 
      visible: !metric.visible 
    });
  };

  const categoryOptions = [
    { value: 'all', label: 'All Categories' },
    { value: 'revenue', label: 'Revenue' },
    { value: 'bookings', label: 'Bookings' },
    { value: 'leads', label: 'Leads' },
    { value: 'performance', label: 'Performance' },
  ];

  const formatOptions = [
    { value: 'currency', label: 'Currency ($)' },
    { value: 'number', label: 'Number' },
    { value: 'percentage', label: 'Percentage (%)' },
  ];

  const trendOptions = [
    { value: 'up', label: 'Trending Up' },
    { value: 'down', label: 'Trending Down' },
    { value: 'neutral', label: 'Neutral' },
  ];

  const periodOptions = [
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
    { value: 'quarter', label: 'Quarter' },
    { value: 'year', label: 'Year' },
  ];

  const formatValue = (value: number, format: string) => {
    switch (format) {
      case 'currency':
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
        }).format(value);
      case 'percentage':
        return `${value}%`;
      default:
        return new Intl.NumberFormat('en-US').format(value);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'revenue':
        return DollarSign;
      case 'bookings':
        return Calendar;
      case 'leads':
        return Users;
      case 'performance':
        return Award;
      default:
        return BarChart3;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'revenue':
        return 'bg-green-100 text-green-800';
      case 'bookings':
        return 'bg-blue-100 text-blue-800';
      case 'leads':
        return 'bg-purple-100 text-purple-800';
      case 'performance':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return TrendingUp;
      case 'down':
        return TrendingDown;
      default:
        return Minus;
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'up':
        return 'text-green-600';
      case 'down':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const MetricForm = ({ form, onSubmit, submitText }: {
    form: any;
    onSubmit: (data: MetricFormData) => void;
    submitText: string;
  }) => (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Metric Title *</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="Enter metric title..." 
                    {...field}
                    data-testid="input-metric-title"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Category *</FormLabel>
                <FormControl>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger data-testid="select-metric-category">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryOptions.slice(1).map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField
            control={form.control}
            name="value"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Current Value *</FormLabel>
                <FormControl>
                  <Input 
                    type="number"
                    step="0.01"
                    placeholder="Enter current value..." 
                    {...field}
                    onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                    data-testid="input-metric-value"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="target"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Target Value</FormLabel>
                <FormControl>
                  <Input 
                    type="number"
                    step="0.01"
                    placeholder="Enter target value..." 
                    {...field}
                    onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                    data-testid="input-metric-target"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="format"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Format *</FormLabel>
                <FormControl>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger data-testid="select-metric-format">
                      <SelectValue placeholder="Select format" />
                    </SelectTrigger>
                    <SelectContent>
                      {formatOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField
            control={form.control}
            name="trend"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Trend *</FormLabel>
                <FormControl>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger data-testid="select-metric-trend">
                      <SelectValue placeholder="Select trend" />
                    </SelectTrigger>
                    <SelectContent>
                      {trendOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="trendValue"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Trend Value *</FormLabel>
                <FormControl>
                  <Input 
                    type="number"
                    step="0.01"
                    placeholder="Enter trend value..." 
                    {...field}
                    onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                    data-testid="input-metric-trend-value"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="period"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Period</FormLabel>
                <FormControl>
                  <Select value={field.value || 'month'} onValueChange={field.onChange}>
                    <SelectTrigger data-testid="select-metric-period">
                      <SelectValue placeholder="Select period" />
                    </SelectTrigger>
                    <SelectContent>
                      {periodOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter metric description..."
                  className="min-h-[80px]"
                  {...field}
                  data-testid="textarea-metric-description"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="visible"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <FormLabel className="text-base">Visible</FormLabel>
                <FormDescription>
                  Show this metric to all users
                </FormDescription>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  data-testid="switch-metric-visible"
                />
              </FormControl>
            </FormItem>
          )}
        />

        <Separator />

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setIsCreateDialogOpen(false);
              setIsEditDialogOpen(false);
            }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={createMutation.isPending || updateMutation.isPending}
            data-testid="button-save-metric"
          >
            {(createMutation.isPending || updateMutation.isPending) && (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
            )}
            {submitText}
          </Button>
        </div>
      </form>
    </Form>
  );

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Sales Metrics</h2>
          <p className="text-muted-foreground">
            Track performance data and key performance indicators
          </p>
        </div>
        <Button 
          onClick={() => setIsCreateDialogOpen(true)}
          className="self-start"
          data-testid="button-create-metric"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Metric
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Label htmlFor="search">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Search metrics..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-metrics"
                />
              </div>
            </div>
            <div className="sm:w-48">
              <Label htmlFor="category-filter">Category</Label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger data-testid="select-filter-category">
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                  {categoryOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Metrics Grid */}
      <div className="space-y-4">
        {isLoading ? (
          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading metrics...</p>
              </div>
            </CardContent>
          </Card>
        ) : filteredMetrics.length === 0 ? (
          <Card>
            <CardContent className="p-6">
              <div className="text-center text-muted-foreground">
                <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium mb-2">No metrics found</p>
                <p>
                  {searchQuery || categoryFilter !== 'all'
                    ? 'Try adjusting your filters'
                    : 'Add your first metric to get started'
                  }
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence>
              {filteredMetrics.map((metric) => {
                const CategoryIcon = getCategoryIcon(metric.category);
                const TrendIcon = getTrendIcon(metric.trend);
                const progress = metric.target ? (metric.value / metric.target) * 100 : 0;

                return (
                  <motion.div
                    key={metric.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Card className={`h-full ${!metric.visible ? 'opacity-60' : ''}`}>
                      <CardHeader className="pb-3">
                        <div className="flex justify-between items-start gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <CategoryIcon className="w-5 h-5 text-muted-foreground" />
                              <CardTitle className="text-lg truncate">{metric.title}</CardTitle>
                              {!metric.visible && (
                                <EyeOff className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                              )}
                            </div>
                            <Badge className={getCategoryColor(metric.category)}>
                              {categoryOptions.find(c => c.value === metric.category)?.label}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleToggleVisibility(metric)}
                              disabled={toggleVisibilityMutation.isPending}
                              data-testid={`button-toggle-visibility-${metric.id}`}
                            >
                              {metric.visible ? (
                                <Eye className="w-4 h-4" />
                              ) : (
                                <EyeOff className="w-4 h-4" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(metric)}
                              data-testid={`button-edit-metric-${metric.id}`}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(metric)}
                              data-testid={`button-delete-metric-${metric.id}`}
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="text-center">
                          <div className="text-3xl font-bold text-foreground">
                            {formatValue(metric.value, metric.format)}
                          </div>
                          {metric.target && (
                            <div className="text-sm text-muted-foreground">
                              Target: {formatValue(metric.target, metric.format)}
                            </div>
                          )}
                        </div>

                        {metric.target && (
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Progress</span>
                              <span className="font-medium">{Math.round(progress)}%</span>
                            </div>
                            <Progress value={progress} className="h-2" />
                          </div>
                        )}

                        <div className="flex items-center justify-center gap-2">
                          <TrendIcon className={`w-4 h-4 ${getTrendColor(metric.trend)}`} />
                          <span className={`text-sm font-medium ${getTrendColor(metric.trend)}`}>
                            {metric.trendValue > 0 && '+'}
                            {formatValue(metric.trendValue, metric.format === 'percentage' ? 'percentage' : 'number')}
                            {metric.format !== 'percentage' && metric.trend !== 'neutral' && ' change'}
                          </span>
                        </div>

                        {metric.description && (
                          <p className="text-sm text-muted-foreground text-center">
                            {metric.description}
                          </p>
                        )}

                        <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {metric.period || 'month'}
                          </span>
                          <span>
                            {format(new Date(metric.createdAt), 'MMM d')}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Create Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Metric</DialogTitle>
            <DialogDescription>
              Add a new performance metric to track progress.
            </DialogDescription>
          </DialogHeader>
          <MetricForm
            form={createForm}
            onSubmit={handleCreate}
            submitText="Add Metric"
          />
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Metric</DialogTitle>
            <DialogDescription>
              Update the metric information and values.
            </DialogDescription>
          </DialogHeader>
          <MetricForm
            form={editForm}
            onSubmit={handleEditSubmit}
            submitText="Save Changes"
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Metric</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{selectedMetric?.title}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete-metric"
            >
              {deleteMutation.isPending && (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              )}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default MetricsTab;