
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle } from
"@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger } from
"@/components/ui/popover";
import { ExternalLink, Star, TrendingUp, Users, Settings, Building2, DollarSign, Briefcase, UserCheck, Heart, MessageSquare, Calendar, FileText, Sparkles, Loader2 } from "lucide-react";
import { Headline } from "@/api/entities";
import { Comment } from "@/api/entities";
import ImageCarousel from "./ImageCarousel";
import SalesPerformance from "./SalesPerformance";
import { WeekPeriod } from "@/api/entities";
import { User } from "@/api/entities";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";

const departmentColors = {
  sales: {
    bg: "bg-[var(--brand-blush)]",
    text: "text-[var(--brand-blush)]",
    light: "bg-[var(--brand-light-blush)]"
  },
  marketing: {
    bg: "bg-[var(--brand-teal)]",
    text: "text-[var(--brand-teal)]",
    light: "bg-[var(--brand-teal)]/10"
  },
  operations: {
    bg: "bg-[var(--brand-charcoal)]",
    text: "text-[var(--brand-charcoal)]",
    light: "bg-[var(--brand-charcoal)]/10"
  },
  venues: {
    bg: "bg-[var(--brand-coral)]",
    text: "text-[var(--brand-coral)]",
    light: "bg-[var(--brand-coral)]/10"
  },
  finance: {
    bg: "bg-[var(--brand-purple)]",
    text: "text-[var(--brand-purple)]",
    light: "bg-[var(--brand-purple)]/10"
  },
  company: {
    bg: "bg-[var(--brand-charcoal)]",
    text: "text-[var(--brand-charcoal)]",
    light: "bg-[var(--brand-charcoal)]/10"
  },
  hr: {
    bg: "bg-[var(--brand-teal)]",
    text: "text-[var(--brand-teal)]",
    light: "bg-[var(--brand-teal)]/10"
  },
  "finance-hr": {
    bg: "bg-[var(--brand-purple)]",
    text: "text-[var(--brand-purple)]",
    light: "bg-[var(--brand-purple)]/10"
  }
};

const departmentTabs = [
{ id: "sales", label: "SALES", icon: TrendingUp },
{ id: "marketing", label: "MARKETING", icon: Users },
{ id: "operations", label: "OPERATIONS", icon: Settings },
{ id: "company", label: "COMPANY", icon: Briefcase },
{ id: "finance-hr", label: "FINANCE & HR", icon: DollarSign }];


const CommentSection = ({ headlineId, comments, currentUser, onPostComment }) => {
  const [newComment, setNewComment] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (newComment.trim()) {
      onPostComment(headlineId, newComment);
      setNewComment("");
    }
  };

  return (
    <div className="p-4 sm:p-6 border-t border-gray-200/60 mt-4">
      <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
        {comments.length > 0 ? comments.map((comment) =>
        <div key={comment.id} className="flex items-start gap-2">
            <div className="flex-shrink-0 w-6 h-6 rounded-full bg-[var(--brand-soft)] flex items-center justify-center">
              <span className="text-xs font-futura text-[var(--brand-charcoal)]">
                {(comment.user_name || '?').charAt(0)}
              </span>
            </div>
            <div className="flex-1">
              <p className="font-futura text-xs text-[var(--brand-charcoal)] font-medium">
                {comment.user_name}
              </p>
              <p className="font-futura-book text-sm text-[var(--brand-gray)]">
                {comment.content}
              </p>
            </div>
          </div>
        ) :
        <p className="font-futura-book text-xs text-center text-[var(--brand-gray)] py-4">No comments yet. Be the first!</p>
        }
      </div>
      {currentUser &&
      <form onSubmit={handleSubmit} className="flex items-center gap-2 mt-4">
          <Input
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Add a comment..."
          className="text-sm" />

          <Button type="submit" size="sm" disabled={!newComment.trim()}>Post</Button>
        </form>
      }
    </div>);

};


