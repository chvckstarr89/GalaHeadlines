import { useState } from 'react';
import { Heart, MessageCircle, Camera, Video, Star, TrendingUp, Megaphone, Settings, Users, Building2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { type VisualHeadline } from './VisualHeadlineCard';
import InlineCommentSection from './InlineCommentSection';
import { sizeToColClass, sizeToMinHeight, type CardSize } from '@/lib/layout';

interface CleanHeadlineCardProps {
  headline: VisualHeadline;
  onLike: (id: string) => void;
  onClick: (headline: VisualHeadline) => void;
  size?: 'normal' | 'compact';
}

// Using semantic design tokens for department colors
const departmentColorClasses = {
  photography: 'text-dept-photography',
  videography: 'text-dept-videography', 
  'wow-factors': 'text-brand-primary',
  sales: 'text-dept-sales',
  marketing: 'text-dept-marketing',
  operations: 'text-dept-operations',
  hr: 'text-dept-hr',
  company: 'text-dept-company'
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

export default function CleanHeadlineCard({ headline, onLike, onClick, size = 'normal' }: CleanHeadlineCardProps) {
  const [isLiked, setIsLiked] = useState(headline.isLiked);
  const [commentsExpanded, setCommentsExpanded] = useState(false);
  
  const departmentColorClass = departmentColorClasses[headline.department as keyof typeof departmentColorClasses] || departmentColorClasses.sales;
  const DepartmentIcon = departmentIcons[headline.department as keyof typeof departmentIcons] || departmentIcons.sales;
  const primaryMedia = headline.media && headline.media.length > 0 ? headline.media[0] : null;
  const isCoverPhotoCard = headline.cardType === 'cover-photo';
  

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

  // Get card size based on headline cardSize property, defaulting to 'medium'
  const cardSize: CardSize = headline.cardSize || 'medium';
  const columnSpanClass = sizeToColClass(cardSize);
  const minHeightClass = sizeToMinHeight(cardSize);

  return (
    <div
      className={`cursor-pointer transition-opacity duration-300 ${!headline.visible ? 'opacity-30' : 'opacity-100'} ${columnSpanClass}`}
      onClick={handleCardClick}
      data-testid={`card-headline-${headline.id}`}
    >
      <Card className={`bg-card/95 border border-card-border shadow-sm hover-elevate transition-all duration-200 overflow-hidden relative ${size === 'compact' ? 'min-h-40' : minHeightClass}`}>
        {/* Cover Photo for cover-photo card type */}
        {isCoverPhotoCard && primaryMedia && (
          <div className="w-full h-48 relative overflow-hidden">
            {primaryMedia.type === 'image' ? (
              <img
                src={primaryMedia.url}
                alt={primaryMedia.alt}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full bg-black flex items-center justify-center relative">
                <video
                  src={primaryMedia.url}
                  className="w-full h-full object-cover"
                  poster={primaryMedia.thumbnail}
                  muted
                  playsInline
                />
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                  <div className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center">
                    <div className="w-0 h-0 border-l-4 border-l-gray-800 border-y-transparent border-y-2 border-r-0 ml-1"></div>
                  </div>
                </div>
              </div>
            )}
            {/* Gradient overlay for better text readability on cover photos */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent"></div>
          </div>
        )}
        {/* Background Watermark Icon */}
        <div className="absolute bottom-4 right-4 pointer-events-none">
          <DepartmentIcon 
            className={`w-24 h-24 opacity-5 ${departmentColorClass}`}
          />
        </div>
        
        {/* Header Section */}
        <div className={`relative border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white`}>
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <div className={`w-2 h-8 rounded-full ${departmentColorClass.replace('text-', 'bg-')}`}></div>
              <div>
                <h3 className={`font-bold leading-tight line-clamp-1 ${
                  size === 'compact' 
                    ? 'text-lg' 
                    : 'text-xl sm:text-2xl'
                }`} style={{ color: 'hsl(var(--text-headline))' }}>
                  {headline.title}
                </h3>
                {headline.subtitle && (
                  <p className="text-sm font-medium text-gray-600 mt-0.5 line-clamp-1">
                    {headline.subtitle}
                  </p>
                )}
              </div>
            </div>
            <div className="flex-shrink-0">
              <DepartmentIcon className={`w-5 h-5 ${departmentColorClass} opacity-60`} />
            </div>
          </div>
        </div>

        <CardContent className={`relative z-10 ${
          size === 'compact' 
            ? 'p-4' 
            : 'p-4 sm:p-6'
        }`}>
          {/* Content Area */}
          <div className="flex gap-4">
            {/* Text Content */}
            <div className="flex-1">
              
              
              {/* Content */}
              <div 
                className="text-sm line-clamp-3 leading-relaxed mb-3 text-gray-700"
                dangerouslySetInnerHTML={{ __html: headline.content }}
              />
              

            </div>

            {/* Thumbnail Image - larger for better visibility (only show if not cover-photo card) */}
            {primaryMedia && !isCoverPhotoCard && (
              <div className="flex-shrink-0">
                <div className="w-24 h-24 rounded-lg overflow-hidden bg-gray-100 shadow-sm">
                  {primaryMedia.type === 'image' ? (
                    <img
                      src={primaryMedia.url}
                      alt={primaryMedia.alt}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full bg-black flex items-center justify-center">
                      <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                        <div className="w-0 h-0 border-l-3 border-l-gray-800 border-y-transparent border-y-2 border-r-0 ml-1"></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Engagement Footer - Subdued */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-100 min-h-12">
            {/* Date/time metadata */}
            <div className="text-xs" style={{ color: 'hsl(var(--text-meta))' }}>
              {headline.createdAt.toLocaleDateString('en-US', { 
                month: 'short', 
                day: 'numeric' 
              })} • {headline.createdAt.toLocaleTimeString('en-US', { 
                hour: 'numeric', 
                minute: '2-digit',
                hour12: true 
              })}
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLike}
                className={`h-8 px-2 text-xs border-0 ${
                  isLiked 
                    ? 'text-red-500 hover:text-red-600' 
                    : 'text-gray-400 hover:text-red-500'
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
                className="h-8 px-2 text-xs text-gray-400 hover:text-blue-500 border-0"
                data-testid={`button-comment-${headline.id}`}
              >
                <MessageCircle className="w-3 h-3 mr-1.5" />
                {headline.commentCount}
              </Button>
            </div>
          </div>
        </CardContent>
        
        {/* Inline Comments Section */}
        <div data-comments-section>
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