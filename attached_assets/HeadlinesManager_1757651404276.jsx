
import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2, Save, FileText, Image, Video, UploadCloud, Loader2, CheckCircle, AlertTriangle, Upload, X } from "lucide-react";
import { Headline } from "@/api/entities";
import { InvokeLLM, UploadFile } from "@/api/integrations";
import { WeekPeriod } from "@/api/entities"; // NEW: to assign/filter by week
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

const departments = [
  { value: "sales", label: "Sales" },
  { value: "marketing", label: "Marketing" },
  { value: "operations", label: "Operations" },
  { value: "venues", label: "Venues" },
  { value: "finance", label: "Finance" },
  { value: "company", label: "Company" },
  { value: "hr", label: "HR" }
];

const contentTypes = [
  { value: "text", label: "Text Only", icon: FileText },
  { value: "image", label: "Image", icon: Image },
  { value: "video", label: "Video", icon: Video }
];

const HeadlineUploader = ({ onUploadComplete, currentWeekId }) => {
  const [file, setFile] = useState(null);
  const [fileContent, setFileContent] = useState(""); // New state for file content
  const [isProcessing, setIsProcessing] = useState(false); // Changed from isUploading
  const [uploadStatus, setUploadStatus] = useState({ message: "", type: "" });

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
        setFile(selectedFile);
        const reader = new FileReader();
        reader.onload = (event) => {
            setFileContent(event.target.result);
        };
        reader.readAsText(selectedFile); // Read file as text
        setUploadStatus({ message: "", type: "" });
    } else {
      setFile(null);
      setFileContent("");
      setUploadStatus({ message: "", type: "" });
    }
  };

  const handleProcessing = async () => { // Changed from handleUpload
    if (!fileContent) { // Check for fileContent instead of file
      setUploadStatus({ message: "Please select a file.", type: "error" });
      return;
    }

    setIsProcessing(true);
    setUploadStatus({ message: "Using AI to extract headlines...", type: "loading" }); // Updated status message

    try {
      const headlineSchema = {
        type: "object",
        properties: {
          headlines: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                subtitle: { type: "string" }, // Added subtitle to schema
                body: { type: "string" },
                department: { type: "string", enum: departments.map(d => d.value) },
                service_tag: { type: "string" }, // Added service_tag to schema
                content_type: { type: "string", enum: contentTypes.map(c => c.value) },
                media_url: { type: "string" },
                cta_text: { type: "string" },
                cta_url: { type: "string" },
                featured: { type: "boolean" },
                // visible: { type: "boolean" }, // Add visible property to schema if it can be extracted, otherwise it will default on backend
              },
              required: ["title", "department"],
            },
          },
        },
        required: ["headlines"],
      };
      
      const llmPrompt = `The following text is from a file I've uploaded. It contains headlines formatted in markdown, with each entry separated by '---'. Please parse the content and extract the data for each headline.

The format for each entry is:
- A department line like: '# Department: [department_name]'
- A title line like: '## Headline: [headline_title]'
- A subtitle line like: '### Subtitle: [headline_subtitle]' (Optional)
- A bulleted list for other properties (Body, Featured, Content Type, etc.).

Return a JSON object matching the provided schema. The main key must be "headlines", containing an array of headline objects. Ensure fields are correctly typed (e.g., 'featured' must be a boolean). Omit any fields not present in an entry.

File content to parse:
---
${fileContent}
---`; // Embed fileContent directly in the prompt

      const result = await InvokeLLM({
        prompt: llmPrompt,
        response_json_schema: headlineSchema,
      });

      if (result?.headlines?.length > 0) {
        // When bulk creating from LLM, ensure 'visible' defaults to true if not explicitly extracted
        const headlinesToCreate = result.headlines.map(h => ({
          ...h,
          visible: h.visible !== undefined ? h.visible : true,
          week_id: h.week_id !== undefined && h.week_id !== "" ? h.week_id : (currentWeekId || null)
        }));
        await Headline.bulkCreate(headlinesToCreate);
        setUploadStatus({ message: `Successfully created ${result.headlines.length} headlines.`, type: "success" });
        onUploadComplete();
      } else {
        throw new Error("AI failed to extract headlines. Please check the file's format and try again.");
      }

    } catch (error) {
      setUploadStatus({ message: error.message || "An unexpected error occurred during processing.", type: "error" });
    } finally {
      setIsProcessing(false); // Changed from setIsUploading
      setFile(null);
      setFileContent(""); // Clear file content
      // This is to clear the file input visually for the user
      document.getElementById("markdown-upload").value = "";
    }
  };
  
  return (
    <Card className="bg-[var(--brand-soft)]/50 border-[var(--brand-blush)]/20">
      <CardHeader>
        <CardTitle className="font-futura text-lg uppercase tracking-wider">Bulk Upload Headlines</CardTitle>
        <CardDescription className="font-futura-book">
          Upload a formatted text file (.txt, .md) to create multiple headlines at once. The system uses AI to parse the file content.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-grow">
            <Label htmlFor="markdown-upload" className="sr-only">Upload File</Label>
            <Input 
              id="markdown-upload" 
              type="file" 
              accept=".md,.markdown,.txt" 
              onChange={handleFileChange} 
              className="bg-white" 
              disabled={isProcessing} // Changed from isUploading
            />
          </div>
          <Button 
            onClick={handleProcessing} // Changed to handleProcessing
            disabled={isProcessing || !fileContent} // Changed from isUploading || !file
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


export default function HeadlinesManager() {
  const [headlines, setHeadlines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingHeadline, setEditingHeadline] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState("all");
  const [weeks, setWeeks] = useState([]); // NEW
  const [selectedWeek, setSelectedWeek] = useState("current"); // Default to current week

  const currentWeekId = useMemo(() => {
    return weeks.find(w => w.current)?.week_id || null;
  }, [weeks]);

  useEffect(() => {
    loadHeadlines();
    loadWeeks(); // NEW
  }, []);

  const loadHeadlines = async () => {
    setLoading(true);
    const data = await Headline.list("-created_date");
    setHeadlines(data);
    setLoading(false);
  };

  const loadWeeks = async () => {
    const data = await WeekPeriod.list("-start_date");
    setWeeks(data);
  };

  // Filter headlines based on selected department
  let filteredHeadlines = selectedDepartment === "all" 
    ? headlines 
    : headlines.filter(h => h.department === selectedDepartment);
  // Additional filter by week
  if (selectedWeek !== "all") {
    if (selectedWeek === "current") {
      const current = weeks.find(w => w.current);
      filteredHeadlines = current
        ? filteredHeadlines.filter(h => h.week_id === current.week_id)
        : [];
    } else {
      filteredHeadlines = filteredHeadlines.filter(h => h.week_id === selectedWeek);
    }
  }

  const handleSave = async (headlineData) => {
    if (editingHeadline) {
      await Headline.update(editingHeadline.id, headlineData);
    } else {
      // Resolve "current" week_id before saving a new headline
      let finalHeadlineData = { ...headlineData };
      if (headlineData.week_id === "current") {
        const currentWeek = weeks.find(w => w.current);
        if (currentWeek) {
          finalHeadlineData.week_id = currentWeek.week_id;
        } else {
          // If "current" week is selected but not found, set to null
          finalHeadlineData.week_id = null;
          console.warn("No 'current' week found to assign headline to.");
        }
      } else if (headlineData.week_id === "") { // Treat empty string from select as null for backend
        finalHeadlineData.week_id = null;
      }
      await Headline.create(finalHeadlineData);
    }
    setEditingHeadline(null);
    setIsCreating(false);
    loadHeadlines();
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this headline?")) {
      await Headline.delete(id);
      loadHeadlines();
    }
  };

  const toggleVisibility = async (headline) => {
    await Headline.update(headline.id, { visible: !headline.visible });
    loadHeadlines();
  };

  const HeadlineForm = ({ headline, onSave, onCancel, weeks }) => { // Added weeks prop
    const [formData, setFormData] = useState(headline || {
      title: "",
      subtitle: "", // Added subtitle to initial state
      body: "",
      department: "sales",
      service_tag: "",
      content_type: "text",
      media_url: "",
      images: [], // NEW: carousel images
      cta_text: "",
      cta_url: "",
      featured: false,
      visible: true, // Default new headlines to visible
      week_id: "current" // Default new headlines to current week
    });

    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState("");

    // Rich text editor modules
    const quillModules = {
      toolbar: [
        [{ 'header': [1, 2, 3, false] }],
        ['bold', 'italic', 'underline', 'strike'],
        [{ 'color': [] }, { 'background': [] }],
        [{ 'list': 'ordered'}, { 'list': 'bullet' }],
        ['blockquote', 'code-block'],
        ['link'],
        ['clean']
      ],
    };

    const quillFormats = [
      'header', 'bold', 'italic', 'underline', 'strike',
      'color', 'background', 'list', 'bullet',
      'blockquote', 'code-block', 'link'
    ];

    const handleImageUpload = async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      setUploading(true);
      setUploadProgress("Uploading image...");

      try {
        const result = await UploadFile({ file });
        setFormData((prev) => ({ ...prev, media_url: result.file_url, content_type: "image" }));
        setUploadProgress("Image uploaded successfully!");
        setTimeout(() => setUploadProgress(""), 2000);
      } catch (error) {
        console.error("Image upload failed:", error);
        setUploadProgress("Upload failed. Please try again.");
        setTimeout(() => setUploadProgress(""), 3000);
      } finally {
        setUploading(false);
        e.target.value = null; // Clear the input so same file can be selected again
      }
    };

    const removeImage = () => {
      setFormData((prev) => ({ ...prev, media_url: "", content_type: "text" }));
    };

    // NEW: multiple images upload for carousel
    const handleMultipleImageUpload = async (e) => {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;

      setUploading(true);
      setUploadProgress("Uploading images...");

      try {
        const results = await Promise.all(files.map((file) => UploadFile({ file })));
        const newImages = results.map((r, idx) => ({
          url: r.file_url,
          alt: `${formData.title || 'Headline'} - Image ${idx + 1}`,
          caption: ""
        }));
        setFormData((prev) => ({ ...prev, images: [...(prev.images || []), ...newImages] }));
        setUploadProgress(`Successfully uploaded ${results.length} images!`);
        setTimeout(() => setUploadProgress(""), 2000);
      } catch (err) {
        console.error("Multi upload failed:", err);
        setUploadProgress("Upload failed. Please try again.");
        setTimeout(() => setUploadProgress(""), 3000);
      } finally {
        setUploading(false);
        e.target.value = null;
      }
    };

    const removeCarouselImage = (index) => {
      const updated = (formData.images || []).filter((_, i) => i !== index);
      setFormData((prev) => ({ ...prev, images: updated }));
    };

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
              {headline ? 'Edit Headline' : 'New Headline'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label className="font-futura-book">Headline Title</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  placeholder="Enter compelling headline title"
                  required
                />
              </div>

              <div>
                <Label className="font-futura-book">Subtitle (Optional)</Label>
                <Input
                  value={formData.subtitle || ""}
                  onChange={(e) => setFormData({...formData, subtitle: e.target.value})}
                  placeholder="Artist info, additional context, etc."
                />
              </div>

              <div>
                <Label className="font-futura-book">Content</Label>
                <div className="bg-white rounded-lg border border-input">
                  <ReactQuill
                    theme="snow"
                    value={formData.body}
                    onChange={(content) => setFormData({...formData, body: content})}
                    placeholder="Write the headline content..."
                    modules={quillModules}
                    formats={quillFormats}
                    style={{ minHeight: '120px' }}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <Label className="font-futura-book">Department</Label>
                    <Select
                        value={formData.department}
                        onValueChange={(value) => setFormData({...formData, department: value})}
                    >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                        {departments.map((dept) => <SelectItem key={dept.value} value={dept.value}>{dept.label}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div>
                    <Label className="font-futura-book">Service Tag (Optional)</Label>
                    <Input
                        value={formData.service_tag || ""}
                        onChange={(e) => setFormData({...formData, service_tag: e.target.value})}
                        placeholder="e.g., Photo, Video, DJ"
                    />
                </div>
              </div>

              {/* Content Type selector */}
              <div>
                <Label className="font-futura-book">Content Type</Label>
                <Select
                  value={formData.content_type}
                  onValueChange={(value) => setFormData({ ...formData, content_type: value })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">Text Only</SelectItem>
                    <SelectItem value="image">Image</SelectItem>
                    <SelectItem value="video">Video</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-[var(--brand-gray)] mt-1 font-futura-book">
                  Set to Video and paste a video URL below to show a playable preview. If set to Image or Text and you add carousel images, the card will show the photo carousel.
                </p>
              </div>

              {/* NEW: Assign to Week */}
              <div>
                <Label className="font-futura-book">Assign to Week (Optional)</Label>
                <Select
                  value={formData.week_id || ""} // Use "" for null/undefined to match SelectItem value
                  onValueChange={(value) => setFormData({ ...formData, week_id: value })}
                >
                  <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={null}>Unassigned</SelectItem>
                    <SelectItem value="current">Current Week (auto)</SelectItem>
                    {weeks.map((w) => (
                      <SelectItem key={w.id} value={w.week_id}>
                        {w.week_id}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-[var(--brand-gray)] mt-1 font-futura-book">
                  Tip: choose “Current Week” to auto-pin this headline to whichever week is set as current.
                </p>
              </div>

              {/* Image Upload Section (single) — only when Content Type is Image */}
              {formData.content_type === "image" && (
              <div>
                <Label className="font-futura-book">Primary Image</Label>
                {formData.media_url && formData.content_type === "image" ? (
                  <div className="mt-2">
                    <div className="relative inline-block w-48 h-32 rounded-lg border border-gray-200 bg-gray-50 overflow-hidden">
                      <img 
                        src={formData.media_url} 
                        alt="Headline preview" 
                        className="w-full h-full object-contain"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute -top-2 -right-2 w-6 h-6 rounded-full"
                        onClick={removeImage}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                    <p className="text-xs text-[var(--brand-gray)] mt-1">Click X to remove image</p>
                  </div>
                ) : (
                  <div className="mt-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={uploading}
                      className="hidden"
                      id="headline-image-upload"
                    />
                    <Label 
                      htmlFor="headline-image-upload" 
                      className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                      {uploading ? 'Uploading...' : 'Upload Primary Image'}
                    </Label>
                    {uploadProgress && (
                      <p className={`text-xs mt-1 ${
                        uploadProgress.includes('success') ? 'text-green-600' : 
                        uploadProgress.includes('failed') ? 'text-red-600' : 'text-[var(--brand-gray)]'
                      }`}>
                        {uploadProgress}
                      </p>
                    )}
                  </div>
                )}
              </div>
              )}

              {/* NEW: Carousel Images Upload */}
              <div>
                <Label className="font-futura-book">Carousel Images (3–4 recommended)</Label>

                {/* Existing carousel images preview */}
                {formData.images && formData.images.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2 mb-4">
                    {formData.images.map((img, imgIndex) => (
                      <div key={imgIndex} className="relative w-full h-20 rounded-lg border border-gray-200 bg-gray-50 overflow-hidden">
                        <img 
                          src={img.url} 
                          alt={img.alt} 
                          className="w-full h-full object-contain"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute -top-2 -right-2 w-6 h-6 rounded-full"
                          onClick={() => removeCarouselImage(imgIndex)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-2">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleMultipleImageUpload}
                    disabled={uploading}
                    className="hidden"
                    id="headline-carousel-upload"
                  />
                  <Label 
                    htmlFor="headline-carousel-upload" 
                    className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    {uploading ? 'Uploading...' : 'Upload Multiple Images'}
                  </Label>
                </div>
              </div>

              {formData.content_type === "video" && (
                <div>
                  <Label className="font-futura-book">Video URL</Label>
                  <Input
                    type="url"
                    value={formData.media_url}
                    onChange={(e) => setFormData({...formData, media_url: e.target.value})}
                    placeholder="e.g. https://vimeo.com/12345678"
                  />
                  <p className="text-xs text-[var(--brand-gray)] mt-1 font-futura-book">
                    Paste a Vimeo, YouTube, or direct video URL (e.g., .mp4).
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="font-futura-book">Call to Action Text</Label>
                  <Input
                    value={formData.cta_text}
                    onChange={(e) => setFormData({...formData, cta_text: e.target.value})}
                    placeholder="Learn More, View Gallery, etc."
                  />
                </div>
                <div>
                  <Label className="font-futura-book">Call to Action URL</Label>
                  <Input
                    type="url"
                    value={formData.cta_url}
                    onChange={(e) => setFormData({...formData, cta_url: e.target.value})}
                    placeholder="https://example.com"
                  />
                </div>
              </div>

              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.featured}
                    onCheckedChange={(checked) => setFormData({...formData, featured: checked})}
                  />
                  <Label className="font-futura-book">Featured Headline</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.visible}
                    onCheckedChange={(checked) => setFormData({...formData, visible: checked})}
                  />
                  <Label className="font-futura-book">Visible on Dashboard</Label>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button 
                  type="submit" 
                  className="bg-[var(--brand-charcoal)] hover:bg-[var(--brand-charcoal)]/90"
                  disabled={uploading}
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Headline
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
              <div className="h-6 bg-gray-200 rounded mb-4"></div>
              <div className="h-4 bg-gray-200 rounded mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-2/3"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h4 className="font-futura text-lg font-medium text-[var(--brand-charcoal)] uppercase tracking-wider">
            Headlines
          </h4>
          <p className="font-futura-book text-sm text-[var(--brand-gray)] mt-1">
            Manage departmental headlines and featured content
          </p>
        </div>
        <Button
          onClick={() => {
            setIsCreating(true);
            setEditingHeadline(null); // Ensure no headline is being edited when creating a new one
          }}
          className="bg-[var(--brand-blush)] hover:bg-[var(--brand-blush)]/90"
        >
          <Plus className="w-4 h-4 mr-2" />
          ADD HEADLINE
        </Button>
      </div>

      {/* Department + Week Filters */}
      <Card className="bg-[var(--brand-soft)]/30 border-[var(--brand-gray)]/20">
        <CardContent className="p-4">
          <div className="flex items-center gap-4 flex-wrap">
            <Label className="font-futura text-sm text-[var(--brand-charcoal)] uppercase tracking-wider">
              FILTER BY DEPARTMENT:
            </Label>
            <div className="flex gap-2">
              <Button
                variant={selectedDepartment === "all" ? "default" : "outline"}
                onClick={() => setSelectedDepartment("all")}
                size="sm"
                className={`font-futura text-xs px-3 py-2 rounded-lg transition-all duration-200 ${
                  selectedDepartment === "all" 
                    ? "bg-[var(--brand-charcoal)] text-white shadow-md" 
                    : "hover:bg-[var(--brand-soft)] text-[var(--brand-gray)]"
                }`}
              >
                ALL ({headlines.length})
              </Button>
              {departments.map((dept) => {
                const count = headlines.filter(h => h.department === dept.value).length;
                return (
                  <Button
                    key={dept.value}
                    variant={selectedDepartment === dept.value ? "default" : "outline"}
                    onClick={() => setSelectedDepartment(dept.value)}
                    size="sm"
                    className={`font-futura text-xs px-3 py-2 rounded-lg transition-all duration-200 ${
                      selectedDepartment === dept.value 
                        ? "bg-[var(--brand-charcoal)] text-white shadow-md" 
                        : "hover:bg-[var(--brand-soft)] text-[var(--brand-gray)]"
                    }`}
                  >
                    {dept.label.toUpperCase()} ({count})
                  </Button>
                );
              })}
            </div>

            {/* NEW: Week filter select */}
            <div className="ml-auto flex items-center gap-2">
              <Label className="font-futura text-xs text-[var(--brand-gray)] uppercase tracking-wider">
                Week
              </Label>
              <Select value={selectedWeek} onValueChange={setSelectedWeek}>
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="All Weeks" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Weeks</SelectItem>
                  <SelectItem value="current">Current Week</SelectItem>
                  {weeks.map((w) => (
                    <SelectItem key={w.id} value={w.week_id}>{w.week_id}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <HeadlineUploader currentWeekId={currentWeekId} onUploadComplete={loadHeadlines} />

      <AnimatePresence>
        {isCreating && (
          <HeadlineForm
            onSave={handleSave}
            onCancel={() => setIsCreating(false)}
            weeks={weeks} // Pass weeks to the form
          />
        )}
      </AnimatePresence>

      <div className="grid gap-4">
        <AnimatePresence>
          {filteredHeadlines.map((headline, index) => (
            <motion.div
              key={headline.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2, delay: index * 0.05 }}
            >
              {editingHeadline?.id === headline.id ? (
                <HeadlineForm
                  headline={headline}
                  onSave={handleSave}
                  onCancel={() => setEditingHeadline(null)}
                  weeks={weeks} // Pass weeks to the form
                />
              ) : (
                <Card className={`border-[var(--brand-gray)]/20 hover:border-[var(--brand-blush)]/20 transition-colors ${
                  !headline.visible ? 'opacity-60 border-dashed' : ''
                }`}>
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-3">
                          <Badge 
                            variant="secondary" 
                            className="font-futura text-xs uppercase bg-[var(--brand-soft)] text-[var(--brand-charcoal)]"
                          >
                            {headline.department}
                          </Badge>
                          {headline.service_tag && (
                            <Badge className="bg-[var(--brand-blush)] text-white font-futura text-xs uppercase">
                              {headline.service_tag}
                            </Badge>
                          )}
                          {!headline.visible && (
                            <Badge variant="outline" className="font-futura text-xs text-gray-500">
                              HIDDEN
                            </Badge>
                          )}
                          {headline.week_id && (
                             <Badge variant="outline" className="font-futura text-xs text-gray-500">
                             WEEK: {headline.week_id}
                           </Badge>
                          )}
                        </div>
                        
                        <h5 className="font-tiemann text-lg font-medium text-[var(--brand-charcoal)] mb-1">
                          {headline.title}
                        </h5>
                        {headline.subtitle && (
                          <p className="font-futura-book text-sm text-[var(--brand-gray)] mb-2">
                            {headline.subtitle}
                          </p>
                        )}
                        
                        {headline.body && (
                          <div 
                            className="font-futura-book text-sm text-[var(--brand-gray)] mb-3 line-clamp-2"
                            dangerouslySetInnerHTML={{ __html: headline.body }} // Render rich text content
                          />
                        )}

                        {headline.media_url && headline.content_type === "image" && (
                          <div className="w-24 h-16 bg-gray-50 rounded-md my-2 overflow-hidden border">
                            <img src={headline.media_url} alt="Headline media" className="w-full h-full object-contain" />
                          </div>
                        )}
                        {headline.media_url && headline.content_type === "video" && (
                          <a href={headline.media_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-sm my-2 block">
                            View Video
                          </a>
                        )}
                        
                        {headline.cta_text && (
                          <p className="font-futura-book text-xs text-[var(--brand-blush)]">
                            CTA: {headline.cta_text}
                          </p>
                        )}
                        {/* Display carousel images (if any) */}
                        {headline.images && headline.images.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {headline.images.map((img, imgIndex) => (
                              <div key={imgIndex} className="w-16 h-12 bg-gray-50 rounded-md border overflow-hidden">
                                <img 
                                  src={img.url} 
                                  alt={img.alt || `Carousel image ${imgIndex + 1}`} 
                                  className="w-full h-full object-contain" 
                                />
                              </div>
                            ))}
                            <p className="font-futura-book text-xs text-[var(--brand-gray)] mt-1">
                              ({headline.images.length} carousel images)
                            </p>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-3 ml-6">
                        <div className="flex flex-col items-center gap-1">
                          <Switch
                            checked={headline.visible}
                            onCheckedChange={() => toggleVisibility(headline)}
                            size="sm"
                          />
                          <Label className="font-futura text-xs text-[var(--brand-gray)]">
                            VISIBLE
                          </Label>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingHeadline(headline);
                            setIsCreating(false);
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(headline.id)}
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

      {filteredHeadlines.length === 0 && !loading && (
        <Card className="border-dashed border-[var(--brand-gray)]/30">
          <CardContent className="p-12 text-center">
            <FileText className="w-12 h-12 text-[var(--brand-gray)]/30 mx-auto mb-4" />
            <p className="font-futura-book text-[var(--brand-gray)]">
              {selectedDepartment === "all" 
                ? "No headlines created yet. Click \"Add Headline\" or \"Bulk Upload\" to get started."
                : `No headlines found for ${departments.find(d => d.value === selectedDepartment)?.label} department.`
              }
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
