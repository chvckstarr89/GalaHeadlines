import { useState } from 'react';
import { Heart, MessageCircle, Camera, Video, Settings, TrendingUp, Megaphone, Users, Building2, Star } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { type VisualHeadline } from './VisualHeadlineCard';
import InlineCommentSection from './InlineCommentSection';

interface PhotoHeadlineCardProps {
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

export default function PhotoHeadlineCard({ headline, onLike, onClick }: PhotoHeadlineCardProps) {
  const [isLiked, setIsLiked] = useState(headline.isLiked);
  const [commentsExpanded, setCommentsExpanded] = useState(false);
  const [imageError, setImageError] = useState(false);
  
  const departmentColor = departmentColors[headline.department as keyof typeof departmentColors] || departmentColors.sales;
  const DepartmentIcon = departmentIcons[headline.department as keyof typeof departmentIcons] || departmentIcons.sales;
  const portraitPhoto = headline.media?.find(m => 
    m.type === 'image' && (m.aspectRatio === 'portrait' || m.aspectRatio === 'square')
  );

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

  if (!portraitPhoto) {
    return null; // Fallback to regular card if no portrait photo
  }

  return (
    <div
      className={`cursor-pointer col-span-1 transition-opacity duration-300 ${!headline.visible ? 'opacity-30' : 'opacity-100'}`}
      onClick={handleCardClick}
      data-testid={`card-photo-${headline.id}`}
    >
      <Card className={`bg-white border border-gray-200 shadow-sm hover-elevate transition-all duration-200 overflow-hidden relative group ${commentsExpanded ? 'h-auto' : 'h-80'}`}>
        {/* Full Photo Background or Fallback */}
        {imageError ? (
          <div className="absolute inset-0 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
            <Camera className="w-16 h-16 text-gray-400" data-testid="camera-placeholder" />
          </div>
        ) : (
          <>
            <div 
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: `url(${portraitPhoto.url})`
              }}
            />
            {/* Hidden img element to detect load errors */}
            <img 
              src={portraitPhoto.url}
              alt=""
              className="hidden"
              onError={() => setImageError(true)}
            />
          </>
        )}
        
        {/* Elegant Dark Overlay for Text Readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        
        {/* Subtle Photo Icon Watermark */}
        <div className="absolute top-6 right-6 pointer-events-none opacity-20">
          <Camera className="w-12 h-12 text-white" />
        </div>
        
        {/* Content Overlay */}
        <CardContent className="absolute inset-0 p-0 flex flex-col justify-end text-white z-10">
          {/* Bottom Section - Content & Engagement */}
          <div className="p-6">
            <div className="mb-4">
              <h3 className="text-2xl font-bold leading-tight mb-2 text-white drop-shadow-lg">
                {headline.title}
              </h3>
              
              {headline.subtitle && (
                <p className="text-base text-white/90 line-clamp-1 mb-2 drop-shadow">
                  {headline.subtitle}
                </p>
              )}
              
              {/* Content preview - condensed for photo cards */}
              <div 
                className="text-sm text-white/80 line-clamp-2 leading-relaxed mb-3 drop-shadow"
                dangerouslySetInnerHTML={{ __html: headline.content }}
              />
              
              <div className="flex items-center gap-2 text-xs text-white/60">
                <DepartmentIcon className="w-3 h-3" />
                {headline.createdAt.toLocaleDateString('en-US', { 
                  month: 'short', 
                  day: 'numeric' 
                })} • {headline.department.replace('-', ' ')}
              </div>
            </div>

            {/* Engagement Footer */}
            <div className="flex items-center justify-end">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLike}
                  className={`h-8 px-3 text-sm border-0 bg-white/10 backdrop-blur-sm hover:bg-white/20 ${
                    isLiked 
                      ? 'text-red-400 hover:text-red-300' 
                      : 'text-white/80 hover:text-red-400'
                  }`}
                  data-testid={`button-like-${headline.id}`}
                >
                  <Heart className={`w-4 h-4 mr-2 ${isLiked ? 'fill-current' : ''}`} />
                  {headline.likes}
                </Button>
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleComment}
                  className="h-8 px-3 text-sm text-white/80 hover:text-blue-400 border-0 bg-white/10 backdrop-blur-sm hover:bg-white/20"
                  data-testid={`button-comment-${headline.id}`}
                >
                  <MessageCircle className="w-4 h-4 mr-2" />
                  {headline.commentCount}
                </Button>
              </div>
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