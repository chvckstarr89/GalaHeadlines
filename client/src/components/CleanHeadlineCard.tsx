import { useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, MessageCircle, Calendar, User } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { type VisualHeadline } from './VisualHeadlineCard';

interface CleanHeadlineCardProps {
  headline: VisualHeadline;
  onLike: (id: string) => void;
  onComment: (id: string) => void;
  onClick: (headline: VisualHeadline) => void;
}

const departmentStyles = {
  photography: {
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    color: 'text-amber-700'
  },
  videography: {
    badge: 'bg-blue-100 text-blue-800 border-blue-200',
    color: 'text-blue-700'
  },
  'wow-factors': {
    badge: 'bg-purple-100 text-purple-800 border-purple-200',
    color: 'text-purple-700'
  },
  sales: {
    badge: 'bg-green-100 text-green-800 border-green-200',
    color: 'text-green-700'
  },
  marketing: {
    badge: 'bg-blue-100 text-blue-800 border-blue-200',
    color: 'text-blue-700'
  },
  operations: {
    badge: 'bg-gray-100 text-gray-800 border-gray-200',
    color: 'text-gray-700'
  },
  hr: {
    badge: 'bg-pink-100 text-pink-800 border-pink-200',
    color: 'text-pink-700'
  },
  company: {
    badge: 'bg-purple-100 text-purple-800 border-purple-200',
    color: 'text-purple-700'
  }
} as const;

export default function CleanHeadlineCard({ headline, onLike, onComment, onClick }: CleanHeadlineCardProps) {
  const [isLiked, setIsLiked] = useState(headline.isLiked);
  
  const departmentStyle = departmentStyles[headline.department as keyof typeof departmentStyles] || departmentStyles.sales;
  const primaryMedia = headline.media && headline.media.length > 0 ? headline.media[0] : null;

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsLiked(!isLiked);
    onLike(headline.id);
  };

  const handleComment = (e: React.MouseEvent) => {
    e.stopPropagation();
    onComment(headline.id);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={{ y: -2 }}
      className="cursor-pointer"
      onClick={() => onClick(headline)}
      data-testid={`card-headline-${headline.id}`}
    >
      <Card className="bg-white border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden">
        <CardContent className="p-6">
          {/* Header with badge and date */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              <Badge className={`${departmentStyle.badge} text-xs font-medium`}>
                {headline.department.replace('-', ' ').toUpperCase()}
              </Badge>
              {headline.featured && (
                <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200 text-xs font-medium">
                  FEATURED
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <Calendar className="w-3 h-3" />
              {headline.createdAt.toLocaleDateString('en-US', { 
                month: 'short', 
                day: 'numeric' 
              })}
            </div>
          </div>

          {/* Content Area */}
          <div className="flex gap-4">
            {/* Text Content */}
            <div className="flex-1">
              <h3 className="font-bold text-lg text-gray-900 mb-2 line-clamp-2 leading-tight">
                {headline.title}
              </h3>
              
              {headline.subtitle && (
                <p className="text-sm text-gray-600 mb-3 line-clamp-1">
                  {headline.subtitle}
                </p>
              )}

              <div 
                className="text-sm text-gray-700 line-clamp-3 leading-relaxed mb-4"
                dangerouslySetInnerHTML={{ __html: headline.content }}
              />

              {/* Author/Attribution */}
              <div className="flex items-center gap-2 text-xs text-gray-500 mb-4">
                <User className="w-3 h-3" />
                <span>September 4, 2025</span>
              </div>
            </div>

            {/* Thumbnail Image */}
            {primaryMedia && (
              <div className="flex-shrink-0">
                <div className="w-24 h-24 rounded-lg overflow-hidden bg-gray-100">
                  {primaryMedia.type === 'image' ? (
                    <img
                      src={primaryMedia.url}
                      alt={primaryMedia.alt}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full bg-black flex items-center justify-center">
                      <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center">
                        <div className="w-0 h-0 border-l-2 border-l-gray-800 border-y-transparent border-y-1 border-r-0 ml-0.5"></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Engagement Footer */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-100">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLike}
                className={`h-8 px-2 text-xs ${
                  isLiked 
                    ? 'text-red-600 hover:text-red-700' 
                    : 'text-gray-500 hover:text-red-600'
                }`}
                data-testid={`button-like-${headline.id}`}
              >
                <Heart className={`w-4 h-4 mr-1 ${isLiked ? 'fill-current' : ''}`} />
                {headline.likes}
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={handleComment}
                className="h-8 px-2 text-xs text-gray-500 hover:text-blue-600"
                data-testid={`button-comment-${headline.id}`}
              >
                <MessageCircle className="w-4 h-4 mr-1" />
                {headline.commentCount}
              </Button>
            </div>

            {/* Optional CTA */}
            {headline.ctaText && (
              <Button 
                variant="outline" 
                size="sm" 
                className="h-8 text-xs px-3"
                onClick={(e) => {
                  e.stopPropagation();
                  if (headline.ctaUrl) {
                    window.open(headline.ctaUrl, '_blank');
                  }
                }}
              >
                {headline.ctaText}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}