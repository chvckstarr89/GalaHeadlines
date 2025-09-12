import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import type { 
  HeadlineWithMedia, 
  GalleryWithMedia, 
  SalesMetric, 
  Review, 
  MediaAsset,
  HeadlineComment 
} from '@shared/schema';
import type { VisualHeadline } from '@/components/VisualHeadlineCard';
import type { SalesMetric as ComponentSalesMetric } from '@/components/SalesMetricCard';
import type { Review as ComponentReview } from '@/components/ReviewCard';

// Transform database headline to component interface
function transformHeadlineToVisual(headline: HeadlineWithMedia): VisualHeadline {
  return {
    id: headline.id,
    title: headline.title,
    subtitle: headline.subtitle || undefined,
    content: headline.content,
    department: headline.department,
    media: headline.media.map(media => ({
      id: media.id,
      type: media.type,
      url: media.url,
      thumbnail: media.thumbnail || undefined,
      alt: media.alt,
      caption: media.caption || undefined,
      aspectRatio: media.aspectRatio || 'landscape'
    })),
    featured: headline.featured || false,
    likes: headline.likes || 0,
    isLiked: (headline as any).isLiked || false, // This comes from the API when userId is provided
    commentCount: headline.commentCount || 0,
    createdAt: new Date(headline.createdAt),
    ctaText: headline.ctaText || undefined,
    ctaUrl: headline.ctaUrl || undefined,
    cardSize: headline.cardSize || 'medium'
  };
}

// Transform database sales metric to component interface  
function transformSalesMetric(metric: SalesMetric): ComponentSalesMetric {
  return {
    id: metric.id,
    title: metric.title,
    value: Number(metric.value),
    target: metric.target ? Number(metric.target) : undefined,
    format: metric.format,
    trend: metric.trend,
    trendValue: Number(metric.trendValue),
    description: metric.description || undefined,
    category: metric.category
  };
}

// Transform database review to component interface
function transformReview(review: Review): ComponentReview {
  return {
    id: review.id,
    rating: review.rating,
    content: review.content,
    clientName: review.clientName,
    artistName: review.artistName || undefined,
    artistDivision: review.artistDivision || undefined,
    artistMarket: review.artistMarket || undefined,
    eventType: review.eventType,
    featured: review.featured || false,
    createdAt: new Date(review.createdAt)
  };
}

// Transform gallery to match GalleryImageCard interface
interface GalleryImage {
  id: string;
  url?: string;
  alt: string;
  caption?: string;
  aspectRatio: 'portrait' | 'landscape' | 'square';
  photographer?: string;
  location?: string;
  media?: Array<{
    id: string;
    type: 'image' | 'video';
    url: string;
    alt: string;
    caption?: string;
    aspectRatio?: string;
  }>;
}

function transformGalleryToImages(galleries: GalleryWithMedia[]): GalleryImage[] {
  return galleries.flatMap(gallery => 
    gallery.media.map((media, index) => ({
      id: `${gallery.id}-${media.id}`,
      url: media.url,
      alt: media.alt,
      caption: media.caption || gallery.name,
      aspectRatio: (media.aspectRatio as 'portrait' | 'landscape' | 'square') || 'landscape',
      photographer: gallery.photographer || undefined,
      location: gallery.location || undefined,
      media: gallery.media.length > 1 ? gallery.media.map(m => ({
        id: m.id,
        type: m.type,
        url: m.url,
        alt: m.alt,
        caption: m.caption || undefined,
        aspectRatio: m.aspectRatio || undefined
      })) : undefined
    }))
  );
}

