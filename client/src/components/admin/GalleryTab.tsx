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
  FolderOpen,
  Plus,
  Upload,
  Edit,
  Trash2,
  Search,
  Eye,
  EyeOff,
  Star,
  Calendar,
  Image,
  Video,
  MapPin,
  User,
  Images,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useGalleriesAdmin, useMedia } from '@/hooks/useData';
import { insertGalleryCollectionSchema } from '@shared/schema';
import { z } from 'zod';
import UploadDialog from '@/components/UploadDialog';

// Form validation schema extending the base insert schema
const galleryFormSchema = insertGalleryCollectionSchema.extend({
  mediaIds: z.array(z.string()).optional(),
});

type GalleryFormData = z.infer<typeof galleryFormSchema>;

import type { GalleryWithMedia } from '@shared/schema';
type GalleryCollection = GalleryWithMedia;

interface MediaAsset {
  id: string;
  type: 'image' | 'video';
  url: string;
  thumbnail: string | null;
  alt: string;
  caption: string | null;
  aspectRatio: 'square' | 'landscape' | 'portrait' | 'wide' | null;
  fileSize: number | null;
  duration: number | null;
  photographer: string | null;
  location: string | null;
  visible: boolean;
  orderIndex: number | null;
  createdAt: Date;
  updatedAt: Date;
}

