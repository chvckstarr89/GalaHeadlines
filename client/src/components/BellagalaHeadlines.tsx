import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, Users, BarChart3, Calendar } from 'lucide-react';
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, TrendingUp, Quote, Camera, Video } from 'lucide-react';
import BellagalaFloatingDock from './BellagalaFloatingDock';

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

// TODO: Remove mock data functionality
const mockVisualHeadlines: VisualHeadline[] = [
  {
    id: '1',
    title: 'Enchanted Winter Wedding at Aria',
    subtitle: 'Golden Hour Magic',
    content: '<p>Our photography team captured <strong>breathtaking moments</strong> during this stunning winter wedding at Aria Minneapolis. From intimate ceremony shots to dramatic portraits during golden hour, every image tells the story of their perfect day.</p><p>The creative composition and artistic lighting made this gallery truly exceptional - the couple couldn\'t stop raving about the results!</p>',
    department: 'photography',
    media: [
      {
        id: '1',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&h=600&fit=crop',
        alt: 'Wedding ceremony at Aria',
        caption: 'Elegant ceremony with stunning natural lighting',
        aspectRatio: 'landscape'
      },
      {
        id: '2',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=600&h=800&fit=crop',
        alt: 'Couple portrait',
        caption: 'Romantic portrait during golden hour',
        aspectRatio: 'portrait'
      },
      {
        id: '3',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=800&h=450&fit=crop',
        alt: 'Reception details',
        caption: 'Elegant reception with candlelit ambiance',
        aspectRatio: 'wide'
      }
    ],
    featured: true,
    likes: 47,
    isLiked: true,
    commentCount: 18,
    createdAt: new Date('2024-01-15'),
    ctaText: 'View Full Gallery',
    ctaUrl: 'https://example.com',
    cardSize: 'extra-large'
  },
  {
    id: '2',
    title: 'Cinematic Wedding Film',
    subtitle: 'Love Story in Motion',
    content: '<p>Our videography team created a <strong>cinematic masterpiece</strong> capturing every emotion and detail of this beautiful celebration. The film perfectly captures the joy, laughter, and tears of happiness throughout the day.</p><p>From drone footage of the venue to intimate vows, this wedding film is a work of art that the couple will treasure forever.</p>',
    department: 'videography',
    media: [
      {
        id: '1',
        type: 'video',
        url: 'https://vimeo.com/76979871',
        thumbnail: 'https://images.unsplash.com/photo-1465495976277-4387d4b0e4a6?w=800&h=450&fit=crop',
        alt: 'Wedding highlight video',
        caption: 'Cinematic highlights from the celebration',
        aspectRatio: 'wide'
      },
      {
        id: '2',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1518220169300-7bb82ca8d4e2?w=800&h=600&fit=crop',
        alt: 'Behind the scenes',
        caption: 'Behind the scenes during filming',
        aspectRatio: 'landscape'
      }
    ],
    featured: false,
    likes: 32,
    isLiked: false,
    commentCount: 12,
    createdAt: new Date('2024-01-14'),
    ctaText: 'Watch Full Film',
    ctaUrl: 'https://example.com',
    cardSize: 'large'
  },
  {
    id: '3',
    title: 'Dramatic Engagement Session',
    subtitle: 'Urban Romance',
    content: '<p>This downtown engagement session showcased the couple\'s <strong>modern love story</strong> against Minneapolis\' stunning cityscape. The combination of urban architecture and soft lighting created the perfect backdrop.</p>',
    department: 'photography',
    media: [
      {
        id: '1',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=600&h=800&fit=crop',
        alt: 'Urban engagement photos',
        caption: 'Downtown Minneapolis engagement session',
        aspectRatio: 'portrait'
      },
      {
        id: '2',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?w=800&h=800&fit=crop',
        alt: 'Couple portrait',
        caption: 'Intimate moment captured in natural light',
        aspectRatio: 'square'
      }
    ],
    featured: false,
    likes: 28,
    isLiked: false,
    commentCount: 8,
    createdAt: new Date('2024-01-13'),
    cardSize: 'medium'
  },
  {
    id: '4',
    title: 'Record Sales Achievement',
    subtitle: '142% of Monthly Target',
    content: '<p>Outstanding performance by our entire sales team! We exceeded our monthly target by <strong>$85,000</strong> thanks to exceptional client service and creative package offerings.</p><p>Special recognition to our top performers who went above and beyond to deliver amazing results for our couples.</p>',
    department: 'sales',
    media: [],
    featured: false,
    likes: 24,
    isLiked: true,
    commentCount: 6,
    createdAt: new Date('2024-01-12'),
    cardSize: 'medium'
  },
  {
    id: '5',
    title: 'Behind the Scenes: Photo Shoot',
    subtitle: 'Creating Magic',
    content: '<p>Take a peek behind the scenes during our recent <strong>styled wedding shoot</strong>. Our team worked tirelessly to create these stunning visuals that showcase our artistic vision and technical expertise.</p>',
    department: 'photography',
    media: [
      {
        id: '1',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=800&h=600&fit=crop',
        alt: 'Behind the scenes',
        caption: 'Setting up for the perfect shot',
        aspectRatio: 'landscape'
      },
      {
        id: '2',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1556800396-c299f9b83f48?w=600&h=800&fit=crop',
        alt: 'Team at work',
        caption: 'Our photographers in action',
        aspectRatio: 'portrait'
      }
    ],
    featured: false,
    likes: 19,
    isLiked: false,
    commentCount: 4,
    createdAt: new Date('2024-01-11'),
    cardSize: 'small'
  },
  {
    id: '6',
    title: 'Wow Factor Achievement',
    subtitle: 'Client Experience Excellence',
    content: '<p>This month we achieved something truly special - <strong>100% client satisfaction</strong> across all our photography and videography services! Every couple left our studio with smiles and hearts full of gratitude.</p><p>This incredible achievement reflects our team\'s dedication to creating unforgettable experiences and capturing once-in-a-lifetime moments.</p>',
    department: 'wow-factors',
    media: [
      {
        id: '1',
        type: 'image',
        url: 'https://images.unsplash.com/photo-1529636798458-92182e662485?w=800&h=600&fit=crop',
        alt: 'Happy couple',
        caption: 'Pure joy captured in every frame',
        aspectRatio: 'landscape'
      }
    ],
    featured: true,
    likes: 56,
    isLiked: true,
    commentCount: 23,
    createdAt: new Date('2024-01-10'),
    cardSize: 'large'
  }
];

