import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { 
  FileText, 
  Star, 
  BarChart3, 
  Calendar, 
  Upload,
  Save,
  X
} from 'lucide-react';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
  contentType: 'headline' | 'review' | 'sales' | 'week';
}

export default function AdminModal({ isOpen, onClose, mode, contentType }: AdminModalProps) {
  const [activeTab, setActiveTab] = useState('basic');
  const [formData, setFormData] = useState({
    title: '',
    subtitle: '',
    content: '',
    department: 'sales',
    featured: false,
    visible: true
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log(`${mode} ${contentType} triggered:`, formData);
    onClose();
  };

  const contentTitle = {
    headline: 'Headline',
    review: 'Review', 
    sales: 'Sales Metric',
    week: 'Week Period'
  }[contentType];

  const Icon = {
    headline: FileText,
    review: Star,
    sales: BarChart3,
    week: Calendar
  }[contentType];

  return (
    <AnimatePresence>
      {isOpen && (
        <Dialog open={isOpen} onOpenChange={onClose}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
            >
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-xl">
                  <Icon className="w-5 h-5 text-brand-purple" />
                  {mode === 'create' ? 'Create' : 'Edit'} {contentTitle}
                </DialogTitle>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="mt-6">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="basic" className="flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      Basic Info
                    </TabsTrigger>
                    <TabsTrigger value="content" className="flex items-center gap-2">
                      <Upload className="w-4 h-4" />
                      Content
                    </TabsTrigger>
                    <TabsTrigger value="settings" className="flex items-center gap-2">
                      <Badge className="w-4 h-4" />
                      Settings
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="basic" className="space-y-4 mt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="title">Title</Label>
                        <Input
                          id="title"
                          placeholder="Enter headline title..."
                          value={formData.title}
                          onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label htmlFor="subtitle">Subtitle</Label>
                        <Input
                          id="subtitle"
                          placeholder="Optional subtitle..."
                          value={formData.subtitle}
                          onChange={(e) => setFormData(prev => ({ ...prev, subtitle: e.target.value }))}
                          className="mt-1"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="department">Department</Label>
                      <Select 
                        value={formData.department} 
                        onValueChange={(value) => setFormData(prev => ({ ...prev, department: value }))}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="wow-factors">Wow Factors</SelectItem>
                          <SelectItem value="sales">Sales</SelectItem>
                          <SelectItem value="marketing">Marketing</SelectItem>
                          <SelectItem value="operations">Operations</SelectItem>
                          <SelectItem value="hr">HR</SelectItem>
                          <SelectItem value="company">Company</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </TabsContent>

                  <TabsContent value="content" className="space-y-4 mt-6">
                    <div>
                      <Label htmlFor="content">Content</Label>
                      <Textarea
                        id="content"
                        placeholder="Enter your content here..."
                        value={formData.content}
                        onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                        className="mt-1 min-h-[200px]"
                      />
                    </div>

                    <div className="border-2 border-dashed border-gray-200 rounded-lg p-8 text-center">
                      <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-600">
                        Drag & drop media files here or click to browse
                      </p>
                      <Button variant="outline" size="sm" className="mt-2">
                        Choose Files
                      </Button>
                    </div>
                  </TabsContent>

                  <TabsContent value="settings" className="space-y-6 mt-6">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <Label htmlFor="featured">Featured Content</Label>
                        <p className="text-sm text-muted-foreground">
                          Mark this as a wow factor or featured item
                        </p>
                      </div>
                      <Switch
                        id="featured"
                        checked={formData.featured}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, featured: checked }))}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <Label htmlFor="visible">Visible</Label>
                        <p className="text-sm text-muted-foreground">
                          Show this content to all users
                        </p>
                      </div>
                      <Switch
                        id="visible"
                        checked={formData.visible}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, visible: checked }))}
                      />
                    </div>

                    {formData.featured && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="bg-yellow-50 border border-yellow-200 rounded-lg p-4"
                      >
                        <p className="text-sm text-yellow-800">
                          ✨ This content will be displayed with special highlighting as a Wow Factor!
                        </p>
                      </motion.div>
                    )}
                  </TabsContent>
                </Tabs>

                <div className="flex justify-between mt-8 pt-6 border-t">
                  <Button type="button" variant="outline" onClick={onClose}>
                    <X className="w-4 h-4 mr-2" />
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-brand-purple hover:bg-brand-purple-light">
                    <Save className="w-4 h-4 mr-2" />
                    {mode === 'create' ? 'Create' : 'Save Changes'}
                  </Button>
                </div>
              </form>
            </motion.div>
          </DialogContent>
        </Dialog>
      )}
    </AnimatePresence>
  );
}