// Headlines hooks
export function useHeadlines(options?: {
  department?: string;
  featured?: boolean;
  limit?: number;
  offset?: number;
}) {
  const queryParams = new URLSearchParams();
  if (options?.department) queryParams.set('department', options.department);
  if (options?.featured !== undefined) queryParams.set('featured', options.featured.toString());
  if (options?.limit) queryParams.set('limit', options.limit.toString());
  if (options?.offset) queryParams.set('offset', options.offset.toString());
  
  const queryString = queryParams.toString();
  const url = `/api/headlines${queryString ? `?${queryString}` : ''}`;

  return useQuery({
    queryKey: ['/api/headlines', options],
    queryFn: async () => {
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch headlines: ${response.statusText}`);
      }
      return response.json();
    },
    select: (data: HeadlineWithMedia[]) => data.map(transformHeadlineToVisual),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useHeadline(id: string) {
  return useQuery({
    queryKey: ['/api/headlines/single', id],
    queryFn: async () => {
      const response = await fetch(`/api/headlines/${id}`, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch headline: ${response.statusText}`);
      }
      return response.json();
    },
    select: (data: HeadlineWithMedia) => transformHeadlineToVisual(data),
    enabled: !!id,
  });
}

// Gallery hooks
export function useGalleries(options?: {
  featured?: boolean;
  limit?: number;
  offset?: number;
}) {
  const queryParams = new URLSearchParams();
  if (options?.featured !== undefined) queryParams.set('featured', options.featured.toString());
  if (options?.limit) queryParams.set('limit', options.limit.toString());
  if (options?.offset) queryParams.set('offset', options.offset.toString());
  
  const queryString = queryParams.toString();
  const url = `/api/gallery${queryString ? `?${queryString}` : ''}`;

  return useQuery({
    queryKey: ['/api/gallery', options],
    queryFn: async () => {
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch galleries: ${response.statusText}`);
      }
      return response.json();
    },
    select: (data: GalleryWithMedia[]) => transformGalleryToImages(data),
    staleTime: 10 * 60 * 1000, // 10 minutes for gallery data
  });
}

// Admin-specific hook that returns raw gallery data without transformation
export function useGalleriesAdmin(options?: {
  featured?: boolean;
  limit?: number;
  offset?: number;
}) {
  const queryParams = new URLSearchParams();
  if (options?.featured !== undefined) queryParams.set('featured', options.featured.toString());
  if (options?.limit) queryParams.set('limit', options.limit.toString());
  if (options?.offset) queryParams.set('offset', options.offset.toString());
  
  const queryString = queryParams.toString();
  const url = `/api/gallery${queryString ? `?${queryString}` : ''}`;

  return useQuery({
    queryKey: ['/api/gallery', 'admin', options],
    queryFn: async () => {
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch galleries: ${response.statusText}`);
      }
      return response.json();
    },
    staleTime: 10 * 60 * 1000, // 10 minutes for gallery data
  });
}

export function useGallery(id: string) {
  return useQuery({
    queryKey: ['/api/gallery/single', id],
    queryFn: async () => {
      const response = await fetch(`/api/gallery/${id}`, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch gallery: ${response.statusText}`);
      }
      return response.json();
    },
    enabled: !!id,
  });
}

// Sales metrics hooks
export function useSalesMetrics(options?: {
  category?: string;
  period?: string;
  limit?: number;
  offset?: number;
}) {
  const queryParams = new URLSearchParams();
  if (options?.category) queryParams.set('category', options.category);
  if (options?.period) queryParams.set('period', options.period);
  if (options?.limit) queryParams.set('limit', options.limit.toString());
  if (options?.offset) queryParams.set('offset', options.offset.toString());
  
  const queryString = queryParams.toString();
  const url = `/api/metrics${queryString ? `?${queryString}` : ''}`;

  return useQuery({
    queryKey: ['/api/metrics', options],
    queryFn: async () => {
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch metrics: ${response.statusText}`);
      }
      return response.json();
    },
    select: (data: SalesMetric[]) => data.map(transformSalesMetric),
    staleTime: 2 * 60 * 1000, // 2 minutes for metrics
  });
}

