"use client";

import { useState } from "react";
import Image from "next/image";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/types";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Dumbbell,
  Video,
  X,
} from "lucide-react";
import { ImageUpload } from "@/components/ui/image-upload";

type Exercise = Tables<"exercises">;

export default function ExercisesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMuscle, setFilterMuscle] = useState<string>("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const supabase = createClient();

  const { data: exercises, isLoading } = useQuery({
    queryKey: ["exercises"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("exercises")
        .select("*")
        .order("name");
      if (error) throw error;
      return data as Exercise[];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase.from("exercises") as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["exercises"] });
      setDeleteId(null);
    },
  });

  // Get unique muscle groups for filter
  const muscleGroups = Array.from(
    new Set(exercises?.flatMap((ex) => ex.target_muscles || []) || [])
  ).sort();

  const filteredExercises = exercises?.filter((ex) => {
    const matchesSearch =
      ex.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ex.target_muscles?.some((m) =>
        m.toLowerCase().includes(searchQuery.toLowerCase())
      );
    const matchesMuscle =
      filterMuscle === "all" || ex.target_muscles?.includes(filterMuscle);
    return matchesSearch && matchesMuscle;
  });

  const handleEdit = (exercise: Exercise) => {
    setEditingExercise(exercise);
    setIsDialogOpen(true);
  };

  const handleCreate = () => {
    setEditingExercise(null);
    setIsDialogOpen(true);
  };

  return (
    <div className="min-h-full bg-slate-50 p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Exercise Library</h1>
          <p className="text-slate-500 mt-1">Manage your exercise database</p>
        </div>
        <button
          onClick={handleCreate}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Exercise
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search exercises..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors bg-white"
          />
        </div>
        <select
          value={filterMuscle}
          onChange={(e) => setFilterMuscle(e.target.value)}
          className="px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors bg-white text-slate-700"
        >
          <option value="all">All Muscles</option>
          {muscleGroups.map((muscle) => (
            <option key={muscle} value={muscle}>
              {muscle}
            </option>
          ))}
        </select>
      </div>

      {/* Exercises Table */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
        </div>
      ) : filteredExercises?.length === 0 ? (
        <EmptyState onCreateClick={handleCreate} />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-700">
                  Exercise
                </th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-700">
                  Target Muscles
                </th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-700">
                  Equipment
                </th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-700">
                  Video
                </th>
                <th className="text-right px-6 py-4 text-sm font-semibold text-slate-700">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredExercises?.map((exercise) => (
                <tr
                  key={exercise.id}
                  className="hover:bg-slate-50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {exercise.thumbnail_url ? (
                        <div className="w-10 h-10 rounded-lg overflow-hidden relative flex-shrink-0">
                          <Image
                            src={exercise.thumbnail_url}
                            alt={exercise.name}
                            fill
                            className="object-cover"
                            unoptimized
                          />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center flex-shrink-0">
                          <Dumbbell className="h-5 w-5 text-primary-500" />
                        </div>
                      )}
                      <div>
                        <p className="font-semibold text-slate-900">
                          {exercise.name}
                        </p>
                        {exercise.description && (
                          <p className="text-sm text-slate-500 line-clamp-1 max-w-xs">
                            {exercise.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      {exercise.target_muscles?.slice(0, 3).map((muscle) => (
                        <span
                          key={muscle}
                          className="px-2 py-0.5 rounded-lg bg-primary-50 text-primary-700 text-xs font-medium"
                        >
                          {muscle}
                        </span>
                      ))}
                      {(exercise.target_muscles?.length || 0) > 3 && (
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-medium">
                          +{(exercise.target_muscles?.length || 0) - 3}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      {exercise.equipment?.slice(0, 2).map((eq) => (
                        <span
                          key={eq}
                          className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-medium"
                        >
                          {eq}
                        </span>
                      ))}
                      {(exercise.equipment?.length || 0) > 2 && (
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-medium">
                          +{(exercise.equipment?.length || 0) - 2}
                        </span>
                      )}
                      {!exercise.equipment?.length && (
                        <span className="text-slate-400 text-sm">None</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {exercise.video_url ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-green-50 text-green-700 text-xs font-medium">
                        <Video className="h-3 w-3" />
                        Has Video
                      </span>
                    ) : (
                      <span className="text-slate-400 text-sm">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleEdit(exercise)}
                        className="p-2 rounded-lg text-slate-500 hover:text-primary-600 hover:bg-primary-50 transition-colors"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteId(exercise.id)}
                        className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Exercise Dialog */}
      {isDialogOpen && (
        <ExerciseDialog
          exercise={editingExercise}
          onClose={() => {
            setIsDialogOpen(false);
            setEditingExercise(null);
          }}
        />
      )}

      {/* Delete Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-lg font-bold text-slate-900 mb-2">
              Delete Exercise
            </h3>
            <p className="text-slate-500 mb-6">
              Are you sure? This may affect workouts using this exercise.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(deleteId)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-medium transition-colors disabled:opacity-50"
              >
                {deleteMutation.isPending ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EmptyState({ onCreateClick }: { onCreateClick: () => void }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
      <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
        <Dumbbell className="h-8 w-8 text-slate-400" />
      </div>
      <h3 className="text-lg font-semibold text-slate-900 mb-2">
        No exercises yet
      </h3>
      <p className="text-slate-500 mb-6">
        Create your first exercise to get started
      </p>
      <button
        onClick={onCreateClick}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors"
      >
        <Plus className="h-4 w-4" />
        Add Exercise
      </button>
    </div>
  );
}

function ExerciseDialog({
  exercise,
  onClose,
}: {
  exercise: Exercise | null;
  onClose: () => void;
}) {
  const [formData, setFormData] = useState({
    name: exercise?.name || "",
    description: exercise?.description || "",
    video_url: exercise?.video_url || "",
    thumbnail_url: exercise?.thumbnail_url || "",
    target_muscles: exercise?.target_muscles?.join(", ") || "",
    equipment: exercise?.equipment?.join(", ") || "",
    instructions: exercise?.instructions?.join("\n") || "",
    tips: exercise?.tips?.join("\n") || "",
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();
  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const data = {
      name: formData.name,
      description: formData.description || null,
      video_url: formData.video_url || null,
      thumbnail_url: formData.thumbnail_url || null,
      target_muscles: formData.target_muscles
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      equipment: formData.equipment
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      instructions: formData.instructions
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      tips: formData.tips
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    if (exercise) {
      await (supabase.from("exercises") as any).update(data).eq("id", exercise.id);
    } else {
      await (supabase.from("exercises") as any).insert(data);
    }

    queryClient.invalidateQueries({ queryKey: ["exercises"] });
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {exercise ? "Edit Exercise" : "Add Exercise"}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {exercise
                ? "Update exercise details"
                : "Add a new exercise to the library"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6">
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                placeholder="e.g., Bench Press"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={2}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors resize-none"
                placeholder="Brief description of the exercise"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Video URL
              </label>
              <input
                type="url"
                value={formData.video_url}
                onChange={(e) =>
                  setFormData({ ...formData, video_url: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                placeholder="https://youtube.com/watch?v=..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Thumbnail Image
              </label>
              <ImageUpload
                bucket="exercises"
                value={formData.thumbnail_url}
                onChange={(url) => setFormData({ ...formData, thumbnail_url: url || "" })}
                onUploading={setUploading}
                maxSizeMB={10}
                aspectRatio="4/3"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Target Muscles
                </label>
                <input
                  type="text"
                  value={formData.target_muscles}
                  onChange={(e) =>
                    setFormData({ ...formData, target_muscles: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                  placeholder="Chest, Triceps, Shoulders"
                />
                <p className="text-xs text-slate-400 mt-1">
                  Comma separated
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Equipment
                </label>
                <input
                  type="text"
                  value={formData.equipment}
                  onChange={(e) =>
                    setFormData({ ...formData, equipment: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                  placeholder="Dumbbells, Bench"
                />
                <p className="text-xs text-slate-400 mt-1">
                  Comma separated
                </p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Instructions
              </label>
              <textarea
                value={formData.instructions}
                onChange={(e) =>
                  setFormData({ ...formData, instructions: e.target.value })
                }
                rows={4}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors resize-none"
                placeholder="Step 1...&#10;Step 2..."
              />
              <p className="text-xs text-slate-400 mt-1">One step per line</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Tips
              </label>
              <textarea
                value={formData.tips}
                onChange={(e) =>
                  setFormData({ ...formData, tips: e.target.value })
                }
                rows={3}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors resize-none"
                placeholder="Tip 1...&#10;Tip 2..."
              />
              <p className="text-xs text-slate-400 mt-1">One tip per line</p>
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-100 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving || uploading || !formData.name}
            className="px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-medium transition-colors disabled:opacity-50"
          >
            {saving ? "Saving..." : exercise ? "Update" : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
}
