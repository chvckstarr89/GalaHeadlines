import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, Users, BarChart3, Calendar, Loader2, AlertCircle } from 'lucide-react';
import { getEnhancedCardLayout } from '@/lib/layout';
import { AuroraBrandInverse } from './AuroraBackground';
import TrueMasonryGrid, { MasonryItem } from './TrueMasonryGrid';
import { MasonryWithFocus, FocusableCard } from './MasonryWithFocus';
import BellagalaInfiniteCards from './BellagalaInfiniteCards';
import CleanHeadlineCard from './CleanHeadlineCard';
import VideoHeadlineCard from './VideoHeadlineCard';
import VisualHeadlineCard from './VisualHeadlineCard';
import PhotoHeadlineCard from './PhotoHeadlineCard';
import GalleryImageCard from './GalleryImageCard';
import FloatingSidebar from './FloatingSidebar';
import { type VisualHeadline } from './VisualHeadlineCard';
import FilterBar from './FilterBar';
import SalesMetrics from './SalesMetrics';
import { type SalesMetric } from './SalesMetricCard';
import ReviewCard from './ReviewCard';
import type { Review } from '@shared/schema';
import FloatingActionButton from './FloatingActionButton';
import AdminModal from './AdminModal';
import UploadDialog from './UploadDialog';
import HeadlineDetailModal from './HeadlineDetailModal';
import AdminToggleButton from './AdminToggleButton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, TrendingUp, Quote, Camera, Video } from 'lucide-react';
import BellagalaFloatingDock from './BellagalaFloatingDock';
import { 
  useMixedInfiniteFeed,
  useLikeHeadline, 
  useUnlikeHeadline,
  useUser,
  useSalesMetrics,
  type GalleryImage 
} from '@/hooks/useData';
import { useEffect, useRef } from 'react';

// Utility function to determine card size based on popularity (likes)
const getPopularitySize = (likes: number): 'compact' | 'normal' | 'large' | 'extra-large' => {
  if (likes >= 25) return 'extra-large'; // Super viral content
  if (likes >= 15) return 'large';       // Highly popular content
  if (likes >= 8) return 'normal';       // Moderately popular content
  return 'compact';                      // Standard content
};

// Convert popularity size to CleanHeadlineCard size format
const getCleanCardSize = (likes: number): 'compact' | 'normal' => {
  return likes >= 8 ? 'normal' : 'compact';
};





// Remove unused createMixedContent function - now using useMixedInfiniteFeed hook

