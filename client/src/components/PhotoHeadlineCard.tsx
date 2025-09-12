import { useState } from 'react';
import { Heart, MessageCircle, Sparkles, Camera } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { type VisualHeadline } from './VisualHeadlineCard';

interface PhotoHeadlineCardProps {
  headline: VisualHeadline;
  onLike: (id: string) => void;
  onComment: (id: string) => void;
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

export default function PhotoHeadlineCard({ headline, onLike, onComment, onClick }: PhotoHeadlineCardProps) {
  const [isLiked, setIsLiked] = useState(headline.isLiked);
  
  const departmentColor = departmentColors[headline.department as keyof typeof departmentColors] || departmentColors.sales;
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
    onComment(headline.id);
  };

  if (!portraitPhoto) {
    return null; // Fallback to regular card if no portrait photo
  }

  return (
    <div
      className="cursor-pointer col-span-1"
      onClick={() => onClick(headline)}
      data-testid={`card-photo-${headline.id}`}
    >
      <Card className="bg-white border border-gray-200 shadow-sm hover-elevate transition-all duration-200 overflow-hidden relative group h-80">
        {/* Full Photo Background */}
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url(${portraitPhoto.url})`
          }}
        />
        
        {/* Elegant Dark Overlay for Text Readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        
        {/* Subtle Photo Icon Watermark */}
        <div className="absolute top-6 right-6 pointer-events-none opacity-20">
          <Camera className="w-12 h-12 text-white" />
        </div>
        
        {/* Content Overlay */}
        <CardContent className="absolute inset-0 p-0 flex flex-col justify-between text-white z-10">
          {/* Top Section - Department & Featured */}
          <div className="flex items-start justify-between p-6 pb-0">
            <div className="flex items-center gap-2">
              <div 
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: departmentColor }}
              />
              <span className="text-xs text-white/80 font-medium uppercase tracking-wider">
                {headline.department.replace('-', ' ')}
              </span>
            </div>
            
            {headline.featured && (
              <Sparkles className="w-5 h-5" style={{ color: departmentColor }} />
            )}
          </div>

          {/* Bottom Section - Content & Engagement */}
          <div className="p-6 pt-0">
            <div className="mb-6">
              <h3 className="text-3xl font-bold leading-tight mb-3 text-white drop-shadow-lg">
                {headline.title}
              </h3>
              
              {headline.subtitle && (
                <p className="text-lg text-white/90 line-clamp-2 mb-3 drop-shadow">
                  {headline.subtitle}
                </p>
              )}
              
              {/* Content preview - more generous for photo cards */}
              <div 
                className="text-sm text-white/80 line-clamp-3 leading-relaxed mb-4 drop-shadow"
                dangerouslySetInnerHTML={{ __html: headline.content }}
              />
              
              <div className="text-xs text-white/60">
                {headline.createdAt.toLocaleDateString('en-US', { 
                  month: 'short', 
                  day: 'numeric' 
                })} • Photography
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
      </Card>
    </div>
  );
}