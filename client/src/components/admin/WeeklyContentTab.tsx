import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Calendar, Clock, Quote, Users, CheckCircle, XCircle, Clock3, Settings, BarChart3 } from 'lucide-react';
import QuoteOfTheWeekForm from '../weekly/QuoteOfTheWeekForm';
import WeeklySalesForm from '../weekly/WeeklySalesForm';

interface WeeklyPeriod {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  status: string;
  isActive: boolean;
  createdAt: string;
}

interface ContentSlot {
  id: string;
  type: string;
  name: string;
  description: string;
  department: string;
  requiredRole: string;
  isActive: boolean;
  displayOrder: number;
}

interface WeeklySubmission {
  id: string;
  weekId: string;
  slotId: string;
  userId: string;
  title?: string;
  content: string;
  author?: string;
  status: 'draft' | 'submitted' | 'approved' | 'rejected' | 'published';
  submittedAt?: string;
  approvedAt?: string;
  rejectionReason?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    firstName: string;
    lastName: string;
    email: string;
  };
  slot?: ContentSlot;
}

const WeeklyContentTab = () => {
  const [activeView, setActiveView] = useState<'overview' | 'quote' | 'sales' | 'submissions' | 'settings'>('overview');

  // Get current week
  const { data: currentWeek, isLoading: weekLoading } = useQuery<WeeklyPeriod>({
    queryKey: ['/api/weekly/current'],
  });

  // Get content slots
  const { data: contentSlots = [], isLoading: slotsLoading } = useQuery<ContentSlot[]>({
    queryKey: ['/api/weekly/slots'],
  });

  // Get weekly submissions for current week
  const { data: submissions = [], isLoading: submissionsLoading } = useQuery<WeeklySubmission[]>({
    queryKey: [`/api/weekly/submissions?weekId=${currentWeek?.id}`],
    enabled: !!currentWeek?.id,
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return <CheckCircle className="w-4 h-4" />;
      case 'rejected': return <XCircle className="w-4 h-4" />;
      case 'submitted': return <Clock3 className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'default';
      case 'rejected': return 'destructive';
      case 'submitted': return 'secondary';
      default: return 'outline';
    }
  };

  if (weekLoading || slotsLoading) {
    return (
      <div className="space-y-6" data-testid="weekly-content-loading">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Weekly Content</h2>
            <p className="text-muted-foreground">
              Manage weekly publications and content submissions
            </p>
          </div>
        </div>
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading weekly content...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="weekly-content-tab">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Weekly Content</h2>
          <p className="text-muted-foreground">
            Manage weekly publications and content submissions
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={activeView === 'overview' ? 'default' : 'outline'}
            onClick={() => setActiveView('overview')}
            data-testid="button-view-overview"
          >
            Overview
          </Button>
          <Button
            variant={activeView === 'quote' ? 'default' : 'outline'}
            onClick={() => setActiveView('quote')}
            data-testid="button-tab-quote"
          >
            <Quote className="w-4 h-4 mr-2" />
            Quote
          </Button>
          <Button
            variant={activeView === 'sales' ? 'default' : 'outline'}
            onClick={() => setActiveView('sales')}
            data-testid="button-tab-sales"
          >
            <BarChart3 className="w-4 h-4 mr-2" />
            Sales
          </Button>
          <Button
            variant={activeView === 'submissions' ? 'default' : 'outline'}
            onClick={() => setActiveView('submissions')}
            data-testid="button-view-submissions"
          >
            Submissions
          </Button>
          <Button
            variant={activeView === 'settings' ? 'default' : 'outline'}
            onClick={() => setActiveView('settings')}
            data-testid="button-view-settings"
          >
            <Settings className="w-4 h-4 mr-2" />
            Settings
          </Button>
        </div>
      </div>

      {/* Current Week Info */}
      {currentWeek && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              {currentWeek.title}
            </CardTitle>
            <CardDescription>
              {new Date(currentWeek.startDate).toLocaleDateString()} - {new Date(currentWeek.endDate).toLocaleDateString()}
              <Badge variant="secondary" className="ml-2">
                {currentWeek.status}
              </Badge>
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Content based on active view */}
      {activeView === 'overview' && (
        <div className="space-y-6">
          {/* Content Slots Overview */}
          <Card>
            <CardHeader>
              <CardTitle>This Week's Content Slots</CardTitle>
              <CardDescription>
                Available content templates for {currentWeek?.title}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                {contentSlots.map((slot) => {
                  const slotSubmissions = submissions.filter((s: WeeklySubmission) => s.slotId === slot.id);
                  const approvedCount = slotSubmissions.filter((s: WeeklySubmission) => s.status === 'approved').length;
                  const pendingCount = slotSubmissions.filter((s: WeeklySubmission) => s.status === 'submitted').length;
                  
                  return (
                    <div key={slot.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-start gap-3">
                        <Quote className="w-5 h-5 text-muted-foreground mt-1" />
                        <div>
                          <h4 className="font-medium">{slot.name}</h4>
                          <p className="text-sm text-muted-foreground">{slot.description}</p>
                          <div className="flex items-center gap-4 mt-2">
                            <Badge variant="outline">{slot.department}</Badge>
                            <Badge variant="outline">{slot.requiredRole}+</Badge>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center gap-2 mb-1">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          <span className="text-sm">{approvedCount} approved</span>
                        </div>
                        {pendingCount > 0 && (
                          <div className="flex items-center gap-2">
                            <Clock3 className="w-4 h-4 text-yellow-600" />
                            <span className="text-sm">{pendingCount} pending</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Quote of the Week Form */}
          <Card>
            <CardHeader>
              <CardTitle>Contribute Content</CardTitle>
              <CardDescription>
                Submit content for this week's publication
              </CardDescription>
            </CardHeader>
            <CardContent>
              <QuoteOfTheWeekForm />
            </CardContent>
          </Card>
        </div>
      )}

      {activeView === 'submissions' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                All Submissions
              </CardTitle>
              <CardDescription>
                Review and manage content submissions for {currentWeek?.title}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {submissionsLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-brand-primary mx-auto mb-4"></div>
                  <p className="text-muted-foreground">Loading submissions...</p>
                </div>
              ) : (submissions as WeeklySubmission[]).length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No submissions yet for this week.
                </div>
              ) : (
                <div className="space-y-4">
                  {(submissions as WeeklySubmission[]).map((submission: WeeklySubmission) => (
                    <div key={submission.id} className="p-4 border rounded-lg">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h4 className="font-medium">{submission.title || submission.slot?.name}</h4>
                          <p className="text-sm text-muted-foreground">
                            by {submission.user?.firstName} {submission.user?.lastName}
                          </p>
                        </div>
                        <Badge variant={getStatusColor(submission.status)} className="flex items-center gap-1">
                          {getStatusIcon(submission.status)}
                          {submission.status}
                        </Badge>
                      </div>
                      
                      <div className="text-sm mb-3">
                        <p className="font-medium">Content:</p>
                        <p className="text-muted-foreground truncate">"{submission.content}"</p>
                        {submission.author && (
                          <p className="text-muted-foreground">— {submission.author}</p>
                        )}
                      </div>
                      
                      {submission.notes && (
                        <div className="text-sm mb-3">
                          <p className="font-medium">Admin Notes:</p>
                          <p className="text-muted-foreground">{submission.notes}</p>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Created: {new Date(submission.createdAt).toLocaleDateString()}</span>
                        {submission.submittedAt && (
                          <span>Submitted: {new Date(submission.submittedAt).toLocaleDateString()}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeView === 'quote' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Quote className="w-5 h-5" />
                Quote of the Week
              </CardTitle>
              <CardDescription>
                Submit your quote for this week's publication
              </CardDescription>
            </CardHeader>
            <CardContent>
              <QuoteOfTheWeekForm />
            </CardContent>
          </Card>
        </div>
      )}

      {activeView === 'sales' && (
        <div className="space-y-6">
          <WeeklySalesForm />
        </div>
      )}

      {activeView === 'settings' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Weekly Content Settings</CardTitle>
              <CardDescription>
                Configure content slots and weekly publication settings
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="text-center py-8 text-muted-foreground">
                  <Settings className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Content slot management and settings will be available here.</p>
                  <p className="text-sm">Future features: Add/edit content slots, configure automation, manage permissions.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default WeeklyContentTab;