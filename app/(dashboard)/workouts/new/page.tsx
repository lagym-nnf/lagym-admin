"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/types";
import { extractYouTubeId, getYouTubeThumbnail } from "@/lib/utils";
import { ArrowLeft, Plus, X, GripVertical, Play } from "lucide-react";
import { ImageUpload } from "@/components/ui/image-upload";

type Exercise = Tables<"exercises">;
type Category = Tables<"training_categories">;
type Coach = Tables<"coaches">;

interface WorkoutExercise {
  exercise: Exercise;
  sets: number;
  reps: number;
  duration_seconds: number | null;
  rest_seconds: number;
  notes: string;
}

export default function NewWorkoutPage() {
  const router = useRouter();
  const supabase = createClient();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [youtubePreview, setYoutubePreview] = useState<string | null>(null);
  const [customThumbnail, setCustomThumbnail] = useState<string>("");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    type: "followAlong" as "followAlong" | "setsReps",
    category_id: "",
    difficulty: "intermediate",
    location: "home",
    duration_minutes: 30,
    calories_burned: 200,
    youtube_url: "",
    video_url: "",
    coach_id: "",
    is_premium: false,
  });

  const [selectedExercises, setSelectedExercises] = useState<WorkoutExercise[]>([]);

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

  const { data: exercises } = useQuery({
    queryKey: ["exercises"],
    queryFn: async () => {
      const { data } = await supabase.from("exercises").select("*").order("name");
      return data as Exercise[];
    },
  });

  useEffect(() => {
    if (formData.youtube_url) {
      const videoId = extractYouTubeId(formData.youtube_url);
      if (videoId) {
        setYoutubePreview(getYouTubeThumbnail(videoId, "hq"));
      } else {
        setYoutubePreview(null);
      }
    } else {
      setYoutubePreview(null);
    }
  }, [formData.youtube_url]);

  const addExercise = (exercise: Exercise) => {
    setSelectedExercises([
      ...selectedExercises,
      {
        exercise,
        sets: 3,
        reps: 12,
        duration_seconds: null,
        rest_seconds: 60,
        notes: "",
      },
    ]);
  };

  const removeExercise = (index: number) => {
    setSelectedExercises(selectedExercises.filter((_, i) => i !== index));
  };

  const updateExercise = (index: number, updates: Partial<WorkoutExercise>) => {
    setSelectedExercises(
      selectedExercises.map((ex, i) => (i === index ? { ...ex, ...updates } : ex))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const { data: workout, error: workoutError } = await (supabase
        .from("workouts") as any)
        .insert({
          title: formData.title,
          description: formData.description || null,
          type: formData.type,
          category_id: formData.category_id || null,
          difficulty: formData.difficulty,
          location: formData.location,
          duration_minutes: formData.duration_minutes,
          calories_burned: formData.calories_burned || null,
          youtube_url: formData.youtube_url || null,
          video_url: formData.video_url || null,
          coach_id: formData.coach_id || null,
          is_premium: formData.is_premium,
          thumbnail_url: customThumbnail || youtubePreview,
        })
        .select()
        .single();

      if (workoutError) throw workoutError;

      if (formData.type === "setsReps" && selectedExercises.length > 0) {
        const exerciseData = selectedExercises.map((ex, index) => ({
          workout_id: workout.id,
          exercise_id: ex.exercise.id,
          sequence_order: index + 1,
          sets: ex.sets,
          reps: ex.reps,
          duration_seconds: ex.duration_seconds,
          rest_seconds: ex.rest_seconds,
          notes: ex.notes || null,
        }));

        const { error: exercisesError } = await (supabase
          .from("workout_exercises") as any)
          .insert(exerciseData);

        if (exercisesError) throw exercisesError;
      }

      router.push("/workouts");
    } catch (error) {
      console.error("Error creating workout:", error);
      alert("Error creating workout. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const availableExercises = exercises?.filter(
    (ex) => !selectedExercises.some((se) => se.exercise.id === ex.id)
  );

  return (
    <div className="min-h-full bg-slate-50 p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => router.push("/workouts")}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-white border border-slate-200 transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Create Workout</h1>
          <p className="text-slate-500 mt-1">Add a new workout to the library</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Information */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-5">Basic Information</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Title *
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                    placeholder="e.g., Full Body HIIT"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors resize-none"
                    placeholder="Describe this workout..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Type *
                    </label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                    >
                      <option value="followAlong">Follow Along</option>
                      <option value="setsReps">Sets & Reps</option>
                    </select>
                  </div>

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
                </div>

                <div className="grid grid-cols-3 gap-4">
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

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Location
                    </label>
                    <select
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                    >
                      <option value="home">Home</option>
                      <option value="gym">Gym</option>
                      <option value="homeGym">Home Gym</option>
                    </select>
                  </div>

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
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Duration (minutes) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={formData.duration_minutes}
                      onChange={(e) =>
                        setFormData({ ...formData, duration_minutes: parseInt(e.target.value) || 0 })
                      }
                      required
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Estimated Calories
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formData.calories_burned}
                      onChange={(e) =>
                        setFormData({ ...formData, calories_burned: parseInt(e.target.value) || 0 })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <input
                    type="checkbox"
                    id="premium"
                    checked={formData.is_premium}
                    onChange={(e) => setFormData({ ...formData, is_premium: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-500"
                  />
                  <label htmlFor="premium" className="text-sm font-medium text-slate-700">
                    Premium content
                  </label>
                </div>
              </div>
            </div>

            {/* Video Section */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-2">Video</h2>
              <p className="text-sm text-slate-500 mb-5">
                Add a YouTube URL for follow-along workouts
              </p>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    YouTube URL
                  </label>
                  <input
                    type="url"
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={formData.youtube_url}
                    onChange={(e) => setFormData({ ...formData, youtube_url: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                  />
                </div>

                {youtubePreview && (
                  <div className="relative aspect-video bg-slate-100 rounded-xl overflow-hidden">
                    <Image
                      src={youtubePreview}
                      alt="Video preview"
                      fill
                      className="object-cover"
                      unoptimized
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center">
                        <Play className="h-6 w-6 text-white ml-1" fill="white" />
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Alternative Video URL (Mux/other)
                  </label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={formData.video_url}
                    onChange={(e) => setFormData({ ...formData, video_url: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                  />
                </div>

                <div className="pt-4 border-t border-slate-200">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Custom Thumbnail
                  </label>
                  <p className="text-sm text-slate-500 mb-3">
                    Upload a custom thumbnail or use the auto-generated YouTube preview above
                  </p>
                  <ImageUpload
                    bucket="workouts"
                    value={customThumbnail}
                    onChange={(url) => setCustomThumbnail(url || "")}
                    onUploading={setUploading}
                    aspectRatio="16/9"
                  />
                </div>
              </div>
            </div>

            {/* Exercises Section */}
            {formData.type === "setsReps" && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <h2 className="text-lg font-bold text-slate-900 mb-2">Exercises</h2>
                <p className="text-sm text-slate-500 mb-5">
                  Add exercises to this workout
                </p>
                {selectedExercises.length === 0 ? (
                  <div className="text-center py-8 text-slate-400">
                    No exercises added yet. Select from the list on the right.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedExercises.map((ex, index) => (
                      <div
                        key={ex.exercise.id}
                        className="flex items-start gap-3 p-4 bg-slate-50 rounded-xl"
                      >
                        <GripVertical className="h-5 w-5 text-slate-300 mt-1 cursor-grab" />
                        <div className="flex-1 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-900">
                              {ex.exercise.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeExercise(index)}
                              className="p-1 rounded text-slate-400 hover:text-red-500 transition-colors"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="grid grid-cols-4 gap-2">
                            <div>
                              <label className="text-xs text-slate-500">Sets</label>
                              <input
                                type="number"
                                min={1}
                                value={ex.sets}
                                onChange={(e) =>
                                  updateExercise(index, { sets: parseInt(e.target.value) || 1 })
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-slate-500">Reps</label>
                              <input
                                type="number"
                                min={1}
                                value={ex.reps}
                                onChange={(e) =>
                                  updateExercise(index, { reps: parseInt(e.target.value) || 1 })
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-slate-500">Rest (sec)</label>
                              <input
                                type="number"
                                min={0}
                                value={ex.rest_seconds}
                                onChange={(e) =>
                                  updateExercise(index, { rest_seconds: parseInt(e.target.value) || 0 })
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-slate-500">Notes</label>
                              <input
                                value={ex.notes}
                                onChange={(e) => updateExercise(index, { notes: e.target.value })}
                                placeholder="Optional"
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Save Button */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <button
                type="submit"
                disabled={saving || uploading || !formData.title}
                className="w-full px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors disabled:opacity-50"
              >
                {saving ? "Creating..." : "Create Workout"}
              </button>
            </div>

            {/* Exercise Picker */}
            {formData.type === "setsReps" && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <h3 className="font-bold text-slate-900 mb-4">Add Exercises</h3>
                <div className="max-h-[400px] overflow-y-auto space-y-2">
                  {availableExercises?.map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => addExercise(ex)}
                      className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-slate-100 text-left transition-colors"
                    >
                      <div>
                        <p className="font-medium text-sm text-slate-900">{ex.name}</p>
                        <div className="flex gap-1 mt-1">
                          {ex.target_muscles?.slice(0, 2).map((m) => (
                            <span
                              key={m}
                              className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-xs"
                            >
                              {m}
                            </span>
                          ))}
                        </div>
                      </div>
                      <Plus className="h-4 w-4 text-slate-400" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