const GalleryTab = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [eventTypeFilter, setEventTypeFilter] = useState<string>('all');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [selectedGallery, setSelectedGallery] = useState<GalleryCollection | null>(null);
  const [selectedMediaIds, setSelectedMediaIds] = useState<string[]>([]);
  const { toast } = useToast();

  // Fetch gallery collections with admin visibility (includes hidden items)
  const { data: galleries = [], isLoading } = useGalleriesAdmin({ limit: 100 });

  // Fetch media assets for attachment
  const { data: mediaAssets = [] } = useMedia({ limit: 200 });

  // Filter galleries based on search and event type
  const filteredGalleries = useMemo(() => {
    return galleries.filter((gallery: GalleryCollection) => {
      const matchesSearch = searchQuery === '' || 
        gallery.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (gallery.description && gallery.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (gallery.photographer && gallery.photographer.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (gallery.location && gallery.location.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesEventType = eventTypeFilter === 'all' || gallery.eventType === eventTypeFilter;
      return matchesSearch && matchesEventType;
    });
  }, [galleries, searchQuery, eventTypeFilter]);

  // Create gallery mutation
  const createMutation = useMutation({
    mutationFn: (data: GalleryFormData) => apiRequest('POST', '/api/gallery', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gallery'] });
      setIsCreateDialogOpen(false);
      toast({
        title: "Success",
        description: "Gallery collection created successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create gallery collection.",
        variant: "destructive",
      });
    },
  });

  // Update gallery mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<GalleryFormData> }) => 
      apiRequest('PATCH', `/api/gallery/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gallery'] });
      setIsEditDialogOpen(false);
      setSelectedGallery(null);
      toast({
        title: "Success",
        description: "Gallery collection updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update gallery collection.",
        variant: "destructive",
      });
    },
  });

  // Delete gallery mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest('DELETE', `/api/gallery/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gallery'] });
      setIsDeleteDialogOpen(false);
      setSelectedGallery(null);
      toast({
        title: "Success",
        description: "Gallery collection deleted successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete gallery collection.",
        variant: "destructive",
      });
    },
  });

  // Toggle visibility mutation
  const toggleVisibilityMutation = useMutation({
    mutationFn: ({ id, visible }: { id: string; visible: boolean }) => 
      apiRequest('PATCH', `/api/gallery/${id}`, { visible }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gallery'] });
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
  const createForm = useForm<GalleryFormData>({
    resolver: zodResolver(galleryFormSchema),
    defaultValues: {
      name: '',
      description: '',
      photographer: '',
      location: '',
      eventType: '',
      featured: false,
      visible: true,
      orderIndex: 0,
      mediaIds: [],
    },
  });

  const editForm = useForm<GalleryFormData>({
    resolver: zodResolver(galleryFormSchema),
    defaultValues: {
      name: '',
      description: '',
      photographer: '',
      location: '',
      eventType: '',
      featured: false,
      visible: true,
      orderIndex: 0,
      mediaIds: [],
    },
  });

  const handleCreate = (data: GalleryFormData) => {
    createMutation.mutate(data);
  };

  const handleEdit = (gallery: GalleryCollection) => {
    setSelectedGallery(gallery);
    editForm.reset({
      name: gallery.name,
      description: gallery.description || '',
      photographer: gallery.photographer || '',
      location: gallery.location || '',
      eventType: gallery.eventType || '',
      featured: gallery.featured,
      visible: gallery.visible,
      orderIndex: gallery.orderIndex,
      mediaIds: gallery.media.map(m => m.id),
    });
    setSelectedMediaIds(gallery.media.map(m => m.id));
    setIsEditDialogOpen(true);
  };

  const handleEditSubmit = (data: GalleryFormData) => {
    if (selectedGallery) {
      updateMutation.mutate({ id: selectedGallery.id, data });
    }
  };

  const handleDelete = (gallery: GalleryCollection) => {
    setSelectedGallery(gallery);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (selectedGallery) {
      deleteMutation.mutate(selectedGallery.id);
    }
  };

  const handleToggleVisibility = (gallery: GalleryCollection) => {
    toggleVisibilityMutation.mutate({ 
      id: gallery.id, 
      visible: !gallery.visible 
    });
  };

  const handleMediaSelection = (mediaId: string, checked: boolean) => {
    if (checked) {
      setSelectedMediaIds(prev => [...prev, mediaId]);
    } else {
      setSelectedMediaIds(prev => prev.filter(id => id !== mediaId));
    }
  };

  const eventTypeOptions = [
    { value: 'all', label: 'All Event Types' },
    { value: 'Wedding', label: 'Wedding' },
    { value: 'Engagement', label: 'Engagement' },
    { value: 'Corporate', label: 'Corporate' },
    { value: 'Family', label: 'Family' },
    { value: 'Portrait', label: 'Portrait' },
    { value: 'Event', label: 'Event' },
  ];

  const GalleryForm = ({ form, onSubmit, submitText, selectedMediaIds, onMediaSelection }: {
    form: any;
    onSubmit: (data: GalleryFormData) => void;
    submitText: string;
    selectedMediaIds: string[];
    onMediaSelection: (mediaId: string, checked: boolean) => void;
  }) => (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Gallery Name *</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="Enter gallery name..." 
                    {...field}
                    data-testid="input-gallery-name"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="eventType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Event Type</FormLabel>
                <FormControl>
                  <Select value={field.value || ''} onValueChange={field.onChange}>
                    <SelectTrigger data-testid="select-gallery-event-type">
                      <SelectValue placeholder="Select event type" />
                    </SelectTrigger>
                    <SelectContent>
                      {eventTypeOptions.slice(1).map(option => (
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
            name="photographer"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Photographer</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="Enter photographer name..." 
                    {...field}
                    data-testid="input-gallery-photographer"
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
                    placeholder="Enter location..." 
                    {...field}
                    data-testid="input-gallery-location"
                  />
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
                  placeholder="Enter gallery description..."
                  className="min-h-[100px]"
                  {...field}
                  data-testid="textarea-gallery-description"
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
                  <FormLabel className="text-base">Featured Gallery</FormLabel>
                  <FormDescription>
                    Highlight this gallery
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    data-testid="switch-gallery-featured"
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
                    data-testid="switch-gallery-visible"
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
              Select images and videos to include in this gallery
            </p>
            <div className="border rounded-lg p-4 max-h-60 overflow-y-auto">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {mediaAssets.map((media: MediaAsset) => (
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
            data-testid="button-save-gallery"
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
          <h2 className="text-2xl font-bold text-foreground">Gallery Management</h2>
          <p className="text-muted-foreground">
            Organize photo galleries and portfolio collections
          </p>
        </div>
        <div className="flex gap-3 self-start">
          <Button 
            onClick={() => setIsCreateDialogOpen(true)}
            data-testid="button-create-gallery"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Gallery
          </Button>
          <Button 
            onClick={() => setIsUploadDialogOpen(true)}
            variant="outline"
            data-testid="button-upload-gallery"
          >
            <Upload className="w-4 h-4 mr-2" />
            Upload for Gallery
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
                  placeholder="Search galleries..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-galleries"
                />
              </div>
            </div>
            <div className="sm:w-48">
              <Label htmlFor="event-type-filter">Event Type</Label>
              <Select value={eventTypeFilter} onValueChange={setEventTypeFilter}>
                <SelectTrigger data-testid="select-filter-event-type">
                  <SelectValue placeholder="Filter by event type" />
                </SelectTrigger>
                <SelectContent>
                  {eventTypeOptions.map(option => (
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

      {/* Galleries List */}
      <div className="space-y-4">
        {isLoading ? (
          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading galleries...</p>
              </div>
            </CardContent>
          </Card>
        ) : filteredGalleries.length === 0 ? (
          <Card>
            <CardContent className="p-6">
              <div className="text-center text-muted-foreground">
                <FolderOpen className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium mb-2">No galleries found</p>
                <p>
                  {searchQuery || eventTypeFilter !== 'all'
                    ? 'Try adjusting your filters'
                    : 'Create your first gallery collection to get started'
                  }
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence>
              {filteredGalleries.map((gallery: GalleryCollection) => (
                <motion.div
                  key={gallery.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card className={`h-full ${!gallery.visible ? 'opacity-60' : ''}`}>
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <CardTitle className="text-lg truncate">{gallery.name}</CardTitle>
                            {gallery.featured && (
                              <Star className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                            )}
                            {!gallery.visible && (
                              <EyeOff className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                            {gallery.eventType && (
                              <Badge variant="outline" className="text-xs">
                                {gallery.eventType}
                              </Badge>
                            )}
                            {gallery.photographer && (
                              <span className="flex items-center gap-1">
                                <User className="w-3 h-3" />
                                {gallery.photographer}
                              </span>
                            )}
                            {gallery.location && (
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {gallery.location}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleVisibility(gallery)}
                            disabled={toggleVisibilityMutation.isPending}
                            data-testid={`button-toggle-visibility-${gallery.id}`}
                          >
                            {gallery.visible ? (
                              <Eye className="w-4 h-4" />
                            ) : (
                              <EyeOff className="w-4 h-4" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(gallery)}
                            data-testid={`button-edit-gallery-${gallery.id}`}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(gallery)}
                            data-testid={`button-delete-gallery-${gallery.id}`}
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {gallery.description && (
                        <p className="text-sm text-muted-foreground mb-4 line-clamp-3">
                          {gallery.description}
                        </p>
                      )}
                      
                      {gallery.media.length > 0 ? (
                        <div>
                          <div className="grid grid-cols-3 gap-1 mb-3">
                            {gallery.media.slice(0, 6).map((media: MediaAsset) => (
                              <div key={media.id} className="aspect-square relative rounded overflow-hidden">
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
                            ))}
                            {gallery.media.length > 6 && (
                              <div className="aspect-square bg-gray-100 rounded flex items-center justify-center">
                                <div className="text-center">
                                  <Images className="w-6 h-6 text-muted-foreground mx-auto mb-1" />
                                  <p className="text-xs text-muted-foreground">
                                    +{gallery.media.length - 6} more
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {gallery.media.length} {gallery.media.length === 1 ? 'item' : 'items'}
                          </p>
                        </div>
                      ) : (
                        <div className="text-center py-8 text-muted-foreground">
                          <Images className="w-8 h-8 mx-auto mb-2 opacity-50" />
                          <p className="text-sm">No media attached</p>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-4 text-xs text-muted-foreground mt-4 pt-4 border-t">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {format(new Date(gallery.createdAt), 'MMM d, yyyy')}
                        </span>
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
            <DialogTitle>Create New Gallery Collection</DialogTitle>
            <DialogDescription>
              Create a new photo/video gallery collection.
            </DialogDescription>
          </DialogHeader>
          <GalleryForm
            form={createForm}
            onSubmit={handleCreate}
            submitText="Create Gallery"
            selectedMediaIds={selectedMediaIds}
            onMediaSelection={handleMediaSelection}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Gallery Collection</DialogTitle>
            <DialogDescription>
              Update the gallery information and media selection.
            </DialogDescription>
          </DialogHeader>
          <GalleryForm
            form={editForm}
            onSubmit={handleEditSubmit}
            submitText="Save Changes"
            selectedMediaIds={selectedMediaIds}
            onMediaSelection={handleMediaSelection}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Gallery Collection</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{selectedGallery?.name}"? This action cannot be undone.
              All media relationships will be removed, but the media files themselves will remain.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete-gallery"
            >
              {deleteMutation.isPending && (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              )}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Upload Dialog for Gallery Creation */}
      <UploadDialog 
        open={isUploadDialogOpen}
        onOpenChange={setIsUploadDialogOpen}
        galleryMode={true}
        onUploadComplete={() => {
          // Refresh galleries list after successful creation
          queryClient.invalidateQueries({ queryKey: ['/api/gallery'] });
          setIsUploadDialogOpen(false);
          toast({
            title: "Success",
            description: "Gallery created successfully with uploaded media.",
          });
        }}
      />
    </div>
  );
};

export default GalleryTab;