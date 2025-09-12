import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, Users, BarChart3, Calendar, Loader2, AlertCircle } from 'lucide-react';
import TrueMasonryGrid, { MasonryItem } from './TrueMasonryGrid';
import { MasonryWithFocus, FocusableCard } from './MasonryWithFocus';
import BellagalaInfiniteCards from './BellagalaInfiniteCards';
import CleanHeadlineCard from './CleanHeadlineCard';
import VideoHeadlineCard from './VideoHeadlineCard';
import PhotoHeadlineCard from './PhotoHeadlineCard';
import GalleryImageCard from './GalleryImageCard';
import FloatingSidebar from './FloatingSidebar';
import { type VisualHeadline } from './VisualHeadlineCard';
import FilterBar from './FilterBar';
import SalesMetricCard, { type SalesMetric } from './SalesMetricCard';
import ReviewCard, { type Review } from './ReviewCard';
import FloatingActionButton from './FloatingActionButton';
import AdminModal from './AdminModal';
import UploadDialog from './UploadDialog';
import CommentDialog from './CommentDialog';
import HeadlineDetailModal from './HeadlineDetailModal';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, TrendingUp, Quote, Camera, Video } from 'lucide-react';
import BellagalaFloatingDock from './BellagalaFloatingDock';
import { 
  useHeadlines, 
  useGalleries, 
  useSalesMetrics, 
  useReviews, 
  useLikeHeadline, 
  useUnlikeHeadline,
  useUser,
  type GalleryImage 
} from '@/hooks/useData';
import { useEffect } from 'react';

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





// Function to scatter gallery images throughout content
function createMixedContent(headlines: VisualHeadline[], galleryImages: GalleryImage[]) {
  const mixedContent: Array<{ type: 'headline' | 'gallery'; item: any; key: string }> = [];
  
  // Add all headlines
  headlines.forEach(headline => {
    mixedContent.push({
      type: 'headline',
      item: headline,
      key: `headline-${headline.id}`
    });
  });
  
  // Scatter gallery images at calculated positions
  const totalContent = headlines.length + galleryImages.length;
  const positions = galleryImages.map((_, index) => 
    Math.floor((totalContent / (galleryImages.length + 1)) * (index + 1))
  );
  
  // Insert gallery images at calculated positions
  positions.forEach((position, index) => {
    if (galleryImages[index]) {
      mixedContent.splice(position, 0, {
        type: 'gallery',
        item: galleryImages[index],
        key: `gallery-${galleryImages[index].id}`
      });
    }
  });
  
  return mixedContent;
}

