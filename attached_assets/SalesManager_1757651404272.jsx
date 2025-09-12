
import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2, GripVertical, Save, Target, Building, Globe, MapPin, Upload, Loader2, X } from "lucide-react";
import { Camera, Video, Music, Flower2, Calendar as CalendarIcon, Mail, Image as ImageIcon, Award } from "lucide-react";
import { SalesSection } from "@/api/entities";
import { UploadFile } from "@/api/integrations";

const colorTokens = [
  { value: "primary", label: "Primary (Blush)", color: "var(--brand-blush)" },
  { value: "teal", label: "Teal", color: "var(--brand-teal)" },
  { value: "charcoal", label: "Charcoal", color: "var(--brand-charcoal)" },
  { value: "gray", label: "Gray", color: "var(--brand-gray)" }
];

const years = [2025, 2026];
const markets = [
  { value: "mn", label: "Minnesota", icon: MapPin },
  { value: "national", label: "National", icon: Globe }
];

const suggestedServiceIcons = ["photography", "video", "dj", "floral", "planning", "photo_booth", "invitations"];
const suggestedVenueIcons = ["building", "map_pin", "award", "target"];

const EditableActual = ({ section, onUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [value, setValue] = useState(section.actual || 0);
  const inputRef = useRef(null);

  useEffect(() => {
    setValue(section.actual || 0); // Sync with prop changes from parent
  }, [section.actual]);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  const handleSave = async () => {
    setIsEditing(false);
    const intValue = parseInt(value, 10) || 0;
    if (intValue !== section.actual) {
      await onUpdate(section.id, { actual: intValue });
    } else {
      // If the value hasn't changed, just revert to display mode
      setValue(section.actual || 0);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
      setValue(section.actual || 0); // Revert to original value on escape
    }
  };

  if (isEditing) {
    return (
      <Input
        ref={inputRef}
        type="number"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={handleSave}
        onKeyDown={handleKeyDown}
        className="w-24 text-center font-tiemann text-lg p-1 h-auto"
      />
    );
  }

  return (
    <div
      className="font-tiemann text-lg font-bold text-[var(--brand-charcoal)] cursor-pointer hover:bg-gray-100 p-1 rounded-md transition-colors w-24 text-center"
      onClick={() => setIsEditing(true)}
      title="Click to edit"
    >
      {section.actual || 0}
    </div>
  );
};


const SectionForm = ({ section, onSave, onCancel, defaultYear, defaultMarket, defaultCategory }) => {
  const defaults = {
    label: "",
    section_id: "",
    category: defaultCategory || "service",
    year: defaultYear || new Date().getFullYear(),
    market: defaultMarket || "mn",
    goal: 0,
    actual: 0,
    color_token: "primary",
    visible: true,
    computed: false,
    image_url: "",
    images: [],
    icon_key: "auto",
    custom_icon_url: ""
  };

  // Ensure defaults apply even when editing existing records missing new fields
  const [formData, setFormData] = useState(() => ({
    ...defaults,
    ...(section || {})
  }));

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setUploadProgress("Uploading image...");

    try {
      const result = await UploadFile({ file });
      setFormData({ ...formData, image_url: result.file_url });
      setUploadProgress("Image uploaded successfully!");
      setTimeout(() => setUploadProgress(""), 2000);
    } catch (error) {
      console.error("Image upload failed:", error);
      setUploadProgress("Upload failed. Please try again.");
      setTimeout(() => setUploadProgress(""), 3000);
    } finally {
      setUploading(false);
    }
  };

  const removeImage = () => {
    setFormData({ ...formData, image_url: "" });
  };

  const handleMultipleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploading(true);
    setUploadProgress("Uploading images...");

    try {
      const uploadPromises = files.map(file => UploadFile({ file }));
      const results = await Promise.all(uploadPromises);
      
      const newImages = results.map((result, index) => ({
        url: result.file_url,
        alt: `${formData.label || 'Card'} - Image ${index + 1}`, // Provide a default alt if label is empty
        caption: ""
      }));

      setFormData(prevData => ({ 
        ...prevData, 
        images: [...(prevData.images || []), ...newImages] 
      }));
      
      setUploadProgress(`Successfully uploaded ${results.length} images!`);
      setTimeout(() => setUploadProgress(""), 2000);
    } catch (error) {
      console.error("Image upload failed:", error);
      setUploadProgress("Upload failed. Please try again.");
      setTimeout(() => setUploadProgress(""), 3000);
    } finally {
      setUploading(false);
    }
  };

  const removeCarouselImage = (index) => {
    const updatedImages = (formData.images || []).filter((_, i) => i !== index);
    setFormData({ ...formData, images: updatedImages });
  };

  const handleCustomIconUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadProgress("Uploading icon...");
    try {
      const result = await UploadFile({ file });
      setFormData((prev) => ({ ...prev, custom_icon_url: result.file_url, icon_key: "custom" }));
      setUploadProgress("Icon uploaded!");
      setTimeout(() => setUploadProgress(""), 1500);
    } catch (error) {
      console.error("Custom icon upload failed:", error);
      setUploadProgress("Upload failed. Please try again.");
      setTimeout(() => setUploadProgress(""), 3000);
    } finally {
      setUploading(false);
      if (e.target) e.target.value = null; // Clear the input so same file can be selected again
    }
  };

  const clearCustomIcon = () => setFormData((prev) => ({ ...prev, custom_icon_url: "", icon_key: "auto" }));
  const resetIconToAuto = () => setFormData((prev) => ({ ...prev, icon_key: "auto", custom_icon_url: "" }));

  const cycleIconSuggestion = () => {
    const pool = (formData.category === "venue") ? suggestedVenueIcons : suggestedServiceIcons;
    const currentKey = formData.icon_key;
    const idx = pool.indexOf(currentKey);
    const nextIndex = (idx >= 0 && idx < pool.length - 1) ? idx + 1 : 0;
    const next = pool[nextIndex];
    setFormData((prev) => ({ ...prev, icon_key: next, custom_icon_url: "" }));
  };

  const renderIconPreview = () => {
    if (formData.custom_icon_url) {
      return <img src={formData.custom_icon_url} alt="Custom icon" className="w-6 h-6 object-contain" />;
    }
    const map = {
      photography: Camera,
      photo_booth: ImageIcon,
      video: Video,
      dj: Music,
      floral: Flower2,
      planning: CalendarIcon,
      invitations: Mail,
      building: Building,
      map_pin: MapPin,
      award: Award,
      target: Target
    };
    const Icon = formData.icon_key && formData.icon_key !== "auto" ? map[formData.icon_key] : null;
    return Icon ? <Icon className="w-6 h-6 text-[var(--brand-charcoal)]" /> : <Target className="w-6 h-6 text-[var(--brand-gray)]/70" />;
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
      className="overflow-hidden mb-4"
    >
      <Card className="border-[var(--brand-blush)]/20">
        <CardHeader>
          <CardTitle className="font-futura text-lg">
            {section ? 'Edit Section' : 'New Section'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <Label className="font-futura-book">Section Label</Label>
                <Input
                  value={formData.label}
                  onChange={(e) => setFormData({...formData, label: e.target.value})}
                  placeholder="e.g., Photo, Aria"
                  required
                />
              </div>
              <div className="md:col-span-2">
                <Label className="font-futura-book">Section ID</Label>
                <Input
                  value={formData.section_id}
                  onChange={(e) => setFormData({...formData, section_id: e.target.value.toLowerCase().replace(/\s+/g, '_')})}
                  placeholder="e.g., photo_2025_mn (must be unique)"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="font-futura-book">Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({...formData, category: value})}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="service">Service</SelectItem>
                    <SelectItem value="venue">Venue</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="font-futura-book">Year</Label>
                <Select
                  value={String(formData.year)}
                  onValueChange={(value) => setFormData({...formData, year: parseInt(value)})}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {formData.category === 'service' && (
                <div>
                  <Label className="font-futura-book">Market</Label>
                  <Select
                    value={formData.market}
                    onValueChange={(value) => setFormData({...formData, market: value})}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {markets.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="font-futura-book">Goal</Label>
                <Input type="number" min="0" value={formData.goal} onChange={(e) => setFormData({...formData, goal: parseInt(e.target.value) || 0})} />
              </div>
              <div>
                <Label className="font-futura-book">Actual</Label>
                <Input type="number" min="0" value={formData.actual} onChange={(e) => setFormData({...formData, actual: parseInt(e.target.value) || 0})} />
              </div>
              <div>
                <Label className="font-futura-book">Color Theme</Label>
                <Select value={formData.color_token} onValueChange={(value) => setFormData({...formData, color_token: value})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {colorTokens.map((color) => (
                      <SelectItem key={color.value} value={color.value}>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color.color }}/>
                          {color.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Legacy Single Image Upload */}
            <div>
              <Label className="font-futura-book">Legacy Background Image (Optional)</Label>
              {formData.image_url ? (
                <div className="mt-2">
                  <div className="relative inline-block">
                    <img 
                      src={formData.image_url} 
                      alt="Card preview" 
                      className="w-32 h-20 object-cover rounded-lg border border-gray-200"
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
                </div>
              ) : (
                <div className="mt-2">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={uploading}
                    className="hidden"
                    id="image-upload"
                  />
                  <Label 
                    htmlFor="image-upload" 
                    className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    {uploading ? 'Uploading...' : 'Upload Single Image'}
                  </Label>
                </div>
              )}
            </div>

            {/* New Carousel Images Upload */}
            <div>
              <Label className="font-futura-book">Carousel Images (3-4 recommended)</Label>
              
              {/* Display existing carousel images */}
              {formData.images && formData.images.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2 mb-4">
                  {formData.images.map((img, index) => (
                    <div key={index} className="relative">
                      <img 
                        src={img.url} 
                        alt={img.alt} 
                        className="w-full h-20 object-cover rounded-lg border border-gray-200"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute -top-2 -right-2 w-6 h-6 rounded-full"
                        onClick={() => removeCarouselImage(index)}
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
                  id="carousel-images-upload"
                />
                <Label 
                  htmlFor="carousel-images-upload" 
                  className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  {uploading ? 'Uploading...' : 'Upload Multiple Images'}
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
            </div>

            {/* Icon & Branding Controls */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="font-futura-book">Current Icon Preview</Label>
                <div className="mt-2 inline-flex items-center gap-3 px-3 py-2 rounded-lg border border-gray-200 bg-white">
                  {renderIconPreview()}
                  <span className="font-futura-book text-sm text-[var(--brand-gray)]">
                    {formData.custom_icon_url
                      ? 'Custom'
                      : (!formData.icon_key || formData.icon_key === 'auto'
                          ? 'Auto-detect'
                          : String(formData.icon_key).replace('_',' '))}
                  </span>
                </div>
              </div>
              <div className="flex flex-col">
                <Label className="font-futura-book">Suggestions</Label>
                <div className="mt-2 flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={cycleIconSuggestion}
                    className="font-futura text-xs"
                    disabled={uploading}
                  >
                    Cycle Suggestion
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetIconToAuto}
                    className="font-futura text-xs"
                  >
                    Reset to Auto
                  </Button>
                </div>
              </div>
              <div>
                <Label className="font-futura-book">Upload Custom Icon</Label>
                <div className="mt-2">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    id="custom-icon-upload"
                    onChange={handleCustomIconUpload}
                    disabled={uploading}
                  />
                  <Label 
                    htmlFor="custom-icon-upload"
                    className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    {uploading ? 'Uploading...' : 'Upload Icon'}
                  </Label>
                  {formData.custom_icon_url && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="ml-2"
                      onClick={clearCustomIcon}
                    >
                      Remove
                    </Button>
                  )}
                  <p className="text-xs text-[var(--brand-gray)] mt-1">PNG/SVG, 32–64px recommended, transparent background.</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2"><Switch checked={formData.visible} onCheckedChange={(checked) => setFormData({...formData, visible: checked})}/><Label className="font-futura-book">Visible</Label></div>
              <div className="flex items-center gap-2"><Switch checked={formData.computed} onCheckedChange={(checked) => setFormData({...formData, computed: checked})}/><Label className="font-futura-book">Computed</Label></div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="submit" className="bg-[var(--brand-charcoal)] hover:bg-[var(--brand-charcoal)]/90" disabled={uploading}>
                <Save className="w-4 h-4 mr-2" />Save
              </Button>
              <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
};

const SectionList = ({ sections, onEdit, onDelete, onToggleVisibility, onUpdateActual }) => (
  <div className="grid gap-4">
    <AnimatePresence>
      {sections.map((section, index) => (
        <motion.div
          key={section.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.2, delay: index * 0.05 }}
        >
          <Card className={`transition-all duration-200 ${section.visible ? 'border-[var(--brand-gray)]/20' : 'border-[var(--brand-gray)]/10 opacity-60'}`}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <GripVertical className="w-5 h-5 text-[var(--brand-gray)]/40 cursor-grab" />
                  <div>
                    <h5 className="font-futura font-medium text-[var(--brand-charcoal)]">{section.label}</h5>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="font-futura-book text-xs text-[var(--brand-gray)]">{section.section_id}</p>
                      {section.category === 'service' && <Badge variant="outline" className="text-xs">{section.market?.toUpperCase()}</Badge>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  {section.image_url && (
                    <img 
                      src={section.image_url} 
                      alt={section.label} 
                      className="w-20 h-12 object-cover rounded-md border border-gray-200" 
                    />
                  )}
                  <div className="grid grid-cols-2 gap-4 text-center w-48">
                    <div><p className="font-futura text-xs text-[var(--brand-gray)] uppercase tracking-wider mb-1">GOAL</p><p className="font-tiemann text-lg font-bold text-[var(--brand-charcoal)]">{section.goal || 0}</p></div>
                    <div>
                      <p className="font-futura text-xs text-[var(--brand-gray)] uppercase tracking-wider mb-1">ACTUAL</p>
                      <EditableActual section={section} onUpdate={onUpdateActual} />
                    </div>
                  </div>
                  <Switch checked={section.visible} onCheckedChange={() => onToggleVisibility(section)} />
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => onEdit(section)}>Edit</Button>
                    <Button variant="outline" size="sm" onClick={() => onDelete(section.id)} className="text-red-600 hover:text-red-700 hover:bg-red-50"><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </AnimatePresence>
  </div>
);

export default function SalesManager() {
  const [allSections, setAllSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingSection, setEditingSection] = useState(null);
  const [creatingCategory, setCreatingCategory] = useState(null);
  
  const [serviceYear, setServiceYear] = useState(2025);
  const [serviceMarket, setServiceMarket] = useState("mn");
  const [venueYear, setVenueYear] = useState(2025);

  useEffect(() => {
    loadSections();
  }, []);

  const loadSections = async () => {
    setLoading(true);
    const data = await SalesSection.list("order");
    setAllSections(data);
    setLoading(false);
  };

  const handleSave = async (sectionData) => {
    if (editingSection) {
      await SalesSection.update(editingSection.id, sectionData);
    } else {
      await SalesSection.create({
        ...sectionData,
        order: Math.max(...allSections.map(s => s.order || 0), 0) + 1
      });
    }
    setEditingSection(null);
    setCreatingCategory(null);
    loadSections();
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this section?")) {
      await SalesSection.delete(id);
      loadSections();
    }
  };

  const toggleVisibility = async (section) => {
    await SalesSection.update(section.id, { visible: !section.visible });
    loadSections();
  };
  
  const handleUpdateActual = async (id, data) => {
    // Optimistic update
    setAllSections(prevSections =>
      prevSections.map(s => (s.id === id ? { ...s, ...data } : s))
    );
    await SalesSection.update(id, data);
    // No need to call loadSections() due to optimistic update, which feels faster
  };

  const handleCreate = (category) => {
    setCreatingCategory(category);
    setEditingSection(null);
  };
  
  const handleCancel = () => {
    setCreatingCategory(null);
    setEditingSection(null);
  };
  
  const handleEdit = (section) => {
    setEditingSection(section);
    setCreatingCategory(null);
  }

  // Fixed filtering logic to handle records without market field
  const serviceSections = allSections.filter(s => {
    if (s.category !== 'service' || s.year !== serviceYear) return false;
    // If market field doesn't exist, default to 'mn' for backward compatibility
    const sectionMarket = s.market || 'mn';
    return sectionMarket === serviceMarket;
  });
  
  const venueSections = allSections.filter(s => s.category === 'venue' && s.year === venueYear);

  if (loading) return (
    <div className="flex items-center justify-center p-8">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--brand-blush)] mx-auto mb-4"></div>
        <p className="font-futura-book text-[var(--brand-gray)]">Loading sections...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Bellagala Services */}
      <Card className="border-stone-200/60">
        <CardHeader className="border-b border-stone-200/60">
          <div className="flex justify-between items-center">
            <div>
              <h4 className="font-futura text-lg font-medium text-[var(--brand-charcoal)] uppercase tracking-wider">Bellagala Services</h4>
              <p className="font-futura-book text-sm text-[var(--brand-gray)] mt-1">Manage weekly performance for services by market and year.</p>
            </div>
            <div className="flex items-center gap-2">
              <Select value={String(serviceYear)} onValueChange={(v) => setServiceYear(parseInt(v))}>
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>{years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
              </Select>
              <Select value={serviceMarket} onValueChange={setServiceMarket}>
                <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                <SelectContent>{markets.map(m => <SelectItem key={m.value} value={m.value}><div className="flex items-center gap-2"><m.icon className="w-4 h-4" />{m.label}</div></SelectItem>)}</SelectContent>
              </Select>
              <Button onClick={() => handleCreate('service')} className="bg-[var(--brand-blush)] hover:bg-[var(--brand-blush)]/90"><Plus className="w-4 h-4 mr-2" />Add Service</Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <AnimatePresence>
            {creatingCategory === 'service' && (
              <SectionForm onSave={handleSave} onCancel={handleCancel} defaultCategory="service" defaultYear={serviceYear} defaultMarket={serviceMarket} />
            )}
            {editingSection && editingSection.category === 'service' && (
              <SectionForm section={editingSection} onSave={handleSave} onCancel={handleCancel} />
            )}
          </AnimatePresence>
          {serviceSections.length > 0 ? (
            <SectionList sections={serviceSections} onEdit={handleEdit} onDelete={handleDelete} onToggleVisibility={toggleVisibility} onUpdateActual={handleUpdateActual} />
          ) : (
            <div className="text-center py-12 border border-dashed rounded-lg"><p className="text-gray-500">No service sections found for {serviceYear} in {serviceMarket.toUpperCase()}.</p></div>
          )}
        </CardContent>
      </Card>

      {/* Bellagala Venues */}
      <Card className="border-stone-200/60">
        <CardHeader className="border-b border-stone-200/60">
          <div className="flex justify-between items-center">
            <div>
              <h4 className="font-futura text-lg font-medium text-[var(--brand-charcoal)] uppercase tracking-wider">Bellagala Venues</h4>
              <p className="font-futura-book text-sm text-[var(--brand-gray)] mt-1">Manage weekly performance for venues by year.</p>
            </div>
            <div className="flex items-center gap-2">
              <Select value={String(venueYear)} onValueChange={(v) => setVenueYear(parseInt(v))}>
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>{years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
              </Select>
              <Button onClick={() => handleCreate('venue')} className="bg-[var(--brand-blush)] hover:bg-[var(--brand-blush)]/90"><Plus className="w-4 h-4 mr-2" />Add Venue</Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <AnimatePresence>
            {creatingCategory === 'venue' && (
              <SectionForm onSave={handleSave} onCancel={handleCancel} defaultCategory="venue" defaultYear={venueYear} />
            )}
            {editingSection && editingSection.category === 'venue' && (
              <SectionForm section={editingSection} onSave={handleSave} onCancel={handleCancel} />
            )}
          </AnimatePresence>
          {venueSections.length > 0 ? (
            <SectionList sections={venueSections} onEdit={handleEdit} onDelete={handleDelete} onToggleVisibility={toggleVisibility} onUpdateActual={handleUpdateActual} />
          ) : (
            <div className="text-center py-12 border border-dashed rounded-lg"><p className="text-gray-500">No venue sections found for {venueYear}.</p></div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
