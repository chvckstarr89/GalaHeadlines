import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Quote, Send, Eye, Save } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

// Quote submission schema
const quoteSubmissionSchema = z.object({
  content: z.string().min(10, 'Quote must be at least 10 characters').max(500, 'Quote must be less than 500 characters'),
  author: z.string().min(1, 'Author name is required').max(100, 'Author name must be less than 100 characters'),
  title: z.string().optional(),
});

type QuoteSubmissionFormData = z.infer<typeof quoteSubmissionSchema>;

interface WeeklyPeriod {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  status: string;
  isActive: boolean;
}

interface ContentSlot {
  id: string;
  type: string;
  name: string;
  description: string;
  department: string;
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
}

export default function QuoteOfTheWeekForm() {
  const [previewMode, setPreviewMode] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<QuoteSubmissionFormData>({
    resolver: zodResolver(quoteSubmissionSchema),
    defaultValues: {
      content: '',
      author: '',
      title: 'Quote of the Week',
    },
  });

  // Get current week
  const { data: currentWeek, isLoading: weekLoading } = useQuery<WeeklyPeriod>({
    queryKey: ['/api/weekly/current'],
  });

  // Get quote content slots
  const { data: contentSlots, isLoading: slotsLoading } = useQuery<ContentSlot[]>({
    queryKey: ['/api/weekly/slots', 'quote'],
    queryParams: { type: 'quote' },
  });

  // Get existing submissions for current week
  const { data: existingSubmissions, isLoading: submissionsLoading } = useQuery<WeeklySubmission[]>({
    queryKey: ['/api/weekly/submissions', currentWeek?.id],
    queryParams: currentWeek ? { weekId: currentWeek.id, slotId: contentSlots?.[0]?.id } : undefined,
    enabled: !!(currentWeek?.id && contentSlots?.[0]?.id),
  });

  const quoteSlot = contentSlots?.[0];
  const existingSubmission = existingSubmissions?.[0];

  // Load existing submission into form
  useEffect(() => {
    if (existingSubmission) {
      form.setValue('content', existingSubmission.content);
      form.setValue('author', existingSubmission.author || '');
      form.setValue('title', existingSubmission.title || 'Quote of the Week');
    }
  }, [existingSubmission, form]);

  // Create/update submission mutation
  const saveSubmissionMutation = useMutation({
    mutationFn: async (data: QuoteSubmissionFormData) => {
      if (!currentWeek || !quoteSlot) {
        throw new Error('Week or content slot not available');
      }

      const submissionData = {
        weekId: currentWeek.id,
        slotId: quoteSlot.id,
        title: data.title || 'Quote of the Week',
        content: data.content,
        author: data.author,
      };

      if (existingSubmission) {
        return apiRequest(`/api/weekly/submissions/${existingSubmission.id}`, {
          method: 'PATCH',
          body: submissionData,
        });
      } else {
        return apiRequest('/api/weekly/submissions', {
          method: 'POST',
          body: submissionData,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/weekly/submissions'] });
      toast({
        title: 'Quote Saved',
        description: 'Your quote has been saved as a draft.',
      });
    },
    onError: (error) => {
      console.error('Error saving quote:', error);
      toast({
        title: 'Error',
        description: 'Failed to save quote. Please try again.',
        variant: 'destructive',
      });
    },
  });

  // Submit for approval mutation
  const submitForApprovalMutation = useMutation({
    mutationFn: async () => {
      if (!existingSubmission?.id) {
        throw new Error('No draft submission to submit');
      }
      return apiRequest(`/api/weekly/submissions/${existingSubmission.id}/submit`, {
        method: 'POST',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/weekly/submissions'] });
      toast({
        title: 'Quote Submitted',
        description: 'Your quote has been submitted for approval.',
      });
    },
    onError: (error) => {
      console.error('Error submitting quote:', error);
      toast({
        title: 'Error',
        description: 'Failed to submit quote. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (data: QuoteSubmissionFormData) => {
    saveSubmissionMutation.mutate(data);
  };

  const handleSubmitForApproval = async () => {
    // First save the current data, then submit for approval
    const formData = form.getValues();
    if (form.formState.isDirty) {
      await saveSubmissionMutation.mutateAsync(formData);
    }
    
    // Give a short delay to ensure the save completed
    setTimeout(() => {
      submitForApprovalMutation.mutate();
    }, 500);
  };

  if (weekLoading || slotsLoading) {
    return (
      <Card data-testid="quote-form-loading">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Quote className="w-5 h-5" />
            Quote of the Week
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            Loading...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!currentWeek || !quoteSlot) {
    return (
      <Card data-testid="quote-form-unavailable">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Quote className="w-5 h-5" />
            Quote of the Week
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            Quote of the Week is not available at this time.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-2xl mx-auto" data-testid="quote-form">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Quote className="w-5 h-5" />
          Quote of the Week
        </CardTitle>
        <CardDescription>
          {currentWeek.title} • {quoteSlot.description}
        </CardDescription>
        
        {existingSubmission && (
          <div className="flex items-center gap-2">
            <Badge variant={
              existingSubmission.status === 'approved' ? 'default' :
              existingSubmission.status === 'submitted' ? 'secondary' :
              existingSubmission.status === 'rejected' ? 'destructive' :
              'outline'
            } data-testid={`status-${existingSubmission.status}`}>
              {existingSubmission.status.charAt(0).toUpperCase() + existingSubmission.status.slice(1)}
            </Badge>
            {existingSubmission.status === 'rejected' && existingSubmission.rejectionReason && (
              <span className="text-sm text-destructive">
                Rejected: {existingSubmission.rejectionReason}
              </span>
            )}
          </div>
        )}
      </CardHeader>
      
      <CardContent>
        {previewMode ? (
          <div className="space-y-6" data-testid="quote-preview">
            <div className="border rounded-lg p-6 bg-muted/20">
              <blockquote className="text-lg font-medium italic text-center">
                "{form.getValues('content')}"
              </blockquote>
              <cite className="block text-center mt-4 text-muted-foreground">
                — {form.getValues('author')}
              </cite>
            </div>
            <Button 
              onClick={() => setPreviewMode(false)}
              variant="outline"
              className="w-full"
              data-testid="button-exit-preview"
            >
              Edit Quote
            </Button>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quote Text</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter an inspiring quote..."
                        className="min-h-[120px]"
                        data-testid="input-quote-content"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      The quote content (10-500 characters)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="author"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quote Author</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter the author's name..."
                        data-testid="input-quote-author"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Who said or wrote this quote?
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-2 pt-4">
                <Button
                  type="submit"
                  variant="outline"
                  disabled={saveSubmissionMutation.isPending}
                  data-testid="button-save-draft"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Draft
                </Button>
                
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPreviewMode(true)}
                  disabled={!form.getValues('content') || !form.getValues('author')}
                  data-testid="button-preview"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  Preview
                </Button>
                
                <Button
                  type="button"
                  onClick={handleSubmitForApproval}
                  disabled={
                    !existingSubmission || 
                    existingSubmission.status !== 'draft' ||
                    submitForApprovalMutation.isPending ||
                    !form.getValues('content') ||
                    !form.getValues('author')
                  }
                  data-testid="button-submit-approval"
                >
                  <Send className="w-4 h-4 mr-2" />
                  Submit for Approval
                </Button>
              </div>
              
              {existingSubmission?.notes && (
                <div className="mt-4 p-4 bg-muted rounded-lg">
                  <h4 className="font-medium mb-2">Admin Notes:</h4>
                  <p className="text-sm text-muted-foreground">{existingSubmission.notes}</p>
                </div>
              )}
            </form>
          </Form>
        )}
      </CardContent>
    </Card>
  );
}