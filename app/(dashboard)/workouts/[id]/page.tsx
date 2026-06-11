"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/types";
import { extractYouTubeId, getYouTubeThumbnail } from "@/lib/utils";
import { ArrowLeft, Plus, X, GripVertical } from "lucide-react";
import Link from "next/link";
import { ImageUpload } from "@/components/ui/image-upload";

type Exercise = Tables<"exercises">;
type Category = Tables<"training_categories">;
type Coach = Tables<"coaches">;
type Workout = Tables<"workouts">;
type WorkoutExerciseRow = Tables<"workout_exercises"> & { exercise: Exercise };

interface WorkoutExercise {
  id?: string;
  exercise: Exercise;
  sets: number;
  reps: number;
  duration_seconds: number | null;
  rest_seconds: number;
  notes: string;
}

export default function EditWorkoutPage() {
  const router = useRouter();
  const params = useParams();
  const workoutId = params.id as string;
  const supabase = createClient();
  const queryClient = useQueryClient();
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

  const { data: workout, isLoading: workoutLoading } = useQuery({
    queryKey: ["workout", workoutId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workouts")
        .select("*")
        .eq("id", workoutId)
        .single();
      if (error) throw error;
      return data as Workout;
    },
  });

  const { data: workoutExercises } = useQuery({
    queryKey: ["workout-exercises", workoutId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workout_exercises")
        .select("*, exercise:exercises(*)")
        .eq("workout_id", workoutId)
        .order("sequence_order");
      if (error) throw error;
      return data as WorkoutExerciseRow[];
    },
    enabled: !!workout && workout.type === "setsReps",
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

  const { data: exercises } = useQuery({
    queryKey: ["exercises"],
    queryFn: async () => {
      const { data } = await supabase.from("exercises").select("*").order("name");
      return data as Exercise[];
    },
  });

  // Populate form when workout data loads
  useEffect(() => {
    if (workout) {
      setFormData({
        title: workout.title,
        description: workout.description || "",
        type: workout.type as "followAlong" | "setsReps",
        category_id: workout.category_id || "",
        difficulty: workout.difficulty,
        location: workout.location,
        duration_minutes: workout.duration_minutes,
        calories_burned: workout.calories_burned || 0,
        youtube_url: workout.youtube_url || "",
        video_url: workout.video_url || "",
        coach_id: workout.coach_id || "",
        is_premium: workout.is_premium,
      });
      // Set custom thumbnail if it's not a YouTube thumbnail
      if (workout.thumbnail_url && !workout.thumbnail_url.includes("ytimg.com")) {
        setCustomThumbnail(workout.thumbnail_url);
      }
    }
  }, [workout]);

  // Populate exercises when they load
  useEffect(() => {
    if (workoutExercises) {
      setSelectedExercises(
        workoutExercises.map((we) => ({
          id: we.id,
          exercise: we.exercise,
          sets: we.sets || 3,
          reps: we.reps || 12,
          duration_seconds: we.duration_seconds,
          rest_seconds: we.rest_seconds,
          notes: we.notes || "",
        }))
      );
    }
  }, [workoutExercises]);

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
      // Update workout
      const { error: workoutError } = await (supabase
        .from("workouts") as any)
        .update({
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
          thumbnail_url: customThumbnail || youtubePreview || workout?.thumbnail_url,
        })
        .eq("id", workoutId);

      if (workoutError) throw workoutError;

      // Update exercises if it's a sets/reps workout
      if (formData.type === "setsReps") {
        // Delete existing exercises
        await (supabase
          .from("workout_exercises") as any)
          .delete()
          .eq("workout_id", workoutId);

        // Add new exercises
        if (selectedExercises.length > 0) {
          const exerciseData = selectedExercises.map((ex, index) => ({
            workout_id: workoutId,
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
      }

      queryClient.invalidateQueries({ queryKey: ["workouts"] });
      queryClient.invalidateQueries({ queryKey: ["workout", workoutId] });
      router.push("/workouts");
    } catch (error) {
      console.error("Error updating workout:", error);
      alert("Error updating workout. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const availableExercises = exercises?.filter(
    (ex) => !selectedExercises.some((se) => se.exercise.id === ex.id)
  );

  if (workoutLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      <Header
        title="Edit Workout"
        description={workout?.title}
        actions={
          <Link href="/workouts">
            <Button variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="p-6">
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Info */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Type *</Label>
                    <Select
                      value={formData.type}
                      onValueChange={(value: "followAlong" | "setsReps") =>
                        setFormData({ ...formData, type: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="followAlong">Follow Along</SelectItem>
                        <SelectItem value="setsReps">Sets & Reps</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Select
                      value={formData.category_id}
                      onValueChange={(value) =>
                        setFormData({ ...formData, category_id: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories?.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Difficulty</Label>
                    <Select
                      value={formData.difficulty}
                      onValueChange={(value) =>
                        setFormData({ ...formData, difficulty: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="beginner">Beginner</SelectItem>
                        <SelectItem value="intermediate">Intermediate</SelectItem>
                        <SelectItem value="advanced">Advanced</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Location</Label>
                    <Select
                      value={formData.location}
                      onValueChange={(value) =>
                        setFormData({ ...formData, location: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="home">Home</SelectItem>
                        <SelectItem value="gym">Gym</SelectItem>
                        <SelectItem value="homeGym">Home Gym</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Coach</Label>
                    <Select
                      value={formData.coach_id}
                      onValueChange={(value) =>
                        setFormData({ ...formData, coach_id: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select coach" />
                      </SelectTrigger>
                      <SelectContent>
                        {coaches?.map((coach) => (
                          <SelectItem key={coach.id} value={coach.id}>
                            {coach.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="duration">Duration (minutes) *</Label>
                    <Input
                      id="duration"
                      type="number"
                      min={1}
                      value={formData.duration_minutes}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          duration_minutes: parseInt(e.target.value) || 0,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="calories">Estimated Calories</Label>
                    <Input
                      id="calories"
                      type="number"
                      min={0}
                      value={formData.calories_burned}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          calories_burned: parseInt(e.target.value) || 0,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="premium"
                    checked={formData.is_premium}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, is_premium: checked as boolean })
                    }
                  />
                  <Label htmlFor="premium">Premium content</Label>
                </div>
              </CardContent>
            </Card>

            {/* Video Section */}
            <Card>
              <CardHeader>
                <CardTitle>Video</CardTitle>
                <CardDescription>
                  Add a YouTube URL for follow-along workouts
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="youtube_url">YouTube URL</Label>
                  <Input
                    id="youtube_url"
                    type="url"
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={formData.youtube_url}
                    onChange={(e) =>
                      setFormData({ ...formData, youtube_url: e.target.value })
                    }
                  />
                </div>

                {youtubePreview && (
                  <div className="relative aspect-video bg-muted rounded-lg overflow-hidden">
                    <Image
                      src={youtubePreview}
                      alt="Video preview"
                      fill
                      className="object-cover"
                      unoptimized
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center">
                        <div className="w-0 h-0 border-l-[20px] border-l-white border-t-[12px] border-t-transparent border-b-[12px] border-b-transparent ml-1" />
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="video_url">Alternative Video URL (Mux/other)</Label>
                  <Input
                    id="video_url"
                    type="url"
                    placeholder="https://..."
                    value={formData.video_url}
                    onChange={(e) =>
                      setFormData({ ...formData, video_url: e.target.value })
                    }
                  />
                </div>

                <div className="pt-4 border-t">
                  <Label className="mb-1.5 block">Custom Thumbnail</Label>
                  <p className="text-sm text-muted-foreground mb-3">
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
              </CardContent>
            </Card>

            {/* Exercises Section (for setsReps type) */}
            {formData.type === "setsReps" && (
              <Card>
                <CardHeader>
                  <CardTitle>Exercises</CardTitle>
                  <CardDescription>
                    Manage exercises in this workout
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {selectedExercises.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No exercises added yet. Select from the list on the right.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedExercises.map((ex, index) => (
                        <div
                          key={`${ex.exercise.id}-${index}`}
                          className="flex items-start gap-3 p-3 bg-muted rounded-lg"
                        >
                          <GripVertical className="h-5 w-5 text-muted-foreground mt-1 cursor-grab" />
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-medium">{ex.exercise.name}</span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeExercise(index)}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                              <div>
                                <Label className="text-xs">Sets</Label>
                                <Input
                                  type="number"
                                  min={1}
                                  value={ex.sets}
                                  onChange={(e) =>
                                    updateExercise(index, {
                                      sets: parseInt(e.target.value) || 1,
                                    })
                                  }
                                  className="h-8"
                                />
                              </div>
                              <div>
                                <Label className="text-xs">Reps</Label>
                                <Input
                                  type="number"
                                  min={1}
                                  value={ex.reps}
                                  onChange={(e) =>
                                    updateExercise(index, {
                                      reps: parseInt(e.target.value) || 1,
                                    })
                                  }
                                  className="h-8"
                                />
                              </div>
                              <div>
                                <Label className="text-xs">Rest (sec)</Label>
                                <Input
                                  type="number"
                                  min={0}
                                  value={ex.rest_seconds}
                                  onChange={(e) =>
                                    updateExercise(index, {
                                      rest_seconds: parseInt(e.target.value) || 0,
                                    })
                                  }
                                  className="h-8"
                                />
                              </div>
                              <div>
                                <Label className="text-xs">Notes</Label>
                                <Input
                                  value={ex.notes}
                                  onChange={(e) =>
                                    updateExercise(index, { notes: e.target.value })
                                  }
                                  placeholder="Optional"
                                  className="h-8"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Save Button */}
            <Card>
              <CardContent className="pt-6">
                <Button type="submit" className="w-full" disabled={saving || uploading}>
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
              </CardContent>
            </Card>

            {/* Exercise Picker (for setsReps type) */}
            {formData.type === "setsReps" && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Add Exercises</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="max-h-[400px] overflow-y-auto space-y-2">
                    {availableExercises?.map((ex) => (
                      <div
                        key={ex.id}
                        className="flex items-center justify-between p-2 hover:bg-muted rounded-lg cursor-pointer"
                        onClick={() => addExercise(ex)}
                      >
                        <div>
                          <div className="font-medium text-sm">{ex.name}</div>
                          <div className="flex gap-1 mt-1">
                            {ex.target_muscles?.slice(0, 2).map((m) => (
                              <Badge key={m} variant="outline" className="text-xs">
                                {m}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <Plus className="h-4 w-4 text-muted-foreground" />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
