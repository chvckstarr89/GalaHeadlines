import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { 
  Send, 
  Edit2, 
  Trash2, 
  MoreVertical, 
  Loader2, 
  X,
  MessageCircle 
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
  useDeleteComment,
  useUser
} from '@/hooks/useData';
import type { HeadlineComment } from '@shared/schema';

const commentSchema = z.object({
  content: z.string().min(1, "Comment cannot be empty").max(1000, "Comment too long"),
});

type CommentForm = z.infer<typeof commentSchema>;

interface InlineCommentSectionProps {
  headlineId: string;
  isExpanded: boolean;
  onToggle: () => void;
  commentCount: number;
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
      return format(date, 'MMM d, h:mm a');
    } catch {
      return 'Unknown date';
    }
  };

  return (
    <div className="flex gap-3 p-3 rounded-lg hover-elevate" data-testid={`comment-${comment.id}`}>
      <Avatar className="w-7 h-7 flex-shrink-0">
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
  );
}

export default function InlineCommentSection({
  headlineId,
  isExpanded,
  onToggle,
  commentCount
}: InlineCommentSectionProps) {
  const { toast } = useToast();
  const [editingComment, setEditingComment] = useState<HeadlineComment | null>(null);

  // Get user data
  const { data: user } = useUser();

  // React Query hooks
  const {
    data: comments = [],
    isLoading,
    error,
    refetch
  } = useHeadlineComments(headlineId, { limit: 50 });

  const createCommentMutation = useCreateComment();
  const updateCommentMutation = useUpdateComment();
  const deleteCommentMutation = useDeleteComment();

  // Forms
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

  // Reset edit form when editing comment changes
  useEffect(() => {
    if (editingComment) {
      editForm.reset({
        content: editingComment.content
      });
    }
  }, [editingComment, editForm]);

  const onSubmit = async (data: CommentForm) => {
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to comment",
        variant: "destructive",
      });
      return;
    }

    try {
      await createCommentMutation.mutateAsync({
        headlineId,
        content: data.content,
      });

      form.reset();
      toast({
        title: "Comment posted",
        description: "Your comment has been added successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to post comment. Please try again.",
        variant: "destructive",
      });
    }
  };

  const onEditSubmit = async (data: CommentForm) => {
    if (!editingComment) return;

    try {
      await updateCommentMutation.mutateAsync({
        commentId: editingComment.id,
        content: data.content,
      });

      setEditingComment(null);
      editForm.reset();
      toast({
        title: "Comment updated",
        description: "Your comment has been updated successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update comment. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (comment: HeadlineComment) => {
    setEditingComment(comment);
  };

  const handleDelete = async (commentId: string) => {
    try {
      await deleteCommentMutation.mutateAsync({ commentId });
      toast({
        title: "Comment deleted",
        description: "The comment has been deleted successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete comment. Please try again.",
        variant: "destructive",
      });
    }
  };

  const cancelEdit = () => {
    setEditingComment(null);
    editForm.reset();
  };

  return (
    <div className="border-t border-border">
      {/* Comments Header/Toggle */}
      <div className="p-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggle}
          className="w-full justify-start text-muted-foreground hover:text-foreground"
          data-testid="button-toggle-comments"
        >
          <MessageCircle className="w-4 h-4 mr-2" />
          {isExpanded ? 'Hide Comments' : `Show Comments (${commentCount})`}
        </Button>
      </div>

      {/* Expandable Comments Section */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="p-4 pt-0 space-y-4">
              {/* Comments List */}
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {isLoading && (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    <span className="text-sm text-muted-foreground">Loading comments...</span>
                  </div>
                )}

                {error && (
                  <div className="text-center py-4">
                    <p className="text-sm text-destructive">Failed to load comments</p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => refetch()}
                      className="mt-2"
                    >
                      Try again
                    </Button>
                  </div>
                )}

                {!isLoading && !error && comments.length === 0 && (
                  <div className="text-center py-6 text-muted-foreground">
                    <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No comments yet</p>
                    <p className="text-xs">Be the first to comment!</p>
                  </div>
                )}

                {!isLoading && !error && comments.length > 0 && (
                  <div className="space-y-2">
                    {comments.map((comment) => {
                      const canEdit = user?.id === comment.userId;
                      const canDelete = user?.isAdmin || user?.id === comment.userId;

                      if (editingComment?.id === comment.id) {
                        return (
                          <div key={comment.id} className="p-3 bg-muted/50 rounded-lg">
                            <Form {...editForm}>
                              <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-3">
                                <FormField
                                  control={editForm.control}
                                  name="content"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormControl>
                                        <Textarea
                                          placeholder="Edit your comment..."
                                          className="min-h-20 resize-none text-sm"
                                          {...field}
                                          data-testid="textarea-edit-comment"
                                        />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <div className="flex justify-end gap-2">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={cancelEdit}
                                    data-testid="button-cancel-edit"
                                  >
                                    <X className="w-3 h-3 mr-1" />
                                    Cancel
                                  </Button>
                                  <Button
                                    type="submit"
                                    size="sm"
                                    disabled={updateCommentMutation.isPending}
                                    data-testid="button-save-edit"
                                  >
                                    {updateCommentMutation.isPending ? (
                                      <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                    ) : (
                                      <Send className="w-3 h-3 mr-1" />
                                    )}
                                    Save
                                  </Button>
                                </div>
                              </form>
                            </Form>
                          </div>
                        );
                      }

                      return (
                        <CommentItem
                          key={comment.id}
                          comment={comment}
                          canEdit={canEdit}
                          canDelete={canDelete}
                          onEdit={handleEdit}
                          onDelete={handleDelete}
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              {/* New Comment Form */}
              {user && (
                <div className="border-t border-border pt-4">
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
                      <div className="flex gap-3">
                        <Avatar className="w-7 h-7 flex-shrink-0">
                          <AvatarFallback className="text-xs bg-secondary">
                            {user.firstName && user.lastName 
                              ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase()
                              : user.email?.[0]?.toUpperCase() || 'U'
                            }
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <FormField
                            control={form.control}
                            name="content"
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <Textarea
                                    placeholder="Write a comment..."
                                    className="min-h-20 resize-none text-sm"
                                    {...field}
                                    data-testid="textarea-new-comment"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <Button
                          type="submit"
                          size="sm"
                          disabled={createCommentMutation.isPending || !form.watch('content').trim()}
                          data-testid="button-submit-comment"
                        >
                          {createCommentMutation.isPending ? (
                            <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                          ) : (
                            <Send className="w-3 h-3 mr-1" />
                          )}
                          Comment
                        </Button>
                      </div>
                    </form>
                  </Form>
                </div>
              )}

              {!user && (
                <div className="border-t border-border pt-4 text-center">
                  <p className="text-sm text-muted-foreground mb-2">
                    Sign in to join the conversation
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.location.href = '/api/login'}
                    data-testid="button-sign-in"
                  >
                    Sign In
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}