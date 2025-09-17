import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import HeadlineDetailSidebar from './HeadlineDetailSidebar';
import { useHeadlines } from '@/hooks/useData';
import type { VisualHeadline } from './VisualHeadlineCard';

/**
 * Example component demonstrating HeadlineDetailSidebar usage
 * This shows how to integrate the sidebar with headline selection
 */
export default function HeadlineDetailSidebarExample() {
  const [selectedHeadline, setSelectedHeadline] = useState<VisualHeadline | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Fetch headlines
  const { data: headlines = [], isLoading } = useHeadlines();

  const handleHeadlineSelect = (headline: VisualHeadline) => {
    setSelectedHeadline(headline);
    setSidebarOpen(true);
  };

  const handleSidebarClose = () => {
    setSidebarOpen(false);
    setSelectedHeadline(null);
  };

  if (isLoading) {
    return <div className="p-6">Loading headlines...</div>;
  }

  return (
    <div className="flex min-h-screen" data-testid="headline-sidebar-example">
      {/* Main Content Area */}
      <div className="flex-1 p-6">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-6">Headlines with Sidebar Detail View</h1>
          <p className="text-muted-foreground mb-8">
            Click on any headline to view it in the detail sidebar with commenting and liking functionality.
          </p>
          
          <div className="grid gap-4">
            {headlines.slice(0, 10).map((headline) => (
              <Card 
                key={headline.id} 
                className="cursor-pointer hover-elevate transition-all"
                onClick={() => handleHeadlineSelect(headline)}
                data-testid={`card-headline-${headline.id}`}
              >
                <CardHeader>
                  <CardTitle className="text-lg line-clamp-2">
                    {headline.title}
                  </CardTitle>
                  {headline.subtitle && (
                    <p className="text-sm text-muted-foreground line-clamp-1">
                      {headline.subtitle}
                    </p>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      {headline.department} • {headline.likes} likes • {headline.commentCount} comments
                    </div>
                    <Button variant="outline" size="sm">
                      View Details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          
          {headlines.length === 0 && (
            <div className="text-center text-muted-foreground py-12">
              No headlines found
            </div>
          )}
        </div>
      </div>

      {/* Sidebar */}
      {sidebarOpen && (
        <HeadlineDetailSidebar
          headline={selectedHeadline}
          onClose={handleSidebarClose}
          data-testid="headline-detail-sidebar-instance"
        />
      )}
    </div>
  );
}