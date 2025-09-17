import { useState, useEffect } from 'react';
import { Heart, MessageCircle, Share2, Calendar, User, X, Send, MoreVertical, Edit2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { motion } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import {
  useHeadlineComments,
  useCreateComment,
  useUpdateComment,
  useDeleteComment,
  useLikeHeadline,
  useUser
} from '@/hooks/useData';
import type { VisualHeadline } from './VisualHeadlineCard';
import type { HeadlineComment } from '@shared/schema';
import { cn } from '@/lib/utils';

const commentSchema = z.object({
  content: z.string().min(1, "Comment cannot be empty").max(1000, "Comment too long"),
});

type CommentForm = z.infer<typeof commentSchema>;

interface HeadlineDetailSidebarProps {
  headline: VisualHeadline | null;
  onClose?: () => void;
  className?: string;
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
  
  const initials = comment.userName
    .split(' ')
    .map(name => name[0])
    .join('')
    .toUpperCase();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex gap-3 group"
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
      data-testid={`comment-${comment.id}`}
    >
      <Avatar className="w-8 h-8 flex-shrink-0">
        <AvatarFallback className="text-xs bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20">
          {initials}
        </AvatarFallback>
      </Avatar>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-semibold text-foreground">
            {comment.userName}
          </span>
          <span className="text-xs text-muted-foreground">
            {format(new Date(comment.createdAt), 'MMM dd, yyyy • h:mm a')}
          </span>
          
          {(canEdit || canDelete) && showActions && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  data-testid={`button-comment-menu-${comment.id}`}
                >
                  <MoreVertical className="h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {canEdit && (
                  <DropdownMenuItem onClick={() => onEdit(comment)}>
                    <Edit2 className="w-3 h-3 mr-2" />
                    Edit
                  </DropdownMenuItem>
                )}
                {canDelete && (
                  <DropdownMenuItem 
                    onClick={() => onDelete(comment.id)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="w-3 h-3 mr-2" />
                    Delete
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        
        <p className="text-sm text-card-foreground leading-relaxed">
          {comment.content}
        </p>
      </div>
    </motion.div>
  );
}

export default function HeadlineDetailSidebar({ 
  headline, 
  onClose,
  className 
}: HeadlineDetailSidebarProps) {
  const [isCommentsExpanded, setIsCommentsExpanded] = useState(false);
  const [editingComment, setEditingComment] = useState<HeadlineComment | null>(null);
  const { toast } = useToast();
  const { data: user } = useUser();
  
  // Fetch comments - only enabled when we have a valid headline ID
  const { data: comments = [], isLoading: commentsLoading } = useHeadlineComments(
    headline?.id || '',
    { enabled: !!headline?.id }
  );
  
  // Mutations
  const { mutate: createComment, isPending: isCreatingComment } = useCreateComment();
  const { mutate: updateComment, isPending: isUpdatingComment } = useUpdateComment();
  const { mutate: deleteComment } = useDeleteComment();
  const { mutate: likeHeadline, isPending: isLikingHeadline } = useLikeHeadline();
  
  // Form for new comments
  const form = useForm<CommentForm>({
    resolver: zodResolver(commentSchema),
    defaultValues: { content: '' }
  });
  
  // Form for editing comments
  const editForm = useForm<CommentForm>({
    resolver: zodResolver(commentSchema),
    defaultValues: { content: '' }
  });

  // Reset forms when headline changes
  useEffect(() => {
    form.reset({ content: '' });
    editForm.reset({ content: '' });
    setEditingComment(null);
    setIsCommentsExpanded(false);
  }, [headline?.id, form, editForm]);

  // Set edit form content when editing comment
  useEffect(() => {
    if (editingComment) {
      editForm.reset({ content: editingComment.content });
    }
  }, [editingComment, editForm]);

  if (!headline) {
    return (
      <div className={cn("w-[400px] bg-background border-l flex flex-col", className)}>
        <div className="flex items-center justify-center h-full">
          <p className="text-muted-foreground">No headline selected</p>
        </div>
      </div>
    );
  }

  const handleLike = () => {
    if (isLikingHeadline || !headline) return;
    
    // Optimistic update for better UX
    const isCurrentlyLiked = headline.isLiked;
    const currentLikes = headline.likes;
    
    likeHeadline(headline.id, {
      onSuccess: () => {
        toast({
          title: isCurrentlyLiked ? "Unliked" : "Liked",
          description: `${isCurrentlyLiked ? "Removed like from" : "Liked"} "${headline.title}"`,
        });
      },
      onError: (error) => {
        toast({
          title: "Error",
          description: error.message || "Failed to like headline",
          variant: "destructive",
        });
      }
    });
  };

  const handleAddComment = (data: CommentForm) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to add comments",
        variant: "destructive",
      });
      return;
    }

    createComment({
      headlineId: headline.id,
      content: data.content
    }, {
      onSuccess: () => {
        form.reset({ content: '' });
        toast({
          title: "Comment added",
          description: "Your comment has been added successfully",
        });
      },
      onError: (error) => {
        toast({
          title: "Error",
          description: error.message || "Failed to add comment",
          variant: "destructive",
        });
      }
    });
  };

  const handleUpdateComment = (data: CommentForm) => {
    if (!editingComment) return;

    updateComment({
      commentId: editingComment.id,
      updates: { content: data.content }
    }, {
      onSuccess: () => {
        setEditingComment(null);
        editForm.reset({ content: '' });
        toast({
          title: "Comment updated",
          description: "Your comment has been updated successfully",
        });
      },
      onError: (error) => {
        toast({
          title: "Error",
          description: error.message || "Failed to update comment",
          variant: "destructive",
        });
      }
    });
  };

  const handleDeleteComment = (commentId: string) => {
    deleteComment(commentId, {
      onSuccess: () => {
        toast({
          title: "Comment deleted",
          description: "Comment has been deleted successfully",
        });
      },
      onError: (error) => {
        toast({
          title: "Error",
          description: error.message || "Failed to delete comment",
          variant: "destructive",
        });
      }
    });
  };

  const departmentColors = {
    photography: 'text-dept-photography',
    videography: 'text-dept-videography',
    'wow-factors': 'text-brand-primary',
    sales: 'text-dept-sales',
    marketing: 'text-dept-marketing',
    operations: 'text-dept-operations',
    hr: 'text-dept-hr',
    company: 'text-dept-company'
  };

  const departmentColor = departmentColors[headline.department as keyof typeof departmentColors] || 'text-foreground';

  return (
    <div className={cn("w-[400px] bg-background border-l flex flex-col", className)} data-testid="headline-detail-sidebar">
      {/* Header */}
      <div className="p-6 border-b">
        <div className="flex items-start justify-between mb-4">
          <Badge variant="outline" className={cn("text-xs", departmentColor)}>
            {headline.department.toUpperCase()}
          </Badge>
          {onClose && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={onClose}
              data-testid="button-close-sidebar"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
        
        <h2 className="text-xl font-bold text-foreground mb-2 line-clamp-3">
          {headline.title}
        </h2>
        
        {headline.subtitle && (
          <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
            {headline.subtitle}
          </p>
        )}
        
        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
          <div className="flex items-center gap-1">
            <Calendar className="w-4 h-4" />
            {format(headline.createdAt, 'MMM dd, yyyy')}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLike}
            disabled={isLikingHeadline}
            className={cn(
              "flex items-center gap-2 hover-elevate",
              headline.isLiked && "text-red-500"
            )}
            data-testid="button-like"
          >
            <Heart className={cn("w-4 h-4", headline.isLiked && "fill-current")} />
            <span>{headline.likes}</span>
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsCommentsExpanded(!isCommentsExpanded)}
            className="flex items-center gap-2 hover-elevate"
            data-testid="button-toggle-comments"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{headline.commentCount}</span>
          </Button>
        </div>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        <div className="p-6">
          <div 
            className="text-sm text-card-foreground leading-relaxed mb-6"
            dangerouslySetInnerHTML={{ __html: headline.content }}
          />
          
          {/* Media preview if available */}
          {headline.media && headline.media.length > 0 && (
            <div className="mb-6">
              <div className="grid gap-2">
                {headline.media.slice(0, 3).map((media, index) => (
                  <div key={media.id} className="aspect-video rounded-lg overflow-hidden bg-muted">
                    {media.type === 'image' ? (
                      <img
                        src={media.url}
                        alt={media.alt}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-black/10">
                        <div className="text-muted-foreground text-xs">Video</div>
                      </div>
                    )}
                  </div>
                ))}
                {headline.media.length > 3 && (
                  <div className="text-xs text-muted-foreground text-center">
                    +{headline.media.length - 3} more
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Comments Section */}
      {isCommentsExpanded && (
        <>
          <Separator />
          <div className="p-6 max-h-96 flex flex-col">
            <h3 className="font-semibold text-foreground mb-4">
              Comments ({comments.length})
            </h3>
            
            {/* Comments List */}
            <ScrollArea className="flex-1 mb-4">
              <div className="space-y-4">
                {commentsLoading ? (
                  <div className="text-center text-muted-foreground">Loading comments...</div>
                ) : comments.length === 0 ? (
                  <div className="text-center text-muted-foreground">No comments yet</div>
                ) : (
                  comments.map((comment: HeadlineComment) => (
                    <CommentItem
                      key={comment.id}
                      comment={comment}
                      canEdit={user?.id === comment.userId}
                      canDelete={user?.id === comment.userId || user?.isAdmin === true}
                      onEdit={setEditingComment}
                      onDelete={handleDeleteComment}
                    />
                  ))
                )}
              </div>
            </ScrollArea>

            {/* Comment Form */}
            {user ? (
              <form 
                onSubmit={editingComment ? editForm.handleSubmit(handleUpdateComment) : form.handleSubmit(handleAddComment)}
                className="space-y-3"
              >
                <Textarea
                  placeholder={editingComment ? "Edit your comment..." : "Add a comment..."}
                  {...(editingComment ? editForm.register('content') : form.register('content'))}
                  className="resize-none"
                  rows={3}
                  data-testid="textarea-comment"
                />
                
                <div className="flex items-center gap-2">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isCreatingComment || isUpdatingComment}
                    data-testid="button-submit-comment"
                  >
                    <Send className="w-3 h-3 mr-1" />
                    {editingComment ? 'Update' : 'Post'}
                  </Button>
                  
                  {editingComment && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingComment(null);
                        editForm.reset({ content: '' });
                      }}
                      data-testid="button-cancel-edit"
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </form>
            ) : (
              <div className="text-center text-muted-foreground">
                Please log in to add comments
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}