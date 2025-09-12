import ReviewCard, { type Review } from '../ReviewCard';

const mockReview: Review = {
  id: '1',
  rating: 5,
  content: 'Bellagala made our wedding absolutely perfect! Sarah, our photographer, was incredible and captured every special moment beautifully. The entire team was professional, creative, and made our day stress-free. We couldn\'t be happier with the results!',
  clientName: 'Johnson',
  artistName: 'Sarah Mitchell',
  artistDivision: 'Photography',
  artistMarket: 'Minnesota',
  eventType: 'Wedding',
  featured: true,
  createdAt: new Date('2024-01-12')
};

export default function ReviewCardExample() {
  return (
    <div className="p-4 max-w-sm">
      <ReviewCard review={mockReview} />
    </div>
  );
}