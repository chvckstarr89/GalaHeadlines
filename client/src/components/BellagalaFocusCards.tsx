import { FocusCards } from "@/components/ui/focus-cards";
import { type VisualHeadline } from './VisualHeadlineCard';

interface BellagalaFocusCardsProps {
  headlines: VisualHeadline[];
  galleryImages: any[];
}

export default function BellagalaFocusCards({ headlines, galleryImages }: BellagalaFocusCardsProps) {
  // Extract the best images from your actual content
  const createFocusCardsData = () => {
    const cards = [];
    
    // Get featured images from headlines
    headlines
      .filter(h => (h.department === 'photography' || h.department === 'videography') && h.media?.length > 0)
      .slice(0, 4) // Take first 4 headline features
      .forEach(headline => {
        const bestImage = headline.media?.find(m => m.type === 'image');
        if (bestImage) {
          cards.push({
            title: headline.title,
            src: bestImage.url,
          });
        }
      });

    // Add gallery images to fill remaining slots
    galleryImages
      .filter(img => img.media && img.media.length > 0)
      .slice(0, 2) // Take 2 more from gallery
      .forEach(gallery => {
        const bestImage = gallery.media[0]; // First image from multi-image gallery
        if (bestImage) {
          cards.push({
            title: `${gallery.caption} - ${gallery.location || 'Gallery'}`,
            src: bestImage.url,
          });
        }
      });

    return cards;
  };

  const focusCards = createFocusCardsData();

  if (focusCards.length === 0) {
    return null; // Don't render if no content available
  }

  return <FocusCards cards={focusCards} />;
}