const mockSalesMetrics: SalesMetric[] = [
  {
    id: '1',
    title: 'Monthly Revenue',
    value: 142000,
    target: 100000,
    format: 'currency',
    trend: 'up',
    trendValue: 42,
    description: 'Revenue from all services',
    category: 'revenue'
  },
  {
    id: '2',
    title: 'New Bookings',
    value: 28,
    target: 25,
    format: 'number',
    trend: 'up',
    trendValue: 3,
    description: 'New client bookings',
    category: 'bookings'
  },
  {
    id: '3',
    title: 'Lead Conversion',
    value: 76,
    format: 'percentage',
    trend: 'up',
    trendValue: 8,
    description: 'Lead to booking rate',
    category: 'performance'
  }
];

const mockReviews: Review[] = [
  {
    id: '1',
    rating: 5,
    content: 'Bellagala made our wedding absolutely perfect! Sarah, our photographer, was incredible and captured every special moment beautifully. The entire team was professional, creative, and made our day stress-free.',
    clientName: 'Johnson',
    artistName: 'Sarah Mitchell',
    artistDivision: 'Photography',
    artistMarket: 'Minnesota',
    eventType: 'Wedding',
    featured: true,
    createdAt: new Date('2024-01-14')
  },
  {
    id: '2',
    rating: 5,
    content: 'Amazing DJ service! David kept everyone dancing all night and read the crowd perfectly. Couldn\'t have asked for a better experience.',
    clientName: 'Smith',
    artistName: 'DJ David',
    artistDivision: 'Entertainment',
    artistMarket: 'Minnesota',
    eventType: 'Wedding',
    featured: false,
    createdAt: new Date('2024-01-13')
  },
  {
    id: '3',
    rating: 5,
    content: 'The floral arrangements were absolutely stunning! Every detail was perfect and exceeded our expectations. Thank you for making our day magical!',
    clientName: 'Williams',
    artistName: 'Jessica',
    artistDivision: 'Floral',
    artistMarket: 'Minnesota',
    eventType: 'Wedding',
    featured: false,
    createdAt: new Date('2024-01-12')
  }
];

