
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2, Save, Star, StarIcon, UploadCloud, Loader2, CheckCircle, AlertTriangle } from "lucide-react";
import { Review } from "@/api/entities";
import { InvokeLLM } from "@/api/integrations";
import { WeekPeriod } from "@/api/entities";

const ReviewUploader = ({ onUploadComplete }) => {
  const [file, setFile] = useState(null);
  const [fileContent, setFileContent] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadStatus, setUploadStatus] = useState({ message: "", type: "" });

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
        setFile(selectedFile);
        const reader = new FileReader();
        reader.onload = (event) => {
            setFileContent(event.target.result);
        };
        reader.readAsText(selectedFile);
        setUploadStatus({ message: "", type: "" });
    } else {
      setFile(null);
      setFileContent("");
      setUploadStatus({ message: "", type: "" });
    }
  };

  const handleProcessing = async () => {
    if (!fileContent) {
      setUploadStatus({ message: "Please select a file.", type: "error" });
      return;
    }

    setIsProcessing(true);
    setUploadStatus({ message: "Using AI to extract reviews...", type: "loading" });

    try {
      const reviewSchema = {
        type: "object",
        properties: {
          reviews: {
            type: "array",
            items: {
              type: "object",
              properties: {
                quote: { type: "string" },
                client_name: { type: "string" },
                artist_name: { type: "string" },
                artist_division: { type: "string" },
                artist_market: { type: "string" },
                event_type: { type: "string" },
                featured: { type: "boolean" },
              },
              required: ["quote", "client_name"],
            },
          },
        },
        required: ["reviews"],
      };
      
      const llmPrompt = `The following text contains client reviews formatted in markdown, with each entry separated by '---'. Please parse the content and extract the data for each review.

The format for each entry is:
- A quote section like: '## Quote: [review text]' 
- A client name line like: '- **Client**: [Last Name]' (e.g., Johnson, Smith)
- An artist name line like: '- **Artist**: [Artist Name]' (e.g., Sarah, Mike, DJ David)
- Optionally: '- **Artist Division**: [Division Name]'
- Optionally: '- **Artist Market**: [Market Name]'
- Optionally: '- **Event Type**: [type]' (if not specified, default to "Wedding")
- Optionally: '- **Featured**: [true/false]' (if not specified, default to false)

For each review, automatically set:
- rating: 5 (always 5 stars)
- content_type: "text" (always text for now)
- media_url: leave empty/omit
- week_id: leave empty/omit, this will be assigned manually later.

Return a JSON object matching the provided schema. The main key must be "reviews", containing an array of review objects.

File content to parse:
---
${fileContent}
---`;

      const result = await InvokeLLM({
        prompt: llmPrompt,
        response_json_schema: reviewSchema,
      });

      if (result?.reviews?.length > 0) {
        // Apply defaults to each review
        const processedReviews = result.reviews.map(review => ({
          rating: 5,
          content_type: "text",
          media_url: "", // Explicitly set to empty string
          event_type: review.event_type || "Wedding",
          featured: review.featured || false,
          week_id: "", // Default to empty string for bulk uploaded reviews
          ...review
        }));
        
        await Review.bulkCreate(processedReviews);
        setUploadStatus({ message: `Successfully created ${processedReviews.length} reviews.`, type: "success" });
        onUploadComplete();
      } else {
        throw new Error("AI failed to extract reviews. Please check the file's format and try again.");
      }

    } catch (error) {
      setUploadStatus({ message: error.message || "An unexpected error occurred during processing.", type: "error" });
    } finally {
      setIsProcessing(false);
      setFile(null);
      setFileContent("");
      // Clear the file input visually for the user
      document.getElementById("review-upload").value = "";
    }
  };
  
  return (
    <Card className="bg-[var(--brand-soft)]/50 border-[var(--brand-blush)]/20">
      <CardHeader>
        <CardTitle className="font-futura text-lg uppercase tracking-wider">Bulk Upload Reviews</CardTitle>
        <CardDescription className="font-futura-book">
          Upload a formatted text file (.txt, .md) to create multiple 5-star reviews at once. Use the simplified format below:
          <br /><br />
          <strong>Template:</strong>
          <br />
          ## Quote: [Review text here]<br />
          - <strong>Client</strong>: [Last Name]<br />
          - <strong>Artist</strong>: [Artist Name]<br />
          - <strong>Artist Division</strong>: [Photo/Video/DJ/etc.] (optional)<br />
          - <strong>Artist Market</strong>: [MN/National/etc.] (optional)<br />
          - <strong>Event Type</strong>: [Wedding/Corporate/etc.] (optional, defaults to Wedding)<br />
          - <strong>Featured</strong>: [true/false] (optional, defaults to false)<br />
          ---<br />
          [Next review...]<br /><br />
          
          <strong>Example:</strong>
          <br />
          ## Quote: Bellagala made our wedding absolutely perfect!<br />
          - <strong>Client</strong>: Johnson<br />
          - <strong>Artist</strong>: Sarah<br />
          - <strong>Artist Division</strong>: Photo<br />
          - <strong>Artist Market</strong>: MN<br />
          - <strong>Featured</strong>: true<br />
          ---<br />
          ## Quote: Amazing DJ service, kept everyone dancing all night.<br />
          - <strong>Client</strong>: Smith<br />
          - <strong>Artist</strong>: DJ David<br />
          - <strong>Artist Division</strong>: DJ
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-grow">
            <Label htmlFor="review-upload" className="sr-only">Upload File</Label>
            <Input 
              id="review-upload" 
              type="file" 
              accept=".md,.markdown,.txt" 
              onChange={handleFileChange} 
              className="bg-white" 
              disabled={isProcessing}
            />
          </div>
          <Button 
            onClick={handleProcessing}
            disabled={isProcessing || !fileContent}
            className="flex-shrink-0"
          >
            {isProcessing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <UploadCloud className="w-4 h-4 mr-2" />}
            Upload & Process
          </Button>
        </div>
        {uploadStatus.message && (
          <div className="flex items-center gap-2 text-sm">
            {uploadStatus.type === 'loading' && <Loader2 className="w-4 h-4 animate-spin text-[var(--brand-gray)]" />}
            {uploadStatus.type === 'success' && <CheckCircle className="w-4 h-4 text-green-600" />}
            {uploadStatus.type === 'error' && <AlertTriangle className="w-4 h-4 text-red-600" />}
            <p className={`${
              uploadStatus.type === 'success' ? 'text-green-700' :
              uploadStatus.type === 'error' ? 'text-red-700' : 'text-[var(--brand-gray)]'
            } font-futura-book`}>
              {uploadStatus.message}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default function ReviewsManager() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingReview, setEditingReview] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [weeks, setWeeks] = useState([]);
  const [selectedWeek, setSelectedWeek] = useState("all");

  useEffect(() => {
    loadReviews();
    loadWeeks();
  }, []);

  const loadReviews = async () => {
    const data = await Review.list("-created_date");
    setReviews(data);
    setLoading(false);
  };

  const loadWeeks = async () => {
    const data = await WeekPeriod.list("-start_date");
    setWeeks(data);
  };

  const handleSave = async (reviewData) => {
    // Normalize "current" week assignment
    let dataToSave = { ...reviewData };
    if (dataToSave.week_id === "current") {
      const currentWeek = weeks.find(w => w.current);
      dataToSave.week_id = currentWeek ? currentWeek.week_id : null;
    }
    // Ensure week_id is null if an empty string or explicitly null from select
    if (dataToSave.week_id === "") {
      dataToSave.week_id = null;
    }

    if (editingReview) {
      await Review.update(editingReview.id, dataToSave);
    } else {
      await Review.create(dataToSave);
    }
    setEditingReview(null);
    setIsCreating(false);
    loadReviews();
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this review?")) {
      await Review.delete(id);
      loadReviews();
    }
  };

  const StarRating = ({ rating, onRatingChange }) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onRatingChange?.(star)}
            className="transition-colors"
          >
            <StarIcon
              className={`w-6 h-6 ${
                star <= rating 
                  ? 'text-yellow-400 fill-current' 
                  : 'text-gray-300 hover:text-yellow-200'
              }`}
            />
          </button>
        ))}
      </div>
    );
  };

  const ReviewForm = ({ review, onSave, onCancel }) => {
    const [formData, setFormData] = useState(review || {
      rating: 5,
      quote: "",
      client_name: "",
      artist_name: "",
      artist_division: "",
      artist_market: "",
      event_type: "",
      content_type: "text",
      media_url: "",
      featured: false,
      week_id: "" // NEW: assign to specific week (optional)
    });

    const handleSubmit = (e) => {
      e.preventDefault();
      onSave(formData);
    };

    return (
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: "auto" }}
        exit={{ opacity: 0, height: 0 }}
        className="overflow-hidden"
      >
        <Card className="border-[var(--brand-blush)]/20">
          <CardHeader>
            <CardTitle className="font-futura text-lg">
              {review ? 'Edit Review' : 'New Review'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label className="font-futura-book mb-2 block">Rating</Label>
                <StarRating 
                  rating={formData.rating} 
                  onRatingChange={(rating) => setFormData({...formData, rating})}
                />
              </div>

              <div>
                <Label className="font-futura-book">Review Quote</Label>
                <Textarea
                  value={formData.quote}
                  onChange={(e) => setFormData({...formData, quote: e.target.value})}
                  placeholder="Enter the client's testimonial..."
                  rows={4}
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="font-futura-book">Client Name</Label>
                  <Input
                    value={formData.client_name}
                    onChange={(e) => setFormData({...formData, client_name: e.target.value})}
                    placeholder="Johnson, Smith"
                  />
                </div>
                <div>
                  <Label className="font-futura-book">Event Type</Label>
                  <Input
                    value={formData.event_type}
                    onChange={(e) => setFormData({...formData, event_type: e.target.value})}
                    placeholder="Wedding, Corporate Event, etc."
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label className="font-futura-book">Artist Name</Label>
                  <Input
                    value={formData.artist_name}
                    onChange={(e) => setFormData({...formData, artist_name: e.target.value})}
                    placeholder="Sarah, DJ David"
                  />
                </div>
                <div>
                  <Label className="font-futura-book">Artist Division</Label>
                  <Input
                    value={formData.artist_division}
                    onChange={(e) => setFormData({...formData, artist_division: e.target.value})}
                    placeholder="Photo, Video, DJ"
                  />
                </div>
                <div>
                  <Label className="font-futura-book">Artist Market</Label>
                  <Input
                    value={formData.artist_market}
                    onChange={(e) => setFormData({...formData, artist_market: e.target.value})}
                    placeholder="MN, National"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="font-futura-book">Content Type</Label>
                  <Select
                    value={formData.content_type}
                    onValueChange={(value) => setFormData({...formData, content_type: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text">Text Only</SelectItem>
                      <SelectItem value="image">With Image</SelectItem>
                      <SelectItem value="video">Video Testimonial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {(formData.content_type === "image" || formData.content_type === "video") && (
                  <div>
                    <Label className="font-futura-book">Media URL</Label>
                    <Input
                      type="url"
                      value={formData.media_url}
                      onChange={(e) => setFormData({...formData, media_url: e.target.value})}
                      placeholder="https://example.com/media.jpg"
                    />
                  </div>
                )}
              </div>

              {/* NEW: Assign to Week */}
              <div>
                <Label className="font-futura-book">Assign to Week (Optional)</Label>
                <Select
                  value={formData.week_id || ""} // Use "" for initial unselected state
                  onValueChange={(value) => setFormData({ ...formData, week_id: value })}
                >
                  <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={null}>Unassigned</SelectItem> {/* Explicitly empty string for unassigned */}
                    <SelectItem value="current">Current Week (auto)</SelectItem>
                    {weeks.map((w) => (
                      <SelectItem key={w.id} value={w.week_id}>
                        {w.week_id}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.featured}
                  onCheckedChange={(checked) => setFormData({...formData, featured: checked})}
                />
                <Label className="font-futura-book">Featured Review</Label>
              </div>

              <div className="flex gap-3 pt-4">
                <Button 
                  type="submit" 
                  className="bg-[var(--brand-charcoal)] hover:bg-[var(--brand-charcoal)]/90"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Review
                </Button>
                <Button type="button" variant="outline" onClick={onCancel}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    );
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, j) => (
                  <div key={j} className="w-4 h-4 bg-gray-200 rounded"></div>
                ))}
              </div>
              <div className="h-6 bg-gray-200 rounded mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-2/3"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  // Apply week filter for admin list
  let filteredReviews = reviews;
  if (selectedWeek !== "all") {
    if (selectedWeek === "current") {
      const current = weeks.find(w => w.current);
      filteredReviews = current ? reviews.filter(r => r.week_id === current.week_id) : [];
    } else {
      filteredReviews = reviews.filter(r => r.week_id === selectedWeek);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h4 className="font-futura text-lg font-medium text-[var(--brand-charcoal)] uppercase tracking-wider">
            Reviews
          </h4>
          <p className="font-futura-book text-sm text-[var(--brand-gray)] mt-1">
            Manage client testimonials and feedback
          </p>
        </div>
        <Button
          onClick={() => setIsCreating(true)}
          className="bg-[var(--brand-blush)] hover:bg-[var(--brand-blush)]/90"
        >
          <Plus className="w-4 h-4 mr-2" />
          ADD REVIEW
        </Button>
      </div>

      {/* NEW: Week filter */}
      <Card className="bg-[var(--brand-soft)]/30 border-[var(--brand-gray)]/20">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Label className="font-futura text-xs text-[var(--brand-gray)] uppercase tracking-wider">
              Filter by Week
            </Label>
            <Select value={selectedWeek} onValueChange={setSelectedWeek}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="All Weeks" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Reviews</SelectItem>
                <SelectItem value="current">Current Week</SelectItem>
                {weeks.map((w) => (
                  <SelectItem key={w.id} value={w.week_id}>{w.week_id}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <ReviewUploader onUploadComplete={loadReviews} />

      <AnimatePresence>
        {isCreating && (
          <ReviewForm
            onSave={handleSave}
            onCancel={() => setIsCreating(false)}
          />
        )}
      </AnimatePresence>

      <div className="grid gap-4">
        <AnimatePresence>
          {filteredReviews.map((review, index) => (
            <motion.div
              key={review.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2, delay: index * 0.05 }}
            >
              {editingReview?.id === review.id ? (
                <ReviewForm
                  review={review}
                  onSave={handleSave}
                  onCancel={() => setEditingReview(null)}
                />
              ) : (
                <Card className="border-[var(--brand-gray)]/20 hover:border-[var(--brand-blush)]/20 transition-colors">
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="flex gap-1">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`w-4 h-4 ${
                                  i < review.rating 
                                    ? 'text-yellow-400 fill-current' 
                                    : 'text-gray-300'
                                }`}
                              />
                            ))}
                          </div>
                          <Badge 
                            variant="outline" 
                            className="font-futura text-xs"
                          >
                            {review.content_type}
                          </Badge>
                          {review.featured && (
                            <Badge className="bg-[var(--brand-blush)] text-white font-futura text-xs">
                              FEATURED
                            </Badge>
                          )}
                          {review.week_id && (
                            <Badge variant="outline" className="font-futura text-xs text-gray-600">
                              WEEK: {review.week_id}
                            </Badge>
                          )}
                        </div>
                        
                        <blockquote className="font-futura-book text-[var(--brand-charcoal)] mb-3 italic">
                          "{review.quote}"
                        </blockquote>
                        
                        <div className="flex flex-wrap items-center gap-4 text-sm">
                          {review.client_name && (
                            <span className="font-futura font-medium text-[var(--brand-charcoal)]">
                              — {review.client_name}
                            </span>
                          )}
                          {review.artist_name && (
                            <Badge variant="secondary" className="font-futura-book text-xs bg-[var(--brand-teal)]/10 text-[var(--brand-teal)]">
                              {review.artist_name}
                            </Badge>
                          )}
                          {review.artist_division && (
                            <Badge variant="secondary" className="font-futura-book text-xs bg-gray-100 text-gray-700">
                              {review.artist_division}
                            </Badge>
                          )}
                          {review.artist_market && (
                            <Badge variant="secondary" className="font-futura-book text-xs bg-gray-100 text-gray-700">
                              {review.artist_market}
                            </Badge>
                          )}
                          {review.event_type && (
                            <Badge variant="secondary" className="font-futura-book text-xs bg-[var(--brand-soft)]">
                              {review.event_type}
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 ml-6">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingReview(review)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(review.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {filteredReviews.length === 0 && !loading && (
        <Card className="border-dashed border-[var(--brand-gray)]/30">
          <CardContent className="p-12 text-center">
            <Star className="w-12 h-12 text-[var(--brand-gray)]/30 mx-auto mb-4" />
            <p className="font-futura-book text-[var(--brand-gray)]">
              No reviews found for the selected filter. Click "Add Review" to get started.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
