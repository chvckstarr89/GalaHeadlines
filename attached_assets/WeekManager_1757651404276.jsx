
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2, Save, Calendar, Eye } from "lucide-react";
import { WeekPeriod } from "@/api/entities";
import { format } from "date-fns";
import { Textarea } from "@/components/ui/textarea";

export default function WeekManager() {
  const [weeks, setWeeks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingWeek, setEditingWeek] = useState(null);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    loadWeeks();
  }, []);

  const loadWeeks = async () => {
    const data = await WeekPeriod.list("-start_date");
    setWeeks(data);
    setLoading(false);
  };

  const handleSave = async (weekData) => {
    // Generate week_id from start date if not provided
    if (!weekData.week_id) {
      const startDate = new Date(weekData.start_date);
      const year = startDate.getFullYear();
      const week = Math.ceil(((startDate - new Date(year, 0, 1)) / 86400000 + 1) / 7);
      weekData.week_id = `${year}-W${week.toString().padStart(2, '0')}`;
    }

    if (editingWeek) {
      await WeekPeriod.update(editingWeek.id, weekData);
    } else {
      await WeekPeriod.create(weekData);
    }
    setEditingWeek(null);
    setIsCreating(false);
    loadWeeks();
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this week period?")) {
      await WeekPeriod.delete(id);
      loadWeeks();
    }
  };

  const togglePublished = async (week) => {
    await WeekPeriod.update(week.id, { published: !week.published });
    loadWeeks();
  };

  const setCurrent = async (week) => {
    // Set all weeks to not current first
    await Promise.all(weeks.map(w => 
      WeekPeriod.update(w.id, { current: false })
    ));
    // Set this week as current
    await WeekPeriod.update(week.id, { current: true });
    loadWeeks();
  };

  const WeekForm = ({ week, onSave, onCancel }) => {
    const [formData, setFormData] = useState(week || {
      week_id: "",
      start_date: "",
      end_date: "",
      published: false,
      current: false,
      quote: "",
      quote_author: ""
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
              {week ? 'Edit Week Period' : 'New Week Period'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label className="font-futura-book">Week ID</Label>
                <Input
                  value={formData.week_id}
                  onChange={(e) => setFormData({...formData, week_id: e.target.value})}
                  placeholder="e.g., 2025-W01"
                />
                <p className="font-futura-book text-xs text-[var(--brand-gray)] mt-1">
                  Leave blank to auto-generate from start date
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="font-futura-book">Start Date</Label>
                  <Input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({...formData, start_date: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <Label className="font-futura-book">End Date</Label>
                  <Input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({...formData, end_date: e.target.value})}
                    required
                  />
                </div>
              </div>

              {/* NEW: Weekly Quote fields */}
              <div>
                <Label className="font-futura-book">Weekly Quote</Label>
                <Textarea
                  value={formData.quote}
                  onChange={(e) => setFormData({ ...formData, quote: e.target.value })}
                  placeholder='e.g., "Success is not final; failure is not fatal..."'
                  rows={3}
                />
              </div>
              <div>
                <Label className="font-futura-book">Quote Author</Label>
                <Input
                  value={formData.quote_author}
                  onChange={(e) => setFormData({ ...formData, quote_author: e.target.value })}
                  placeholder="— Winston Churchill"
                />
              </div>

              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.published}
                    onCheckedChange={(checked) => setFormData({...formData, published: checked})}
                  />
                  <Label className="font-futura-book">Published</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.current}
                    onCheckedChange={(checked) => setFormData({...formData, current: checked})}
                  />
                  <Label className="font-futura-book">Current Week</Label>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button 
                  type="submit" 
                  className="bg-[var(--brand-charcoal)] hover:bg-[var(--brand-charcoal)]/90"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Week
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
            Week Periods
          </h4>
          <p className="font-futura-book text-sm text-[var(--brand-gray)] mt-1">
            Manage weekly periods and publishing status
          </p>
        </div>
        <Button
          onClick={() => setIsCreating(true)}
          className="bg-[var(--brand-blush)] hover:bg-[var(--brand-blush)]/90"
        >
          <Plus className="w-4 h-4 mr-2" />
          ADD WEEK
        </Button>
      </div>

      <AnimatePresence>
        {isCreating && (
          <WeekForm
            onSave={handleSave}
            onCancel={() => setIsCreating(false)}
          />
        )}
      </AnimatePresence>

      <div className="grid gap-4">
        <AnimatePresence>
          {weeks.map((week, index) => (
            <motion.div
              key={week.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2, delay: index * 0.05 }}
            >
              {editingWeek?.id === week.id ? (
                <WeekForm
                  week={week}
                  onSave={handleSave}
                  onCancel={() => setEditingWeek(null)}
                />
              ) : (
                <Card className={`border-[var(--brand-gray)]/20 hover:border-[var(--brand-blush)]/20 transition-colors ${
                  week.current ? 'ring-2 ring-[var(--brand-blush)]/20' : ''
                }`}>
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <h5 className="font-futura font-medium text-lg text-[var(--brand-charcoal)]">
                            {week.week_id}
                          </h5>
                          {week.current && (
                            <Badge className="bg-[var(--brand-teal)] text-white font-futura text-xs">
                              CURRENT
                            </Badge>
                          )}
                          {week.published ? (
                            <Badge className="bg-green-100 text-green-800 font-futura text-xs">
                              PUBLISHED
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="font-futura text-xs">
                              DRAFT
                            </Badge>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-[var(--brand-gray)]">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            <span className="font-futura-book">
                              {format(new Date(week.start_date), 'MMM d, yyyy')} - {format(new Date(week.end_date), 'MMM d, yyyy')}
                            </span>
                          </div>
                        </div>
                        {/* NEW: Quote preview */}
                        {week.quote && (
                          <div className="mt-3">
                            <p className="font-futura-book text-sm text-[var(--brand-charcoal)] italic">
                              “{week.quote}”
                            </p>
                            {week.quote_author && (
                              <p className="font-futura-book text-xs text-[var(--brand-gray)] mt-1">
                                — {week.quote_author}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2 ml-6">
                        {!week.current && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrent(week)}
                            className="font-futura text-xs"
                          >
                            SET CURRENT
                          </Button>
                        )}
                        <Switch
                          checked={week.published}
                          onCheckedChange={() => togglePublished(week)}
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingWeek(week)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(week.id)}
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

      {weeks.length === 0 && !loading && (
        <Card className="border-dashed border-[var(--brand-gray)]/30">
          <CardContent className="p-12 text-center">
            <Calendar className="w-12 h-12 text-[var(--brand-gray)]/30 mx-auto mb-4" />
            <p className="font-futura-book text-[var(--brand-gray)]">
              No week periods configured yet. Click "Add Week" to get started.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