export default function HeadlineCards() {
  const [headlines, setHeadlines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all"); // 'all' signifies showing all departments
  const [salesView, setSalesView] = useState("overview"); // 'overview', 'services', 'venues'
  const [activeWeekId, setActiveWeekId] = useState(null); // This will now be the week_id string (e.g., '2025-W01')
  const [quote, setQuote] = useState({ text: "", author: "" });
  const [openModal, setOpenModal] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [comments, setComments] = useState([]);
  const [openComments, setOpenComments] = useState({});
  const [salesSubnavOpen, setSalesSubnavOpen] = useState(false);


  const loadQuoteAndWeek = useCallback(async () => {
    try {
      // First, try to find a week explicitly marked as 'current'
      let targetWeek = await WeekPeriod.filter({ current: true }, '-start_date', 1);

      // If no week is marked as current, fall back to the most recent week period
      if (!targetWeek || targetWeek.length === 0) {
        targetWeek = await WeekPeriod.list('-start_date', 1);
      }

      if (targetWeek.length > 0) {
        const week = targetWeek[0];
        // Set the human-readable week_id ('2025-W01') for filtering
        setActiveWeekId(week.week_id);

        // Set the quote if it exists
        if (week.quote && week.quote_author) {
          setQuote({ text: week.quote, author: week.quote_author });
        }
      }
    } catch (error) {
      console.error("Error fetching active week:", error);
    }
  }, []);

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const [user, headlinesData, commentsData] = await Promise.all([
      User.me().catch(() => null),
      Headline.list('-created_date', 50),
      Comment.list('-created_date', 100)]
      );
      setCurrentUser(user);
      setHeadlines(headlinesData);
      setComments(commentsData);
      await loadQuoteAndWeek();
    } catch (error) {
      console.error("Error loading initial data:", error);
    } finally {
      setLoading(false);
    }
  }, [loadQuoteAndWeek]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const commentsByHeadline = useMemo(() => {
    return comments.reduce((acc, comment) => {
      const headlineId = comment.headline_id;
      if (!acc[headlineId]) {
        acc[headlineId] = [];
      }
      acc[headlineId].push(comment);
      return acc;
    }, {});
  }, [comments]);

  const handlePostComment = async (headlineId, content) => {
    if (!currentUser) return;
    const newComment = {
      headline_id: headlineId,
      content: content,
      user_name: currentUser.full_name || currentUser.email
    };
    try {
      const createdComment = await Comment.create(newComment);
      setComments((prev) => [createdComment, ...prev]);
    } catch (error) {
      console.error("Error posting comment:", error);
    }
  };

  const handleToggleComments = (headlineId) => {
    setOpenComments((prev) => ({ ...prev, [headlineId]: !prev[headlineId] }));
  };

  // Helper to truncate HTML text to first few sentences
  const truncateText = (html, sentences = 2) => {
    if (!html) return '';
    const plainText = html.replace(/<[^>]+>/g, '');
    const sentenceEndings = /[.!?]+\s/g;
    let match;
    let endIndex = -1;
    for (let i = 0; i < sentences; i++) {
      match = sentenceEndings.exec(plainText);
      if (match) {
        endIndex = match.index + match[0].length;
      } else {
        return html; // Return full html if less than `sentences` sentences
      }
    }
    // A bit of a fudge to find where this text ends in the original HTML
    const truncatedPlainText = plainText.substring(0, endIndex);
    if (html.includes(truncatedPlainText)) {
      // This is imperfect but a decent heuristic
      const htmlIndex = html.indexOf(truncatedPlainText.slice(-20)); // Find a snippet from the end
      if (htmlIndex !== -1) {
        // Try to find a closing tag nearby
        const closingTagIndex = html.indexOf('</', htmlIndex);
        if (closingTagIndex !== -1) {
          const endOfTag = html.indexOf('>', closingTagIndex);
          if (endOfTag !== -1) return html.substring(0, endOfTag + 1);
        }
      }
    }
    return html;
  };

  const needsTruncation = (html, sentences = 2) => {
    if (!html) return false;
    const plainText = html.replace(/<[^>]+>/g, '');
    const sentenceEndings = plainText.match(/[.!?]+\s/g) || [];
    return sentenceEndings.length > sentences;
  };


  const handleLike = async (headline) => {
    if (!currentUser) return;

    // Ensure `likes` is always an array before proceeding
    const currentLikes = Array.isArray(headline.likes) ? headline.likes : [];
    const userId = currentUser.id;
    const userName = currentUser.full_name || currentUser.email;

    const likeIndex = currentLikes.findIndex((like) => like.user_id === userId);
    let newLikes;

    if (likeIndex > -1) {
      // User has already liked, so unlike
      newLikes = currentLikes.filter((_, index) => index !== likeIndex);
    } else {
      // User has not liked, so add a like
      newLikes = [...currentLikes, { user_id: userId, user_name: userName }];
    }

    try {
      const updatedHeadline = await Headline.update(headline.id, { likes: newLikes });
      setHeadlines((prev) => prev.map((h) => h.id === headline.id ? updatedHeadline : h));
    } catch (error) {
      console.error("Error updating likes:", error);
    }
  };


  const filteredHeadlines = useMemo(() => {
    if (!activeWeekId) return [];

    return headlines.filter((headline) => {
      // Must belong to the active week_id (e.g., '2025-W01')
      if (headline.week_id !== activeWeekId) {
        return false;
      }

      // Filter by main department tab
      if (activeTab !== "all" && headline.department !== activeTab) {
        return false;
      }

      // If sales tab is active, further filter by sales view
      if (activeTab === "sales") {
        if (salesView === "overview") {
          return headline.sales_category === 'updates';
        }
        if (salesView === "services") {
          return headline.sales_category === 'bellagala';
        }
        if (salesView === "venues") {
          return headline.sales_category === 'venues';
        }
      }

      return true;
    });
  }, [headlines, activeWeekId, activeTab, salesView]);

  const heroHeadline = useMemo(() => {
    // Find all featured headlines within the current filtered set.
    const featured = filteredHeadlines.filter((h) => h.featured);
    if (featured.length === 0) return null;
    // If there's more than one, sort by creation date and pick the newest one.
    // This makes the logic robust against multiple featured items.
    if (featured.length > 1) {
      featured.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
    }
    return featured[0];
  }, [filteredHeadlines]);

  const otherHeadlines = useMemo(() => {
    if (heroHeadline) {
      return filteredHeadlines.filter((h) => h.id !== heroHeadline.id);
    }
    return filteredHeadlines;
  }, [filteredHeadlines, heroHeadline]);

  const MediaPreview = ({ headline }) => {
    const isVideo = headline.content_type === 'video' && headline.media_url && headline.media_url.trim() !== '';
    const hasCarousel = headline.images && headline.images.length > 0;
    const isSingleImage = headline.content_type === 'image' && headline.media_url && !hasCarousel;

    if (isVideo) {
      const url = headline.media_url;
      const isMp4 = url.endsWith('.mp4');

      if (isMp4) {
        return (
          <div className="aspect-video bg-black rounded-t-2xl overflow-hidden">
            <video
              className="w-full h-full"
              src={url}
              controls
              playsInline />

          </div>);

      }

      // Handle Vimeo URLs
      const vimeoRegex = /(?:https?:\/\/)?(?:www\.)?vimeo.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|)(\d+)/i;
      const vimeoMatch = url.match(vimeoRegex);
      if (vimeoMatch && vimeoMatch[3]) {
        const videoId = vimeoMatch[3];
        return (
          <div className="aspect-video bg-black rounded-t-2xl overflow-hidden">
                <iframe
              src={`https://player.vimeo.com/video/${videoId}`}
              className="w-full h-full"
              frameBorder="0"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              title={headline.title || 'Vimeo Video'}>
            </iframe>
            </div>);

      }

      // Handle YouTube URLs
      const youtubeRegex = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
      const youtubeMatch = url.match(youtubeRegex);
      if (youtubeMatch && youtubeMatch[1]) {
        const videoId = youtubeMatch[1];
        return (
          <div className="aspect-video bg-black rounded-t-2xl overflow-hidden">
            <iframe
              className="w-full h-full"
              src={`https://www.youtube.com/embed/${videoId}`}
              title="YouTube video player"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen>
            </iframe>
          </div>);

      }

      // If it's a video but we can't render it, return null to avoid errors.
      return null;
    }

    if (hasCarousel) {
      return <ImageCarousel images={headline.images} />;
    }

    if (isSingleImage) {
      return (
        <div className="aspect-video bg-gray-100 rounded-t-2xl overflow-hidden">
          <img
            src={headline.media_url}
            alt={headline.title || 'Featured image'}
            className="w-full h-full object-cover" />

        </div>);

    }

    return null;
  };

  const renderHeroCard = (headline) => {
    if (!headline) return null;
    const hasUserLiked = currentUser && (headline.likes || []).some((like) => like.user_id === currentUser.id);
    const currentComments = commentsByHeadline[headline.id] || [];

    return (
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-8">

        <Card className="group relative overflow-hidden bg-white/70 backdrop-blur-sm border border-white/20 shadow-lg hover:shadow-xl transition-all duration-300 rounded-2xl">
          <CardContent className="p-0">
            <div className="grid grid-cols-1 lg:grid-cols-2">
              <div className="p-6 sm:p-8 flex flex-col">
                <Badge className={`${departmentColors[headline.department]?.light} text-sm ${departmentColors[headline.department]?.text} font-futura uppercase tracking-wider mb-4 border-none`}>
                  {headline.department_name}
                </Badge>
                <h2 className="font-tiemann text-3xl sm:text-4xl text-[var(--brand-charcoal)] mb-2">
                  {headline.title}
                </h2>
                <p className="font-futura-book text-base text-[var(--brand-gray)] mb-4">
                  {headline.subtitle}
                </p>
                
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-8 h-8 rounded-full bg-[var(--brand-soft)] flex items-center justify-center">
                    <span className="text-sm font-futura text-[var(--brand-charcoal)]">
                      {(headline.author_name || 'B').charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="font-futura text-sm font-medium text-[var(--brand-charcoal)]">{headline.author_name || 'Bellagala'}</p>
                    <p className="font-futura text-xs text-[var(--brand-gray)]">
                      {format(new Date(headline.created_date), "MMMM d, yyyy")}
                    </p>
                  </div>
                </div>

                {headline.body &&
                <div>
                    <div
                    className="font-futura-book text-sm text-[var(--brand-gray)] prose prose-sm max-w-none"
                    dangerouslySetInnerHTML={{ __html: truncateText(headline.body) }} />

                    {needsTruncation(headline.body) &&
                  <button
                    onClick={() => setOpenModal(headline.id)}
                    className="font-futura text-xs text-[var(--brand-teal)] hover:text-[var(--brand-charcoal)] transition-colors mt-2 underline">
                        Read more
                      </button>
                  }
                  </div>
                }
                <div className="mt-auto pt-4 border-t border-gray-200/60 flex items-center gap-6">
                  <button onClick={() => handleLike(headline)} className="flex items-center gap-2 text-[var(--brand-gray)] hover:text-[var(--brand-blush)] transition-colors">
                    <Heart className={`w-5 h-5 ${hasUserLiked ? 'text-[var(--brand-blush)] fill-current' : ''}`} />
                    <span className="font-futura text-sm">{(headline.likes || []).length}</span>
                  </button>
                  <button onClick={() => handleToggleComments(headline.id)} className="flex items-center gap-2 text-[var(--brand-gray)] hover:text-[var(--brand-teal)] transition-colors">
                    <MessageSquare className="w-5 h-5" />
                    <span className="font-futura text-sm">{currentComments.length}</span>
                  </button>
                </div>
              </div>
              <div className="order-first lg:order-last">
                <MediaPreview headline={headline} />
              </div>
            </div>
             {openComments[headline.id] &&
            <CommentSection
              headlineId={headline.id}
              comments={currentComments}
              currentUser={currentUser}
              onPostComment={handlePostComment} />
            }
          </CardContent>
        </Card>
      </motion.div>);

  };

  // Standard card renderer
  const renderStandardCard = (headline, index) => {
    const hasUserLiked = currentUser && (headline.likes || []).some((like) => like.user_id === currentUser.id);
    const currentComments = commentsByHeadline[headline.id] || [];

    // NEW: Special card for 'wow_factor' type
    if (headline.type === 'wow_factor') {
      return (
        <motion.div
          key={headline.id}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: index * 0.1 }}
          className="w-full break-inside-avoid mb-4 sm:mb-5">
            <Card className="group relative overflow-hidden bg-gradient-to-br from-[var(--brand-teal)] to-[var(--brand-charcoal)] border-0 shadow-xl hover:shadow-2xl transition-all duration-300 rounded-2xl h-full flex flex-col text-white">
              <CardContent className="p-6 sm:p-8 flex flex-col flex-grow items-center justify-center text-center">
                <Sparkles className="w-8 h-8 mb-4 text-white/80" />
                <p className="font-tiemann text-xl leading-relaxed mb-6">
                  &ldquo;{headline.title}&rdquo;
                </p>
                <p className="font-futura text-sm uppercase tracking-wider text-white/70 mt-auto pt-4 border-t border-white/20 w-full">
                  {headline.author_name || 'A Bellagala Team Member'}
                </p>
              </CardContent>
            </Card>
        </motion.div>);

    }

    return (
      <motion.div
        key={headline.id}
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: index * 0.1 }}
        className="w-full break-inside-avoid mb-4 sm:mb-5">

        <Card className="group relative overflow-hidden bg-white/70 backdrop-blur-sm border border-white/20 shadow-lg hover:shadow-xl transition-all duration-300 rounded-2xl h-full flex flex-col">
          <CardContent className="p-0 flex flex-col flex-grow">
            <div className="p-0">
              <MediaPreview headline={headline} />
            </div>

            <div className="p-4 sm:p-6 flex flex-col flex-grow">
              <Badge className={`${departmentColors[headline.department]?.light} text-xs ${departmentColors[headline.department]?.text} font-futura uppercase tracking-wider mb-2 border-none`}>
                {headline.department_name}
              </Badge>
              <h3 className="font-tiemann text-xl text-[var(--brand-charcoal)] mb-1 leading-tight">
                {headline.title}
              </h3>
              <p className="font-futura-book text-sm text-[var(--brand-gray)] mb-2">
                {headline.subtitle}
              </p>
              <div className="flex items-center gap-2 text-xs text-gray-500 mb-4">
                <Calendar className="w-3 h-3" />
                <span>{format(new Date(headline.created_date), "MMMM d, yyyy")}</span>
              </div>

              {headline.body &&
              <div className="mb-4">
                  <div
                  className="font-futura-book text-sm text-[var(--brand-gray)] prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: truncateText(headline.body) }} />

                  {needsTruncation(headline.body) &&
                <button
                  onClick={() => setOpenModal(headline.id)}
                  className="font-futura text-xs text-[var(--brand-teal)] hover:text-[var(--brand-charcoal)] transition-colors mt-2 underline">

                      Read more
                    </button>
                }
                </div>
              }

              <div className="flex-grow flex items-center justify-center my-4">
                {headline.cta_link && headline.cta_text &&
                <Button
                  asChild
                  size="sm"
                  className="bg-[var(--brand-charcoal)] hover:bg-[var(--brand-charcoal)]/90 font-futura text-xs uppercase tracking-wider">

                    <a href={headline.cta_link} target="_blank" rel="noopener noreferrer">
                      {headline.cta_text} <ExternalLink className="w-3 h-3 ml-2" />
                    </a>
                  </Button>
                }
              </div>

              {/* Likes & Comments Footer */}
              <div className="mt-auto pt-3 border-t border-gray-200/60">
                <div className="flex items-center gap-4">
                  <button onClick={() => handleLike(headline)} className="flex items-center gap-1.5 text-xs text-[var(--brand-gray)] hover:text-[var(--brand-blush)] transition-colors">
                    <Heart className={`w-4 h-4 ${hasUserLiked ? 'text-[var(--brand-blush)] fill-current' : ''}`} />
                    <span className="font-futura">{(headline.likes || []).length}</span>
                  </button>
                  <button onClick={() => handleToggleComments(headline.id)} className="flex items-center gap-1.5 text-xs text-[var(--brand-gray)] hover:text-[var(--brand-teal)] transition-colors">
                    <MessageSquare className="w-4 h-4" />
                    <span className="font-futura">{currentComments.length}</span>
                  </button>
                </div>
              </div>
            
              {openComments[headline.id] &&
              <CommentSection
                headlineId={headline.id}
                comments={currentComments}
                currentUser={currentUser}
                onPostComment={handlePostComment} />
              }
            </div>
          </CardContent>
        </Card>
      </motion.div>);
  };

  if (loading) {
    return (
      <div className="text-center py-20">
        <Loader2 className="w-8 h-8 text-[var(--brand-blush)] animate-spin mx-auto" />
        <p className="mt-4 font-futura-book text-[var(--text-secondary)]">Loading Headlines...</p>
      </div>);

  }

  return (
    <div className="py-8">
      {/* Weekly Quote Section */}
      {quote.text &&
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-12 px-6">

          <p className="font-tiemann text-2xl md:text-3xl text-[var(--brand-charcoal)] max-w-3xl mx-auto">
            &ldquo;{quote.text}&rdquo;
          </p>
          <p className="font-futura text-sm text-[var(--brand-gray)] uppercase tracking-widest mt-4">
            &mdash; {quote.author}
          </p>
        </motion.div>
      }

      {/* Department Tabs */}
      <div className="flex justify-center mb-8 px-6">
        <div className={`p-3 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 max-w-fit transition-colors duration-300 ${
        activeTab === 'all' ? 'bg-[#ffeceb]' : 'bg-white/80'}`
        }>
          <div className="flex flex-wrap lg:flex-nowrap justify-center gap-1 lg:gap-2">
            {departmentTabs.map((tab) =>
            <Button
              key={tab.id}
              variant={activeTab === tab.id ? "default" : "ghost"}
              onClick={() => {
                const isDeselecting = activeTab === tab.id;
                const newActiveTab = isDeselecting ? 'all' : tab.id;

                setActiveTab(newActiveTab);

                if (newActiveTab === 'sales') {
                  setSalesSubnavOpen(true);
                } else {
                  setSalesSubnavOpen(false);
                }
              }}
              className={`rounded-xl transition-all duration-300 h-10 lg:h-12 px-3 lg:px-4 flex items-center gap-1 lg:gap-2 flex-shrink-0 min-w-0 ${activeTab === tab.id ?
              "bg-[var(--brand-charcoal)] text-white shadow-md" :
              "hover:bg-white/70 text-[var(--brand-gray)]"}`
              }>

                <tab.icon className={`w-4 h-4 lg:w-5 lg:h-5 ${activeTab === tab.id ? 'text-white' : 'text-[var(--brand-gray)]'}`} />
                <span className="font-futura text-[9px] lg:text-xs uppercase tracking-wider whitespace-nowrap">
                  {tab.label}
                </span>
              </Button>
            )}
          </div>
          
          {/* Sales sub-nav: nested inside the main container */}
          <AnimatePresence>
            {salesSubnavOpen &&
            <motion.div
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: '0.75rem' }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden">

                <div className="flex justify-center">
                  <div className="inline-flex justify-center gap-1 lg:gap-2 border-t border-black/5 pt-3 w-auto">
                    <Button
                    variant={salesView === "overview" ? "default" : "ghost"}
                    onClick={() => setSalesView("overview")}
                    className={`rounded-lg transition-all duration-200 h-6 px-3 text-xs ${salesView === "overview" ?
                    "bg-[var(--brand-charcoal)] text-white shadow-inner" :
                    "hover:bg-black/5 text-[var(--brand-gray)]"}`
                    }>
                      <span className="font-futura uppercase tracking-wider">UPDATES</span>
                    </Button>
                    <Button
                    variant={salesView === "services" ? "default" : "ghost"}
                    onClick={() => setSalesView("services")}
                    className={`rounded-lg transition-all duration-200 h-6 px-3 text-xs ${salesView === "services" ?
                    "bg-[var(--brand-charcoal)] text-white shadow-inner" :
                    "hover:bg-black/5 text-[var(--brand-gray)]"}`
                    }>
                      <span className="font-futura uppercase tracking-wider">BELLAGALA</span>
                    </Button>
                    <Button
                    variant={salesView === "venues" ? "default" : "ghost"}
                    onClick={() => setSalesView("venues")}
                    className={`rounded-lg transition-all duration-200 h-6 px-3 text-xs ${salesView === "venues" ?
                    "bg-[var(--brand-charcoal)] text-white shadow-inner" :
                    "hover:bg-black/5 text-[var(--brand-gray)]"}`
                    }>
                      <span className="font-futura uppercase tracking-wider">Venues</span>
                    </Button>
                  </div>
                </div>
              </motion.div>
            }
          </AnimatePresence>
        </div>
      </div>

      {/* No headlines message */}
      {filteredHeadlines.length === 0 && !loading &&
      <div className="text-center py-10">
          <FileText className="w-12 h-12 text-gray-300 mx-auto" />
          <h3 className="mt-4 text-lg font-medium text-[var(--brand-charcoal)]">No updates this week.</h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Check back soon!</p>
        </div>
      }

      {renderHeroCard(heroHeadline)}

      {/* Masonry Layout for other headlines */}
      <div className="sm:columns-2 lg:columns-3 xl:columns-4 gap-4 sm:gap-5">
        {otherHeadlines.map((headline, index) => renderStandardCard(headline, index))}
      </div>

      {/* Modal for full headline body */}
      <Dialog open={!!openModal} onOpenChange={() => setOpenModal(null)}>
        <DialogContent className="max-w-2xl bg-[var(--card-bg)] backdrop-blur-lg border-[var(--card-border)]">
          {openModal && headlines.find((h) => h.id === openModal) &&
          <>
              <DialogHeader>
                <DialogTitle className="font-tiemann text-2xl text-[var(--text-primary)]">
                  {headlines.find((h) => h.id === openModal).title}
                </DialogTitle>
              </DialogHeader>
              <div
              className="prose prose-slate max-w-none text-[var(--text-secondary)] font-futura-book"
              dangerouslySetInnerHTML={{ __html: headlines.find((h) => h.id === openModal).body }} />

            </>
          }
        </DialogContent>
      </Dialog>
    </div>);

}