export default function BellagalaHeadlines() {
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedHeadline, setSelectedHeadline] = useState<VisualHeadline | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [commentModalState, setCommentModalState] = useState<{
    open: boolean;
    headlineId: string;
    headlineTitle: string;
  }>({
    open: false,
    headlineId: '',
    headlineTitle: ''
  });

  // React Query hooks for data fetching
  const {
    data: headlines = [],
    isLoading: headlinesLoading,
    error: headlinesError
  } = useHeadlines({ 
    department: activeFilter === 'all' ? undefined : activeFilter,
    limit: 50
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

  const {
    data: galleryImages = [],
    isLoading: galleryLoading,
    error: galleryError
  } = useGalleries({ limit: 20 });

  const {
    data: salesMetrics = [],
    isLoading: metricsLoading,
    error: metricsError
  } = useSalesMetrics({ limit: 10 });

  const {
    data: reviews = [],
    isLoading: reviewsLoading,
    error: reviewsError
  } = useReviews({ limit: 15 });

  // Like/unlike mutations
  const likeMutation = useLikeHeadline();
  const unlikeMutation = useUnlikeHeadline();

  // Loading states
  const isLoading = headlinesLoading || galleryLoading || metricsLoading || reviewsLoading;
  const hasError = headlinesError || galleryError || metricsError || reviewsError;

  // Filter and search logic
  const filteredContent = useMemo(() => {
    const filteredHeadlines = headlines.filter(headline => {
      const matchesFilter = activeFilter === 'all' || headline.department === activeFilter;
      const matchesSearch = searchQuery === '' || 
        headline.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        headline.content.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesFilter && matchesSearch;
    });

    return {
      headlines: filteredHeadlines,
      metrics: activeFilter === 'all' || activeFilter === 'sales' ? salesMetrics : [],
      reviews: activeFilter === 'all' || reviews.length > 0 ? reviews : [],
      mixedContent: createMixedContent(filteredHeadlines, galleryImages)
    };
  }, [activeFilter, searchQuery, headlines, salesMetrics, reviews, galleryImages]);

  const handleLike = (id: string) => {
    const headline = headlines.find(h => h.id === id);
    if (!headline) return;
    
    if (headline.isLiked) {
      unlikeMutation.mutate(id);
    } else {
      likeMutation.mutate(id);
    }
  };

  const handleComment = (id: string) => {
    const headline = headlines.find(h => h.id === id);
    if (headline) {
      setCommentModalState({
        open: true,
        headlineId: id,
        headlineTitle: headline.title
      });
    }
  };

  const handleCardClick = (headline: VisualHeadline) => {
    setSelectedHeadline(headline);
    setIsDetailOpen(true);
  };

  const handleDetailLike = (id: string) => {
    handleLike(id);
    // Update the selected headline if it matches
    if (selectedHeadline && selectedHeadline.id === id) {
      const updated = headlines.find(h => h.id === id);
      if (updated) {
        setSelectedHeadline(updated);
      }
    }
  };

  const handleDetailComment = (id: string) => {
    const headline = headlines.find(h => h.id === id);
    if (headline) {
      setCommentModalState({
        open: true,
        headlineId: id,
        headlineTitle: headline.title
      });
    }
  };

  const handleShare = (headline: VisualHeadline) => {
    // Create shareable URL
    const url = `${window.location.origin}/#headline/${headline.id}`;
    navigator.clipboard.writeText(url).then(() => {
      console.log('Link copied to clipboard');
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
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
        {hasError && (
          <div className="flex items-center justify-center py-16">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="w-6 h-6" />
              <span>Failed to load content. Please try again.</span>
            </div>
          </div>
        )}

        {/* Customer Reviews Section */}
        {!isLoading && !hasError && (
          <BellagalaInfiniteCards reviews={filteredContent.reviews} />
        )}
        
        {/* Content Grid */}
        {!isLoading && !hasError && (
          <div>
          <MasonryWithFocus className="pb-8" gap={16} rowUnit={8}>
            {/* Mixed Content - Headlines and Gallery Images */}
            {filteredContent.mixedContent.map((content) => {
              if (content.type === 'gallery') {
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

              // Handle headlines
              const headline = content.item;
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
                        cardSize: getPopularitySize(headline.likes)
                      }}
                      onLike={handleLike}
                      onComment={handleComment}
                      onClick={handleCardClick}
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
                      onComment={handleComment}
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
                    onComment={handleComment}
                    onClick={handleCardClick}
                    size={getCleanCardSize(headline.likes)}
                  />
                </FocusableCard>
              );
            })}

            {/* Sales Metrics */}
            {filteredContent.metrics.map((metric, index) => (
              <FocusableCard key={metric.id} cardId={metric.id}>
                <SalesMetricCard metric={metric} />
              </FocusableCard>
            ))}
          </MasonryWithFocus>
          
          {/* End of Results Indicator */}
          <div className="text-center py-8 text-muted-foreground">
            <p className="text-sm">• End of results •</p>
          </div>
        </div>
        )}

        {/* Empty State */}
        {!isLoading && !hasError && filteredContent.headlines.length === 0 && filteredContent.metrics.length === 0 && filteredContent.reviews.length === 0 && (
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

      {/* Comment Dialog */}
      <CommentDialog
        open={commentModalState.open}
        onOpenChange={(open) => 
          setCommentModalState(prev => ({ ...prev, open }))
        }
        headlineId={commentModalState.headlineId}
        headlineTitle={commentModalState.headlineTitle}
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
        onComment={handleDetailComment}
        onShare={handleShare}
      />
    </div>
  );
}