export default function BellagalaHeadlines() {
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedHeadline, setSelectedHeadline] = useState<VisualHeadline | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Mixed infinite feed hook
  const {
    feedItems,
    loadMore,
    hasMore,
    isLoading,
    isFetchingNext,
    error,
  } = useMixedInfiniteFeed({
    department: activeFilter === 'all' ? undefined : activeFilter,
  });

  // Sales metrics hook for main page visualization
  const { data: salesMetrics, isLoading: isLoadingMetrics } = useSalesMetrics({
    period: 'month' // Current month metrics - no limit to show all available data
  });

  // Fetch user data for authentication
  const { data: user, isLoading: userLoading } = useUser();

  // Handle authentication redirect if needed
  useEffect(() => {
    // If not loading and no user, redirect to login after a brief delay
    // This handles the case when opening in a new window without auth
    if (!userLoading && user === null) {
      const timer = setTimeout(() => {
        // Check if we're in a new window/tab context
        if (window.opener === null || window === window.top) {
          // Redirect to login
          window.location.href = '/api/login';
        }
      }, 1000); // Brief delay to allow session to establish
      return () => clearTimeout(timer);
    }
  }, [userLoading, user]);

  // Like/unlike mutations with synchronous debouncing using ref
  const mutatingHeadlinesRef = useRef<Set<string>>(new Set());
  const likeMutation = useLikeHeadline();
  const unlikeMutation = useUnlikeHeadline();

  // Intersection Observer for infinite scroll
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Setup intersection observer for infinite scroll
  useEffect(() => {
    if (!sentinelRef.current || !hasMore || isFetchingNext || isLoading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      { threshold: 0.1, rootMargin: '100px' }
    );

    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [hasMore, isFetchingNext, isLoading, loadMore]);

  // Filter and search logic for infinite feed
  const filteredFeedItems = useMemo(() => {
    if (!feedItems) return [];

    const filtered = feedItems.filter(feedItem => {
      // Gallery items should only show in 'all' and 'operations' sections
      if (feedItem.type === 'gallery') {
        return activeFilter === 'all' || activeFilter === 'operations';
      }

      // Filter by search query if applicable
      if (searchQuery) {
        if (feedItem.type === 'headline') {
          const headline = feedItem.item as VisualHeadline;
          return headline.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                 headline.content.toLowerCase().includes(searchQuery.toLowerCase());
        }
        // For non-headline items, we might not want to filter by search
        // or we could implement type-specific search logic here
        return true;
      }

      // Apply filter logic - department filtering is handled at the API level
      // but we can add additional client-side filtering here if needed
      return true;
    });
    
    // Debug removed - functionality working correctly
    
    return filtered;
  }, [feedItems, searchQuery, activeFilter]);

  const handleLike = (id: string) => {
    // Prevent rapid-fire clicks by checking if this specific headline is being mutated (synchronous check)
    if (mutatingHeadlinesRef.current.has(id)) {
      return;
    }
    
    // Find the headline in the feed items
    const headlineItem = feedItems?.find(
      item => item.type === 'headline' && item.item.id === id
    );
    if (!headlineItem) return;
    
    const headline = headlineItem.item as VisualHeadline;
    
    // Mark this headline as being mutated (synchronous - immediate protection)
    mutatingHeadlinesRef.current.add(id);
    
    if (headline.isLiked) {
      unlikeMutation.mutate(id, {
        onSettled: () => {
          // Remove from mutating set when done (success or error)
          mutatingHeadlinesRef.current.delete(id);
        }
      });
    } else {
      likeMutation.mutate(id, {
        onSettled: () => {
          // Remove from mutating set when done (success or error)
          mutatingHeadlinesRef.current.delete(id);
        }
      });
    }
  };

  // Comment functionality is now handled inline within each card component

  const handleCardClick = (headline: VisualHeadline) => {
    setSelectedHeadline(headline);
    setIsDetailOpen(true);
  };

  const handleDetailLike = (id: string) => {
    handleLike(id);
    // Update the selected headline if it matches
    if (selectedHeadline && selectedHeadline.id === id) {
      const headlineItem = feedItems?.find(
        item => item.type === 'headline' && item.item.id === id
      );
      if (headlineItem) {
        setSelectedHeadline(headlineItem.item as VisualHeadline);
      }
    }
  };

  // Detail comment functionality is now handled inline within each card component

  const handleShare = (headline: VisualHeadline) => {
    // Create shareable URL
    const url = `${window.location.origin}/#headline/${headline.id}`;
    navigator.clipboard.writeText(url).then(() => {
      console.log('Link copied to clipboard');
    });
  };

  return (
    <AuroraBrandInverse>
      {/* Admin Dropdown Menu */}
      {isAdminOpen && (
        <div className="fixed top-20 left-4 z-50">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-white rounded-lg shadow-xl border border-gray-200 min-w-64 overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 border-b border-gray-100 bg-gray-50">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-br from-orange-400 to-red-500 rounded-lg flex items-center justify-center text-white font-bold text-sm">
                  B
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-sm">Admin Console</h3>
                  <p className="text-xs text-gray-500">System Management</p>
                </div>
              </div>
            </div>

            {/* Menu Items */}
            <div className="p-2">
              <div className="space-y-1">
                <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-all text-sm">
                  <Settings className="w-4 h-4" />
                  <span>System Settings</span>
                </button>
                <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-all text-sm">
                  <Users className="w-4 h-4" />
                  <span>User Management</span>
                </button>
                <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-all text-sm">
                  <BarChart3 className="w-4 h-4" />
                  <span>Analytics</span>
                </button>
                <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-all text-sm">
                  <Calendar className="w-4 h-4" />
                  <span>Content Calendar</span>
                </button>
              </div>
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-gray-100 bg-gray-50">
              <div className="text-xs text-gray-400">
                <p>© 2025 Bellagala Admin</p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
      
      {/* Floating Navigation Dock */}
      <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border/40 p-4">
        <div className="max-w-7xl mx-auto flex justify-center">
          <BellagalaFloatingDock 
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
          />
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        
        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span>Loading content...</span>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="flex items-center justify-center py-16">
            <div className="flex flex-col items-center gap-2 text-destructive">
              <AlertCircle className="w-6 h-6" />
              <span>Failed to load content. Please try again.</span>
              <button 
                onClick={() => window.location.reload()} 
                className="mt-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
                data-testid="button-retry"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Sales Goals & Performance Section */}
        {!isLoading && !error && salesMetrics && salesMetrics.length > 0 && (
          <div className="mb-12">
            <SalesMetrics metrics={salesMetrics} />
          </div>
        )}

        {/* Customer Reviews Section - Only show reviews from feed */}
        {!isLoading && !error && (
          <BellagalaInfiniteCards 
            reviews={filteredFeedItems.filter(item => item.type === 'review').map(item => item.item)} 
          />
        )}
        
        {/* Content Grid */}
        {!isLoading && !error && (
          <div>
          {(() => {
            // Detect single video scenario for full-screen display
            const videoCount = activeFilter === 'videography' 
              ? filteredFeedItems.filter(item => 
                  item.type === 'headline' && 
                  item.item.media?.some((m: any) => m.type === 'video' && m.url.includes('vimeo'))
                ).length 
              : 0;
            const isSingleVideoMode = videoCount === 1;
            
            // If single video mode, render video outside of grid for full-width responsive layout
            if (isSingleVideoMode) {
              const videoContent = filteredFeedItems.find(item => 
                item.type === 'headline' && 
                item.item.media?.some((m: any) => m.type === 'video' && m.url.includes('vimeo'))
              );
              
              if (videoContent) {
                return (
                  <div className="px-4 sm:px-6 lg:px-8 pb-8">
                    <div className="max-w-7xl mx-auto">
                      <VideoHeadlineCard
                        headline={{
                          ...videoContent.item,
                          cardSize: 'extra-large'
                        }}
                        onLike={handleLike}
                        onClick={handleCardClick}
                        isFullScreen={true}
                      />
                    </div>
                  </div>
                );
              }
            }
            
            return (
              <MasonryWithFocus className="pb-8" gap={8} rowUnit={4} minColumnWidth={250}>
                {/* Mixed Content - Headlines, Gallery Images, and Metrics */}
                {filteredFeedItems.map((content) => {
              // Handle gallery images
              if (content.type === 'gallery') {
                // Gallery card rendering
                return (
                  <FocusableCard key={content.key} cardId={content.key}>
                    <GalleryImageCard
                      image={content.item}
                      onLike={(id) => console.log('Gallery image liked:', id)}
                      onClick={(image) => console.log('Gallery image clicked:', image)}
                    />
                  </FocusableCard>
                );
              }

              // Handle metrics - now handled separately by SalesMetrics component
              if (content.type === 'metric') {
                return null;
              }

              // Handle reviews - skip as they're shown in the infinite cards section
              if (content.type === 'review') {
                return null;
              }

              // Handle headlines
              if (content.type !== 'headline') return null;
              // Handle headlines
              const headline = content.item;
              
              // Check cardType first - Gallery of the Week and Video of the Week get special treatment
              if (headline.cardType === 'gallery-of-the-week') {
                // Gallery of the Week should use VisualHeadlineCard for image galleries
                const galleryLayout = getEnhancedCardLayout(isSingleVideoMode ? 'extra-large' : 'large', 'gallery-of-the-week');
                return (
                  <FocusableCard key={content.key} cardId={content.key} columnSpan={galleryLayout.masonrySpan}>
                    <VisualHeadlineCard
                      headline={{
                        ...headline,
                        cardSize: isSingleVideoMode ? 'extra-large' : 'large'
                      }}
                      onLike={handleLike}
                      onClick={(id) => handleCardClick(headline)}
                    />
                  </FocusableCard>
                );
              }
              
              if (headline.cardType === 'video-of-the-week') {
                // Video of the Week should use VideoHeadlineCard for video content
                const videoLayout = getEnhancedCardLayout(isSingleVideoMode ? 'extra-large' : 'large', 'video-of-the-week');
                return (
                  <FocusableCard key={content.key} cardId={content.key} columnSpan={videoLayout.masonrySpan}>
                    <VideoHeadlineCard
                      headline={{
                        ...headline,
                        cardSize: isSingleVideoMode ? 'extra-large' : 'large'
                      }}
                      onLike={handleLike}
                      onClick={handleCardClick}
                      isFullScreen={false}
                    />
                  </FocusableCard>
                );
              }
              
              if (headline.cardType === 'cover-photo') {
                // Cover Photo cards use VisualHeadlineCard with regular layout
                return (
                  <FocusableCard key={content.key} cardId={content.key}>
                    <VisualHeadlineCard
                      headline={{
                        ...headline,
                        cardSize: headline.cardSize || 'medium'
                      }}
                      onLike={handleLike}
                      onClick={(id) => handleCardClick(headline)}
                    />
                  </FocusableCard>
                );
              }
              
              const hasVimeoVideo = headline.media?.some((m: any) => 
                m.type === 'video' && m.url.includes('vimeo')
              );

              const hasPortraitPhoto = headline.media?.some((m: any) => 
                m.type === 'image' && (m.aspectRatio === 'portrait' || m.aspectRatio === 'square')
              );

              if (hasVimeoVideo) {
                return (
                  <FocusableCard key={content.key} cardId={content.key}>
                    <VideoHeadlineCard
                      headline={{
                        ...headline,
                        cardSize: isSingleVideoMode ? 'extra-large' : getPopularitySize(headline.likes)
                      }}
                      onLike={handleLike}
                      onClick={handleCardClick}
                      isFullScreen={isSingleVideoMode}
                    />
                  </FocusableCard>
                );
              }

              if (hasPortraitPhoto && headline.department === 'photography') {
                return (
                  <FocusableCard key={content.key} cardId={content.key}>
                    <PhotoHeadlineCard
                      headline={{
                        ...headline,
                        cardSize: getPopularitySize(headline.likes)
                      }}
                      onLike={handleLike}
                      onClick={handleCardClick}
                    />
                  </FocusableCard>
                );
              }

              return (
                <FocusableCard key={content.key} cardId={content.key}>
                  <CleanHeadlineCard
                    headline={{
                      ...headline,
                      cardSize: getPopularitySize(headline.likes)
                    }}
                    onLike={handleLike}
                    onClick={handleCardClick}
                    size={getCleanCardSize(headline.likes)}
                  />
                </FocusableCard>
              );
            })}
            </MasonryWithFocus>
          );
        })()}
          
          {/* Infinite Scroll Sentinel */}
          <div ref={sentinelRef} className="h-10" />
          
          {/* Loading More Indicator */}
          {isFetchingNext && (
            <div className="flex items-center justify-center py-8">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading more content...</span>
              </div>
            </div>
          )}
          
          {/* End of Results Indicator */}
          {!hasMore && filteredFeedItems.length > 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <p className="text-sm">• End of results •</p>
            </div>
          )}
        </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && filteredFeedItems.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <div className="text-muted-foreground">
              <p className="text-lg mb-2">No content found</p>
              <p>Try adjusting your filters or search terms</p>
            </div>
          </motion.div>
        )}
      </main>

      {/* Floating Action Button */}
      <FloatingActionButton
        onClick={() => setIsUploadOpen(true)}
        variant="create"
        data-testid="fab-upload"
      />
      
      {/* Admin Toggle Button */}
      <AdminToggleButton />

      {/* Upload Dialog */}
      <UploadDialog
        open={isUploadOpen}
        onOpenChange={setIsUploadOpen}
        onUploadComplete={(mediaAssets) => {
          console.log('Upload completed:', mediaAssets);
          // You could also refresh media queries here if needed
          // queryClient.invalidateQueries({ queryKey: ['/api/media'] });
        }}
      />


      {/* Admin Modal */}
      <AdminModal
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        mode="create"
        contentType="headline"
      />

      {/* Headline Detail Modal */}
      <HeadlineDetailModal
        headline={selectedHeadline}
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        onLike={handleDetailLike}
        onComment={(id) => console.log('Comment clicked in detail modal:', id)}
        onShare={handleShare}
      />
    </AuroraBrandInverse>
  );
}