export function useSalesMetric(id: string) {
  return useQuery({
    queryKey: ['/api/metrics/single', id],
    queryFn: async () => {
      const response = await fetch(`/api/metrics/${id}`, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch sales metric: ${response.statusText}`);
      }
      return response.json();
    },
    select: (data: SalesMetric) => transformSalesMetric(data),
    enabled: !!id,
  });
}

// Reviews hooks
export function useReviews(options?: {
  featured?: boolean;
  artistDivision?: string;
  rating?: number;
  limit?: number;
  offset?: number;
}) {
  const queryParams = new URLSearchParams();
  if (options?.featured !== undefined) queryParams.set('featured', options.featured.toString());
  if (options?.artistDivision) queryParams.set('artistDivision', options.artistDivision);
  if (options?.rating) queryParams.set('rating', options.rating.toString());
  if (options?.limit) queryParams.set('limit', options.limit.toString());
  if (options?.offset) queryParams.set('offset', options.offset.toString());
  
  const queryString = queryParams.toString();
  const url = `/api/reviews${queryString ? `?${queryString}` : ''}`;

  return useQuery({
    queryKey: ['/api/reviews', options],
    queryFn: async () => {
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch reviews: ${response.statusText}`);
      }
      return response.json();
    },
    select: (data: Review[]) => data.map(transformReview),
    staleTime: 15 * 60 * 1000, // 15 minutes for reviews
  });
}

export function useReview(id: string) {
  return useQuery({
    queryKey: ['/api/reviews/single', id],
    queryFn: async () => {
      const response = await fetch(`/api/reviews/${id}`, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch review: ${response.statusText}`);
      }
      return response.json();
    },
    select: (data: Review) => transformReview(data),
    enabled: !!id,
  });
}

// Like/Unlike mutations
export function useLikeHeadline() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (headlineId: string) => {
      const response = await apiRequest('POST', `/api/headlines/${headlineId}/like`);
      return response.json();
    },
    onSuccess: (_, headlineId) => {
      // Invalidate headlines queries to refetch with updated like counts
      queryClient.invalidateQueries({ queryKey: ['/api/headlines'] });
      queryClient.invalidateQueries({ queryKey: ['/api/headlines/single', headlineId] });
    },
  });
}

export function useUnlikeHeadline() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (headlineId: string) => {
      const response = await apiRequest('DELETE', `/api/headlines/${headlineId}/like`);
      return response.json();
    },
    onSuccess: (_, headlineId) => {
      // Invalidate headlines queries to refetch with updated like counts
      queryClient.invalidateQueries({ queryKey: ['/api/headlines'] });
      queryClient.invalidateQueries({ queryKey: ['/api/headlines/single', headlineId] });
    },
  });
}

// Comment hooks
export function useHeadlineComments(headlineId: string, options?: {
  limit?: number;
  offset?: number;
}) {
  const queryParams = new URLSearchParams();
  if (options?.limit) queryParams.set('limit', options.limit.toString());
  if (options?.offset) queryParams.set('offset', options.offset.toString());
  
  const queryString = queryParams.toString();
  const url = `/api/headlines/${headlineId}/comments${queryString ? `?${queryString}` : ''}`;

  return useQuery({
    queryKey: ['/api/headlines', headlineId, 'comments', options],
    queryFn: async () => {
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch comments: ${response.statusText}`);
      }
      return response.json();
    },
    enabled: !!headlineId,
    staleTime: 2 * 60 * 1000, // 2 minutes for comments
  });
}

export function useCreateComment() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ headlineId, content }: { headlineId: string; content: string }) => {
      const response = await apiRequest('POST', `/api/headlines/${headlineId}/comments`, { 
        content 
      });
      return response.json();
    },
    onSuccess: (_, { headlineId }) => {
      // Invalidate both comments and headlines to update counts
      queryClient.invalidateQueries({ queryKey: ['/api/headlines', headlineId, 'comments'] });
      queryClient.invalidateQueries({ queryKey: ['/api/headlines'] });
      queryClient.invalidateQueries({ queryKey: ['/api/headlines/single', headlineId] });
    },
  });
}

