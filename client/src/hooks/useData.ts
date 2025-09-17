import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useCallback } from 'react';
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
    cardSize: headline.cardSize || 'medium',
    cardType: headline.cardType || 'regular', // ✅ FIXED: Include cardType in transformation
    visible: headline.visible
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
function transformReview(review: Review): Review {
  return {
    id: review.id,
    rating: review.rating,
    content: review.content,
    clientName: review.clientName,
    artistName: review.artistName || null,
    artistDivision: review.artistDivision || null,
    artistMarket: review.artistMarket || null,
    eventType: review.eventType,
    eventDate: review.eventDate || null,
    featured: review.featured || false,
    orderIndex: review.orderIndex || null,
    createdAt: new Date(review.createdAt),
    updatedAt: new Date(review.updatedAt),
    visible: review.visible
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
  // Transform each gallery collection into a single gallery image item
  // using the first media item as the representative image
  return galleries.map(gallery => {
    const firstMedia = gallery.media[0];
    if (!firstMedia) {
      return null;
    }
    
    return {
      id: gallery.id, // Use gallery collection ID, not individual media ID
      url: firstMedia.url,
      alt: firstMedia.alt,
      caption: gallery.name, // Use gallery name as caption
      aspectRatio: (firstMedia.aspectRatio as 'portrait' | 'landscape' | 'square') || 'landscape',
      photographer: gallery.photographer || undefined,
      location: gallery.location || undefined,
      media: gallery.media.map(m => ({
        id: m.id,
        type: m.type,
        url: m.url,
        alt: m.alt,
        caption: m.caption || undefined,
        aspectRatio: m.aspectRatio || undefined
      }))
    };
  }).filter(Boolean) as GalleryImage[];
}

// Headlines hooks
export function useHeadlines(options?: {
  department?: string;
  featured?: boolean;
  limit?: number;
  offset?: number;
  includeHidden?: boolean; // Admin option to see all headlines
}) {
  const queryParams = new URLSearchParams();
  if (options?.department) queryParams.set('department', options.department);
  if (options?.featured !== undefined) queryParams.set('featured', options.featured.toString());
  if (options?.limit) queryParams.set('limit', options.limit.toString());
  if (options?.offset) queryParams.set('offset', options.offset.toString());
  if (options?.includeHidden) queryParams.set('includeHidden', 'true');
  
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

// Infinite headlines hook - 20 per page
export function useInfiniteHeadlines(options?: {
  department?: string;
  featured?: boolean;
}) {
  return useInfiniteQuery({
    queryKey: ['/api/headlines', 'infinite', options],
    queryFn: async ({ pageParam = 0 }) => {
      const queryParams = new URLSearchParams();
      queryParams.set('limit', '20');
      queryParams.set('offset', pageParam.toString());
      if (options?.department) queryParams.set('department', options.department);
      if (options?.featured !== undefined) queryParams.set('featured', options.featured.toString());
      
      const url = `/api/headlines?${queryParams.toString()}`;
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch headlines: ${response.statusText}`);
      }
      return response.json();
    },
    getNextPageParam: (lastPage: HeadlineWithMedia[], allPages) => {
      const currentOffset = allPages.length * 20;
      return lastPage.length === 20 ? currentOffset : undefined;
    },
    select: (data) => ({
      pages: data.pages.map(page => page.map(transformHeadlineToVisual)),
      pageParams: data.pageParams,
    }),
    initialPageParam: 0,
    staleTime: 5 * 60 * 1000,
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

// Infinite gallery hook - 8 per page
export function useInfiniteGallery(options?: {
  featured?: boolean;
}) {
  return useInfiniteQuery({
    queryKey: ['/api/gallery', 'infinite', options],
    queryFn: async ({ pageParam = 0 }) => {
      const queryParams = new URLSearchParams();
      queryParams.set('limit', '8');
      queryParams.set('offset', pageParam.toString());
      if (options?.featured !== undefined) queryParams.set('featured', options.featured.toString());
      
      const url = `/api/gallery?${queryParams.toString()}`;
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch galleries: ${response.statusText}`);
      }
      return response.json();
    },
    getNextPageParam: (lastPage: GalleryWithMedia[], allPages) => {
      const currentOffset = allPages.length * 8;
      return lastPage.length === 8 ? currentOffset : undefined;
    },
    select: (data) => ({
      pages: data.pages.map(page => transformGalleryToImages(page)),
      pageParams: data.pageParams,
    }),
    initialPageParam: 0,
    staleTime: 10 * 60 * 1000,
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

// Infinite metrics hook - 6 per page
export function useInfiniteMetrics(options?: {
  category?: string;
  period?: string;
}) {
  return useInfiniteQuery({
    queryKey: ['/api/metrics', 'infinite', options],
    queryFn: async ({ pageParam = 0 }) => {
      const queryParams = new URLSearchParams();
      queryParams.set('limit', '6');
      queryParams.set('offset', pageParam.toString());
      if (options?.category) queryParams.set('category', options.category);
      if (options?.period) queryParams.set('period', options.period);
      
      const url = `/api/metrics?${queryParams.toString()}`;
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch metrics: ${response.statusText}`);
      }
      return response.json();
    },
    getNextPageParam: (lastPage: SalesMetric[], allPages) => {
      const currentOffset = allPages.length * 6;
      return lastPage.length === 6 ? currentOffset : undefined;
    },
    select: (data) => ({
      pages: data.pages.map(page => page.map(transformSalesMetric)),
      pageParams: data.pageParams,
    }),
    initialPageParam: 0,
    staleTime: 2 * 60 * 1000,
  });
}

// Sales sections hooks (Services and Venues)
export function useSalesSections(options?: {
  category?: "service" | "venue";
  year?: number;
  market?: "mn" | "national";
  visible?: boolean;
  limit?: number;
  offset?: number;
}) {
  const queryParams = new URLSearchParams();
  if (options?.category) queryParams.set('category', options.category);
  if (options?.year) queryParams.set('year', options.year.toString());
  if (options?.market) queryParams.set('market', options.market);
  if (options?.visible !== undefined) queryParams.set('visible', options.visible.toString());
  if (options?.limit) queryParams.set('limit', options.limit.toString());
  if (options?.offset) queryParams.set('offset', options.offset.toString());
  
  const queryString = queryParams.toString();
  const url = `/api/sales-sections${queryString ? `?${queryString}` : ''}`;

  return useQuery({
    queryKey: ['/api/sales-sections', options],
    queryFn: async () => {
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch sales sections: ${response.statusText}`);
      }
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useSalesSection(id: string) {
  return useQuery({
    queryKey: ['/api/sales-sections/single', id],
    queryFn: async () => {
      const response = await fetch(`/api/sales-sections/${id}`, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch sales section: ${response.statusText}`);
      }
      return response.json();
    },
    enabled: !!id,
  });
}

// Sales sections mutations
export function useCreateSalesSection() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (section: any) => {
      const response = await apiRequest('POST', '/api/sales-sections', section);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/sales-sections'] });
    },
  });
}

export function useUpdateSalesSection() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: any }) => {
      const response = await apiRequest('PATCH', `/api/sales-sections/${id}`, updates);
      return response.json();
    },
    // Optimistic updates for immediate UI feedback
    onMutate: async ({ id, updates }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['/api/sales-sections'] });
      
      // Snapshot the previous value
      const previousSections = queryClient.getQueriesData({ queryKey: ['/api/sales-sections'] });
      const previousSingleSection = queryClient.getQueryData(['/api/sales-sections/single', id]);
      
      // Optimistically update the cache for all sales-sections queries
      queryClient.setQueriesData({ queryKey: ['/api/sales-sections'] }, (old: any) => {
        if (!old) return old;
        return old.map((item: any) => 
          item.id === id ? { ...item, ...updates } : item
        );
      });
      
      // Optimistically update the single section cache if it exists
      if (previousSingleSection) {
        queryClient.setQueryData(['/api/sales-sections/single', id], (old: any) => 
          old ? { ...old, ...updates } : old
        );
      }
      
      // Return a context object with the snapshotted values
      return { previousSections, previousSingleSection, id };
    },
    // If the mutation fails, use the context returned from onMutate to roll back
    onError: (err, { id }, context) => {
      if (context?.previousSections) {
        context.previousSections.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
      if (context?.previousSingleSection) {
        queryClient.setQueryData(['/api/sales-sections/single', id], context.previousSingleSection);
      }
    },
    // Always refetch after error or success to ensure consistency
    onSettled: (data, error, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['/api/sales-sections'] });
      queryClient.invalidateQueries({ queryKey: ['/api/sales-sections/single', id] });
    },
  });
}

export function useDeleteSalesSection() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      await apiRequest('DELETE', `/api/sales-sections/${id}`);
      return id;
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ['/api/sales-sections'] });
      queryClient.removeQueries({ queryKey: ['/api/sales-sections/single', id] });
    },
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

// Infinite reviews hook - 8 per page
export function useInfiniteReviews(options?: {
  featured?: boolean;
  artistDivision?: string;
  rating?: number;
}) {
  return useInfiniteQuery({
    queryKey: ['/api/reviews', 'infinite', options],
    queryFn: async ({ pageParam = 0 }) => {
      const queryParams = new URLSearchParams();
      queryParams.set('limit', '8');
      queryParams.set('offset', pageParam.toString());
      if (options?.featured !== undefined) queryParams.set('featured', options.featured.toString());
      if (options?.artistDivision) queryParams.set('artistDivision', options.artistDivision);
      if (options?.rating) queryParams.set('rating', options.rating.toString());
      
      const url = `/api/reviews?${queryParams.toString()}`;
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch reviews: ${response.statusText}`);
      }
      return response.json();
    },
    getNextPageParam: (lastPage: Review[], allPages) => {
      const currentOffset = allPages.length * 8;
      return lastPage.length === 8 ? currentOffset : undefined;
    },
    select: (data) => ({
      pages: data.pages.map(page => page.map(transformReview)),
      pageParams: data.pageParams,
    }),
    initialPageParam: 0,
    staleTime: 15 * 60 * 1000,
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

// Users management hooks
export function useUsers(options?: {
  isAdmin?: boolean;
  limit?: number;
  offset?: number;
  search?: string;
  sortBy?: 'createdAt' | 'lastLoginAt' | 'lastActiveAt' | 'pageViews' | 'sessionCount';
  sortOrder?: 'asc' | 'desc';
}) {
  const queryParams = new URLSearchParams();
  if (options?.isAdmin !== undefined) queryParams.set('isAdmin', options.isAdmin.toString());
  if (options?.limit) queryParams.set('limit', options.limit.toString());
  if (options?.offset) queryParams.set('offset', options.offset.toString());
  if (options?.search) queryParams.set('search', options.search);
  if (options?.sortBy) queryParams.set('sortBy', options.sortBy);
  if (options?.sortOrder) queryParams.set('sortOrder', options.sortOrder);
  
  const queryString = queryParams.toString();
  const url = `/api/users${queryString ? `?${queryString}` : ''}`;

  return useQuery({
    queryKey: ['/api/users', options],
    queryFn: async () => {
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch users: ${response.statusText}`);
      }
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useUsersCount(options?: {
  isAdmin?: boolean;
  search?: string;
}) {
  const queryParams = new URLSearchParams();
  if (options?.isAdmin !== undefined) queryParams.set('isAdmin', options.isAdmin.toString());
  if (options?.search) queryParams.set('search', options.search);
  
  const queryString = queryParams.toString();
  const url = `/api/users/count${queryString ? `?${queryString}` : ''}`;

  return useQuery({
    queryKey: ['/api/users/count', options],
    queryFn: async () => {
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch users count: ${response.statusText}`);
      }
      const data = await response.json();
      return data.count || 0;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useUserAnalytics() {
  return useQuery({
    queryKey: ['/api/users/analytics'],
    queryFn: async () => {
      const response = await fetch('/api/users/analytics', { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Failed to fetch user analytics: ${response.statusText}`);
      }
      return response.json();
    },
    staleTime: 15 * 60 * 1000, // 15 minutes for analytics
  });
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ userId, isAdmin }: { userId: string; isAdmin: boolean }) => {
      const response = await apiRequest('PATCH', `/api/users/${userId}/role`, { isAdmin });
      return response.json();
    },
    onSuccess: () => {
      // Invalidate all user-related queries to refresh the data
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/users/analytics'] });
      queryClient.invalidateQueries({ queryKey: ['/api/users/count'] });
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ userId, updates }: { userId: string; updates: { firstName?: string; lastName?: string; email?: string; profileImageUrl?: string } }) => {
      const response = await apiRequest('PATCH', `/api/users/${userId}`, updates);
      return response.json();
    },
    onSuccess: () => {
      // Invalidate all user-related queries to refresh the data
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
    },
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

// Mixed infinite feed hook for unified infinite scroll
export function useMixedInfiniteFeed(options?: {
  department?: string;
  featured?: boolean;
}) {
  // Use all four infinite hooks
  const headlinesQuery = useInfiniteHeadlines({
    department: options?.department,
    featured: options?.featured,
  });
  
  const galleryQuery = useInfiniteGallery({
    featured: options?.featured,
  });
  
  const reviewsQuery = useInfiniteReviews({
    featured: options?.featured,
  });
  
  const metricsQuery = useInfiniteMetrics();

  // Calculate overall loading states
  const isLoading = headlinesQuery.isLoading || galleryQuery.isLoading || 
                   reviewsQuery.isLoading || metricsQuery.isLoading;
  
  const isFetchingNext = headlinesQuery.isFetchingNextPage || galleryQuery.isFetchingNextPage || 
                        reviewsQuery.isFetchingNextPage || metricsQuery.isFetchingNextPage;
  
  const hasMore = headlinesQuery.hasNextPage || galleryQuery.hasNextPage || 
                 reviewsQuery.hasNextPage || metricsQuery.hasNextPage;
  
  // Collect errors from all queries
  const error = headlinesQuery.error || galleryQuery.error || 
               reviewsQuery.error || metricsQuery.error;

  // Merge all pages of data from all queries
  const allHeadlines = headlinesQuery.data?.pages.flat() || [];
  const allGalleryImages = galleryQuery.data?.pages.flat() || [];
  const allReviews = reviewsQuery.data?.pages.flat() || [];
  const allMetrics = metricsQuery.data?.pages.flat() || [];

  // Mixed content using ratio-based interleaving (H:G:R:M = 3:1:1:1)
  const feedItems = useMemo(() => {
    const mixedContent: Array<{ 
      type: 'headline' | 'gallery' | 'review' | 'metric'; 
      item: any; 
      key: string; 
    }> = [];

    // Calculate how many items to show based on ratios
    const totalItems = allHeadlines.length + allGalleryImages.length + allReviews.length + allMetrics.length;
    if (totalItems === 0) return [];

    // Ratio H:G:R:M = 3:1:1:1 (out of 6 parts total)
    const ratio = { headlines: 3, gallery: 1, reviews: 1, metrics: 1 };
    const totalRatioParts = 6;

    // Calculate indices for interleaving
    let hIndex = 0, gIndex = 0, rIndex = 0, mIndex = 0;
    
    // Continue until we've processed all available items
    while (hIndex < allHeadlines.length || gIndex < allGalleryImages.length || 
           rIndex < allReviews.length || mIndex < allMetrics.length) {
      
      // Add headlines (3 parts out of 6)
      for (let i = 0; i < ratio.headlines && hIndex < allHeadlines.length; i++) {
        mixedContent.push({
          type: 'headline',
          item: allHeadlines[hIndex],
          key: `headline-${allHeadlines[hIndex].id}`,
        });
        hIndex++;
      }

      // Add gallery image (1 part out of 6)
      if (gIndex < allGalleryImages.length) {
        mixedContent.push({
          type: 'gallery',
          item: allGalleryImages[gIndex],
          key: `gallery-${allGalleryImages[gIndex].id}`,
        });
        gIndex++;
      }

      // Add review (1 part out of 6)
      if (rIndex < allReviews.length) {
        mixedContent.push({
          type: 'review',
          item: allReviews[rIndex],
          key: `review-${allReviews[rIndex].id}`,
        });
        rIndex++;
      }

      // Add metric (1 part out of 6)
      if (mIndex < allMetrics.length) {
        mixedContent.push({
          type: 'metric',
          item: allMetrics[mIndex],
          key: `metric-${allMetrics[mIndex].id}`,
        });
        mIndex++;
      }
    }

    // Final deduplication by type:id to ensure no duplicates
    const seen = new Set<string>();
    const uniqueContent = mixedContent.filter(item => {
      const uniqueKey = `${item.type}:${item.item.id}`;
      if (seen.has(uniqueKey)) {
        console.log('🔍 Duplicate detected and filtered:', uniqueKey, item);
        return false;
      }
      seen.add(uniqueKey);
      return true;
    });

    // Debug removed - functionality working correctly

    return uniqueContent;
  }, [allHeadlines, allGalleryImages, allReviews, allMetrics]);

  // Load more function that triggers all available next pages
  const loadMore = useCallback(async () => {
    const promises: Promise<any>[] = [];

    if (headlinesQuery.hasNextPage && !headlinesQuery.isFetchingNextPage) {
      promises.push(headlinesQuery.fetchNextPage());
    }
    if (galleryQuery.hasNextPage && !galleryQuery.isFetchingNextPage) {
      promises.push(galleryQuery.fetchNextPage());
    }
    if (reviewsQuery.hasNextPage && !reviewsQuery.isFetchingNextPage) {
      promises.push(reviewsQuery.fetchNextPage());
    }
    if (metricsQuery.hasNextPage && !metricsQuery.isFetchingNextPage) {
      promises.push(metricsQuery.fetchNextPage());
    }

    if (promises.length > 0) {
      await Promise.allSettled(promises);
    }
  }, [
    headlinesQuery.hasNextPage, headlinesQuery.isFetchingNextPage, headlinesQuery.fetchNextPage,
    galleryQuery.hasNextPage, galleryQuery.isFetchingNextPage, galleryQuery.fetchNextPage,
    reviewsQuery.hasNextPage, reviewsQuery.isFetchingNextPage, reviewsQuery.fetchNextPage,
    metricsQuery.hasNextPage, metricsQuery.isFetchingNextPage, metricsQuery.fetchNextPage,
  ]);

  return {
    feedItems,
    loadMore,
    hasMore,
    isLoading,
    isFetchingNext,
    error,
    // Individual query access for debugging
    queries: {
      headlines: headlinesQuery,
      gallery: galleryQuery,
      reviews: reviewsQuery,
      metrics: metricsQuery,
    }
  };
}

// Export types for use in components
export type { GalleryImage };