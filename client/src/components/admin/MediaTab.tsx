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
import {
  Image as ImageIcon,
  Video,
  Plus,
  Edit,
  Trash2,
  Search,
  Eye,
  EyeOff,
  Calendar,
  Download,
  ExternalLink,
  Upload,
  FileType,
  Info,
  Link,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useMedia } from '@/hooks/useData';
import { insertMediaAssetSchema } from '@shared/schema';
import { z } from 'zod';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import UploadDialog from '../UploadDialog';

// Form validation schema extending the base insert schema
const mediaFormSchema = insertMediaAssetSchema.extend({
  url: z.string().url('Must be a valid URL'),
});

type MediaFormData = z.infer<typeof mediaFormSchema>;

interface MediaAsset {
  id: string;
  type: 'image' | 'video';
  url: string;
  thumbnail?: string;
  alt: string;
  caption?: string;
  aspectRatio?: 'square' | 'landscape' | 'portrait' | 'wide';
  fileSize?: number;
  duration?: number;
  photographer?: string;
  location?: string;
  visible: boolean;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
}

const MediaTab = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [aspectRatioFilter, setAspectRatioFilter] = useState<string>('all');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<MediaAsset | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const { toast } = useToast();

  // Fetch media assets with admin visibility (includes hidden items)
  const { data: mediaAssets = [], isLoading } = useMedia({ limit: 200 });

  // Filter media based on search, type, and aspect ratio
  const filteredMedia = useMemo(() => {
    return mediaAssets.filter(media => {
      const matchesSearch = searchQuery === '' || 
        media.alt.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (media.caption && media.caption.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (media.photographer && media.photographer.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (media.location && media.location.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesType = typeFilter === 'all' || media.type === typeFilter;
      const matchesAspectRatio = aspectRatioFilter === 'all' || media.aspectRatio === aspectRatioFilter;
      return matchesSearch && matchesType && matchesAspectRatio;
    });
  }, [mediaAssets, searchQuery, typeFilter, aspectRatioFilter]);

  // Create media mutation
  const createMutation = useMutation({
    mutationFn: (data: MediaFormData) => apiRequest('POST', '/api/media', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/media'] });
      setIsCreateDialogOpen(false);
      toast({
        title: "Success",
        description: "Media asset created successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create media asset.",
        variant: "destructive",
      });
    },
  });

  // Update media mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<MediaFormData> }) => 
      apiRequest('PATCH', `/api/media/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/media'] });
      setIsEditDialogOpen(false);
      setSelectedMedia(null);
      toast({
        title: "Success",
        description: "Media asset updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update media asset.",
        variant: "destructive",
      });
    },
  });

  // Delete media mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest('DELETE', `/api/media/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/media'] });
      setIsDeleteDialogOpen(false);
      setSelectedMedia(null);
      toast({
        title: "Success",
        description: "Media asset deleted successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete media asset.",
        variant: "destructive",
      });
    },
  });

  // Toggle visibility mutation
  const toggleVisibilityMutation = useMutation({
    mutationFn: ({ id, visible }: { id: string; visible: boolean }) => 
      apiRequest('PATCH', `/api/media/${id}`, { visible }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/media'] });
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
  const createForm = useForm<MediaFormData>({
    resolver: zodResolver(mediaFormSchema),
    defaultValues: {
      type: 'image',
      url: '',
      thumbnail: '',
      alt: '',
      caption: '',
      aspectRatio: 'landscape',
      fileSize: 0,
      duration: 0,
      photographer: '',
      location: '',
      visible: true,
      orderIndex: 0,
    },
  });

  const editForm = useForm<MediaFormData>({
    resolver: zodResolver(mediaFormSchema),
    defaultValues: {
      type: 'image',
      url: '',
      thumbnail: '',
      alt: '',
      caption: '',
      aspectRatio: 'landscape',
      fileSize: 0,
      duration: 0,
      photographer: '',
      location: '',
      visible: true,
      orderIndex: 0,
    },
  });

  const handleCreate = (data: MediaFormData) => {
    createMutation.mutate(data);
  };

  const handleEdit = (media: MediaAsset) => {
    setSelectedMedia(media);
    editForm.reset({
      type: media.type,
      url: media.url,
      thumbnail: media.thumbnail || '',
      alt: media.alt,
      caption: media.caption || '',
      aspectRatio: media.aspectRatio || 'landscape',
      fileSize: media.fileSize || 0,
      duration: media.duration || 0,
      photographer: media.photographer || '',
      location: media.location || '',
      visible: media.visible,
      orderIndex: media.orderIndex,
    });
    setIsEditDialogOpen(true);
  };

  const handleEditSubmit = (data: MediaFormData) => {
    if (selectedMedia) {
      updateMutation.mutate({ id: selectedMedia.id, data });
    }
  };

  const handleDelete = (media: MediaAsset) => {
    setSelectedMedia(media);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (selectedMedia) {
      deleteMutation.mutate(selectedMedia.id);
    }
  };

  const handleToggleVisibility = (media: MediaAsset) => {
    toggleVisibilityMutation.mutate({ 
      id: media.id, 
      visible: !media.visible 
    });
  };

  const typeOptions = [
    { value: 'all', label: 'All Types' },
    { value: 'image', label: 'Images' },
    { value: 'video', label: 'Videos' },
  ];

  const aspectRatioOptions = [
    { value: 'all', label: 'All Ratios' },
    { value: 'square', label: 'Square' },
    { value: 'landscape', label: 'Landscape' },
    { value: 'portrait', label: 'Portrait' },
    { value: 'wide', label: 'Wide' },
  ];

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'Unknown';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return 'Unknown';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleUploadComplete = (mediaAssets: any[]) => {
    // Refresh media query to show new assets
    queryClient.invalidateQueries({ queryKey: ['/api/media'] });
    setIsUploadDialogOpen(false);
    toast({
      title: "Success",
      description: `${mediaAssets.length} media asset(s) uploaded successfully.`,
    });
  };

  const MediaForm = ({ form, onSubmit, submitText }: {
    form: any;
    onSubmit: (data: MediaFormData) => void;
    submitText: string;
  }) => (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Tabs defaultValue="url" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="upload" className="flex items-center gap-2">
              <Upload className="w-4 h-4" />
              Upload File
            </TabsTrigger>
            <TabsTrigger value="url" className="flex items-center gap-2">
              <Link className="w-4 h-4" />
              Enter URL
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="upload" className="mt-6">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
              <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium mb-2">Upload Files</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Drag and drop your images or videos here, or click to browse
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsUploadDialogOpen(true)}
                data-testid="button-open-upload"
              >
                <Upload className="w-4 h-4 mr-2" />
                Choose Files
              </Button>
            </div>
          </TabsContent>
          
          <TabsContent value="url" className="mt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Media Type *</FormLabel>
                <FormControl>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger data-testid="select-media-type">
                      <SelectValue placeholder="Select media type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="image">Image</SelectItem>
                      <SelectItem value="video">Video</SelectItem>
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="aspectRatio"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Aspect Ratio</FormLabel>
                <FormControl>
                  <Select value={field.value || 'landscape'} onValueChange={field.onChange}>
                    <SelectTrigger data-testid="select-media-aspect-ratio">
                      <SelectValue placeholder="Select aspect ratio" />
                    </SelectTrigger>
                    <SelectContent>
                      {aspectRatioOptions.slice(1).map(option => (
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
              name="url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Media URL *</FormLabel>
                  <FormControl>
                    <Input 
                      type="url"
                      placeholder="https://example.com/media.jpg" 
                      {...field}
                      data-testid="input-media-url"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {form.watch('type') === 'video' && (
              <FormField
                control={form.control}
                name="thumbnail"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Thumbnail URL</FormLabel>
                    <FormControl>
                      <Input 
                        type="url"
                        placeholder="https://example.com/thumbnail.jpg" 
                        {...field}
                        data-testid="input-media-thumbnail"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </TabsContent>
        </Tabs>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="alt"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Alt Text *</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="Describe the image/video..." 
                    {...field}
                    data-testid="input-media-alt"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="caption"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Caption</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="Optional caption..." 
                    {...field}
                    data-testid="input-media-caption"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="photographer"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Photographer/Creator</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="Enter photographer name..." 
                    {...field}
                    data-testid="input-media-photographer"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="location"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Location</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="Where was this taken..." 
                    {...field}
                    data-testid="input-media-location"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="fileSize"
            render={({ field }) => (
              <FormItem>
                <FormLabel>File Size (bytes)</FormLabel>
                <FormControl>
                  <Input 
                    type="number"
                    placeholder="File size in bytes..." 
                    {...field}
                    onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                    data-testid="input-media-file-size"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {form.watch('type') === 'video' && (
            <FormField
              control={form.control}
              name="duration"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Duration (seconds)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number"
                      placeholder="Duration in seconds..." 
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      data-testid="input-media-duration"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
        </div>

        <FormField
          control={form.control}
          name="visible"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <FormLabel className="text-base">Visible</FormLabel>
                <FormDescription>
                  Show this media to all users
                </FormDescription>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  data-testid="switch-media-visible"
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
            data-testid="button-save-media"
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
          <h2 className="text-2xl font-bold text-foreground">Media Assets</h2>
          <p className="text-muted-foreground">
            Organize and manage all media files
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Label htmlFor="view-mode">View:</Label>
            <Select value={viewMode} onValueChange={(value: 'grid' | 'list') => setViewMode(value)}>
              <SelectTrigger className="w-24" data-testid="select-view-mode">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="grid">Grid</SelectItem>
                <SelectItem value="list">List</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setIsUploadDialogOpen(true)}
              data-testid="button-upload-media"
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload Files
            </Button>
            <Button
              variant="outline"
              onClick={() => setIsCreateDialogOpen(true)}
              data-testid="button-create-media"
            >
              <Link className="w-4 h-4 mr-2" />
              Add URL
            </Button>
          </div>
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
                  placeholder="Search media assets..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-media"
                />
              </div>
            </div>
            <div className="sm:w-36">
              <Label htmlFor="type-filter">Type</Label>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger data-testid="select-filter-type">
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  {typeOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="sm:w-40">
              <Label htmlFor="aspect-ratio-filter">Aspect Ratio</Label>
              <Select value={aspectRatioFilter} onValueChange={setAspectRatioFilter}>
                <SelectTrigger data-testid="select-filter-aspect-ratio">
                  <SelectValue placeholder="Filter by ratio" />
                </SelectTrigger>
                <SelectContent>
                  {aspectRatioOptions.map(option => (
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

      {/* Media List/Grid */}
      <div className="space-y-4">
        {isLoading ? (
          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading media assets...</p>
              </div>
            </CardContent>
          </Card>
        ) : filteredMedia.length === 0 ? (
          <Card>
            <CardContent className="p-6">
              <div className="text-center text-muted-foreground">
                <ImageIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium mb-2">No media assets found</p>
                <p>
                  {searchQuery || typeFilter !== 'all' || aspectRatioFilter !== 'all'
                    ? 'Try adjusting your filters'
                    : 'Add your first media asset to get started'
                  }
                </p>
              </div>
            </CardContent>
          </Card>
        ) : viewMode === 'grid' ? (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            <AnimatePresence>
              {filteredMedia.map((media) => (
                <motion.div
                  key={media.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card className={`overflow-hidden ${!media.visible ? 'opacity-60' : ''}`}>
                    <div className="aspect-square relative">
                      <img
                        src={media.type === 'video' ? media.thumbnail || media.url : media.url}
                        alt={media.alt}
                        className="w-full h-full object-cover"
                      />
                      {media.type === 'video' && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="bg-black/50 rounded-full p-2">
                            <Video className="w-6 h-6 text-white" />
                          </div>
                        </div>
                      )}
                      <div className="absolute top-2 left-2">
                        <Badge variant={media.type === 'video' ? 'default' : 'secondary'}>
                          {media.type}
                        </Badge>
                      </div>
                      {!media.visible && (
                        <div className="absolute top-2 right-2">
                          <Badge variant="outline" className="bg-white/90">
                            <EyeOff className="w-3 h-3 mr-1" />
                            Hidden
                          </Badge>
                        </div>
                      )}
                      <div className="absolute bottom-2 right-2 flex gap-1">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleToggleVisibility(media)}
                          disabled={toggleVisibilityMutation.isPending}
                          data-testid={`button-toggle-visibility-${media.id}`}
                        >
                          {media.visible ? (
                            <Eye className="w-3 h-3" />
                          ) : (
                            <EyeOff className="w-3 h-3" />
                          )}
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleEdit(media)}
                          data-testid={`button-edit-media-${media.id}`}
                        >
                          <Edit className="w-3 h-3" />
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleDelete(media)}
                          data-testid={`button-delete-media-${media.id}`}
                        >
                          <Trash2 className="w-3 h-3 text-red-600" />
                        </Button>
                      </div>
                    </div>
                    <div className="p-3">
                      <p className="text-sm font-medium text-foreground truncate mb-1">
                        {media.caption || media.alt}
                      </p>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{media.aspectRatio || 'unknown'}</span>
                        <span>{formatFileSize(media.fileSize)}</span>
                      </div>
                      {media.type === 'video' && media.duration && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatDuration(media.duration)}
                        </p>
                      )}
                    </div>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {filteredMedia.map((media) => (
                <motion.div
                  key={media.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card className={`${!media.visible ? 'opacity-60' : ''}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden">
                          <img
                            src={media.type === 'video' ? media.thumbnail || media.url : media.url}
                            alt={media.alt}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium text-foreground truncate">
                              {media.caption || media.alt}
                            </h3>
                            <Badge variant={media.type === 'video' ? 'default' : 'secondary'}>
                              {media.type}
                            </Badge>
                            {!media.visible && (
                              <Badge variant="outline">
                                <EyeOff className="w-3 h-3 mr-1" />
                                Hidden
                              </Badge>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                            <span>{media.aspectRatio || 'unknown'} aspect</span>
                            <span>{formatFileSize(media.fileSize)}</span>
                            {media.type === 'video' && media.duration && (
                              <span>{formatDuration(media.duration)}</span>
                            )}
                            {media.photographer && (
                              <span>by {media.photographer}</span>
                            )}
                            {media.location && (
                              <span>at {media.location}</span>
                            )}
                            <span>{format(new Date(media.createdAt), 'MMM d, yyyy')}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => window.open(media.url, '_blank')}
                            data-testid={`button-view-media-${media.id}`}
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleVisibility(media)}
                            disabled={toggleVisibilityMutation.isPending}
                            data-testid={`button-toggle-visibility-${media.id}`}
                          >
                            {media.visible ? (
                              <Eye className="w-4 h-4" />
                            ) : (
                              <EyeOff className="w-4 h-4" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(media)}
                            data-testid={`button-edit-media-${media.id}`}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(media)}
                            data-testid={`button-delete-media-${media.id}`}
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </Button>
                        </div>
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
            <DialogTitle>Add New Media Asset</DialogTitle>
            <DialogDescription>
              Add a new image or video to your media library.
            </DialogDescription>
          </DialogHeader>
          <MediaForm
            form={createForm}
            onSubmit={handleCreate}
            submitText="Add Media"
          />
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Media Asset</DialogTitle>
            <DialogDescription>
              Update the media asset information and metadata.
            </DialogDescription>
          </DialogHeader>
          <MediaForm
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
            <AlertDialogTitle>Delete Media Asset</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this {selectedMedia?.type}? This action cannot be undone.
              This will also remove it from any headlines or galleries that use it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete-media"
            >
              {deleteMutation.isPending && (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              )}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Upload Dialog */}
      <UploadDialog
        open={isUploadDialogOpen}
        onOpenChange={setIsUploadDialogOpen}
        onUploadComplete={handleUploadComplete}
      />

    </div>
  );
};

export default MediaTab;