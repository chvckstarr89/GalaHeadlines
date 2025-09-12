import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Heart, MessageCircle, Play, Camera, Video, Sparkles, Eye } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import MediaCarousel from './MediaCarousel';
import { type VisualHeadline } from './VisualHeadlineCard';

interface EnhancedVisualCardProps {
  headline: VisualHeadline;
  onLike: (id: string) => void;
  onComment: (id: string) => void;
  onClick: (headline: VisualHeadline) => void;
}

// Department styling with enhanced colors and effects
const departmentStyles = {
  photography: {
    gradient: 'from-amber-500/90 via-orange-500/80 to-red-500/70',
    badge: 'bg-amber-500/20 backdrop-blur-md border border-amber-300/30 text-amber-100',
    icon: Camera,
    accentColor: 'ring-amber-400/50'
  },
  videography: {
    gradient: 'from-blue-500/90 via-purple-500/80 to-indigo-600/70',
    badge: 'bg-blue-500/20 backdrop-blur-md border border-blue-300/30 text-blue-100',
    icon: Video,
    accentColor: 'ring-blue-400/50'
  },
  'wow-factors': {
    gradient: 'from-purple-600/90 via-pink-500/80 to-rose-500/70',
    badge: 'bg-purple-500/20 backdrop-blur-md border border-purple-300/30 text-purple-100',
    icon: Sparkles,
    accentColor: 'ring-purple-400/50'
  },
  sales: {
    gradient: 'from-green-500/90 via-emerald-500/80 to-teal-500/70',
    badge: 'bg-green-500/20 backdrop-blur-md border border-green-300/30 text-green-100',
    icon: Eye,
    accentColor: 'ring-green-400/50'
  },
  marketing: {
    gradient: 'from-cyan-500/90 via-blue-500/80 to-indigo-500/70',
    badge: 'bg-cyan-500/20 backdrop-blur-md border border-cyan-300/30 text-cyan-100',
    icon: Eye,
    accentColor: 'ring-cyan-400/50'
  },
  hr: {
    gradient: 'from-pink-500/90 via-rose-500/80 to-red-500/70',
    badge: 'bg-pink-500/20 backdrop-blur-md border border-pink-300/30 text-pink-100',
    icon: Eye,
    accentColor: 'ring-pink-400/50'
  }
} as const;