// Gallery of the Week - Curated photos that get scattered throughout
const weeklyGallery = [
  {
    id: 'gallery-1',
    alt: 'Romantic couple portrait during golden hour',
    caption: 'Golden Hour Magic',
    aspectRatio: 'portrait' as const,
    photographer: 'Sarah M.',
    location: 'Minneapolis',
    media: [
      {
        id: '1',
        type: 'image' as const,
        url: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=600&h=800&fit=crop',
        alt: 'Couple portrait during golden hour',
        caption: 'Golden Hour Magic',
        aspectRatio: 'portrait' as const
      },
      {
        id: '2', 
        type: 'image' as const,
        url: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=600&h=800&fit=crop',
        alt: 'Wedding ceremony moment',
        caption: 'Ceremony Details',
        aspectRatio: 'portrait' as const
      },
      {
        id: '3',
        type: 'image' as const,
        url: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?w=600&h=800&fit=crop',
        alt: 'Intimate couple moment',
        caption: 'Pure Connection',
        aspectRatio: 'portrait' as const
      },
      {
        id: '4',
        type: 'image' as const,
        url: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=600&h=800&fit=crop',
        alt: 'Urban engagement photo',
        caption: 'City Romance',
        aspectRatio: 'portrait' as const
      }
    ]
  },
  {
    id: 'gallery-2', 
    alt: 'Wedding ceremony with stunning natural lighting',
    caption: 'Ceremony Elegance',
    aspectRatio: 'landscape' as const,
    photographer: 'Mike C.',
    location: 'Aria Minneapolis',
    media: [
      {
        id: '1',
        type: 'image' as const,
        url: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&h=600&fit=crop',
        alt: 'Wedding ceremony with natural lighting',
        caption: 'Ceremony Elegance',
        aspectRatio: 'landscape' as const
      },
      {
        id: '2',
        type: 'image' as const,
        url: 'https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=800&h=600&fit=crop',
        alt: 'Reception details and decor',
        caption: 'Reception Styling',
        aspectRatio: 'landscape' as const
      },
      {
        id: '3',
        type: 'image' as const,
        url: 'https://images.unsplash.com/photo-1529636798458-92182e662485?w=800&h=600&fit=crop',
        alt: 'Celebration moment',
        caption: 'Pure Joy',
        aspectRatio: 'landscape' as const
      }
    ]
  },
  {
    id: 'gallery-3',
    url: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?w=800&h=800&fit=crop',
    alt: 'Intimate moment captured in natural light',
    caption: 'Pure Joy',
    aspectRatio: 'square' as const,
    photographer: 'Emma L.',
    location: 'Stone Arch Bridge'
  },
  {
    id: 'gallery-4',
    url: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=600&h=800&fit=crop', 
    alt: 'Urban engagement photos downtown',
    caption: 'City Romance',
    aspectRatio: 'portrait' as const,
    photographer: 'David R.',
    location: 'Downtown Minneapolis'
  },
  {
    id: 'gallery-5',
    alt: 'Elegant reception details',
    caption: 'Reception Details',
    aspectRatio: 'landscape' as const,
    photographer: 'Lisa K.',
    location: 'The Depot',
    media: [
      {
        id: '1',
        type: 'image' as const,
        url: 'https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=800&h=450&fit=crop',
        alt: 'Elegant reception table setting',
        caption: 'Table Elegance',
        aspectRatio: 'landscape' as const
      },
      {
        id: '2',
        type: 'image' as const,
        url: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&h=450&fit=crop',
        alt: 'Reception venue lighting',
        caption: 'Ambient Lighting',
        aspectRatio: 'landscape' as const
      }
    ]
  },
  {
    id: 'gallery-6',
    url: 'https://images.unsplash.com/photo-1529636798458-92182e662485?w=800&h=600&fit=crop',
    alt: 'Happy couple celebration',
    caption: 'Celebration Moment',
    aspectRatio: 'landscape' as const,
    photographer: 'Tom B.',
    location: 'Gale Mansion'
  }
];

// Function to scatter gallery images throughout content
function createMixedContent(headlines: VisualHeadline[], galleryImages: typeof weeklyGallery) {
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
  const [headlines, setHeadlines] = useState(mockVisualHeadlines);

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
      metrics: activeFilter === 'all' || activeFilter === 'sales' ? mockSalesMetrics : [],
      reviews: activeFilter === 'all' || mockReviews.length > 0 ? mockReviews : [],
      mixedContent: createMixedContent(filteredHeadlines, weeklyGallery)
    };
  }, [activeFilter, searchQuery, headlines]);

  const handleLike = (id: string) => {
    setHeadlines(prev => prev.map(headline => 
      headline.id === id 
        ? { 
            ...headline, 
            isLiked: !headline.isLiked,
            likes: headline.isLiked ? headline.likes - 1 : headline.likes + 1
          }
        : headline
    ));
  };

  const handleComment = (id: string) => {
    console.log('Opening comments for:', id);
  };

  const handleCardClick = (headline: VisualHeadline) => {
    console.log('Opening detail view for:', headline.id);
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
        
        {/* Customer Reviews Section */}
        <BellagalaInfiniteCards reviews={filteredContent.reviews} />
        
        {/* Content Grid */}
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

        {/* Empty State */}
        {filteredContent.headlines.length === 0 && filteredContent.metrics.length === 0 && filteredContent.reviews.length === 0 && (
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

      {/* Admin Modal */}
      <AdminModal
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        mode="create"
        contentType="headline"
      />
    </div>
  );
}