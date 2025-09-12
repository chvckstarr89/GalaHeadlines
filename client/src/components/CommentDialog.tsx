import { useState, useEffect } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription,
  DialogFooter 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { 
  MessageSquare, 
  Send, 
  Edit2, 
  Trash2, 
  MoreVertical, 
  Loader2, 
  AlertCircle,
  CheckCircle,
  X 
} from 'lucide-react';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import {
  useHeadlineComments,
  useCreateComment,
  useUpdateComment,
  useDeleteComment
} from '@/hooks/useData';
import type { HeadlineComment } from '@shared/schema';

const commentSchema = z.object({
  content: z.string().min(1, "Comment cannot be empty").max(1000, "Comment too long"),
});

type CommentForm = z.infer<typeof commentSchema>;

interface CommentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  headlineId: string;
  headlineTitle: string;
  user?: {
    id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    isAdmin?: boolean;
  } | null;
}

interface CommentItemProps {
  comment: HeadlineComment;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: (comment: HeadlineComment) => void;
  onDelete: (commentId: string) => void;
}

function CommentItem({ comment, canEdit, canDelete, onEdit, onDelete }: CommentItemProps) {
  const [showActions, setShowActions] = useState(false);

  // Get initials for avatar
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatDate = (dateInput: string | Date) => {
    try {
      const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
      return format(date, 'MMM d, yyyy h:mm a');
    } catch {
      return 'Unknown date';
    }
  };

  return (
    <Card className="hover-elevate" data-testid={`comment-${comment.id}`}>
      <CardContent className="p-4">
        <div className="flex gap-3">
          <Avatar className="w-8 h-8 flex-shrink-0">
            <AvatarFallback className="text-xs bg-secondary">
              {getInitials(comment.userName)}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span 
                  className="font-medium text-sm truncate"
                  data-testid={`text-commenter-${comment.id}`}
                >
                  {comment.userName}
                </span>
                <time 
                  className="text-xs text-muted-foreground flex-shrink-0"
                  data-testid={`text-date-${comment.id}`}
                >
                  {formatDate(comment.createdAt)}
                </time>
              </div>
              
              {(canEdit || canDelete) && (
                <DropdownMenu 
                  open={showActions} 
                  onOpenChange={setShowActions}
                >
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 flex-shrink-0"
                      data-testid={`button-actions-${comment.id}`}
                    >
                      <MoreVertical className="w-3 h-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {canEdit && (
                      <DropdownMenuItem 
                        onClick={() => onEdit(comment)}
                        data-testid={`button-edit-${comment.id}`}
                      >
                        <Edit2 className="w-3 h-3 mr-2" />
                        Edit
                      </DropdownMenuItem>
                    )}
                    {canDelete && (
                      <DropdownMenuItem 
                        onClick={() => onDelete(comment.id)}
                        className="text-destructive focus:text-destructive"
                        data-testid={`button-delete-${comment.id}`}
                      >
                        <Trash2 className="w-3 h-3 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
            
            <p 
              className="text-sm text-foreground mt-1 whitespace-pre-wrap"
              data-testid={`text-content-${comment.id}`}
            >
              {comment.content}
            </p>
            
            {comment.updatedAt !== comment.createdAt && (
              <p className="text-xs text-muted-foreground mt-1">
                (edited)
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function CommentDialog({
  open,
  onOpenChange,
  headlineId,
  headlineTitle,
  user
}: CommentDialogProps) {
  const { toast } = useToast();
  const [editingComment, setEditingComment] = useState<HeadlineComment | null>(null);

  // React Query hooks
  const {
    data: comments = [],
    isLoading,
    error,
    refetch
  } = useHeadlineComments(headlineId, { limit: 50 });

  const createMutation = useCreateComment();
  const updateMutation = useUpdateComment();
  const deleteMutation = useDeleteComment();

  // Form setup
  const form = useForm<CommentForm>({
    resolver: zodResolver(commentSchema),
    defaultValues: {
      content: '',
    },
  });

  const editForm = useForm<CommentForm>({
    resolver: zodResolver(commentSchema),
    defaultValues: {
      content: '',
    },
  });

  // Handle form submission for new comment
  const handleSubmit = async (data: CommentForm) => {
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to post a comment",
        variant: "destructive"
      });
      return;
    }

    try {
      await createMutation.mutateAsync({
        headlineId,
        content: data.content
      });

      form.reset();
      toast({
        title: "Comment posted",
        description: "Your comment has been added successfully",
        variant: "default"
      });
    } catch (error) {
      toast({
        title: "Failed to post comment",
        description: error instanceof Error ? error.message : "Something went wrong",
        variant: "destructive"
      });
    }
  };

  // Handle edit comment
  const handleEdit = (comment: HeadlineComment) => {
    setEditingComment(comment);
    editForm.reset({ content: comment.content });
  };

  // Handle update comment
  const handleUpdate = async (data: CommentForm) => {
    if (!editingComment) return;

    try {
      await updateMutation.mutateAsync({
        commentId: editingComment.id,
        updates: { content: data.content }
      });

      setEditingComment(null);
      editForm.reset();
      toast({
        title: "Comment updated",
        description: "Your comment has been updated successfully",
        variant: "default"
      });
    } catch (error) {
      toast({
        title: "Failed to update comment",
        description: error instanceof Error ? error.message : "Something went wrong",
        variant: "destructive"
      });
    }
  };

  // Handle delete comment
  const handleDelete = async (commentId: string) => {
    try {
      await deleteMutation.mutateAsync(commentId);
      toast({
        title: "Comment deleted",
        description: "The comment has been removed",
        variant: "default"
      });
    } catch (error) {
      toast({
        title: "Failed to delete comment",
        description: error instanceof Error ? error.message : "Something went wrong",
        variant: "destructive"
      });
    }
  };

  // Reset forms when dialog closes
  useEffect(() => {
    if (!open) {
      form.reset();
      editForm.reset();
      setEditingComment(null);
    }
  }, [open, form, editForm]);

  const isSubmitting = createMutation.isPending;
  const isUpdating = updateMutation.isPending;
  const isDeleting = deleteMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className="max-w-2xl max-h-[80vh] flex flex-col"
        data-testid="dialog-comments"
      >
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5" />
            Comments
          </DialogTitle>
          <DialogDescription className="text-left">
            Discussion for "{headlineTitle}"
          </DialogDescription>
        </DialogHeader>

        {/* Comments List */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {isLoading ? (
            <div 
              className="flex items-center justify-center py-8"
              data-testid="loading-comments"
            >
              <Loader2 className="w-6 h-6 animate-spin mr-2" />
              Loading comments...
            </div>
          ) : error ? (
            <div 
              className="flex flex-col items-center justify-center py-8 text-center"
              data-testid="error-comments"
            >
              <AlertCircle className="w-6 h-6 text-destructive mb-2" />
              <p className="text-sm text-muted-foreground mb-4">
                Failed to load comments
              </p>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => refetch()}
                data-testid="button-retry-comments"
              >
                Try again
              </Button>
            </div>
          ) : comments.length === 0 ? (
            <div 
              className="flex flex-col items-center justify-center py-8 text-center"
              data-testid="empty-comments"
            >
              <MessageSquare className="w-8 h-8 text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">
                No comments yet. Be the first to share your thoughts!
              </p>
            </div>
          ) : (
            <div 
              className="flex-1 overflow-y-auto space-y-3 pr-2"
              data-testid="list-comments"
            >
              {comments.map((comment: any) => (
                <CommentItem
                  key={comment.id}
                  comment={comment}
                  canEdit={user?.id === comment.userId || user?.isAdmin === true}
                  canDelete={user?.id === comment.userId || user?.isAdmin === true}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </div>

        {/* Edit Comment Form */}
        {editingComment && (
          <div 
            className="border-t pt-4 mt-4"
            data-testid="form-edit-comment"
          >
            <Form {...editForm}>
              <form onSubmit={editForm.handleSubmit(handleUpdate)} className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <Edit2 className="w-4 h-4" />
                  <span className="text-sm font-medium">Editing comment</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingComment(null)}
                    disabled={isUpdating}
                    data-testid="button-cancel-edit"
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
                
                <FormField
                  control={editForm.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Edit your comment..."
                          rows={3}
                          disabled={isUpdating}
                          data-testid="textarea-edit-comment"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="flex gap-2">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isUpdating || !editForm.formState.isDirty}
                    data-testid="button-update-comment"
                  >
                    {isUpdating ? (
                      <Loader2 className="w-3 h-3 animate-spin mr-2" />
                    ) : (
                      <CheckCircle className="w-3 h-3 mr-2" />
                    )}
                    Update
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingComment(null)}
                    disabled={isUpdating}
                    data-testid="button-cancel-edit-alt"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        )}

        {/* New Comment Form */}
        {user && !editingComment && (
          <div 
            className="border-t pt-4 mt-4 flex-shrink-0"
            data-testid="form-new-comment"
          >
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Add a comment</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Share your thoughts..."
                          rows={3}
                          disabled={isSubmitting}
                          data-testid="textarea-new-comment"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">
                    {form.watch('content')?.length || 0} / 1000 characters
                  </span>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isSubmitting || !form.formState.isDirty}
                    data-testid="button-post-comment"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-3 h-3 animate-spin mr-2" />
                    ) : (
                      <Send className="w-3 h-3 mr-2" />
                    )}
                    Post Comment
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        )}

        {/* Sign in prompt */}
        {!user && !editingComment && (
          <div 
            className="border-t pt-4 mt-4 flex-shrink-0 text-center"
            data-testid="prompt-signin"
          >
            <p className="text-sm text-muted-foreground">
              <a 
                href="/api/auth/login" 
                className="text-primary hover:underline"
                data-testid="link-signin"
              >
                Sign in
              </a> to join the discussion
            </p>
          </div>
        )}

        {/* Loading overlay for delete */}
        {isDeleting && (
          <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
            <div className="flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm">Deleting comment...</span>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}