export default function EnhancedVisualCard({ headline, onLike, onComment, onClick }: EnhancedVisualCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(true); // Start as loaded for now
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const departmentStyle = departmentStyles[headline.department as keyof typeof departmentStyles] || departmentStyles.sales;
  const DepartmentIcon = departmentStyle.icon;
  const hasMedia = headline.media && headline.media.length > 0;
  const primaryMedia = hasMedia ? headline.media[0] : null;

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    onLike(headline.id);
    
    // Trigger heart burst animation
    setShowHeartBurst(true);
    setTimeout(() => setShowHeartBurst(false), 1000);
  };

  const handleComment = (e: React.MouseEvent) => {
    e.stopPropagation();
    onComment(headline.id);
  };

  const cardVariants = {
    rest: { y: 0, scale: 1 },
    hover: { 
      y: -8, 
      scale: 1.02,
      transition: {
        duration: 0.4,
        ease: [0.22, 1, 0.36, 1]
      }
    }
  };

  const overlayVariants = {
    rest: { opacity: 0.7 },
    hover: { opacity: 0.9 }
  };

  const contentVariants = {
    rest: { y: 0 },
    hover: { y: -2 }
  };

  const mediaScaleVariants = {
    rest: { scale: 1 },
    hover: { 
      scale: 1.05,
      transition: {
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1]
      }
    }
  };

  return (
    <motion.div
      ref={cardRef}
      initial="rest"
      whileHover="hover"
      animate="rest"
      variants={cardVariants}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className="group relative cursor-pointer"
      onClick={() => onClick(headline)}
      data-testid={`card-headline-${headline.id}`}
    >
      <Card className={`
        relative overflow-hidden border-0 shadow-lg
        ${headline.featured ? `ring-2 ${departmentStyle.accentColor} shadow-xl` : ''}
        group-hover:shadow-2xl group-hover:shadow-black/25 transition-all duration-500
        ${hasMedia ? 'bg-transparent' : 'bg-gradient-to-br from-card to-card/80'}
      `}>
        
        {/* Media Section - Edge to Edge */}
        {hasMedia && (
          <div className={`relative overflow-hidden ${
            primaryMedia?.aspectRatio === 'wide' ? 'aspect-video' :
            primaryMedia?.aspectRatio === 'portrait' ? 'aspect-[3/4]' :
            primaryMedia?.aspectRatio === 'square' ? 'aspect-square' :
            'aspect-[4/3]'  // default landscape
          }`}>
            {/* Blur-up placeholder */}
            {!imageLoaded && (
              <div 
                className="absolute inset-0 bg-gradient-to-br from-muted/50 to-muted/20 animate-pulse"
                style={{
                  backgroundImage: primaryMedia?.type === 'image' 
                    ? `url(${primaryMedia.url})` 
                    : undefined,
                  filter: 'blur(20px) brightness(0.4)',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              />
            )}
            
            {/* Media Carousel */}
            <motion.div 
              className="relative h-full overflow-hidden"
              variants={mediaScaleVariants}
            >
              <MediaCarousel 
                media={headline.media} 
                className="h-full"
                autoPlay={primaryMedia?.type !== 'video'}
                showControls={true}
              />
              
              {/* Play button overlay for videos */}
              {primaryMedia?.type === 'video' && (
                <motion.div
                  className="absolute inset-0 flex items-center justify-center"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: isHovered ? 1 : 0.7 }}
                  transition={{ duration: 0.3 }}
                >
                  <motion.div
                    className="bg-black/60 backdrop-blur-sm rounded-full p-4"
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                  >
                    <Play className="w-8 h-8 text-white fill-white ml-1" />
                  </motion.div>
                </motion.div>
              )}
            </motion.div>

            {/* Gradient Overlay */}
            <motion.div
              variants={overlayVariants}
              className={`absolute inset-0 bg-gradient-to-t ${departmentStyle.gradient}`}
            />
            
            {/* Featured Badge */}
            {headline.featured && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="absolute top-4 right-4 z-10"
              >
                <Badge className="bg-yellow-500/20 backdrop-blur-md border border-yellow-300/30 text-yellow-100 shadow-lg">
                  <Sparkles className="w-3 h-3 mr-1" />
                  Featured
                </Badge>
              </motion.div>
            )}

            {/* Department Badge */}
            <motion.div
              className="absolute top-4 left-4 z-10"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Badge className={`${departmentStyle.badge} shadow-lg`}>
                <DepartmentIcon className="w-3 h-3 mr-1" />
                {headline.department.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </Badge>
            </motion.div>

            {/* Media Count Badge */}
            {headline.media.length > 1 && (
              <motion.div
                className="absolute bottom-4 right-4 z-10"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 }}
              >
                <Badge className="bg-black/40 backdrop-blur-md border border-white/20 text-white shadow-lg">
                  +{headline.media.length - 1} more
                </Badge>
              </motion.div>
            )}

            {/* Title Overlay */}
            <motion.div
              variants={contentVariants}
              className="absolute bottom-0 left-0 right-0 p-6 text-white z-10"
            >
              <h3 className="text-xl font-bold mb-2 line-clamp-2 drop-shadow-lg">
                {headline.title}
              </h3>
              {headline.subtitle && (
                <p className="text-sm text-white/90 line-clamp-1 drop-shadow-md">
                  {headline.subtitle}
                </p>
              )}
            </motion.div>
          </div>
        )}

        {/* Content Section */}
        <div className={`p-6 ${hasMedia ? 'bg-card' : ''}`}>
          {/* Title for non-media cards */}
          {!hasMedia && (
            <>
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-xl font-bold mb-2 text-foreground">
                    {headline.title}
                  </h3>
                  {headline.subtitle && (
                    <p className="text-sm text-muted-foreground">
                      {headline.subtitle}
                    </p>
                  )}
                </div>
                <Badge className={`${departmentStyle.badge.replace('backdrop-blur-md', '')} ml-2`}>
                  <DepartmentIcon className="w-3 h-3 mr-1" />
                  {headline.department.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </Badge>
              </div>
            </>
          )}

          {/* Content Preview */}
          <div 
            className="text-sm text-muted-foreground line-clamp-4 mb-4"
            dangerouslySetInnerHTML={{ __html: headline.content }}
          />

          {/* CTA Button */}
          {headline.ctaText && (
            <Button 
              variant="outline" 
              size="sm" 
              className={`mb-4 group-hover:${departmentStyle.accentColor.replace('ring-', 'border-')}`}
            >
              {headline.ctaText}
            </Button>
          )}

          {/* Engagement Section */}
          <div className="flex items-center justify-between text-muted-foreground">
            <div className="flex items-center gap-4">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleLike}
                className={`
                  relative flex items-center gap-1 text-sm transition-colors
                  ${headline.isLiked ? 'text-red-500' : 'hover:text-red-500'}
                `}
                data-testid={`button-like-${headline.id}`}
              >
                <Heart className={`w-4 h-4 ${headline.isLiked ? 'fill-current' : ''}`} />
                {headline.likes}
                
                {/* Heart Burst Animation */}
                {showHeartBurst && (
                  <motion.div
                    className="absolute -top-1 -left-1 pointer-events-none"
                    initial={{ scale: 0, rotate: 0 }}
                    animate={{ 
                      scale: [0, 1.5, 0], 
                      rotate: [0, 180, 360],
                      y: [0, -20, -40]
                    }}
                    transition={{ duration: 1, ease: "easeOut" }}
                  >
                    <Heart className="w-6 h-6 fill-red-500 text-red-500" />
                  </motion.div>
                )}
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleComment}
                className="flex items-center gap-1 text-sm hover:text-blue-500 transition-colors"
                data-testid={`button-comment-${headline.id}`}
              >
                <MessageCircle className="w-4 h-4" />
                {headline.commentCount}
              </motion.button>
            </div>

            <p className="text-xs">
              {headline.createdAt.toLocaleDateString()}
            </p>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}