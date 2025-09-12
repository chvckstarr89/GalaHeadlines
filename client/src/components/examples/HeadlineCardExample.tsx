import HeadlineCard, { type Headline } from '../HeadlineCard';

const mockHeadline: Headline = {
  id: '1',
  title: 'Amazing Wedding Photography Success',
  subtitle: 'Capturing Unforgettable Moments',
  content: '<p>Our photography team delivered an <strong>exceptional</strong> wedding shoot last weekend, resulting in over 500 stunning photos that perfectly captured the couple\'s special day. The client was absolutely thrilled with the results!</p>',
  department: 'wow-factors',
  contentType: 'text',
  featured: true,
  likes: 24,
  isLiked: false,
  commentCount: 8,
  createdAt: new Date('2024-01-15'),
  ctaText: 'View Gallery',
  ctaUrl: 'https://example.com/gallery'
};

export default function HeadlineCardExample() {
  return (
    <div className="p-4 max-w-sm">
      <HeadlineCard 
        headline={mockHeadline}
        onLike={(id) => console.log('Liked:', id)}
        onComment={(id) => console.log('Comment on:', id)}
        onClick={(id) => console.log('Clicked:', id)}
      />
    </div>
  );
}