import { useState, useMemo } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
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
  DialogFooter,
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
import {
  FileText,
  Plus,
  Edit,
  Trash2,
  Search,
  Filter,
  Star,
  Calendar,
  Heart,
  MessageCircle,
  Image,
  Video,
  ExternalLink,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useHeadlines, useMedia } from '@/hooks/useData';
import { insertHeadlineSchema } from '@shared/schema';
import { z } from 'zod';

// Form validation schema extending the base insert schema
const headlineFormSchema = insertHeadlineSchema.extend({
  mediaIds: z.array(z.string()).optional(),
});

type HeadlineFormData = z.infer<typeof headlineFormSchema>;

// Extract HeadlineForm to module scope to prevent re-mounting on parent re-renders
const HeadlineForm = ({ form, onSubmit, submitText, selectedMediaIds, onMediaSelection, mediaAssets, departmentOptions, setIsCreateDialogOpen, setIsEditDialogOpen, createMutation, updateMutation }: {
  form: any;
  onSubmit: (data: HeadlineFormData) => void;
  submitText: string;
  selectedMediaIds: string[];
  onMediaSelection: (mediaId: string, checked: boolean) => void;
  mediaAssets: any[];
  departmentOptions: { value: string; label: string; }[];
  setIsCreateDialogOpen: (open: boolean) => void;
  setIsEditDialogOpen: (open: boolean) => void;
  createMutation: any;
  updateMutation: any;
}) => (
  <Form {...form}>
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          key="title"
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title *</FormLabel>
              <FormControl>
                <Input 
                  placeholder="Enter headline title..." 
                  {...field}
                  data-testid="input-headline-title"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          key="subtitle"
          control={form.control}
          name="subtitle"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Subtitle</FormLabel>
              <FormControl>
                <Input 
                  placeholder="Optional subtitle..." 
                  {...field}
                  data-testid="input-headline-subtitle"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          key="department"
          control={form.control}
          name="department"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Department *</FormLabel>
              <FormControl>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger data-testid="select-headline-department">
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departmentOptions.slice(1).map(option => (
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
          key="cardType"
          control={form.control}
          name="cardType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Card Type</FormLabel>
              <FormControl>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger data-testid="select-headline-card-type">
                    <SelectValue placeholder="Select card type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="regular">Regular Card</SelectItem>
                    <SelectItem value="gallery-of-the-week">📸 Gallery of the Week</SelectItem>
                    <SelectItem value="video-of-the-week">🎬 Video of the Week</SelectItem>
                    <SelectItem value="cover-photo">🖼️ Cover Photo Card</SelectItem>
                  </SelectContent>
                </Select>
              </FormControl>
              <FormDescription>
                Gallery and Video of the Week cards are automatically sized as large cards
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <FormField
        key="content"
        control={form.control}
        name="content"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Content *</FormLabel>
            <FormControl>
              <div className="border border-input rounded-md overflow-hidden bg-background">
                <ReactQuill
                  value={field.value || ''}
                  onChange={field.onChange}
                  placeholder="Write your headline content here..."
                  theme="snow"
                  modules={{
                    toolbar: [
                      [{ 'header': [1, 2, 3, false] }],
                      ['bold', 'italic', 'underline'],
                      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                      ['link'],
                      ['clean']
                    ],
                  }}
                  formats={[
                    'header', 'bold', 'italic', 'underline',
                    'list', 'bullet', 'link'
                  ]}
                  style={{
                    minHeight: '120px',
                    backgroundColor: 'hsl(var(--background))',
                  }}
                />
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          key="ctaText"
          control={form.control}
          name="ctaText"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Call-to-Action Text</FormLabel>
              <FormControl>
                <Input 
                  placeholder="e.g., Learn More, View Gallery"
                  {...field}
                  data-testid="input-headline-cta-text"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          key="ctaUrl"
          control={form.control}
          name="ctaUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Call-to-Action URL</FormLabel>
              <FormControl>
                <Input 
                  placeholder="https://..."
                  {...field}
                  data-testid="input-headline-cta-url"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          key="featured"
          control={form.control}
          name="featured"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5">
                <FormLabel>
                  Featured Story
                </FormLabel>
                <FormDescription>
                  Highlight as important
                </FormDescription>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  data-testid="switch-headline-featured"
                />
              </FormControl>
            </FormItem>
          )}
        />
        <FormField
          key="visible"
          control={form.control}
          name="visible"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5">
                <FormLabel>
                  Visible
                </FormLabel>
                <FormDescription>
                  Show to all users
                </FormDescription>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  data-testid="switch-headline-visible"
                />
              </FormControl>
            </FormItem>
          )}
        />
      </div>

      {mediaAssets.length > 0 && (
        <div>
          <Label className="text-base font-medium">Attach Media</Label>
          <p className="text-sm text-muted-foreground mb-3">
            Select images and videos to attach to this headline
          </p>
          <div className="border rounded-lg p-4 max-h-60 overflow-y-auto">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {mediaAssets.map((media: any) => (
                <div key={media.id} className="relative">
                  <div className="aspect-square rounded-lg overflow-hidden border-2 border-transparent hover:border-purple-300 transition-colors">
                    <img
                      src={media.type === 'video' ? media.thumbnail || media.url : media.url}
                      alt={media.alt}
                      className="w-full h-full object-cover"
                    />
                    {media.type === 'video' && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Video className="w-6 h-6 text-white bg-black/50 rounded-full p-1" />
                      </div>
                    )}
                  </div>
                  <div className="absolute top-2 left-2">
                    <input
                      type="checkbox"
                      checked={selectedMediaIds.includes(media.id)}
                      onChange={(e) => onMediaSelection(media.id, e.target.checked)}
                      className="w-4 h-4 text-purple-600 bg-white border-gray-300 rounded focus:ring-purple-500"
                      data-testid={`checkbox-media-${media.id}`}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 truncate">
                    {media.caption || media.alt}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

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
          data-testid="button-save-headline"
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

interface Headline {
  id: string;
  title: string;
  subtitle?: string;
  content: string;
  department: 'photography' | 'videography' | 'wow-factors' | 'sales' | 'marketing' | 'operations' | 'hr' | 'company';
  featured: boolean;
  cardSize?: 'small' | 'medium' | 'large' | 'extra-large';
  cardType?: 'regular' | 'gallery-of-the-week' | 'video-of-the-week' | 'cover-photo';
  likes: number;
  commentCount: number;
  ctaText?: string;
  ctaUrl?: string;
  visible: boolean;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
  media: Array<{
    id: string;
    type: 'image' | 'video';
    url: string;
    thumbnail?: string;
    alt: string;
    caption?: string;
    aspectRatio?: 'square' | 'landscape' | 'portrait' | 'wide';
  }>;
}

interface MediaAsset {
  id: string;
  type: 'image' | 'video';
  url: string;
  thumbnail?: string;
  alt: string;
  caption?: string;
  aspectRatio?: 'square' | 'landscape' | 'portrait' | 'wide';
  visible: boolean;
  createdAt: string;
}

const HeadlinesTab = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedHeadline, setSelectedHeadline] = useState<Headline | null>(null);
  const [selectedMediaIds, setSelectedMediaIds] = useState<string[]>([]);
  const { toast } = useToast();

  // Fetch headlines with admin visibility (includes hidden items)
  const { data: headlines = [], isLoading } = useHeadlines({ limit: 100, includeHidden: true });

  // Fetch media assets for attachment
  const { data: mediaAssets = [] } = useMedia({ limit: 200 });

  // Filter headlines based on search and department
  const filteredHeadlines = useMemo(() => {
    return headlines.filter(headline => {
      const matchesSearch = searchQuery === '' || 
        headline.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        headline.content.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesDepartment = departmentFilter === 'all' || headline.department === departmentFilter;
      return matchesSearch && matchesDepartment;
    });
  }, [headlines, searchQuery, departmentFilter]);

  // Create headline mutation
  const createMutation = useMutation({
    mutationFn: (data: HeadlineFormData) => apiRequest('POST', '/api/headlines', data),
    onSuccess: () => {
      // Force remove the cached data and refetch fresh data
      queryClient.removeQueries({ queryKey: ['/api/headlines'] });
      queryClient.refetchQueries({ 
        queryKey: ['/api/headlines'],
        type: 'active'
      });
      setIsCreateDialogOpen(false);
      toast({
        title: "Success",
        description: "Headline created successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create headline.",
        variant: "destructive",
      });
    },
  });

  // Update headline mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<HeadlineFormData> }) => 
      apiRequest('PATCH', `/api/headlines/${id}`, data),
    onSuccess: async () => {
      // Force remove the cached data and refetch fresh data
      queryClient.removeQueries({ queryKey: ['/api/headlines'] });
      await queryClient.refetchQueries({ 
        queryKey: ['/api/headlines'],
        type: 'active'
      });
      setIsEditDialogOpen(false);
      setSelectedHeadline(null);
      toast({
        title: "Success",
        description: "Headline updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update headline.",
        variant: "destructive",
      });
    },
  });

  // Delete headline mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest('DELETE', `/api/headlines/${id}`),
    onSuccess: () => {
      // Force remove the cached data and refetch fresh data
      queryClient.removeQueries({ queryKey: ['/api/headlines'] });
      queryClient.refetchQueries({ 
        queryKey: ['/api/headlines'],
        type: 'active'
      });
      setIsDeleteDialogOpen(false);
      setSelectedHeadline(null);
      toast({
        title: "Success",
        description: "Headline deleted successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete headline.",
        variant: "destructive",
      });
    },
  });

  // Toggle visibility mutation
  const toggleVisibilityMutation = useMutation({
    mutationFn: ({ id, visible }: { id: string; visible: boolean }) => 
      apiRequest('PATCH', `/api/headlines/${id}`, { visible }),
    onSuccess: () => {
      // Force remove the cached data and refetch fresh data
      queryClient.removeQueries({ queryKey: ['/api/headlines'] });
      queryClient.refetchQueries({ 
        queryKey: ['/api/headlines'],
        type: 'active'
      });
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
  const createForm = useForm<HeadlineFormData>({
    resolver: zodResolver(headlineFormSchema),
    defaultValues: {
      title: '',
      subtitle: '',
      content: '',
      department: 'company',
      featured: false,
      cardSize: 'medium',
      cardType: 'regular',
      ctaText: '',
      ctaUrl: '',
      visible: true,
      orderIndex: 0,
      mediaIds: [],
    },
  });

  const editForm = useForm<HeadlineFormData>({
    resolver: zodResolver(headlineFormSchema),
    // Remove potentially conflicting default values for edit form
    // The form will be properly initialized via editForm.reset() in handleEdit
  });

  const handleCreate = (data: HeadlineFormData) => {
    // Auto-set cardSize based on cardType
    const cardSize = data.cardType === 'gallery-of-the-week' || data.cardType === 'video-of-the-week' 
      ? 'large' 
      : 'medium';
    
    // Include the current selectedMediaIds in the create data
    const createData = {
      ...data,
      cardSize,
      mediaIds: selectedMediaIds
    };
    createMutation.mutate(createData);
  };

  const handleEdit = (headline: any) => {
    setSelectedHeadline(headline);
    editForm.reset({
      title: headline.title,
      subtitle: headline.subtitle || '',
      content: headline.content,
      department: headline.department,
      featured: headline.featured,
      cardSize: headline.cardSize || 'medium',
      cardType: headline.cardType || 'regular',
      ctaText: headline.ctaText || '',
      ctaUrl: headline.ctaUrl || '',
      visible: headline.visible,
      orderIndex: headline.orderIndex,
      mediaIds: headline.media.map((m: any) => m.id),
    });
    setSelectedMediaIds(headline.media.map((m: any) => m.id));
    setIsEditDialogOpen(true);
  };

  const handleEditSubmit = (data: HeadlineFormData) => {
    if (selectedHeadline) {
      // Auto-set cardSize based on cardType
      const cardSize = data.cardType === 'gallery-of-the-week' || data.cardType === 'video-of-the-week' 
        ? 'large' 
        : 'medium';
      
      // Include the current selectedMediaIds in the update data
      const updateData = {
        ...data,
        cardSize,
        mediaIds: selectedMediaIds
      };
      updateMutation.mutate({ id: selectedHeadline.id, data: updateData });
    }
  };

  const handleDelete = (headline: any) => {
    setSelectedHeadline(headline);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (selectedHeadline) {
      deleteMutation.mutate(selectedHeadline.id);
    }
  };

  const handleToggleVisibility = (id: string, visible: boolean) => {
    toggleVisibilityMutation.mutate({ 
      id, 
      visible 
    });
  };

  const handleMediaSelection = (mediaId: string, checked: boolean) => {
    if (checked) {
      setSelectedMediaIds(prev => [...prev, mediaId]);
    } else {
      setSelectedMediaIds(prev => prev.filter(id => id !== mediaId));
    }
  };

  const departmentOptions = [
    { value: 'all', label: 'All Departments' },
    { value: 'photography', label: 'Photography' },
    { value: 'videography', label: 'Videography' },
    { value: 'wow-factors', label: 'Wow Factors' },
    { value: 'sales', label: 'Sales' },
    { value: 'marketing', label: 'Marketing' },
    { value: 'operations', label: 'Operations' },
    { value: 'hr', label: 'HR' },
    { value: 'company', label: 'Company' },
  ];

  const getDepartmentBadgeColor = (department: string) => {
    const colors = {
      'photography': 'bg-dept-photography/10 text-dept-photography border-dept-photography/20 font-secondary',
      'videography': 'bg-dept-videography/10 text-dept-videography border-dept-videography/20 font-secondary',
      'wow-factors': 'bg-brand-accent/10 text-brand-accent border-brand-accent/20 font-secondary',
      'sales': 'bg-dept-sales/10 text-dept-sales border-dept-sales/20 font-secondary',
      'marketing': 'bg-dept-marketing/10 text-dept-marketing border-dept-marketing/20 font-secondary',
      'operations': 'bg-dept-operations/10 text-dept-operations border-dept-operations/20 font-secondary',
      'hr': 'bg-dept-hr/10 text-dept-hr border-dept-hr/20 font-secondary',
      'company': 'bg-dept-company/10 text-dept-company border-dept-company/20 font-secondary',
    };
    return colors[department as keyof typeof colors] || 'bg-dept-company/10 text-dept-company border-dept-company/20 font-secondary';
  };


  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Headlines Management</h2>
          <p className="text-muted-foreground">
            Create and manage company headlines and announcements
          </p>
        </div>
        <Button 
          onClick={() => setIsCreateDialogOpen(true)}
          className="self-start"
          data-testid="button-create-headline"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Headline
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
                  placeholder="Search headlines..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-headlines"
                />
              </div>
            </div>
            <div className="sm:w-48">
              <Label htmlFor="department-filter">Department</Label>
              <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                <SelectTrigger data-testid="select-filter-department">
                  <SelectValue placeholder="Filter by department" />
                </SelectTrigger>
                <SelectContent>
                  {departmentOptions.map(option => (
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

      {/* Headlines List */}
      <div className="space-y-4">
        {isLoading ? (
          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading headlines...</p>
              </div>
            </CardContent>
          </Card>
        ) : filteredHeadlines.length === 0 ? (
          <Card>
            <CardContent className="p-6">
              <div className="text-center text-muted-foreground">
                <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium mb-2">No headlines found</p>
                <p>
                  {searchQuery || departmentFilter !== 'all'
                    ? 'Try adjusting your filters'
                    : 'Create your first headline to get started'
                  }
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {filteredHeadlines.map((headline) => (
                <motion.div
                  key={headline.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card className={`transition-opacity duration-300 ${!headline.visible ? 'opacity-50' : 'opacity-100'}`}>
                    <CardHeader>
                      <div className="flex justify-between items-start gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <CardTitle className="text-lg truncate">{headline.title}</CardTitle>
                            {headline.featured && (
                              <Star className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                            )}
                          </div>
                          {headline.subtitle && (
                            <CardDescription className="mb-2">{headline.subtitle}</CardDescription>
                          )}
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <Badge className={getDepartmentBadgeColor(headline.department)}>
                              {departmentOptions.find(d => d.value === headline.department)?.label}
                            </Badge>
                            {headline.cardSize && (
                              <Badge variant="outline">{headline.cardSize}</Badge>
                            )}
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Heart className="w-3 h-3" />
                                {headline.likes}
                              </span>
                              <span className="flex items-center gap-1">
                                <MessageCircle className="w-3 h-3" />
                                {headline.commentCount}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {format(new Date(headline.createdAt), 'MMM d, yyyy')}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={headline.visible}
                              onCheckedChange={(checked) => handleToggleVisibility(headline.id, checked)}
                              disabled={toggleVisibilityMutation.isPending}
                              data-testid={`switch-visibility-${headline.id}`}
                            />
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(headline)}
                            data-testid={`button-edit-headline-${headline.id}`}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(headline)}
                            data-testid={`button-delete-headline-${headline.id}`}
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div 
                          className="prose prose-sm max-w-none text-muted-foreground"
                          dangerouslySetInnerHTML={{ 
                            __html: headline.content.length > 200 
                              ? headline.content.substring(0, 200) + '...' 
                              : headline.content 
                          }}
                        />
                        
                        {headline.media.length > 0 && (
                          <div>
                            <p className="text-sm font-medium text-muted-foreground mb-2">
                              Attached Media ({headline.media.length})
                            </p>
                            <div className="flex gap-2 overflow-x-auto pb-2">
                              {headline.media.map((media, index) => (
                                <div key={media.id} className="relative flex-shrink-0">
                                  <div className="w-16 h-16 rounded-lg overflow-hidden border">
                                    <img
                                      src={media.type === 'video' ? media.thumbnail || media.url : media.url}
                                      alt={media.alt}
                                      className="w-full h-full object-cover"
                                    />
                                    {media.type === 'video' && (
                                      <div className="absolute inset-0 flex items-center justify-center">
                                        <Video className="w-4 h-4 text-white bg-black/50 rounded" />
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {headline.ctaText && headline.ctaUrl && (
                          <div className="flex items-center gap-2 text-sm">
                            <ExternalLink className="w-4 h-4 text-muted-foreground" />
                            <span className="text-muted-foreground">CTA:</span>
                            <a 
                              href={headline.ctaUrl} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-purple-600 hover:text-purple-800 font-medium"
                            >
                              {headline.ctaText}
                            </a>
                          </div>
                        )}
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
            <DialogTitle>Create New Headline</DialogTitle>
            <DialogDescription>
              Add a new headline to your content library.
            </DialogDescription>
          </DialogHeader>
          <HeadlineForm
            form={createForm}
            onSubmit={handleCreate}
            submitText="Create Headline"
            selectedMediaIds={selectedMediaIds}
            onMediaSelection={handleMediaSelection}
            mediaAssets={mediaAssets}
            departmentOptions={departmentOptions}
            setIsCreateDialogOpen={setIsCreateDialogOpen}
            setIsEditDialogOpen={setIsEditDialogOpen}
            createMutation={createMutation}
            updateMutation={updateMutation}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Headline</DialogTitle>
            <DialogDescription>
              Update the headline information and settings.
            </DialogDescription>
          </DialogHeader>
          <HeadlineForm
            form={editForm}
            onSubmit={handleEditSubmit}
            submitText="Save Changes"
            selectedMediaIds={selectedMediaIds}
            onMediaSelection={handleMediaSelection}
            mediaAssets={mediaAssets}
            departmentOptions={departmentOptions}
            setIsCreateDialogOpen={setIsCreateDialogOpen}
            setIsEditDialogOpen={setIsEditDialogOpen}
            createMutation={createMutation}
            updateMutation={updateMutation}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Headline</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{selectedHeadline?.title}"? This action cannot be undone.
              All associated media relationships will also be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete-headline"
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

export default HeadlinesTab;