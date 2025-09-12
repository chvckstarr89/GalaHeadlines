import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import TrueMasonryGrid, { MasonryItem } from './TrueMasonryGrid';
import CleanHeadlineCard from './CleanHeadlineCard';
import FloatingSidebar from './FloatingSidebar';
import { type VisualHeadline } from './VisualHeadlineCard';
import FilterBar from './FilterBar';
import SalesMetricCard, { type SalesMetric } from './SalesMetricCard';
import ReviewCard, { type Review } from './ReviewCard';
import FloatingActionButton from './FloatingActionButton';
import AdminModal from './AdminModal';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, TrendingUp, Quote, Camera, Video } from 'lucide-react';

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
        url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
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

export default function BellagalaHeadlines() {
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAdminOpen, setIsAdminOpen] = useState(false);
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
      reviews: activeFilter === 'all' || mockReviews.length > 0 ? mockReviews : []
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
      {/* Floating Navigation */}
      <FloatingSidebar />
      
      {/* Clean Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="ml-16">
              <h1 className="text-2xl font-bold text-gray-900">Weekly Headlines</h1>
              <p className="text-sm text-gray-600 mt-1">Latest updates and announcements</p>
            </div>
            
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="text-xs text-gray-600 border-gray-300">
                {filteredContent.headlines.length} Articles
              </Badge>
            </div>
          </div>
        </div>
      </header>

      {/* Filter Bar */}
      <FilterBar
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Stats Summary */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8"
        >
          <Card className="bg-gradient-to-br from-amber-100/50 to-amber-50">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Camera className="w-4 h-4" />
                Photography
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">
                {filteredContent.headlines.filter(h => h.department === 'photography').length}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-100/50 to-blue-50">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Video className="w-4 h-4" />
                Videography
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">
                {filteredContent.headlines.filter(h => h.department === 'videography').length}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-brand-purple/10 to-brand-purple-light/5">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Sparkles className="w-4 h-4" />
                Wow Factors
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">
                {filteredContent.headlines.filter(h => h.featured).length}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Masonry Content Grid */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-20">
            {/* Headlines */}
            {filteredContent.headlines.map((headline, index) => (
              <motion.div
                key={headline.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                className={headline.featured ? 'md:col-span-2' : ''}
              >
                <CleanHeadlineCard
                  headline={headline}
                  onLike={handleLike}
                  onComment={handleComment}
                  onClick={handleCardClick}
                />
              </motion.div>
            ))}

            {/* Sales Metrics */}
            {filteredContent.metrics.map((metric, index) => (
              <motion.div
                key={metric.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: (filteredContent.headlines.length + index) * 0.05 }}
              >
                <SalesMetricCard metric={metric} />
              </motion.div>
            ))}

            {/* Reviews */}
            {filteredContent.reviews.map((review, index) => (
              <motion.div
                key={review.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: (filteredContent.headlines.length + filteredContent.metrics.length + index) * 0.05 }}
              >
                <ReviewCard review={review} />
              </motion.div>
            ))}
          </div>
        </motion.div>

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
        onClick={() => setIsAdminOpen(true)}
        variant="create"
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