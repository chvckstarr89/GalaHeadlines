import { useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heart, MessageSquare, ExternalLink, Sparkles, Star } from 'lucide-react';

export interface Headline {
  id: string;
  title: string;
  subtitle?: string;
  content: string;
  department: 'wow-factors' | 'sales' | 'marketing' | 'operations' | 'hr' | 'company';
  contentType: 'text' | 'image' | 'video';
  mediaUrl?: string;
  images?: Array<{ url: string; alt: string; caption?: string }>;
  featured?: boolean;
  likes: number;
  isLiked: boolean;
  commentCount: number;
  createdAt: Date;
  ctaText?: string;
  ctaUrl?: string;
}

interface HeadlineCardProps {
  headline: Headline;
  onLike?: (id: string) => void;
  onComment?: (id: string) => void;
  onClick?: (id: string) => void;
}

const departmentConfig = {
  'wow-factors': {
    bg: 'bg-gradient-to-br from-brand-purple via-brand-purple-light to-brand-pink',
    text: 'text-white',
    badge: 'bg-white/20 text-white border-white/30',
    minHeight: 'min-h-[350px]'
  },
  'sales': {
    bg: 'bg-card hover:bg-card/80',
    text: 'text-card-foreground',
    badge: 'bg-green-100 text-green-800 border-green-200',
    minHeight: 'min-h-[300px]'
  },
  'marketing': {
    bg: 'bg-gradient-to-br from-brand-blue/20 to-brand-blue/10',
    text: 'text-card-foreground',
    badge: 'bg-blue-100 text-blue-800 border-blue-200',
    minHeight: 'min-h-[250px]'
  },
  'operations': {
    bg: 'bg-card hover:bg-card/80',
    text: 'text-card-foreground', 
    badge: 'bg-gray-100 text-gray-800 border-gray-200',
    minHeight: 'min-h-[200px]'
  },
  'hr': {
    bg: 'bg-gradient-to-br from-brand-pink/20 to-brand-pink/10',
    text: 'text-card-foreground',
    badge: 'bg-pink-100 text-pink-800 border-pink-200',
    minHeight: 'min-h-[250px]'
  },
  'company': {
    bg: 'bg-card hover:bg-card/80',
    text: 'text-card-foreground',
    badge: 'bg-purple-100 text-purple-800 border-purple-200',
    minHeight: 'min-h-[280px]'
  }
};

const isNew = (date: Date) => {
  const now = new Date();
  const diffHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
  return diffHours < 24;
};

export default function HeadlineCard({ headline, onLike, onComment, onClick }: HeadlineCardProps) {
  const [lastTap, setLastTap] = useState(0);
  const config = departmentConfig[headline.department];

  const handleDoubleTap = () => {
    const now = Date.now();
    if (now - lastTap < 300) {
      onLike?.(headline.id);
    }
    setLastTap(now);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      whileHover={{ y: -8, transition: { duration: 0.2 } }}
      className="cursor-pointer"
      onClick={() => onClick?.(headline.id)}
      onTouchEnd={handleDoubleTap}
    >
      <Card className={`${config.bg} ${config.text} ${config.minHeight} border border-card-border shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden`}>
        {/* Media Content */}
        {headline.mediaUrl && headline.contentType === 'image' && (
          <div className="aspect-video overflow-hidden">
            <img 
              src={headline.mediaUrl} 
              alt={headline.title}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
        )}

        {headline.images && headline.images.length > 0 && (
          <div className="aspect-video overflow-hidden">
            <img 
              src={headline.images[0].url} 
              alt={headline.images[0].alt}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
        )}

        <CardContent className="p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className={config.badge}>
                {headline.department.replace('-', ' ').toUpperCase()}
              </Badge>
              {headline.featured && (
                <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">
                  <Sparkles className="w-3 h-3 mr-1" />
                  WOW FACTOR
                </Badge>
              )}
              {isNew(headline.createdAt) && (
                <Badge className="bg-red-100 text-red-800 border-red-200">
                  NEW
                </Badge>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="space-y-3">
            <h3 className="font-bold text-lg leading-tight line-clamp-2">
              {headline.title}
            </h3>
            
            {headline.subtitle && (
              <h4 className="font-medium text-base opacity-80 line-clamp-1">
                {headline.subtitle}
              </h4>
            )}

            <div 
              className="text-sm opacity-75 line-clamp-4"
              dangerouslySetInnerHTML={{ __html: headline.content }}
            />

            {headline.ctaText && headline.ctaUrl && (
              <Button 
                variant="outline" 
                size="sm" 
                className="mt-3"
                onClick={(e) => {
                  e.stopPropagation();
                  window.open(headline.ctaUrl, '_blank');
                }}
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                {headline.ctaText}
              </Button>
            )}
          </div>

          {/* Engagement */}
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/20">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onLike?.(headline.id);
                }}
                className={`p-2 hover:bg-white/10 ${headline.isLiked ? 'text-red-500' : ''}`}
              >
                <Heart className={`w-4 h-4 mr-1 ${headline.isLiked ? 'fill-current' : ''}`} />
                {headline.likes}
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onComment?.(headline.id);
                }}
                className="p-2 hover:bg-white/10"
              >
                <MessageSquare className="w-4 h-4 mr-1" />
                {headline.commentCount}
              </Button>
            </div>

            <div className="text-xs opacity-60">
              {headline.createdAt.toLocaleDateString()}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}