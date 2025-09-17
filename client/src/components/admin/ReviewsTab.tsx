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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Star,
  Plus,
  Edit,
  Trash2,
  Search,
  Calendar,
  User,
  MapPin,
  Quote,
  Upload,
  FileText,
  Check,
  X,
  AlertCircle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useReviews } from '@/hooks/useData';
import { insertReviewSchema } from '@shared/schema';
import { z } from 'zod';

// Form validation schema extending the base insert schema
const reviewFormSchema = insertReviewSchema.omit({
  eventDate: true,
}).extend({
  eventDate: z.string().optional(),
});

type ReviewFormData = z.infer<typeof reviewFormSchema>;

interface BulkUploadResult {
  success: Review[];
  errors: { row: number; error: string; data?: any }[];
  total: number;
}

interface ParsedReview {
  rating: number;
  content: string;
  clientName: string;
  artistName?: string;
  artistDivision?: string;
  artistMarket?: string;
  eventType: string;
  eventDate?: string;
  featured?: boolean;
  visible?: boolean;
}

interface Review {
  id: string;
  rating: number;
  content: string;
  clientName: string;
  artistName?: string | null;
  artistDivision?: string | null;
  artistMarket?: string | null;
  eventType: string;
  eventDate?: string | null;
  featured: boolean | null;
  visible: boolean;
  orderIndex: number | null;
  createdAt: string;
  updatedAt: string;
}

