"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { Plus, Sparkles, X, Trash2, Calendar, Dumbbell, UtensilsCrossed, BookOpen, Trophy } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface FeaturedContent {
  id: string;
  content_type: string;
  content_id: string;
  title: string | null;
  scheduled_date: string;
  position: string;
  is_active: boolean;
  created_at: string;
}

interface ContentOption {
  id: string;
  title: string;
}

const CONTENT_TYPES = [
  { value: "workout", label: "Workout", icon: Dumbbell },
  { value: "recipe", label: "Recipe", icon: UtensilsCrossed },
  { value: "program", label: "Program", icon: BookOpen },
  { value: "challenge", label: "Challenge", icon: Trophy },
];

export default function FeaturedPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const supabase = createClient();

  const { data: featured, isLoading } = useQuery({
    queryKey: ["featured-content"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("featured_content")
        .select("*")
        .order("scheduled_date", { ascending: true });
      if (error) throw error;
      return data as FeaturedContent[];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("featured_content").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["featured-content"] });
      setDeleteId(null);
    },
  });

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
  };

  // Group by date
  const today = new Date().toISOString().split("T")[0];
  const todaysFeatured = featured?.filter((f) => f.scheduled_date === today);
  const upcomingFeatured = featured?.filter((f) => f.scheduled_date > today);
  const pastFeatured = featured?.filter((f) => f.scheduled_date < today);

  const getIcon = (type: string) => {
    const found = CONTENT_TYPES.find((t) => t.value === type);
    return found ? found.icon : Sparkles;
  };

  return (
    <div className="min-h-full bg-slate-50 p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Featured Content</h1>
          <p className="text-slate-500 mt-1">Schedule daily featured content for the home screen</p>
        </div>
        <button
          onClick={() => setIsDialogOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors"
        >
          <Plus className="h-5 w-5" />
          Schedule Content
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Today */}
          {todaysFeatured && todaysFeatured.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
                  <Sparkles className="h-4 w-4 text-green-600" />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">Today's Featured</h2>
              </div>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {todaysFeatured.map((item) => {
                  const Icon = getIcon(item.content_type);
                  return (
                    <div key={item.id} className="bg-white rounded-2xl border-2 border-green-200 p-5">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
                            <Icon className="h-5 w-5 text-green-600" />
                          </div>
                          <div>
                            <p className="text-xs text-green-600 font-medium uppercase">{item.content_type}</p>
                            <h3 className="font-semibold text-slate-900">{item.title || "Untitled"}</h3>
                          </div>
                        </div>
                        <button
                          onClick={() => setDeleteId(item.id)}
                          className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-sm text-slate-500">Position: {item.position}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Upcoming */}
          {upcomingFeatured && upcomingFeatured.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Calendar className="h-4 w-4 text-blue-600" />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">Upcoming</h2>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      <th className="text-left px-6 py-3 text-sm font-semibold text-slate-600">Date</th>
                      <th className="text-left px-6 py-3 text-sm font-semibold text-slate-600">Type</th>
                      <th className="text-left px-6 py-3 text-sm font-semibold text-slate-600">Title</th>
                      <th className="text-left px-6 py-3 text-sm font-semibold text-slate-600">Position</th>
                      <th className="text-right px-6 py-3 text-sm font-semibold text-slate-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {upcomingFeatured.map((item) => {
                      const Icon = getIcon(item.content_type);
                      return (
                        <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="px-6 py-4 text-slate-600">{formatDate(item.scheduled_date)}</td>
                          <td className="px-6 py-4">
                            <span className="flex items-center gap-2">
                              <Icon className="h-4 w-4 text-slate-400" />
                              <span className="capitalize text-slate-600">{item.content_type}</span>
                            </span>
                          </td>
                          <td className="px-6 py-4 text-slate-900 font-medium">{item.title || "Untitled"}</td>
                          <td className="px-6 py-4 text-slate-600 capitalize">{item.position}</td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => setDeleteId(item.id)}
                              className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Past */}
          {pastFeatured && pastFeatured.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                  <Calendar className="h-4 w-4 text-slate-400" />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">Past ({pastFeatured.length})</h2>
              </div>
              <p className="text-slate-500 text-sm">
                {pastFeatured.length} items previously featured
              </p>
            </section>
          )}

          {/* Empty */}
          {featured?.length === 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto mb-4">
                <Sparkles className="h-8 w-8 text-primary-300" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">No featured content</h3>
              <p className="text-slate-500 mb-6">Schedule content to appear on the home screen</p>
            </div>
          )}
        </div>
      )}

      {/* Dialog */}
      {isDialogOpen && (
        <FeaturedDialog
          onClose={handleCloseDialog}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["featured-content"] });
            handleCloseDialog();
          }}
        />
      )}

      {/* Delete Confirmation */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Remove Featured Content</h3>
            <p className="text-slate-500 mb-6">Remove this from the featured schedule?</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50">
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(deleteId)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-medium disabled:opacity-50"
              >
                {deleteMutation.isPending ? "Removing..." : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FeaturedDialog({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) {
  const supabase = createClient();
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    content_type: "workout",
    content_id: "",
    title: "",
    scheduled_date: new Date().toISOString().split("T")[0],
    position: "home",
  });

  const { data: contentOptions } = useQuery({
    queryKey: ["content-options", formData.content_type],
    queryFn: async () => {
      const table = formData.content_type === "workout" ? "workouts" :
                    formData.content_type === "recipe" ? "recipes" :
                    formData.content_type === "program" ? "programs" :
                    "daily_challenges";

      const { data, error } = await supabase
        .from(table)
        .select("id, title")
        .order("title")
        .limit(100);
      if (error) throw error;
      return data as ContentOption[];
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const selectedContent = contentOptions?.find((c) => c.id === formData.content_id);

      const { error } = await (supabase.from("featured_content") as any).insert({
        content_type: formData.content_type,
        content_id: formData.content_id,
        title: formData.title || selectedContent?.title || null,
        scheduled_date: formData.scheduled_date,
        position: formData.position,
      });
      if (error) throw error;
      onSuccess();
    } catch (error) {
      console.error("Error saving featured content:", error);
      alert("Error scheduling content");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-xl font-bold text-slate-900">Schedule Featured Content</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Content Type</label>
            <select
              value={formData.content_type}
              onChange={(e) => setFormData({ ...formData, content_type: e.target.value, content_id: "" })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none bg-white"
            >
              {CONTENT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Select Content *</label>
            <select
              value={formData.content_id}
              onChange={(e) => setFormData({ ...formData, content_id: e.target.value })}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none bg-white"
            >
              <option value="">Choose {formData.content_type}...</option>
              {contentOptions?.map((option) => (
                <option key={option.id} value={option.id}>{option.title}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Custom Title (optional)</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Override display title..."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Date *</label>
            <input
              type="date"
              value={formData.scheduled_date}
              onChange={(e) => setFormData({ ...formData, scheduled_date: e.target.value })}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Position</label>
            <select
              value={formData.position}
              onChange={(e) => setFormData({ ...formData, position: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none bg-white"
            >
              <option value="home">Home Screen</option>
              <option value="workouts">Workouts Tab</option>
              <option value="nutrition">Nutrition Tab</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !formData.content_id}
              className="px-6 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold disabled:opacity-50"
            >
              {saving ? "Scheduling..." : "Schedule"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
