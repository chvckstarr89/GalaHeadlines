import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { 
  Upload, 
  X, 
  Image as ImageIcon, 
  Video, 
  FileText, 
  CheckCircle,
  AlertCircle,
  Link as LinkIcon
} from 'lucide-react';

interface UploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploadComplete?: (mediaAssets: any[]) => void;
  galleryMode?: boolean;
}

interface UploadFile {
  id: string;
  file: File;
  preview: string;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
  result?: any;
}

interface VimeoUpload {
  url: string;
  status: 'pending' | 'processing' | 'success' | 'error';
  error?: string;
  result?: any;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export default function UploadDialog({ open, onOpenChange, onUploadComplete, galleryMode = false }: UploadDialogProps) {
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [vimeoUrl, setVimeoUrl] = useState('');
  const [vimeoUpload, setVimeoUpload] = useState<VimeoUpload | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [activeTab, setActiveTab] = useState<'files' | 'vimeo'>('files');
  
  // Form fields for metadata
  const [alt, setAlt] = useState('');
  const [caption, setCaption] = useState('');
  const [photographer, setPhotographer] = useState('');
  const [location, setLocation] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'square' | 'landscape' | 'portrait' | 'wide'>('landscape');

  // Gallery mode form fields
  const [galleryName, setGalleryName] = useState('');
  const [galleryDescription, setGalleryDescription] = useState('');
  const [galleryEventType, setGalleryEventType] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Upload mutations
  const signUrlMutation = useMutation({
    mutationFn: async (data: { filename: string; contentType: string }) => {
      const response = await apiRequest('POST', '/api/upload/sign', data);
      return response.json();
    }
  });

  const completeUploadMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest('POST', '/api/upload/complete', data);
      return response.json();
    }
  });

  const vimeoUploadMutation = useMutation({
    mutationFn: async (data: { vimeoUrl: string; alt?: string; caption?: string }) => {
      const response = await apiRequest('POST', '/api/upload/vimeo', data);
      return response.json();
    }
  });

  // Bulk gallery creation mutation for gallery mode
  const bulkGalleryMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest('POST', '/api/gallery/bulk-create', data);
      return response.json();
    },
    onSuccess: () => {
      // Invalidate both gallery and media queries to refresh UI
      queryClient.invalidateQueries({ queryKey: ['/api/gallery'] });
      queryClient.invalidateQueries({ queryKey: ['/api/media'] });
      
      toast({
        title: "Success",
        description: `Gallery "${galleryName}" created successfully with uploaded media.`
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error", 
        description: error.message || "Failed to create gallery with media.",
        variant: "destructive"
      });
    }
  });

  const validateFile = (file: File): string | null => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return 'Only JPEG, PNG, WebP, and GIF files are supported';
    }
    if (file.size > MAX_FILE_SIZE) {
      return 'File size must be less than 10MB';
    }
    return null;
  };

  const validateVimeoUrl = (url: string): boolean => {
    const vimeoRegex = /(?:vimeo\.com\/(?:.*#|.*(videos|video)\/)?([0-9]+))(?:\?(.*))?/;
    return vimeoRegex.test(url);
  };

  const createUploadFile = (file: File): UploadFile => {
    const preview = URL.createObjectURL(file);
    return {
      id: Math.random().toString(36).substring(7),
      file,
      preview,
      progress: 0,
      status: 'pending'
    };
  };

  const addFiles = useCallback((newFiles: File[]) => {
    const validFiles: UploadFile[] = [];
    const errors: string[] = [];

    newFiles.forEach(file => {
      const error = validateFile(file);
      if (error) {
        errors.push(`${file.name}: ${error}`);
      } else {
        validFiles.push(createUploadFile(file));
      }
    });

    if (errors.length > 0) {
      toast({
        title: "Upload Error",
        description: errors.join('\n'),
        variant: "destructive"
      });
    }

    if (validFiles.length > 0) {
      setFiles(prev => [...prev, ...validFiles]);
    }
  }, [toast]);

  // File upload handlers
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      addFiles(Array.from(e.target.files));
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    
    if (e.dataTransfer.files) {
      addFiles(Array.from(e.dataTransfer.files));
    }
  };

  const removeFile = (id: string) => {
    setFiles(prev => {
      const file = prev.find(f => f.id === id);
      if (file?.preview) {
        URL.revokeObjectURL(file.preview);
      }
      return prev.filter(f => f.id !== id);
    });
  };

  // Upload file to object storage using signed URL
  const uploadFileToStorage = async (
    file: File, 
    signedUrl: string,
    onProgress?: (progress: number) => void
  ): Promise<void> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      
      // Handle progress
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const progress = Math.round((e.loaded / e.total) * 100);
          onProgress?.(progress);
        }
      });
      
      // Handle completion
      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve();
        } else {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      });
      
      // Handle errors
      xhr.addEventListener('error', () => {
        reject(new Error('Upload failed'));
      });
      
      xhr.addEventListener('abort', () => {
        reject(new Error('Upload aborted'));
      });
      
      // Send the file
      xhr.open('PUT', signedUrl);
      xhr.setRequestHeader('Content-Type', file.type);
      xhr.send(file);
    });
  };

  const uploadFile = async (uploadFile: UploadFile) => {
    try {
      setFiles(prev => prev.map(f => 
        f.id === uploadFile.id 
          ? { ...f, status: 'uploading', progress: 0 }
          : f
      ));

      // Get signed URL
      const signResponse = await signUrlMutation.mutateAsync({
        filename: uploadFile.file.name,
        contentType: uploadFile.file.type
      });
      
      // Debug logging
      console.log('Sign response received:', { 
        publicUrl: signResponse.publicUrl,
        filename: signResponse.filename,
        hasSignedUrl: !!signResponse.signedUrl 
      });

      // Update progress to 20% after getting signed URL
      setFiles(prev => prev.map(f => 
        f.id === uploadFile.id 
          ? { ...f, progress: 20 }
          : f
      ));

      // Upload file to storage with progress tracking
      await uploadFileToStorage(
        uploadFile.file, 
        signResponse.signedUrl,
        (progress) => {
          // Map storage upload progress (0-100) to our progress range (20-90)
          const mappedProgress = 20 + Math.round((progress / 100) * 70);
          setFiles(prev => prev.map(f => 
            f.id === uploadFile.id 
              ? { ...f, progress: mappedProgress }
              : f
          ));
        }
      );

      // Update progress to 90% after upload complete, before database update
      setFiles(prev => prev.map(f => 
        f.id === uploadFile.id 
          ? { ...f, progress: 90 }
          : f
      ));

      // Complete upload and create media asset
      const result = await completeUploadMutation.mutateAsync({
        filename: uploadFile.file.name,
        publicUrl: signResponse.publicUrl,
        contentType: uploadFile.file.type,
        fileSize: uploadFile.file.size,
        alt: alt || uploadFile.file.name,
        caption: caption,
        aspectRatio: aspectRatio,
        photographer: photographer,
        location: location
      });

      setFiles(prev => prev.map(f => 
        f.id === uploadFile.id 
          ? { ...f, status: 'success', progress: 100, result }
          : f
      ));

      toast({
        title: "Upload Successful",
        description: `${uploadFile.file.name} has been uploaded successfully.`
      });

    } catch (error: any) {
      // Better error logging to debug the issue
      console.error('Upload error details:', {
        message: error?.message || 'Unknown error',
        status: error?.status,
        response: error?.response,
        stack: error?.stack,
        fullError: error
      });
      
      const errorMessage = error?.message || 'Upload failed';
      
      setFiles(prev => prev.map(f => 
        f.id === uploadFile.id 
          ? { ...f, status: 'error', error: errorMessage }
          : f
      ));

      toast({
        title: "Upload Failed",
        description: `Failed to upload ${uploadFile.file.name}: ${errorMessage}`,
        variant: "destructive"
      });
    }
  };

  const uploadAllFiles = async () => {
    const pendingFiles = files.filter(f => f.status === 'pending');
    await Promise.all(pendingFiles.map(uploadFile));
  };

  const handleVimeoUpload = async () => {
    if (!vimeoUrl.trim()) {
      toast({
        title: "Error",
        description: "Please enter a Vimeo URL",
        variant: "destructive"
      });
      return;
    }

    if (!validateVimeoUrl(vimeoUrl)) {
      toast({
        title: "Invalid URL",
        description: "Please enter a valid Vimeo URL",
        variant: "destructive"
      });
      return;
    }

    try {
      setVimeoUpload({
        url: vimeoUrl,
        status: 'processing'
      });

      const result = await vimeoUploadMutation.mutateAsync({
        vimeoUrl,
        alt: alt || 'Vimeo Video',
        caption: caption
      });

      setVimeoUpload(prev => prev ? {
        ...prev,
        status: 'success',
        result
      } : null);

      toast({
        title: "Video Added",
        description: "Vimeo video has been added successfully."
      });

    } catch (error: any) {
      console.error('Vimeo upload error details:', {
        message: error?.message || 'Unknown error',
        status: error?.status,
        response: error?.response,
        fullError: error
      });
      setVimeoUpload(prev => prev ? {
        ...prev,
        status: 'error',
        error: error?.message || 'Failed to process Vimeo URL'
      } : null);

      toast({
        title: "Error",
        description: "Failed to process Vimeo URL",
        variant: "destructive"
      });
    }
  };

  const handleComplete = async () => {
    const successfulUploads = files.filter(f => f.status === 'success').map(f => f.result);
    const vimeoSuccess = vimeoUpload?.status === 'success' ? [vimeoUpload.result] : [];
    const allResults = [...successfulUploads, ...vimeoSuccess];
    
    if (allResults.length === 0) {
      toast({
        title: "No Media",
        description: "Please upload at least one image or video.",
        variant: "destructive"
      });
      return;
    }

    if (galleryMode) {
      // Validate required gallery fields
      if (!galleryName.trim()) {
        toast({
          title: "Gallery Name Required",
          description: "Please enter a name for the gallery collection.",
          variant: "destructive"
        });
        return;
      }

      // Create gallery with uploaded media using bulk endpoint
      try {
        await bulkGalleryMutation.mutateAsync({
          name: galleryName.trim(),
          description: galleryDescription.trim() || null,
          photographer: photographer.trim() || null,
          location: location.trim() || null,
          eventType: galleryEventType || null,
          featured: false,
          visible: true,
          orderIndex: 0,
          mediaAssets: allResults
        });

        // Reset state
        setFiles([]);
        setVimeoUrl('');
        setVimeoUpload(null);
        setAlt('');
        setCaption('');
        setPhotographer('');
        setLocation('');
        setAspectRatio('landscape');
        setGalleryName('');
        setGalleryDescription('');
        setGalleryEventType('');
        
        onUploadComplete?.(allResults);
        onOpenChange(false);
      } catch (error) {
        // Error handled by mutation
      }
    } else {
      // Normal mode - just upload media assets
      if (allResults.length > 0) {
        onUploadComplete?.(allResults);
        queryClient.invalidateQueries({ queryKey: ['/api/media'] });
      }
      
      // Reset state
      setFiles([]);
      setVimeoUrl('');
      setVimeoUpload(null);
      setAlt('');
      setCaption('');
      setPhotographer('');
      setLocation('');
      setAspectRatio('landscape');
      
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            {galleryMode ? 'Upload Gallery Collection' : 'Upload Media'}
          </DialogTitle>
          <DialogDescription>
            {galleryMode 
              ? 'Create a new gallery collection by uploading images and filling in details'
              : 'Upload images or add videos from Vimeo to your media library'
            }
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'files' | 'vimeo')}>
          <TabsList className="grid grid-cols-2 mb-6">
            <TabsTrigger value="files" data-testid="tab-files">
              <ImageIcon className="w-4 h-4 mr-2" />
              Upload Files
            </TabsTrigger>
            <TabsTrigger value="vimeo" data-testid="tab-vimeo">
              <Video className="w-4 h-4 mr-2" />
              Add Vimeo Video
            </TabsTrigger>
          </TabsList>

          <div className="max-h-[60vh] overflow-y-auto">
            <TabsContent value="files" className="space-y-4">
              {/* File Upload Area */}
              <div
                className={`
                  relative border-2 border-dashed rounded-lg p-8 text-center transition-colors
                  ${dragActive 
                    ? 'border-purple-500 bg-purple-50 dark:bg-purple-950/20' 
                    : 'border-gray-300 dark:border-gray-600 hover:border-purple-400'
                  }
                `}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                data-testid="upload-dropzone"
              >
                <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                <p className="text-lg font-medium mb-2">
                  Drag & drop images here, or click to select
                </p>
                <p className="text-sm text-gray-500 mb-4">
                  Supports JPEG, PNG, WebP, and GIF files up to 10MB
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  data-testid="button-select-files"
                >
                  Select Files
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  data-testid="input-file"
                />
              </div>

              {/* File List */}
              <AnimatePresence>
                {files.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Selected Files ({files.length})</h4>
                      <Button
                        onClick={uploadAllFiles}
                        disabled={!files.some(f => f.status === 'pending')}
                        size="sm"
                        data-testid="button-upload-all"
                      >
                        Upload All
                      </Button>
                    </div>

                    <div className="grid gap-3 max-h-60 overflow-y-auto">
                      {files.map((file) => (
                        <motion.div
                          key={file.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          className="flex items-center gap-3 p-3 border rounded-lg"
                          data-testid={`file-item-${file.id}`}
                        >
                          <img
                            src={file.preview}
                            alt={file.file.name}
                            className="w-12 h-12 object-cover rounded"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{file.file.name}</p>
                            <p className="text-sm text-gray-500">
                              {(file.file.size / 1024 / 1024).toFixed(1)} MB
                            </p>
                            {file.status === 'uploading' && (
                              <Progress value={file.progress} className="mt-1" />
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge
                              variant={
                                file.status === 'success' ? 'default' :
                                file.status === 'error' ? 'destructive' :
                                file.status === 'uploading' ? 'secondary' : 'outline'
                              }
                            >
                              {file.status === 'success' && <CheckCircle className="w-3 h-3 mr-1" />}
                              {file.status === 'error' && <AlertCircle className="w-3 h-3 mr-1" />}
                              {file.status}
                            </Badge>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeFile(file.id)}
                              data-testid={`button-remove-${file.id}`}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </TabsContent>

            <TabsContent value="vimeo" className="space-y-4">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="vimeo-url">Vimeo URL</Label>
                  <div className="flex gap-2 mt-1">
                    <div className="relative flex-1">
                      <LinkIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        id="vimeo-url"
                        type="url"
                        placeholder="https://vimeo.com/123456789"
                        value={vimeoUrl}
                        onChange={(e) => setVimeoUrl(e.target.value)}
                        className="pl-10"
                        data-testid="input-vimeo-url"
                      />
                    </div>
                    <Button 
                      onClick={handleVimeoUpload}
                      disabled={!vimeoUrl.trim() || vimeoUploadMutation.isPending}
                      data-testid="button-add-vimeo"
                    >
                      {vimeoUploadMutation.isPending ? 'Processing...' : 'Add Video'}
                    </Button>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    Paste a Vimeo URL to add it to your media library
                  </p>
                </div>

                {vimeoUpload && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 border rounded-lg"
                    data-testid="vimeo-upload-status"
                  >
                    <div className="flex items-center gap-3">
                      <Video className="w-8 h-8 text-purple-600" />
                      <div className="flex-1">
                        <p className="font-medium">Vimeo Video</p>
                        <p className="text-sm text-gray-500 truncate">{vimeoUpload.url}</p>
                      </div>
                      <Badge
                        variant={
                          vimeoUpload.status === 'success' ? 'default' :
                          vimeoUpload.status === 'error' ? 'destructive' : 'secondary'
                        }
                      >
                        {vimeoUpload.status === 'success' && <CheckCircle className="w-3 h-3 mr-1" />}
                        {vimeoUpload.status === 'error' && <AlertCircle className="w-3 h-3 mr-1" />}
                        {vimeoUpload.status}
                      </Badge>
                    </div>
                    {vimeoUpload.error && (
                      <p className="text-sm text-red-600 mt-2">{vimeoUpload.error}</p>
                    )}
                  </motion.div>
                )}
              </div>
            </TabsContent>
          </div>

          {/* Gallery Form - Only shown in gallery mode */}
          {galleryMode && (
            <div className="border-t pt-4 space-y-4">
              <h4 className="font-medium">Gallery Collection Details</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Label htmlFor="gallery-name">Gallery Name *</Label>
                  <Input
                    id="gallery-name"
                    placeholder="Enter gallery collection name"
                    value={galleryName}
                    onChange={(e) => setGalleryName(e.target.value)}
                    data-testid="input-gallery-name"
                    className={!galleryName.trim() ? 'border-red-300 focus:border-red-500' : ''}
                  />
                  {!galleryName.trim() && (
                    <p className="text-sm text-red-600 mt-1">Gallery name is required</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="gallery-event-type">Event Type</Label>
                  <Select value={galleryEventType} onValueChange={setGalleryEventType}>
                    <SelectTrigger data-testid="select-gallery-event-type">
                      <SelectValue placeholder="Select event type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Wedding">Wedding</SelectItem>
                      <SelectItem value="Engagement">Engagement</SelectItem>
                      <SelectItem value="Corporate">Corporate</SelectItem>
                      <SelectItem value="Family">Family</SelectItem>
                      <SelectItem value="Portrait">Portrait</SelectItem>
                      <SelectItem value="Event">Event</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="gallery-description">Description</Label>
                  <Textarea
                    id="gallery-description"
                    placeholder="Describe this gallery collection..."
                    value={galleryDescription}
                    onChange={(e) => setGalleryDescription(e.target.value)}
                    rows={3}
                    data-testid="textarea-gallery-description"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Metadata Form */}
          <div className="border-t pt-4 space-y-4">
            <h4 className="font-medium">{galleryMode ? 'Media Details (Optional)' : 'Media Details (Optional)'}</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="alt">Alt Text</Label>
                <Input
                  id="alt"
                  placeholder="Describe the image/video"
                  value={alt}
                  onChange={(e) => setAlt(e.target.value)}
                  data-testid="input-alt"
                />
              </div>
              <div>
                <Label htmlFor="aspect-ratio">Aspect Ratio</Label>
                <Select value={aspectRatio} onValueChange={(value: any) => setAspectRatio(value)}>
                  <SelectTrigger data-testid="select-aspect-ratio">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="square">Square (1:1)</SelectItem>
                    <SelectItem value="landscape">Landscape (4:3)</SelectItem>
                    <SelectItem value="portrait">Portrait (3:4)</SelectItem>
                    <SelectItem value="wide">Wide (16:9)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="caption">Caption</Label>
                <Textarea
                  id="caption"
                  placeholder="Add a caption or description"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  rows={2}
                  data-testid="textarea-caption"
                />
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              data-testid="button-cancel"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleComplete}
              disabled={
                (!files.some(f => f.status === 'success') && 
                vimeoUpload?.status !== 'success') ||
                (galleryMode && !galleryName.trim()) ||
                bulkGalleryMutation.isPending
              }
              data-testid="button-complete"
            >
              {bulkGalleryMutation.isPending ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Creating Gallery...
                </>
              ) : (
                galleryMode ? 'Create Gallery' : 'Complete Upload'
              )}
            </Button>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}