export function useUpdateComment() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ commentId, updates }: { commentId: string; updates: { content?: string; visible?: boolean } }) => {
      const response = await apiRequest('PATCH', `/api/comments/${commentId}`, updates);
      return response.json();
    },
    onSuccess: (data: HeadlineComment) => {
      // Invalidate comments for the specific headline
      queryClient.invalidateQueries({ queryKey: ['/api/headlines', data.headlineId, 'comments'] });
    },
  });
}

export function useDeleteComment() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (commentId: string) => {
      await apiRequest('DELETE', `/api/comments/${commentId}`);
      return commentId;
    },
    onMutate: async (commentId) => {
      // Optimistically get the comment data before deletion to know which headline to invalidate
      const commentQueries = queryClient.getQueriesData({ 
        queryKey: ['/api/headlines'], 
        type: 'active' 
      });
      
      // Find the comment across all comment queries to get the headlineId
      let headlineId: string | null = null;
      for (const [queryKey, data] of commentQueries) {
        if (Array.isArray(queryKey) && queryKey[2] === 'comments' && Array.isArray(data)) {
          const comment = data.find((c: any) => c.id === commentId);
          if (comment) {
            headlineId = comment.headlineId;
            break;
          }
        }
      }
      
      return { headlineId };
    },
    onSuccess: (_, __, context) => {
      if (context?.headlineId) {
        // Invalidate comments and headlines to update counts
        queryClient.invalidateQueries({ queryKey: ['/api/headlines', context.headlineId, 'comments'] });
        queryClient.invalidateQueries({ queryKey: ['/api/headlines'] });
        queryClient.invalidateQueries({ queryKey: ['/api/headlines/single', context.headlineId] });
      } else {
        // Fallback: invalidate all comment queries
        queryClient.invalidateQueries({ queryKey: ['/api/headlines'] });
      }
    },
  });
}

// User hooks
export function useUser() {
  return useQuery({
    queryKey: ['/api/auth/user'],
    queryFn: async () => {
      try {
        // First check authentication status with the public endpoint
        const checkResponse = await fetch('/api/auth/check', { 
          credentials: 'include',
          mode: 'cors',
          headers: {
            'Accept': 'application/json',
          }
        });
        
        if (checkResponse.ok) {
          const checkData = await checkResponse.json();
          if (checkData.authenticated && checkData.user) {
            return checkData.user;
          }
        }
        
        // If not authenticated via check, try the authenticated endpoint
        const response = await fetch('/api/auth/user', { 
          credentials: 'include',
          mode: 'cors',
          headers: {
            'Accept': 'application/json',
          }
        });
        
        if (!response.ok) {
          if (response.status === 401) {
            return null;
          }
          throw new Error('Failed to fetch user');
        }
        
        return response.json();
      } catch (error) {
        console.error('Error fetching user:', error);
        return null;
      }
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    retry: 2, // Allow two retries
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
  });
}

// Media hooks
export function useMedia(options?: {
  type?: 'image' | 'video';
  limit?: number;
  offset?: number;
}) {
  const queryParams = new URLSearchParams();
  if (options?.type) queryParams.set('type', options.type);
  if (options?.limit) queryParams.set('limit', options.limit.toString());
  if (options?.offset) queryParams.set('offset', options.offset.toString());
  
  const queryString = queryParams.toString();
  const url = `/api/media${queryString ? `?${queryString}` : ''}`;

  return useQuery({
    queryKey: ['/api/media', options],
    queryFn: async () => {
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch media: ${response.statusText}`);
      }
      return response.json();
    },
    staleTime: 10 * 60 * 1000, // 10 minutes for media
  });
}

export function useMediaAsset(id: string) {
  return useQuery({
    queryKey: ['/api/media/single', id],
    queryFn: async () => {
      const response = await fetch(`/api/media/${id}`, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch media asset: ${response.statusText}`);
      }
      return response.json();
    },
    enabled: !!id,
  });
}

// Export types for use in components
export type { GalleryImage };