const ReviewsTab = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [ratingFilter, setRatingFilter] = useState<string>('all');
  const [divisionFilter, setDivisionFilter] = useState<string>('all');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  
  // Bulk upload state
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadFormat, setUploadFormat] = useState<'csv' | 'text'>('csv');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResults, setUploadResults] = useState<BulkUploadResult | null>(null);
  
  const { toast } = useToast();

  // Fetch reviews with admin visibility (includes hidden items)
  const { data: reviews = [], isLoading } = useReviews({ limit: 100 });

  // Filter reviews based on search, rating, and division
  const filteredReviews = useMemo(() => {
    return reviews.filter(review => {
      const matchesSearch = searchQuery === '' || 
        review.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        review.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (review.artistName && review.artistName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        review.eventType.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRating = ratingFilter === 'all' || review.rating === parseInt(ratingFilter);
      const matchesDivision = divisionFilter === 'all' || review.artistDivision === divisionFilter;
      return matchesSearch && matchesRating && matchesDivision;
    });
  }, [reviews, searchQuery, ratingFilter, divisionFilter]);

  // Create review mutation
  const createMutation = useMutation({
    mutationFn: (data: ReviewFormData) => {
      const payload = { ...data };
      if (payload.eventDate && payload.eventDate.trim() !== '') {
        payload.eventDate = new Date(payload.eventDate).toISOString();
      } else {
        payload.eventDate = undefined;
      }
      return apiRequest('POST', '/api/reviews', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reviews'] });
      setIsCreateDialogOpen(false);
      toast({
        title: "Success",
        description: "Review created successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create review.",
        variant: "destructive",
      });
    },
  });

  // Update review mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<ReviewFormData> }) => {
      const payload = { ...data };
      if (payload.eventDate && payload.eventDate.trim() !== '') {
        payload.eventDate = new Date(payload.eventDate).toISOString();
      } else {
        payload.eventDate = undefined;
      }
      return apiRequest('PATCH', `/api/reviews/${id}`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reviews'] });
      setIsEditDialogOpen(false);
      setSelectedReview(null);
      toast({
        title: "Success",
        description: "Review updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update review.",
        variant: "destructive",
      });
    },
  });

  // Delete review mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest('DELETE', `/api/reviews/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reviews'] });
      setIsDeleteDialogOpen(false);
      setSelectedReview(null);
      toast({
        title: "Success",
        description: "Review deleted successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete review.",
        variant: "destructive",
      });
    },
  });

  // Toggle visibility mutation
  const toggleVisibilityMutation = useMutation({
    mutationFn: ({ id, visible }: { id: string; visible: boolean }) => 
      apiRequest('PATCH', `/api/reviews/${id}`, { visible }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reviews'] });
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
  const createForm = useForm<ReviewFormData>({
    resolver: zodResolver(reviewFormSchema),
    defaultValues: {
      rating: 5,
      content: '',
      clientName: '',
      artistName: '',
      artistDivision: '',
      artistMarket: '',
      eventType: '',
      eventDate: '',
      featured: false,
      visible: true,
      orderIndex: 0,
    },
  });

  const editForm = useForm<ReviewFormData>({
    resolver: zodResolver(reviewFormSchema),
    defaultValues: {
      rating: 5,
      content: '',
      clientName: '',
      artistName: '',
      artistDivision: '',
      artistMarket: '',
      eventType: '',
      eventDate: '',
      featured: false,
      visible: true,
      orderIndex: 0,
    },
  });

  const handleCreate = (data: ReviewFormData) => {
    createMutation.mutate(data);
  };

  const handleEdit = (review: Review) => {
    setSelectedReview(review);
    editForm.reset({
      rating: review.rating,
      content: review.content,
      clientName: review.clientName,
      artistName: review.artistName || '',
      artistDivision: review.artistDivision || '',
      artistMarket: review.artistMarket || '',
      eventType: review.eventType,
      eventDate: review.eventDate ? format(new Date(review.eventDate), 'yyyy-MM-dd') : '',
      featured: review.featured,
      visible: review.visible,
      orderIndex: review.orderIndex,
    });
    setIsEditDialogOpen(true);
  };

  const handleEditSubmit = (data: ReviewFormData) => {
    if (selectedReview) {
      updateMutation.mutate({ id: selectedReview.id, data });
    }
  };

  const handleDelete = (review: Review) => {
    setSelectedReview(review);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (selectedReview) {
      deleteMutation.mutate(selectedReview.id);
    }
  };

  const handleToggleVisibility = (review: Review) => {
    toggleVisibilityMutation.mutate({ 
      id: review.id, 
      visible: !review.visible 
    });
  };

  // File parsing functions
  const parseCSV = (content: string): ParsedReview[] => {
    // Handle both CRLF and LF line endings
    const normalizedContent = content.replace(/\r\n/g, '\n').trim();
    const lines = normalizedContent.split('\n');
    
    if (lines.length < 2) {
      throw new Error('CSV file must have at least a header row and one data row');
    }
    
    // Simple CSV parser that handles basic quoted fields
    const parseCSVLine = (line: string): string[] => {
      const values: string[] = [];
      let currentValue = '';
      let inQuotes = false;
      let i = 0;
      
      while (i < line.length) {
        const char = line[i];
        
        if (char === '"') {
          if (inQuotes && line[i + 1] === '"') {
            // Escaped quote
            currentValue += '"';
            i += 2;
          } else {
            inQuotes = !inQuotes;
            i++;
          }
        } else if (char === ',' && !inQuotes) {
          values.push(currentValue.trim());
          currentValue = '';
          i++;
        } else {
          currentValue += char;
          i++;
        }
      }
      values.push(currentValue.trim());
      return values;
    };
    
    const headers = parseCSVLine(lines[0]).map(h => h.toLowerCase());
    
    return lines.slice(1)
      .filter(line => line.trim()) // Remove empty lines
      .map((line, index) => {
        const values = parseCSVLine(line);
        const review: any = {};
        
        headers.forEach((header, i) => {
        const value = values[i] || '';
        switch (header.toLowerCase()) {
          case 'rating':
            review.rating = parseInt(value) || 5;
            break;
          case 'content':
          case 'review':
          case 'review content':
            review.content = value;
            break;
          case 'client name':
          case 'clientname':
          case 'client':
            review.clientName = value;
            break;
          case 'artist name':
          case 'artistname':
          case 'artist':
            review.artistName = value || undefined;
            break;
          case 'artist division':
          case 'artistdivision':
          case 'division':
            review.artistDivision = value || undefined;
            break;
          case 'artist market':
          case 'artistmarket':
          case 'market':
            review.artistMarket = value || undefined;
            break;
          case 'event type':
          case 'eventtype':
          case 'event':
            review.eventType = value || 'Wedding';
            break;
          case 'event date':
          case 'eventdate':
          case 'date':
            review.eventDate = value || undefined;
            break;
          case 'featured':
            review.featured = value.toLowerCase() === 'true' || value === '1';
            break;
          case 'visible':
            review.visible = value.toLowerCase() !== 'false' && value !== '0';
            break;
        }
      });

      // Set defaults
      review.featured = review.featured || false;
      review.visible = review.visible !== undefined ? review.visible : true;
      
      return review;
    });
  };

  const parseText = (content: string): ParsedReview[] => {
    const reviewBlocks = content.trim().split(/\n\s*\n/);
    
    return reviewBlocks.map((block) => {
      const lines = block.trim().split('\n');
      const review: any = {
        rating: 5,
        featured: false,
        visible: true,
        eventType: 'Wedding'
      };
      
      lines.forEach(line => {
        const colonIndex = line.indexOf(':');
        if (colonIndex === -1) {
          if (!review.content && line.trim()) {
            review.content = line.trim();
          }
          return;
        }
        
        const key = line.substring(0, colonIndex).trim().toLowerCase();
        const value = line.substring(colonIndex + 1).trim();
        
        switch (key) {
          case 'rating':
          case 'stars':
            review.rating = parseInt(value) || 5;
            break;
          case 'content':
          case 'review':
          case 'comment':
            review.content = value;
            break;
          case 'client':
          case 'client name':
          case 'name':
            review.clientName = value;
            break;
          case 'artist':
          case 'artist name':
            review.artistName = value || undefined;
            break;
          case 'division':
          case 'artist division':
            review.artistDivision = value || undefined;
            break;
          case 'market':
          case 'artist market':
            review.artistMarket = value || undefined;
            break;
          case 'event':
          case 'event type':
            review.eventType = value || 'Wedding';
            break;
          case 'date':
          case 'event date':
            review.eventDate = value || undefined;
            break;
          case 'featured':
            review.featured = value.toLowerCase() === 'true' || value === 'yes';
            break;
          case 'visible':
            review.visible = value.toLowerCase() !== 'false' && value !== 'no';
            break;
        }
      });
      
      return review;
    });
  };

  // Bulk upload processing
  const processBulkUpload = async (reviews: ParsedReview[]): Promise<BulkUploadResult> => {
    const result: BulkUploadResult = {
      success: [],
      errors: [],
      total: reviews.length
    };

    for (let i = 0; i < reviews.length; i++) {
      try {
        const review = reviews[i];
        
        // Validate required fields
        if (!review.content || !review.clientName) {
          result.errors.push({
            row: i + 1,
            error: 'Missing required fields (content, client name)',
            data: review
          });
          continue;
        }

        // Normalize eventDate to ISO format like single review flow
        const payload = { ...review, orderIndex: 0 };
        if (payload.eventDate && payload.eventDate.trim() !== '') {
          payload.eventDate = new Date(payload.eventDate).toISOString();
        } else {
          payload.eventDate = undefined;
        }

        // Create review with proper error handling
        const response = await apiRequest('POST', '/api/reviews', payload);
        result.success.push(response as unknown as Review);
        
      } catch (error: any) {
        result.errors.push({
          row: i + 1,
          error: error.message || 'Failed to create review',
          data: reviews[i]
        });
      } finally {
        // Always update progress regardless of success/failure
        setUploadProgress(Math.round(((i + 1) / reviews.length) * 100));
      }
    }

    return result;
  };

  const handleBulkUpload = async () => {
    if (!uploadFile) return;

    setIsUploading(true);
    setUploadProgress(0);
    setUploadResults(null);

    try {
      const content = await uploadFile.text();
      let parsedReviews: ParsedReview[];

      if (uploadFormat === 'csv') {
        parsedReviews = parseCSV(content);
      } else {
        parsedReviews = parseText(content);
      }

      const results = await processBulkUpload(parsedReviews);
      setUploadResults(results);
      
      // Refresh the reviews list
      queryClient.invalidateQueries({ queryKey: ['/api/reviews'] });

      toast({
        title: "Bulk Upload Complete",
        description: `${results.success.length} reviews uploaded successfully, ${results.errors.length} errors`,
      });

    } catch (error: any) {
      toast({
        title: "Upload Failed",
        description: error.message || "Failed to process file",
        variant: "destructive",
      });
    }

    setIsUploading(false);
  };

  const ratingOptions = [
    { value: 'all', label: 'All Ratings' },
    { value: '5', label: '5 Stars' },
    { value: '4', label: '4 Stars' },
    { value: '3', label: '3 Stars' },
    { value: '2', label: '2 Stars' },
    { value: '1', label: '1 Star' },
  ];

  const divisionOptions = [
    { value: 'all', label: 'All Divisions' },
    { value: 'Photography', label: 'Photography' },
    { value: 'Videography', label: 'Videography' },
    { value: 'Entertainment', label: 'Entertainment' },
    { value: 'Floral', label: 'Floral' },
    { value: 'Planning', label: 'Planning' },
    { value: 'Other', label: 'Other' },
  ];

  const eventTypeOptions = [
    'Wedding',
    'Engagement',
    'Corporate Event',
    'Birthday Party',
    'Anniversary',
    'Graduation',
    'Baby Shower',
    'Other',
  ];

  const marketOptions = [
    'Minnesota',
    'Wisconsin',
    'Iowa',
    'North Dakota',
    'South Dakota',
  ];

  const renderStars = (rating: number, interactive = false, onChange?: (rating: number) => void) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-5 h-5 ${
              star <= rating
                ? 'text-yellow-400 fill-yellow-400'
                : 'text-gray-300'
            } ${interactive ? 'cursor-pointer hover:text-yellow-300' : ''}`}
            onClick={() => interactive && onChange && onChange(star)}
          />
        ))}
      </div>
    );
  };

  const ReviewForm = ({ form, onSubmit, submitText }: {
    form: any;
    onSubmit: (data: ReviewFormData) => void;
    submitText: string;
  }) => (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="clientName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Client Name *</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="Enter client name..." 
                    {...field}
                    data-testid="input-review-client-name"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="rating"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Rating *</FormLabel>
                <FormControl>
                  <div className="pt-2">
                    {renderStars(field.value, true, field.onChange)}
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Review Content *</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter the review content..."
                  className="min-h-[120px]"
                  {...field}
                  data-testid="textarea-review-content"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="artistName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Artist Name</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="Enter artist/team member name..." 
                    {...field}
                    data-testid="input-review-artist-name"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="artistDivision"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Artist Division</FormLabel>
                <FormControl>
                  <Select value={field.value || ''} onValueChange={field.onChange}>
                    <SelectTrigger data-testid="select-review-artist-division">
                      <SelectValue placeholder="Select division" />
                    </SelectTrigger>
                    <SelectContent>
                      {divisionOptions.slice(1).map(option => (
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="eventType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Event Type *</FormLabel>
                <FormControl>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger data-testid="select-review-event-type">
                      <SelectValue placeholder="Select event type" />
                    </SelectTrigger>
                    <SelectContent>
                      {eventTypeOptions.map(option => (
                        <SelectItem key={option} value={option}>
                          {option}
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
            name="artistMarket"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Market</FormLabel>
                <FormControl>
                  <Select value={field.value || ''} onValueChange={field.onChange}>
                    <SelectTrigger data-testid="select-review-artist-market">
                      <SelectValue placeholder="Select market" />
                    </SelectTrigger>
                    <SelectContent>
                      {marketOptions.map(option => (
                        <SelectItem key={option} value={option}>
                          {option}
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
          name="eventDate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Event Date</FormLabel>
              <FormControl>
                <Input 
                  type="date"
                  {...field}
                  data-testid="input-review-event-date"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex flex-col sm:flex-row gap-6">
          <FormField
            control={form.control}
            name="featured"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Featured Review</FormLabel>
                  <FormDescription>
                    Highlight this review
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    data-testid="switch-review-featured"
                  />
                </FormControl>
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
                    Show to all users
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    data-testid="switch-review-visible"
                  />
                </FormControl>
              </FormItem>
            )}
          />
        </div>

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
            data-testid="button-save-review"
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
          <h2 className="text-2xl font-bold text-foreground">Reviews Management</h2>
          <p className="text-muted-foreground">
            Manage client testimonials and feedback
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={() => setIsBulkUploadOpen(true)}
            variant="outline"
            className="self-start"
            data-testid="button-bulk-upload"
          >
            <Upload className="w-4 h-4 mr-2" />
            Bulk Upload
          </Button>
          <Button 
            onClick={() => setIsCreateDialogOpen(true)}
            className="self-start"
            data-testid="button-create-review"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Review
          </Button>
        </div>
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
                  placeholder="Search reviews..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-reviews"
                />
              </div>
            </div>
            <div className="sm:w-40">
              <Label htmlFor="rating-filter">Rating</Label>
              <Select value={ratingFilter} onValueChange={setRatingFilter}>
                <SelectTrigger data-testid="select-filter-rating">
                  <SelectValue placeholder="Filter by rating" />
                </SelectTrigger>
                <SelectContent>
                  {ratingOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="sm:w-48">
              <Label htmlFor="division-filter">Division</Label>
              <Select value={divisionFilter} onValueChange={setDivisionFilter}>
                <SelectTrigger data-testid="select-filter-division">
                  <SelectValue placeholder="Filter by division" />
                </SelectTrigger>
                <SelectContent>
                  {divisionOptions.map(option => (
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

      {/* Reviews List */}
      <div className="space-y-4">
        {isLoading ? (
          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading reviews...</p>
              </div>
            </CardContent>
          </Card>
        ) : filteredReviews.length === 0 ? (
          <Card>
            <CardContent className="p-6">
              <div className="text-center text-muted-foreground">
                <Star className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium mb-2">No reviews found</p>
                <p>
                  {searchQuery || ratingFilter !== 'all' || divisionFilter !== 'all'
                    ? 'Try adjusting your filters'
                    : 'Add your first review to get started'
                  }
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {filteredReviews.map((review) => (
                <motion.div
                  key={review.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card className={`${!review.visible ? 'opacity-50' : 'opacity-100'}`}>
                    <CardHeader>
                      <div className="space-y-4">
                        {/* Top row: Rating, Featured badge, and action buttons */}
                        <div className="flex justify-between items-center gap-4">
                          <div className="flex items-center gap-3">
                            {renderStars(review.rating)}
                            {review.featured && (
                              <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                                Featured
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Switch
                              checked={review.visible}
                              onCheckedChange={(checked) => toggleVisibilityMutation.mutate({ id: review.id, visible: checked })}
                              disabled={toggleVisibilityMutation.isPending}
                              data-testid={`switch-visibility-${review.id}`}
                            />
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(review)}
                              data-testid={`button-edit-review-${review.id}`}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(review)}
                              data-testid={`button-delete-review-${review.id}`}
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </Button>
                          </div>
                        </div>
                        
                        {/* Bottom row: Client info and metadata */}
                        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1 font-medium">
                            <User className="w-3 h-3 shrink-0" />
                            <span className="truncate">{review.clientName}</span>
                          </span>
                          {review.eventType && (
                            <Badge variant="outline" className="text-xs shrink-0">
                              {review.eventType}
                            </Badge>
                          )}
                          {review.artistName && review.artistDivision && (
                            <span className="flex items-center gap-1 truncate">
                              <span className="truncate">{review.artistName} - {review.artistDivision}</span>
                            </span>
                          )}
                          {review.artistMarket && (
                            <span className="flex items-center gap-1 shrink-0">
                              <MapPin className="w-3 h-3" />
                              {review.artistMarket}
                            </span>
                          )}
                          <span className="flex items-center gap-1 shrink-0">
                            <Calendar className="w-3 h-3" />
                            {review.eventDate 
                              ? format(new Date(review.eventDate), 'MMM d, yyyy')
                              : format(new Date(review.createdAt), 'MMM d, yyyy')}
                          </span>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="relative">
                        <Quote className="absolute -top-2 -left-2 w-6 h-6 text-gray-200" />
                        <blockquote className="text-muted-foreground pl-4 italic">
                          "{review.content}"
                        </blockquote>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Create Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Review</DialogTitle>
            <DialogDescription>
              Add a client testimonial to your reviews collection.
            </DialogDescription>
          </DialogHeader>
          <ReviewForm
            form={createForm}
            onSubmit={handleCreate}
            submitText="Add Review"
          />
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Review</DialogTitle>
            <DialogDescription>
              Update the review information and settings.
            </DialogDescription>
          </DialogHeader>
          <ReviewForm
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
            <AlertDialogTitle>Delete Review</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this review from {selectedReview?.clientName}? 
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete-review"
            >
              {deleteMutation.isPending && (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              )}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Upload Dialog */}
      <Dialog open={isBulkUploadOpen} onOpenChange={setIsBulkUploadOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Bulk Upload Reviews</DialogTitle>
            <DialogDescription>
              Upload multiple reviews at once using CSV or text format
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Format Selection */}
            <Tabs value={uploadFormat} onValueChange={(value) => setUploadFormat(value as 'csv' | 'text')}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="csv" data-testid="tab-csv-format">CSV Format</TabsTrigger>
                <TabsTrigger value="text" data-testid="tab-text-format">Text Format</TabsTrigger>
              </TabsList>
              
              <TabsContent value="csv" className="mt-4 space-y-4">
                <div className="bg-muted p-4 rounded-lg">
                  <h4 className="font-medium mb-2 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    CSV Format Guidelines
                  </h4>
                  <p className="text-sm text-muted-foreground mb-2">
                    Upload a CSV file with the following column headers:
                  </p>
                  <code className="text-xs bg-background p-2 rounded block">
                    Rating,Content,Client Name,Artist Name,Artist Division,Artist Market,Event Type,Event Date,Featured,Visible
                  </code>
                  <p className="text-xs text-muted-foreground mt-2">
                    * Only Rating, Content, and Client Name are required
                  </p>
                </div>
              </TabsContent>
              
              <TabsContent value="text" className="mt-4 space-y-4">
                <div className="bg-muted p-4 rounded-lg">
                  <h4 className="font-medium mb-2 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Text Format Guidelines
                  </h4>
                  <p className="text-sm text-muted-foreground mb-2">
                    Each review should be separated by a blank line with format:
                  </p>
                  <code className="text-xs bg-background p-2 rounded block whitespace-pre">
{`Rating: 5
Content: Amazing service and photos!
Client: John Smith
Artist: Jane Doe
Division: Photography
Market: Minnesota
Event: Wedding
Date: 2024-01-15
Featured: true
Visible: true`}
                  </code>
                  <p className="text-xs text-muted-foreground mt-2">
                    * Only Rating, Content, and Client are required
                  </p>
                </div>
              </TabsContent>
            </Tabs>

            {/* File Upload */}
            <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
              <div className="flex flex-col items-center gap-4">
                <Upload className="w-8 h-8 text-muted-foreground" />
                <div>
                  <p className="font-medium">Choose file to upload</p>
                  <p className="text-sm text-muted-foreground">
                    {uploadFormat === 'csv' ? 'CSV files (.csv)' : 'Text files (.txt)'}
                  </p>
                </div>
                <Input
                  type="file"
                  accept={uploadFormat === 'csv' ? '.csv' : '.txt'}
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="max-w-xs"
                  data-testid="input-bulk-upload-file"
                />
                {uploadFile && (
                  <div className="flex items-center gap-2 text-sm text-green-600">
                    <Check className="w-4 h-4" />
                    {uploadFile.name}
                  </div>
                )}
              </div>
            </div>

            {/* Progress */}
            {isUploading && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Uploading reviews...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <Progress value={uploadProgress} className="w-full" />
              </div>
            )}

            {/* Results */}
            {uploadResults && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-green-600">{uploadResults.success.length}</div>
                    <div className="text-sm text-green-700">Successful</div>
                  </div>
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-red-600">{uploadResults.errors.length}</div>
                    <div className="text-sm text-red-700">Errors</div>
                  </div>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-blue-600">{uploadResults.total}</div>
                    <div className="text-sm text-blue-700">Total</div>
                  </div>
                </div>

                {uploadResults.errors.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-medium text-destructive flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      Upload Errors
                    </h4>
                    <div className="max-h-40 overflow-y-auto space-y-1">
                      {uploadResults.errors.map((error, index) => (
                        <div key={index} className="bg-destructive/10 border border-destructive/20 rounded p-2 text-sm">
                          <strong>Row {error.row}:</strong> {error.error}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <Separator />

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsBulkUploadOpen(false);
                setUploadFile(null);
                setUploadResults(null);
                setUploadProgress(0);
              }}
              disabled={isUploading}
            >
              {uploadResults ? 'Close' : 'Cancel'}
            </Button>
            <Button
              onClick={handleBulkUpload}
              disabled={!uploadFile || isUploading}
              data-testid="button-start-bulk-upload"
            >
              {isUploading && (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              )}
              {isUploading ? 'Uploading...' : 'Start Upload'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ReviewsTab;