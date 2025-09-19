import { useState, useRef, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/input';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { useIsMobile } from '@/hooks/use-mobile';
import {
  Plus,
  Target,
  TrendingUp,
  Users,
  MapPin,
  Loader2,
  Building2,
  Camera,
  Video,
  Trash2,
  Settings,
  Calendar,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  useSalesSections, 
  useUpdateSalesSection, 
  useCreateSalesSection, 
  useDeleteSalesSection 
} from '@/hooks/useData';
import type { SalesSection, InsertSalesSection } from '@shared/schema';

// Form schemas
const serviceFormSchema = z.object({
  label: z.string().min(1, 'Label is required'),
  sectionId: z.string().min(1, 'Section ID is required'),
  goal: z.number().min(0, 'Goal must be 0 or greater'),
  market: z.enum(['mn', 'national'], { required_error: 'Market is required' }),
  colorToken: z.enum(['primary', 'teal', 'charcoal', 'gray']).default('primary'),
  iconKey: z.string().default('auto'),
  visible: z.boolean().default(true),
});

const venueFormSchema = z.object({
  label: z.string().min(1, 'Label is required'),
  sectionId: z.string().min(1, 'Section ID is required'),
  goal: z.number().min(0, 'Goal must be 0 or greater'),
  colorToken: z.enum(['primary', 'teal', 'charcoal', 'gray']).default('primary'),
  iconKey: z.string().default('auto'),
  visible: z.boolean().default(true),
});

type ServiceFormData = z.infer<typeof serviceFormSchema>;
type VenueFormData = z.infer<typeof venueFormSchema>;

const SalesTab = () => {
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [activeView, setActiveView] = useState<'services' | 'venues'>('services');
  const [selectedMarket, setSelectedMarket] = useState<'mn' | 'national' | 'all'>('all');
  const [selectedYear, setSelectedYear] = useState<2025 | 2026>(2025);
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  
  // Panel states - now responsive
  const [showServicesPanel, setShowServicesPanel] = useState<boolean>(false);
  const [showYearPanel, setShowYearPanel] = useState<boolean>(false);
  
  // Refs for click-outside functionality on desktop
  const filterContainerRef = useRef<HTMLDivElement>(null);
  
  // Dialog states
  const [showAddDialog, setShowAddDialog] = useState<boolean>(false);
  const [showEditDialog, setShowEditDialog] = useState<boolean>(false);
  const [editingSection, setEditingSection] = useState<SalesSection | null>(null);
  const [deleteItem, setDeleteItem] = useState<SalesSection | null>(null);
  
  // Fetch real data from API with proper typing
  const { data: salesSections, isLoading, error } = useSalesSections({
    category: activeView === 'services' ? 'service' : 'venue',
    year: selectedYear,
    market: activeView === 'services' && selectedMarket !== 'all' ? selectedMarket : undefined,
  });
  
  const updateMutation = useUpdateSalesSection();
  const createMutation = useCreateSalesSection();
  const deleteMutation = useDeleteSalesSection();

  const currentData: SalesSection[] = salesSections || [];

  // Click-outside-to-close functionality (desktop only)
  useEffect(() => {
    if (isMobile) return; // Skip on mobile since we use Sheet components
    
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      
      // Check if click is outside the entire filter system
      if (filterContainerRef.current && !filterContainerRef.current.contains(target)) {
        // Close both panels if clicking completely outside
        setShowServicesPanel(false);
        setShowYearPanel(false);
      } else {
        // Smart behavior: allow simultaneous panels but close individually when needed
        const servicesPanel = document.querySelector('[data-testid="panel-services-market"]');
        const yearPanel = document.querySelector('[data-testid="panel-year-selection"]');
        
        // Close services panel if clicking on year trigger while services is open
        const yearButton = document.querySelector('[data-testid="button-toggle-year-panel"]');
        if (showServicesPanel && yearButton && yearButton.contains(target)) {
          // Keep services open, allow year to toggle
        }
        
        // Close year panel if clicking on services trigger while year is open  
        const servicesButton = document.querySelector('[data-testid="button-toggle-services-panel"]');
        if (showYearPanel && servicesButton && servicesButton.contains(target)) {
          // Keep year open, allow services to toggle
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMobile, showServicesPanel, showYearPanel]);

  // Keyboard accessibility - Escape key to close panels
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowServicesPanel(false);
        setShowYearPanel(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Forms
  const serviceForm = useForm<ServiceFormData>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: {
      label: '',
      sectionId: '',
      goal: 0,
      market: 'mn',
      colorToken: 'primary',
      iconKey: 'auto',
      visible: true,
    },
  });

  const venueForm = useForm<VenueFormData>({
    resolver: zodResolver(venueFormSchema),
    defaultValues: {
      label: '',
      sectionId: '',
      goal: 0,
      colorToken: 'primary',
      iconKey: 'auto',
      visible: true,
    },
  });

  // Edit forms
  const editServiceForm = useForm<ServiceFormData>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: {
      label: '',
      sectionId: '',
      goal: 0,
      market: 'mn',
      colorToken: 'primary',
      iconKey: 'auto',
      visible: true,
    },
  });

  const editVenueForm = useForm<VenueFormData>({
    resolver: zodResolver(venueFormSchema),
    defaultValues: {
      label: '',
      sectionId: '',
      goal: 0,
      colorToken: 'primary',
      iconKey: 'auto',
      visible: true,
    },
  });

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
        description: error instanceof Error ? error.message : "Failed to update the actual value",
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

  // Add handlers
  const handleAddClick = () => {
    // Reset forms
    serviceForm.reset();
    venueForm.reset();
    setShowAddDialog(true);
  };

  // Edit handlers
  const handleEditClick = (item: SalesSection) => {
    setEditingSection(item);
    
    if (item.category === 'service') {
      editServiceForm.reset({
        label: item.label,
        sectionId: item.sectionId,
        goal: item.goal,
        market: item.market as 'mn' | 'national',
        colorToken: item.colorToken as 'primary' | 'teal' | 'charcoal' | 'gray',
        iconKey: item.iconKey || 'auto',
        visible: item.visible,
      });
    } else {
      editVenueForm.reset({
        label: item.label,
        sectionId: item.sectionId,
        goal: item.goal,
        colorToken: item.colorToken as 'primary' | 'teal' | 'charcoal' | 'gray',
        iconKey: item.iconKey || 'auto',
        visible: item.visible,
      });
    }
    
    setShowEditDialog(true);
  };

  const handleServiceSubmit = async (data: ServiceFormData) => {
    try {
      const newSection: Omit<InsertSalesSection, 'id' | 'createdAt' | 'updatedAt'> = {
        ...data,
        category: 'service' as const,
        year: selectedYear,
        actual: 0,
        computed: false,
      };

      await createMutation.mutateAsync(newSection);
      
      toast({
        title: "Service Added",
        description: `${data.label} has been added successfully`,
      });
      
      setShowAddDialog(false);
      serviceForm.reset();
    } catch (error) {
      toast({
        title: "Failed to Add Service",
        description: error instanceof Error ? error.message : "There was an error adding the service. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleVenueSubmit = async (data: VenueFormData) => {
    try {
      const { ...venueData } = data;
      const newSection: Omit<InsertSalesSection, 'id' | 'createdAt' | 'updatedAt'> = {
        ...venueData,
        category: 'venue' as const,
        year: selectedYear,
        // Omit market field entirely for venues
        actual: 0,
        computed: false,
      };

      await createMutation.mutateAsync(newSection);
      
      toast({
        title: "Venue Added",
        description: `${data.label} has been added successfully`,
      });
      
      setShowAddDialog(false);
      venueForm.reset();
    } catch (error) {
      toast({
        title: "Failed to Add Venue",
        description: error instanceof Error ? error.message : "There was an error adding the venue. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Edit submission handlers
  const handleEditServiceSubmit = async (data: ServiceFormData) => {
    if (!editingSection) return;
    
    try {
      const updates = {
        label: data.label,
        sectionId: data.sectionId,
        goal: data.goal,
        market: data.market,
        colorToken: data.colorToken,
        iconKey: data.iconKey,
        visible: data.visible,
      };

      await updateMutation.mutateAsync({
        id: editingSection.id,
        updates
      });
      
      toast({
        title: "Service Updated",
        description: `${data.label} has been updated successfully`,
      });
      
      setShowEditDialog(false);
      setEditingSection(null);
      editServiceForm.reset();
    } catch (error) {
      toast({
        title: "Failed to Update Service",
        description: error instanceof Error ? error.message : "There was an error updating the service. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleEditVenueSubmit = async (data: VenueFormData) => {
    if (!editingSection) return;
    
    try {
      const updates = {
        label: data.label,
        sectionId: data.sectionId,
        goal: data.goal,
        colorToken: data.colorToken,
        iconKey: data.iconKey,
        visible: data.visible,
      };

      await updateMutation.mutateAsync({
        id: editingSection.id,
        updates
      });
      
      toast({
        title: "Venue Updated",
        description: `${data.label} has been updated successfully`,
      });
      
      setShowEditDialog(false);
      setEditingSection(null);
      editVenueForm.reset();
    } catch (error) {
      toast({
        title: "Failed to Update Venue",
        description: error instanceof Error ? error.message : "There was an error updating the venue. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Delete handlers
  const handleDeleteClick = (item: SalesSection) => {
    setDeleteItem(item);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteItem) return;

    try {
      await deleteMutation.mutateAsync(deleteItem.id);
      
      toast({
        title: "Deleted Successfully",
        description: `${deleteItem.label} has been deleted`,
      });
      
      setDeleteItem(null);
    } catch (error) {
      toast({
        title: "Delete Failed",
        description: error instanceof Error ? error.message : "Failed to delete the item. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Auto-generate section ID based on label
  const generateSectionId = (label: string, category: 'service' | 'venue'): string => {
    const sanitized = label.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const year = selectedYear;
    if (category === 'service') {
      return `${sanitized}_${year}_mn`;
    } else {
      return `${sanitized}_${year}`;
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
            <p className="text-sm text-muted-foreground">{error instanceof Error ? error.message : 'An unknown error occurred'}</p>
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
            Configure sales sections, set annual goals, and update actual numbers.
          </p>
        </div>
      </div>

      {/* Slide-out Filter System */}
      <div className="relative" ref={filterContainerRef}>
        <div className="flex items-center gap-4">
          {/* Primary Services/Venues Toggle */}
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

          {/* Filter Icon Triggers */}
          <div className="flex flex-col gap-2 ml-6">
            {/* Services Panel Trigger - Only show when Services is selected */}
            {activeView === 'services' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.2 }}
                className="relative flex items-center gap-2"
              >
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowServicesPanel(!showServicesPanel)}
                  data-testid="button-toggle-services-panel"
                  aria-label="Toggle services filter panel"
                >
                  <Settings className="w-4 h-4" />
                </Button>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground min-w-20">
                    {selectedMarket === 'all' ? 'All Markets' : selectedMarket.toUpperCase()}
                  </span>
                  {showServicesPanel && (
                    <div className="w-2 h-2 rounded-full bg-brand-primary animate-pulse" />
                  )}
                </div>
                
                {/* Services Market Panel - Desktop - Positioned relative to this trigger */}
                {!isMobile && (
                  <AnimatePresence>
                    {showServicesPanel && (
                      <motion.div
                        initial={{ opacity: 0, x: -24, scale: 0.92 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: -24, scale: 0.92 }}
                        transition={{ duration: 0.25, ease: "easeOut" }}
                        className="absolute left-full top-0 ml-4 bg-card border border-border rounded-lg shadow-lg p-4 min-w-64 max-w-sm z-20"
                        data-testid="panel-services-market"
                      >
                        <div className="space-y-3">
                          <h4 className="text-base font-semibold text-foreground mb-4">Market Selection</h4>
                          <div className="flex flex-col gap-2">
                            <Button
                              variant={selectedMarket === 'all' ? 'default' : 'ghost'}
                              size="sm"
                              onClick={() => {
                                setSelectedMarket('all');
                                setShowServicesPanel(false);
                              }}
                              className="justify-start px-4 py-2 h-9 text-sm"
                              data-testid="button-market-all"
                            >
                              All Markets
                            </Button>
                            <Button
                              variant={selectedMarket === 'mn' ? 'default' : 'ghost'}
                              size="sm"
                              onClick={() => {
                                setSelectedMarket('mn');
                                setShowServicesPanel(false);
                              }}
                              className="justify-start px-4 py-2 h-9 text-sm"
                              data-testid="button-market-mn"
                            >
                              <MapPin className="w-4 h-4 mr-3" />
                              Minnesota
                            </Button>
                            <Button
                              variant={selectedMarket === 'national' ? 'default' : 'ghost'}
                              size="sm"
                              onClick={() => {
                                setSelectedMarket('national');
                                setShowServicesPanel(false);
                              }}
                              className="justify-start px-4 py-2 h-9 text-sm"
                              data-testid="button-market-national"
                            >
                              National
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                )}
              </motion.div>
            )}

            {/* Year Panel Trigger */}
            <div className="relative flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowYearPanel(!showYearPanel)}
                data-testid="button-toggle-year-panel"
                aria-label="Toggle year filter panel"
              >
                <Calendar className="w-4 h-4" />
              </Button>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground min-w-12">
                  {selectedYear}
                </span>
                {showYearPanel && (
                  <div className="w-2 h-2 rounded-full bg-brand-primary animate-pulse" />
                )}
              </div>
              
              {/* Year Selection Panel - Desktop - Positioned relative to this trigger */}
              {!isMobile && (
                <AnimatePresence>
                  {showYearPanel && (
                    <motion.div
                      initial={{ opacity: 0, x: -20, scale: 0.94 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -20, scale: 0.94 }}
                      transition={{ duration: 0.22, ease: "easeOut", delay: showServicesPanel ? 0.08 : 0 }}
                      className="absolute left-full top-0 ml-4 bg-card border border-border rounded-lg shadow-lg p-3 min-w-44 max-w-xs z-20"
                      data-testid="panel-year-selection"
                    >
                      <div className="space-y-2">
                        <h4 className="text-sm font-medium text-foreground mb-3">Year</h4>
                        <div className="flex flex-col gap-1">
                          <Button
                            variant={selectedYear === 2025 ? 'default' : 'ghost'}
                            size="sm"
                            onClick={() => {
                              setSelectedYear(2025);
                              setShowYearPanel(false);
                            }}
                            className="justify-start px-3 py-1.5 h-8 text-xs"
                            data-testid="button-year-2025"
                          >
                            2025
                          </Button>
                          <Button
                            variant={selectedYear === 2026 ? 'default' : 'ghost'}
                            size="sm"
                            onClick={() => {
                              setSelectedYear(2026);
                              setShowYearPanel(false);
                            }}
                            className="justify-start px-3 py-1.5 h-8 text-xs"
                            data-testid="button-year-2026"
                          >
                            2026
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              )}
            </div>
          </div>

          {/* Add Button */}
          <div className="ml-auto">
            <Button 
              size="sm" 
              onClick={handleAddClick}
              data-testid={`button-add-${activeView === 'services' ? 'service' : 'venue'}`}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add {activeView === 'services' ? 'Service' : 'Venue'}
            </Button>
          </div>
        </div>

        {/* Desktop panels are now positioned individually relative to their triggers above */}
      </div>

      {/* Mobile: Sheet Components for Filter Panels */}
      {isMobile && (
        <>
          {/* Services Market Panel - Mobile Sheet */}
          <Sheet open={showServicesPanel && activeView === 'services'} onOpenChange={setShowServicesPanel}>
            <SheetContent side="right" className="w-80">
              <SheetHeader>
                <SheetTitle>Market Selection</SheetTitle>
                <SheetDescription>
                  Choose which market to display services for.
                </SheetDescription>
              </SheetHeader>
              <div className="mt-6 space-y-4">
                <Button
                  variant={selectedMarket === 'all' ? 'default' : 'outline'}
                  onClick={() => {
                    setSelectedMarket('all');
                    setShowServicesPanel(false);
                  }}
                  className="w-full justify-start"
                  data-testid="button-market-all-mobile"
                >
                  All Markets
                </Button>
                <Button
                  variant={selectedMarket === 'mn' ? 'default' : 'outline'}
                  onClick={() => {
                    setSelectedMarket('mn');
                    setShowServicesPanel(false);
                  }}
                  className="w-full justify-start"
                  data-testid="button-market-mn-mobile"
                >
                  <MapPin className="w-4 h-4 mr-2" />
                  Minnesota
                </Button>
                <Button
                  variant={selectedMarket === 'national' ? 'default' : 'outline'}
                  onClick={() => {
                    setSelectedMarket('national');
                    setShowServicesPanel(false);
                  }}
                  className="w-full justify-start"
                  data-testid="button-market-national-mobile"
                >
                  National
                </Button>
              </div>
            </SheetContent>
          </Sheet>

          {/* Year Selection Panel - Mobile Sheet */}
          <Sheet open={showYearPanel} onOpenChange={setShowYearPanel}>
            <SheetContent side="right" className="w-80">
              <SheetHeader>
                <SheetTitle>Year Selection</SheetTitle>
                <SheetDescription>
                  Choose which year to display data for.
                </SheetDescription>
              </SheetHeader>
              <div className="mt-6 space-y-4">
                <Button
                  variant={selectedYear === 2025 ? 'default' : 'outline'}
                  onClick={() => {
                    setSelectedYear(2025);
                    setShowYearPanel(false);
                  }}
                  className="w-full justify-start"
                  data-testid="button-year-2025-mobile"
                >
                  2025
                </Button>
                <Button
                  variant={selectedYear === 2026 ? 'default' : 'outline'}
                  onClick={() => {
                    setSelectedYear(2026);
                    setShowYearPanel(false);
                  }}
                  className="w-full justify-start"
                  data-testid="button-year-2026-mobile"
                >
                  2026
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </>
      )}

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
                          onClick={() => handleEditClick(item)}
                          data-testid={`button-edit-${item.id}`}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteClick(item)}
                          className="text-red-600 hover:text-red-700"
                          data-testid={`button-delete-${item.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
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
                  {currentData.length > 0 ? (
                    (currentData.reduce((sum, item) => sum + item.actual, 0) /
                    currentData.reduce((sum, item) => sum + item.goal, 0)) * 100
                  ).toFixed(0) : '0'}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {activeView === 'services' ? (
                <>
                  <Camera className="w-5 h-5" />
                  Add New Service
                </>
              ) : (
                <>
                  <Building2 className="w-5 h-5" />
                  Add New Venue
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              Create a new {activeView === 'services' ? 'service' : 'venue'} entry for {selectedYear} goal tracking.
            </DialogDescription>
          </DialogHeader>

          {activeView === 'services' ? (
            <Form {...serviceForm}>
              <form onSubmit={serviceForm.handleSubmit(handleServiceSubmit)} className="space-y-4">
                <FormField
                  control={serviceForm.control}
                  name="label"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Service Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Photography" 
                          {...field}
                          onChange={(e) => {
                            field.onChange(e);
                            // Auto-generate section ID
                            const sectionId = generateSectionId(e.target.value, 'service');
                            serviceForm.setValue('sectionId', sectionId);
                          }}
                          data-testid="input-service-label"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={serviceForm.control}
                  name="sectionId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Section ID</FormLabel>
                      <FormControl>
                        <Input placeholder={`photo_${selectedYear}_mn`} {...field} data-testid="input-service-section-id" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={serviceForm.control}
                  name="goal"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Annual Goal</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="0" 
                          placeholder="500" 
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          data-testid="input-service-goal"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={serviceForm.control}
                  name="market"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Market</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-service-market">
                            <SelectValue placeholder="Select market" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="mn">Minnesota</SelectItem>
                          <SelectItem value="national">National</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={serviceForm.control}
                  name="colorToken"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Color Theme</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-service-color">
                            <SelectValue placeholder="Select color" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="primary">Primary</SelectItem>
                          <SelectItem value="teal">Teal</SelectItem>
                          <SelectItem value="charcoal">Charcoal</SelectItem>
                          <SelectItem value="gray">Gray</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-2 pt-4">
                  <Button type="submit" disabled={createMutation.isPending} data-testid="button-save-service">
                    {createMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Add Service
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setShowAddDialog(false)}
                    data-testid="button-cancel-service"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Form>
          ) : (
            <Form {...venueForm}>
              <form onSubmit={venueForm.handleSubmit(handleVenueSubmit)} className="space-y-4">
                <FormField
                  control={venueForm.control}
                  name="label"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Venue Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Edward Anne Estate" 
                          {...field}
                          onChange={(e) => {
                            field.onChange(e);
                            // Auto-generate section ID
                            const sectionId = generateSectionId(e.target.value, 'venue');
                            venueForm.setValue('sectionId', sectionId);
                          }}
                          data-testid="input-venue-label"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={venueForm.control}
                  name="sectionId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Section ID</FormLabel>
                      <FormControl>
                        <Input placeholder={`edward_anne_estate_${selectedYear}`} {...field} data-testid="input-venue-section-id" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={venueForm.control}
                  name="goal"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Annual Goal</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="0" 
                          placeholder="250" 
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          data-testid="input-venue-goal"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={venueForm.control}
                  name="colorToken"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Color Theme</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-venue-color">
                            <SelectValue placeholder="Select color" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="primary">Primary</SelectItem>
                          <SelectItem value="teal">Teal</SelectItem>
                          <SelectItem value="charcoal">Charcoal</SelectItem>
                          <SelectItem value="gray">Gray</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-2 pt-4">
                  <Button type="submit" disabled={createMutation.isPending} data-testid="button-save-venue">
                    {createMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Add Venue
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setShowAddDialog(false)}
                    data-testid="button-cancel-venue"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {editingSection?.category === 'service' ? (
                <>
                  <Camera className="w-5 h-5" />
                  Edit Service
                </>
              ) : (
                <>
                  <Building2 className="w-5 h-5" />
                  Edit Venue
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              Update the {editingSection?.category === 'service' ? 'service' : 'venue'} details and settings.
            </DialogDescription>
          </DialogHeader>

          {editingSection?.category === 'service' ? (
            <Form {...editServiceForm}>
              <form onSubmit={editServiceForm.handleSubmit(handleEditServiceSubmit)} className="space-y-4">
                <FormField
                  control={editServiceForm.control}
                  name="label"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Service Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Photography" 
                          {...field}
                          data-testid="input-edit-service-label"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editServiceForm.control}
                  name="sectionId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Section ID</FormLabel>
                      <FormControl>
                        <Input placeholder="photo_2025_mn" {...field} data-testid="input-edit-service-section-id" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editServiceForm.control}
                  name="goal"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Annual Goal</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="0" 
                          placeholder="500" 
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          data-testid="input-edit-service-goal"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editServiceForm.control}
                  name="market"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Market</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-edit-service-market">
                            <SelectValue placeholder="Select market" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="mn">Minnesota</SelectItem>
                          <SelectItem value="national">National</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editServiceForm.control}
                  name="colorToken"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Color Theme</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-edit-service-color">
                            <SelectValue placeholder="Select color" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="primary">Primary</SelectItem>
                          <SelectItem value="teal">Teal</SelectItem>
                          <SelectItem value="charcoal">Charcoal</SelectItem>
                          <SelectItem value="gray">Gray</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-2 pt-4">
                  <Button type="submit" disabled={updateMutation.isPending} data-testid="button-save-edit-service">
                    {updateMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Save Changes
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setShowEditDialog(false)}
                    data-testid="button-cancel-edit-service"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Form>
          ) : (
            <Form {...editVenueForm}>
              <form onSubmit={editVenueForm.handleSubmit(handleEditVenueSubmit)} className="space-y-4">
                <FormField
                  control={editVenueForm.control}
                  name="label"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Venue Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Edward Anne Estate" 
                          {...field}
                          data-testid="input-edit-venue-label"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editVenueForm.control}
                  name="sectionId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Section ID</FormLabel>
                      <FormControl>
                        <Input placeholder="edward_anne_estate_2025" {...field} data-testid="input-edit-venue-section-id" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editVenueForm.control}
                  name="goal"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Annual Goal</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="0" 
                          placeholder="250" 
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          data-testid="input-edit-venue-goal"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editVenueForm.control}
                  name="colorToken"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Color Theme</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-edit-venue-color">
                            <SelectValue placeholder="Select color" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="primary">Primary</SelectItem>
                          <SelectItem value="teal">Teal</SelectItem>
                          <SelectItem value="charcoal">Charcoal</SelectItem>
                          <SelectItem value="gray">Gray</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-2 pt-4">
                  <Button type="submit" disabled={updateMutation.isPending} data-testid="button-save-edit-venue">
                    {updateMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Save Changes
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setShowEditDialog(false)}
                    data-testid="button-cancel-edit-venue"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteItem} onOpenChange={() => setDeleteItem(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "{deleteItem?.label}" and all its data. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteConfirm}
              className="bg-red-600 hover:bg-red-700"
              data-testid="button-confirm-delete"
            >
              {deleteMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default SalesTab;