import { useState } from 'react';
import { Heart, MessageCircle, Play, Camera, Video, Settings, TrendingUp, Megaphone, Users, Building2, Star } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { type VisualHeadline } from './VisualHeadlineCard';
import InlineCommentSection from './InlineCommentSection';

interface VideoHeadlineCardProps {
  headline: VisualHeadline;
  onLike: (id: string) => void;
  onClick: (headline: VisualHeadline) => void;
}

const departmentColors = {
  photography: '#f59e0b',
  videography: '#3b82f6', 
  'wow-factors': '#8b5cf6',
  sales: '#10b981',
  marketing: '#06b6d4',
  operations: '#6b7280',
  hr: '#ec4899',
  company: '#8b5cf6'
} as const;

const departmentIcons = {
  photography: Camera,
  videography: Video,
  'wow-factors': Star,
  sales: TrendingUp,
  marketing: Megaphone,
  operations: Settings,
  hr: Users,
  company: Building2
} as const;

// Extract Vimeo video ID from URL
function getVimeoId(url: string): string | null {
  const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return match ? match[1] : null;
}

// Card size mapping for video cards
const cardSizeClasses = {
  'compact': 'min-h-[280px]',
  'normal': 'min-h-[350px]', 
  'large': 'min-h-[450px]',
  'extra-large': 'min-h-[550px]'
};

export default function VideoHeadlineCard({ headline, onLike, onClick }: VideoHeadlineCardProps) {
  const [isLiked, setIsLiked] = useState(headline.isLiked);
  const [showPlayer, setShowPlayer] = useState(false);
  const [commentsExpanded, setCommentsExpanded] = useState(false);
  
  const departmentColor = departmentColors[headline.department as keyof typeof departmentColors] || departmentColors.sales;
  const DepartmentIcon = departmentIcons[headline.department as keyof typeof departmentIcons] || departmentIcons.sales;
  const videoMedia = headline.media?.find(m => m.type === 'video' && m.url.includes('vimeo'));
  const vimeoId = videoMedia ? getVimeoId(videoMedia.url) : null;
  
  // Get card size class based on cardSize prop
  const cardSizeClass = cardSizeClasses[headline.cardSize || 'normal'];

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsLiked(!isLiked);
    onLike(headline.id);
  };

  const handleComment = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCommentsExpanded(!commentsExpanded);
  };

  const handleCardClick = (e: React.MouseEvent) => {
    // Prevent main card click when interacting with comments section
    const target = e.target as HTMLElement;
    if (target.closest('[data-comments-section]')) {
      return;
    }
    onClick(headline);
  };

  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowPlayer(true);
  };

  if (!vimeoId) {
    return null; // Fallback to regular card if no Vimeo video
  }

  return (
    <div
      className={`cursor-pointer col-span-1 md:col-span-2 transition-opacity duration-300 ${!headline.visible ? 'opacity-30' : 'opacity-100'}`}
      onClick={handleCardClick}
      data-testid={`card-video-${headline.id}`}
    >
      <Card className={`bg-white border border-gray-200 shadow-sm hover-elevate transition-all duration-200 overflow-hidden relative group ${cardSizeClass} flex flex-col`}>
        <div className="flex-1 relative aspect-video">
          {showPlayer ? (
            // Full Vimeo Player
            <iframe
              src={`https://player.vimeo.com/video/${vimeoId}?autoplay=1&title=0&byline=0&portrait=0`}
              className="w-full h-full"
              frameBorder="0"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              title={headline.title}
            />
          ) : (
            // Video Thumbnail with Overlay
            <>
              {/* Vimeo Thumbnail Background */}
              <div 
                className="absolute inset-0 bg-cover bg-center"
                style={{
                  backgroundImage: `url(https://vumbnail.com/${vimeoId}.jpg)`
                }}
              />
              
              {/* Dark Overlay for Text Readability */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              
              {/* Content Overlay */}
              <CardContent className="absolute inset-0 p-6 flex flex-col justify-between text-white z-10">
              {/* Center Play Button */}
              <div className="absolute inset-0 flex items-center justify-center">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handlePlayClick}
                  className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 hover:bg-white/30 hover:scale-110 transition-all"
                  data-testid={`button-play-${headline.id}`}
                >
                  <Play className="w-8 h-8 text-white ml-1" />
                </Button>
              </div>

              {/* Bottom Section - Content & Engagement */}
              <div>
                <div className="mb-4">
                  <h3 className="text-2xl font-bold leading-tight mb-2 text-white">
                    {headline.title}
                  </h3>
                  
                  {headline.subtitle && (
                    <p className="text-sm text-white/80 line-clamp-2">
                      {headline.subtitle}
                    </p>
                  )}
                  
                  <div className="flex items-center gap-2 text-xs text-white/60 mt-2">
                    <DepartmentIcon className="w-3 h-3" />
                    {headline.createdAt.toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric' 
                    })} • {headline.department.replace('-', ' ')}
                  </div>
                </div>

                {/* Engagement Footer */}
                <div className="flex items-center justify-end pt-4 border-t border-white/10 min-h-12">
                  <div className="flex items-center gap-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleLike}
                      className={`h-8 px-2 text-xs border-0 ${
                        isLiked 
                          ? 'text-red-400 hover:text-red-300' 
                          : 'text-white/60 hover:text-red-400'
                      }`}
                      data-testid={`button-like-${headline.id}`}
                    >
                      <Heart className={`w-3 h-3 mr-1.5 ${isLiked ? 'fill-current' : ''}`} />
                      {headline.likes}
                    </Button>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleComment}
                      className="h-8 px-2 text-xs text-white/60 hover:text-blue-400 border-0"
                      data-testid={`button-comment-${headline.id}`}
                    >
                      <MessageCircle className="w-3 h-3 mr-1.5" />
                      {headline.commentCount}
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </>
          )}
        </div>
        
        {/* Inline Comments Section */}
        <div data-comments-section className="mt-auto">
          <InlineCommentSection
            headlineId={headline.id}
            isExpanded={commentsExpanded}
            onToggle={() => setCommentsExpanded(!commentsExpanded)}
            commentCount={headline.commentCount}
          />
        </div>
      </Card>
    </div>
  );
}