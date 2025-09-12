import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import MasonryGrid from './MasonryGrid';
import HeadlineCard, { type Headline } from './HeadlineCard';
import FilterBar from './FilterBar';
import SalesMetricCard, { type SalesMetric } from './SalesMetricCard';
import ReviewCard, { type Review } from './ReviewCard';
import FloatingActionButton from './FloatingActionButton';
import AdminModal from './AdminModal';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, TrendingUp, Quote } from 'lucide-react';

// TODO: Remove mock data functionality
const mockHeadlines: Headline[] = [
  {
    id: '1',
    title: '🎉 Record-Breaking Wedding Season!',
    subtitle: 'Q4 Photography Excellence',
    content: '<p>Our photography team has delivered <strong>exceptional results</strong> this quarter! We\'ve completed over 150 weddings with an average client satisfaction rate of 98.5%. The team\'s creativity and professionalism continue to set new standards in the industry.</p>',
    department: 'wow-factors',
    contentType: 'text',
    featured: true,
    likes: 47,
    isLiked: true,
    commentCount: 12,
    createdAt: new Date('2024-01-15'),
    ctaText: 'View Portfolio',
    ctaUrl: 'https://example.com'
  },
  {
    id: '2',
    title: 'Sales Team Crushes Monthly Target',
    subtitle: '142% of Goal Achieved',
    content: '<p>Amazing work by our sales team this month! We exceeded our target by <strong>$85,000</strong> thanks to outstanding efforts from the entire team. Special recognition goes to our top performers!</p>',
    department: 'sales',
    contentType: 'text',
    featured: false,
    likes: 32,
    isLiked: false,
    commentCount: 8,
    createdAt: new Date('2024-01-14')
  },
  {
    id: '3',
    title: 'New Marketing Campaign Launch',
    subtitle: 'Social Media Expansion',
    content: '<p>We\'re launching our new <strong>"Love Stories"</strong> campaign across all social platforms. Initial engagement metrics show a 300% increase in brand awareness!</p>',
    department: 'marketing',
    contentType: 'text',
    featured: false,
    likes: 28,
    isLiked: false,
    commentCount: 5,
    createdAt: new Date('2024-01-13')
  },
  {
    id: '4',
    title: 'Employee Appreciation Event',
    subtitle: 'Team Building Success',
    content: '<p>Last Friday\'s team building event was a huge success! Great food, fun activities, and quality time together. Thank you to everyone who participated!</p>',
    department: 'hr',
    contentType: 'text',
    featured: false,
    likes: 41,
    isLiked: true,
    commentCount: 15,
    createdAt: new Date('2024-01-12')
  },
  {
    id: '5',
    title: 'New Venue Partnership',
    subtitle: 'The Grand Ballroom',
    content: '<p>Exciting news! We\'ve partnered with The Grand Ballroom to offer exclusive packages. This beautiful venue will provide even more options for our clients.</p>',
    department: 'company',
    contentType: 'text',
    featured: false,
    likes: 19,
    isLiked: false,
    commentCount: 3,
    createdAt: new Date('2024-01-11')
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
  const [headlines, setHeadlines] = useState(mockHeadlines);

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

  const handleCardClick = (id: string) => {
    console.log('Opening detail view for:', id);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card/50 backdrop-blur-sm border-b border-card-border">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <h1 className="text-4xl font-bold text-foreground mb-2">
              Bellagala Weekly Headlines
            </h1>
            <p className="text-muted-foreground text-lg">
              Stay updated with our latest achievements, wins, and wow factors
            </p>
          </motion.div>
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

          <Card className="bg-gradient-to-br from-brand-pink/10 to-brand-pink/5">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <TrendingUp className="w-4 h-4" />
                Total Headlines
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">
                {filteredContent.headlines.length}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-brand-blue/10 to-brand-blue/5">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Quote className="w-4 h-4" />
                Client Reviews
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">
                {filteredContent.reviews.length}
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
          <MasonryGrid className="pb-20">
            {/* Headlines */}
            {filteredContent.headlines.map((headline, index) => (
              <motion.div
                key={headline.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <HeadlineCard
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
                transition={{ duration: 0.5, delay: (filteredContent.headlines.length + index) * 0.1 }}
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
                transition={{ duration: 0.5, delay: (filteredContent.headlines.length + filteredContent.metrics.length + index) * 0.1 }}
              >
                <ReviewCard review={review} />
              </motion.div>
            ))}
          </MasonryGrid>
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