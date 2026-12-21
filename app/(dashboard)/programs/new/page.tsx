"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/types";
import { ArrowLeft, Infinity, Calendar } from "lucide-react";
import { ImageUpload } from "@/components/ui/image-upload";

type Category = Tables<"training_categories">;
type Coach = Tables<"coaches">;

export default function NewProgramPage() {
  const router = useRouter();
  const supabase = createClient();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    type: "fixed" as "fixed" | "infinity",
    category_id: "",
    difficulty: "intermediate",
    coach_id: "",
    duration_weeks: 12,
    workouts_per_week: 4,
    thumbnail_url: "",
    is_premium: false,
    is_active: true,
    price: 0,
  });

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data } = await supabase
        .from("training_categories")
        .select("*")
        .order("display_order");
      return data as Category[];
    },
  });

  const { data: coaches } = useQuery({
    queryKey: ["coaches"],
    queryFn: async () => {
      const { data } = await supabase.from("coaches").select("*").order("name");
      return data as Coach[];
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const { error } = await (supabase.from("programs") as any).insert({
        title: formData.title,
        description: formData.description || null,
        type: formData.type,
        category_id: formData.category_id || null,
        difficulty: formData.difficulty,
        coach_id: formData.coach_id || null,
        duration_weeks: formData.type === "fixed" ? formData.duration_weeks : null,
        workouts_per_week: formData.workouts_per_week || null,
        thumbnail_url: formData.thumbnail_url || null,
        is_premium: formData.is_premium,
        is_active: formData.is_active,
        price: formData.price || 0,
      });

      if (error) throw error;

      router.push("/programs");
    } catch (error) {
      console.error("Error creating program:", error);
      alert("Error creating program. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-full bg-slate-50 p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => router.push("/programs")}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-white border border-slate-200 transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Create Program</h1>
          <p className="text-slate-500 mt-1">Add a new fitness program</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="max-w-2xl space-y-6">
          {/* Program Type Selection */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Program Type</h2>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, type: "fixed" })}
                className={`p-4 rounded-xl border-2 text-left transition-all ${
                  formData.type === "fixed"
                    ? "border-primary-500 bg-primary-50"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center mb-3">
                  <Calendar className={`h-5 w-5 ${formData.type === "fixed" ? "text-primary-500" : "text-slate-500"}`} />
                </div>
                <p className="font-semibold text-slate-900">Fixed Duration</p>
                <p className="text-sm text-slate-500 mt-1">
                  Set duration with structured weekly workouts
                </p>
              </button>

              <button
                type="button"
                onClick={() => setFormData({ ...formData, type: "infinity" })}
                className={`p-4 rounded-xl border-2 text-left transition-all ${
                  formData.type === "infinity"
                    ? "border-primary-500 bg-primary-50"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center mb-3">
                  <Infinity className={`h-5 w-5 ${formData.type === "infinity" ? "text-primary-500" : "text-slate-500"}`} />
                </div>
                <p className="font-semibold text-slate-900">Infinity</p>
                <p className="text-sm text-slate-500 mt-1">
                  Ongoing program with daily workouts added
                </p>
              </button>
            </div>
          </div>

          {/* Program Details */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-5">Program Details</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Title *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., 12-Week Strength Builder"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe what this program offers..."
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Category
                  </label>
                  <select
                    value={formData.category_id}
                    onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                  >
                    <option value="">Select category</option>
                    {categories?.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Difficulty
                  </label>
                  <select
                    value={formData.difficulty}
                    onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
              </div>

              {formData.type === "fixed" && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Duration (weeks)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={52}
                      value={formData.duration_weeks}
                      onChange={(e) =>
                        setFormData({ ...formData, duration_weeks: parseInt(e.target.value) || 12 })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Workouts per Week
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={7}
                      value={formData.workouts_per_week}
                      onChange={(e) =>
                        setFormData({ ...formData, workouts_per_week: parseInt(e.target.value) || 4 })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Coach
                </label>
                <select
                  value={formData.coach_id}
                  onChange={(e) => setFormData({ ...formData, coach_id: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                >
                  <option value="">Select coach</option>
                  {coaches?.map((coach) => (
                    <option key={coach.id} value={coach.id}>
                      {coach.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Thumbnail
                </label>
                <ImageUpload
                  bucket="programs"
                  value={formData.thumbnail_url}
                  onChange={(url) => setFormData({ ...formData, thumbnail_url: url || "" })}
                  onUploading={setUploading}
                  aspectRatio="16/9"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Price (EUR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) =>
                    setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none"
                />
                <p className="mt-1 text-xs text-slate-500">
                  0 = included in the membership. A price above 0 locks the
                  program until the user buys it.
                </p>
              </div>

              <div className="flex items-center gap-6 pt-2">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="premium"
                    checked={formData.is_premium}
                    onChange={(e) => setFormData({ ...formData, is_premium: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-500"
                  />
                  <label htmlFor="premium" className="text-sm font-medium text-slate-700">
                    Premium program
                  </label>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-500"
                  />
                  <label htmlFor="active" className="text-sm font-medium text-slate-700">
                    Active (visible to users)
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-4">
            <button
              type="button"
              onClick={() => router.push("/programs")}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading || !formData.title}
              className="px-6 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create Program"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
