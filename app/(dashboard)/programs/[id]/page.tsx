"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/types";
import {
  ArrowLeft,
  Plus,
  X,
  Clock,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Dumbbell,
  Search,
  Coffee,
  Trash2,
  GripVertical,
  ListVideo,
  Layers,
} from "lucide-react";
import Link from "next/link";
import { ImageUpload } from "@/components/ui/image-upload";

type Category = Tables<"training_categories">;
type Coach = Tables<"coaches">;
type Program = Tables<"programs">;
type Workout = Tables<"workouts">;
type Exercise = Tables<"exercises">;
type ProgramWorkout = Tables<"program_workouts"> & {
  workout?: Workout | null;
  program_day_exercises?: ProgramDayExercise[];
};
type ProgramDayExercise = {
  id: string;
  exercise_id: string;
  exercise?: Exercise;
  sequence_order: number;
  sets: number;
  reps: number;
  rest_seconds: number;
  notes?: string | null;
};

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function EditProgramPage() {
  const router = useRouter();
  const params = useParams();
  const programId = params.id as string;
  const supabase = createClient();
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [activeTab, setActiveTab] = useState("details");
  const [currentWeek, setCurrentWeek] = useState(1);
  const [selectedSlot, setSelectedSlot] = useState<{ week: number; day: number } | null>(null);
  const [editingSlot, setEditingSlot] = useState<ProgramWorkout | null>(null);
  const [addMode, setAddMode] = useState<"workout" | "custom" | "rest" | null>(null);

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
  });

  const [programWorkouts, setProgramWorkouts] = useState<ProgramWorkout[]>([]);

  const { data: program, isLoading } = useQuery({
    queryKey: ["program", programId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("programs")
        .select("*")
        .eq("id", programId)
        .single();
      if (error) throw error;
      return data as Program;
    },
  });

  const { data: existingWorkouts, refetch: refetchProgramWorkouts } = useQuery({
    queryKey: ["program-workouts", programId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("program_workouts")
        .select("*, workout:workouts(*)")
        .eq("program_id", programId)
        .order("week_number")
        .order("day_of_week");
      if (error) throw error;

      // For each program workout, fetch custom exercises if any
      const workoutsWithExercises = await Promise.all(
        (data || []).map(async (pw: any) => {
          const { data: exercises } = await supabase
            .from("program_day_exercises")
            .select("*, exercise:exercises(*)")
            .eq("program_workout_id", pw.id)
            .order("sequence_order");
          return { ...pw, program_day_exercises: exercises || [] };
        })
      );

      return workoutsWithExercises as ProgramWorkout[];
    },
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

  const { data: workouts } = useQuery({
    queryKey: ["workouts"],
    queryFn: async () => {
      const { data } = await supabase.from("workouts").select("*").order("title");
      return data as Workout[];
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
    if (program) {
      setFormData({
        title: program.title,
        description: program.description || "",
        type: program.type as "fixed" | "infinity",
        category_id: program.category_id || "",
        difficulty: program.difficulty,
        coach_id: program.coach_id || "",
        duration_weeks: program.duration_weeks || 12,
        workouts_per_week: program.workouts_per_week || 4,
        thumbnail_url: program.thumbnail_url || "",
        is_premium: program.is_premium,
        is_active: program.is_active,
      });
    }
  }, [program]);

  useEffect(() => {
    if (existingWorkouts) {
      setProgramWorkouts(existingWorkouts);
    }
  }, [existingWorkouts]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const { error } = await (supabase.from("programs") as any)
        .update({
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
        })
        .eq("id", programId);

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ["programs"] });
      queryClient.invalidateQueries({ queryKey: ["program", programId] });
      router.push("/programs");
    } catch (error) {
      console.error("Error updating program:", error);
      alert("Error updating program. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const addWorkoutToSlot = async (workoutId: string, week: number, day: number) => {
    const sequenceNumber = programWorkouts.length + 1;

    const { data, error } = await (supabase.from("program_workouts") as any)
      .insert({
        program_id: programId,
        workout_id: workoutId,
        sequence_number: sequenceNumber,
        week_number: week,
        day_of_week: day,
        is_rest_day: false,
      })
      .select("*, workout:workouts(*)")
      .single();

    if (error) {
      console.error("Error adding workout:", error);
      return;
    }

    setProgramWorkouts([...programWorkouts, { ...data, program_day_exercises: [] }]);
    setSelectedSlot(null);
    setAddMode(null);
  };

  const addRestDay = async (week: number, day: number) => {
    const sequenceNumber = programWorkouts.length + 1;

    const { data, error } = await (supabase.from("program_workouts") as any)
      .insert({
        program_id: programId,
        workout_id: null,
        sequence_number: sequenceNumber,
        week_number: week,
        day_of_week: day,
        is_rest_day: true,
        custom_title: "Rest Day",
      })
      .select("*")
      .single();

    if (error) {
      console.error("Error adding rest day:", error);
      alert("Error adding rest day. Make sure you ran the SQL migration.");
      return;
    }

    setProgramWorkouts([...programWorkouts, { ...data, program_day_exercises: [] }]);
    setSelectedSlot(null);
    setAddMode(null);
  };

  const createCustomDay = async (week: number, day: number, title: string) => {
    const sequenceNumber = programWorkouts.length + 1;

    const { data, error } = await (supabase.from("program_workouts") as any)
      .insert({
        program_id: programId,
        workout_id: null,
        sequence_number: sequenceNumber,
        week_number: week,
        day_of_week: day,
        is_rest_day: false,
        custom_title: title || `Day ${day} Workout`,
      })
      .select("*")
      .single();

    if (error) {
      console.error("Error creating custom day:", error);
      return null;
    }

    const newPw = { ...data, program_day_exercises: [] };
    setProgramWorkouts([...programWorkouts, newPw]);
    return newPw;
  };

  const removeSlot = async (id: string) => {
    // First delete any custom exercises
    await (supabase.from("program_day_exercises") as any).delete().eq("program_workout_id", id);
    // Then delete the program workout
    await (supabase.from("program_workouts") as any).delete().eq("id", id);
    setProgramWorkouts(programWorkouts.filter((pw) => pw.id !== id));
    setEditingSlot(null);
  };

  const addExerciseToDay = async (
    programWorkoutId: string,
    exerciseId: string,
    sets: number,
    reps: number,
    restSeconds: number
  ) => {
    const currentExercises =
      programWorkouts.find((pw) => pw.id === programWorkoutId)?.program_day_exercises || [];
    const sequenceOrder = currentExercises.length + 1;

    const { data, error } = await (supabase.from("program_day_exercises") as any)
      .insert({
        program_workout_id: programWorkoutId,
        exercise_id: exerciseId,
        sequence_order: sequenceOrder,
        sets,
        reps,
        rest_seconds: restSeconds,
      })
      .select("*, exercise:exercises(*)")
      .single();

    if (error) {
      console.error("Error adding exercise:", error);
      return;
    }

    setProgramWorkouts(
      programWorkouts.map((pw) =>
        pw.id === programWorkoutId
          ? { ...pw, program_day_exercises: [...(pw.program_day_exercises || []), data] }
          : pw
      )
    );
  };

  const updateExercise = async (
    exerciseEntryId: string,
    programWorkoutId: string,
    sets: number,
    reps: number,
    restSeconds: number
  ) => {
    const { error } = await (supabase.from("program_day_exercises") as any)
      .update({ sets, reps, rest_seconds: restSeconds })
      .eq("id", exerciseEntryId);

    if (error) {
      console.error("Error updating exercise:", error);
      return;
    }

    setProgramWorkouts(
      programWorkouts.map((pw) =>
        pw.id === programWorkoutId
          ? {
              ...pw,
              program_day_exercises: pw.program_day_exercises?.map((ex) =>
                ex.id === exerciseEntryId ? { ...ex, sets, reps, rest_seconds: restSeconds } : ex
              ),
            }
          : pw
      )
    );
  };

  const removeExerciseFromDay = async (exerciseEntryId: string, programWorkoutId: string) => {
    await (supabase.from("program_day_exercises") as any).delete().eq("id", exerciseEntryId);

    setProgramWorkouts(
      programWorkouts.map((pw) =>
        pw.id === programWorkoutId
          ? {
              ...pw,
              program_day_exercises: pw.program_day_exercises?.filter(
                (ex) => ex.id !== exerciseEntryId
              ),
            }
          : pw
      )
    );
  };

  const getSlotForDay = (week: number, day: number): ProgramWorkout | null => {
    return programWorkouts.find((pw) => pw.week_number === week && pw.day_of_week === day) || null;
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      <Header
        title="Edit Program"
        description={program?.title}
        actions={
          <Link href="/programs">
            <Button variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
        }
      />

      <div className="p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="details">Details</TabsTrigger>
            {formData.type === "fixed" && (
              <TabsTrigger value="schedule">
                <Calendar className="h-4 w-4 mr-2" />
                Schedule
              </TabsTrigger>
            )}
            <TabsTrigger value="workouts">Workouts ({programWorkouts.length})</TabsTrigger>
          </TabsList>

          {/* Details Tab */}
          <TabsContent value="details" className="mt-6">
            <form onSubmit={handleSubmit}>
              <div className="max-w-2xl space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Program Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="title">Title *</Label>
                      <Input
                        id="title"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        rows={3}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Program Type</Label>
                        <Select
                          value={formData.type}
                          onValueChange={(value: "fixed" | "infinity") =>
                            setFormData({ ...formData, type: value })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="fixed">Fixed Duration</SelectItem>
                            <SelectItem value="infinity">Infinity</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>Category</Label>
                        <Select
                          value={formData.category_id}
                          onValueChange={(value) => setFormData({ ...formData, category_id: value })}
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

                    {formData.type === "fixed" && (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="duration">Duration (weeks)</Label>
                          <Input
                            id="duration"
                            type="number"
                            min={1}
                            max={52}
                            value={formData.duration_weeks}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                duration_weeks: parseInt(e.target.value) || 12,
                              })
                            }
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="frequency">Workouts per Week</Label>
                          <Input
                            id="frequency"
                            type="number"
                            min={1}
                            max={7}
                            value={formData.workouts_per_week}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                workouts_per_week: parseInt(e.target.value) || 4,
                              })
                            }
                          />
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Difficulty</Label>
                        <Select
                          value={formData.difficulty}
                          onValueChange={(value) => setFormData({ ...formData, difficulty: value })}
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
                        <Label>Coach</Label>
                        <Select
                          value={formData.coach_id}
                          onValueChange={(value) => setFormData({ ...formData, coach_id: value })}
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

                    <div className="space-y-2">
                      <Label>Thumbnail</Label>
                      <ImageUpload
                        bucket="programs"
                        value={formData.thumbnail_url}
                        onChange={(url) => setFormData({ ...formData, thumbnail_url: url || "" })}
                        onUploading={setUploading}
                        aspectRatio="16/9"
                      />
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="premium"
                          checked={formData.is_premium}
                          onCheckedChange={(checked) =>
                            setFormData({ ...formData, is_premium: checked as boolean })
                          }
                        />
                        <Label htmlFor="premium">Premium program</Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="active"
                          checked={formData.is_active}
                          onCheckedChange={(checked) =>
                            setFormData({ ...formData, is_active: checked as boolean })
                          }
                        />
                        <Label htmlFor="active">Active (visible to users)</Label>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="flex justify-end gap-4">
                  <Link href="/programs">
                    <Button type="button" variant="outline">
                      Cancel
                    </Button>
                  </Link>
                  <Button type="submit" disabled={saving || uploading}>
                    {saving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </div>
            </form>
          </TabsContent>

          {/* Schedule Tab */}
          {formData.type === "fixed" && (
            <TabsContent value="schedule" className="mt-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Weekly Schedule</CardTitle>
                      <CardDescription>
                        Click on a day to add a workout, custom exercises, or rest day
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentWeek(Math.max(1, currentWeek - 1))}
                        disabled={currentWeek === 1}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <span className="text-sm font-medium px-3">
                        Week {currentWeek} of {formData.duration_weeks}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setCurrentWeek(Math.min(formData.duration_weeks, currentWeek + 1))
                        }
                        disabled={currentWeek === formData.duration_weeks}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Week Grid */}
                  <div className="grid grid-cols-7 gap-3">
                    {DAY_NAMES.map((dayName, index) => {
                      const slot = getSlotForDay(currentWeek, index + 1);
                      return (
                        <div key={dayName}>
                          <div className="text-xs font-semibold text-muted-foreground mb-2 text-center">
                            {dayName}
                          </div>
                          <DaySlot
                            slot={slot}
                            onAdd={() => setSelectedSlot({ week: currentWeek, day: index + 1 })}
                            onEdit={() => setEditingSlot(slot)}
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Week Quick Nav */}
                  <div className="mt-6 pt-4 border-t">
                    <p className="text-xs text-muted-foreground mb-2">Jump to week:</p>
                    <div className="flex flex-wrap gap-1">
                      {Array.from({ length: formData.duration_weeks }, (_, i) => i + 1).map(
                        (week) => {
                          const hasContent = programWorkouts.some((pw) => pw.week_number === week);
                          return (
                            <button
                              key={week}
                              onClick={() => setCurrentWeek(week)}
                              className={`w-8 h-8 rounded text-xs font-medium transition-colors ${
                                currentWeek === week
                                  ? "bg-primary text-primary-foreground"
                                  : hasContent
                                  ? "bg-primary/20 text-primary hover:bg-primary/30"
                                  : "bg-muted text-muted-foreground hover:bg-muted/80"
                              }`}
                            >
                              {week}
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Workouts Overview Tab */}
          <TabsContent value="workouts" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>All Scheduled Content</CardTitle>
                <CardDescription>Overview of all days in the program</CardDescription>
              </CardHeader>
              <CardContent>
                {programWorkouts.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No content scheduled yet. Go to the Schedule tab to add workouts.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {programWorkouts
                      .sort((a, b) => {
                        if ((a.week_number || 0) !== (b.week_number || 0)) {
                          return (a.week_number || 0) - (b.week_number || 0);
                        }
                        return (a.day_of_week || 0) - (b.day_of_week || 0);
                      })
                      .map((pw) => (
                        <div
                          key={pw.id}
                          className="flex items-center gap-3 p-3 bg-muted rounded-lg cursor-pointer hover:bg-muted/80"
                          onClick={() => setEditingSlot(pw)}
                        >
                          <span className="text-xs font-medium text-muted-foreground w-20">
                            W{pw.week_number} - {DAY_NAMES[(pw.day_of_week || 1) - 1]}
                          </span>
                          <div className="flex-1">
                            {pw.is_rest_day ? (
                              <div className="flex items-center gap-2 text-amber-600">
                                <Coffee className="h-4 w-4" />
                                <span className="font-medium">Rest Day</span>
                              </div>
                            ) : pw.workout ? (
                              <div className="flex items-center gap-2">
                                <ListVideo className="h-4 w-4 text-primary" />
                                <span className="font-medium">{pw.workout.title}</span>
                                <Badge variant="outline" className="text-xs">
                                  Workout
                                </Badge>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <Layers className="h-4 w-4 text-green-600" />
                                <span className="font-medium">
                                  {pw.custom_title || "Custom Day"}
                                </span>
                                <Badge variant="secondary" className="text-xs">
                                  {pw.program_day_exercises?.length || 0} exercises
                                </Badge>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Add to Slot Dialog */}
      {selectedSlot && !addMode && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold mb-2">
              Week {selectedSlot.week}, {DAY_NAMES[selectedSlot.day - 1]}
            </h2>
            <p className="text-sm text-muted-foreground mb-6">What would you like to add?</p>

            <div className="space-y-3">
              <button
                onClick={() => setAddMode("workout")}
                className="w-full flex items-center gap-4 p-4 rounded-xl border-2 hover:border-primary hover:bg-primary/5 transition-colors text-left"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <ListVideo className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="font-semibold">Existing Workout</p>
                  <p className="text-sm text-muted-foreground">
                    Pick a workout from your library
                  </p>
                </div>
              </button>

              <button
                onClick={() => setAddMode("custom")}
                className="w-full flex items-center gap-4 p-4 rounded-xl border-2 hover:border-green-500 hover:bg-green-50 transition-colors text-left"
              >
                <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                  <Layers className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="font-semibold">Custom Exercises</p>
                  <p className="text-sm text-muted-foreground">
                    Build a custom day with individual exercises
                  </p>
                </div>
              </button>

              <button
                onClick={() => addRestDay(selectedSlot.week, selectedSlot.day)}
                className="w-full flex items-center gap-4 p-4 rounded-xl border-2 hover:border-amber-500 hover:bg-amber-50 transition-colors text-left"
              >
                <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
                  <Coffee className="h-6 w-6 text-amber-600" />
                </div>
                <div>
                  <p className="font-semibold">Rest Day</p>
                  <p className="text-sm text-muted-foreground">Mark this day as rest</p>
                </div>
              </button>
            </div>

            <Button
              variant="ghost"
              className="w-full mt-4"
              onClick={() => setSelectedSlot(null)}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Select Workout Dialog */}
      {selectedSlot && addMode === "workout" && (
        <SelectWorkoutDialog
          workouts={workouts || []}
          onSelect={(workoutId) => addWorkoutToSlot(workoutId, selectedSlot.week, selectedSlot.day)}
          onClose={() => {
            setAddMode(null);
            setSelectedSlot(null);
          }}
        />
      )}

      {/* Create Custom Day Dialog */}
      {selectedSlot && addMode === "custom" && (
        <CreateCustomDayDialog
          week={selectedSlot.week}
          day={selectedSlot.day}
          exercises={exercises || []}
          onCreate={async (title, exercisesList) => {
            const newPw = await createCustomDay(selectedSlot.week, selectedSlot.day, title);
            if (newPw) {
              for (const ex of exercisesList) {
                await addExerciseToDay(newPw.id, ex.exercise_id, ex.sets, ex.reps, ex.rest_seconds);
              }
              refetchProgramWorkouts();
            }
            setAddMode(null);
            setSelectedSlot(null);
          }}
          onClose={() => {
            setAddMode(null);
            setSelectedSlot(null);
          }}
        />
      )}

      {/* Edit Slot Dialog */}
      {editingSlot && (
        <EditSlotDialog
          slot={editingSlot}
          exercises={exercises || []}
          onAddExercise={(exerciseId, sets, reps, rest) =>
            addExerciseToDay(editingSlot.id, exerciseId, sets, reps, rest)
          }
          onUpdateExercise={(entryId, sets, reps, rest) =>
            updateExercise(entryId, editingSlot.id, sets, reps, rest)
          }
          onRemoveExercise={(entryId) => removeExerciseFromDay(entryId, editingSlot.id)}
          onRemoveSlot={() => removeSlot(editingSlot.id)}
          onClose={() => {
            setEditingSlot(null);
            refetchProgramWorkouts();
          }}
        />
      )}
    </div>
  );
}

function DaySlot({
  slot,
  onAdd,
  onEdit,
}: {
  slot: ProgramWorkout | null;
  onAdd: () => void;
  onEdit: () => void;
}) {
  if (!slot) {
    return (
      <button
        onClick={onAdd}
        className="w-full min-h-[100px] rounded-xl border-2 border-dashed border-slate-200 hover:border-primary hover:bg-primary/5 transition-colors flex flex-col items-center justify-center text-muted-foreground hover:text-primary"
      >
        <Plus className="h-5 w-5 mb-1" />
        <span className="text-xs">Add</span>
      </button>
    );
  }

  if (slot.is_rest_day) {
    return (
      <button
        onClick={onEdit}
        className="w-full min-h-[100px] rounded-xl bg-amber-50 border-2 border-amber-200 hover:border-amber-300 transition-colors flex flex-col items-center justify-center"
      >
        <Coffee className="h-6 w-6 text-amber-600 mb-1" />
        <span className="text-xs font-medium text-amber-700">Rest</span>
      </button>
    );
  }

  if (slot.workout) {
    return (
      <button
        onClick={onEdit}
        className="w-full min-h-[100px] rounded-xl bg-primary/10 border-2 border-primary/30 hover:border-primary transition-colors p-2 text-left"
      >
        <ListVideo className="h-4 w-4 text-primary mb-1" />
        <p className="text-xs font-medium text-primary line-clamp-2">{slot.workout.title}</p>
        <p className="text-[10px] text-muted-foreground mt-1">
          {slot.workout.duration_minutes}m
        </p>
      </button>
    );
  }

  // Custom exercises
  return (
    <button
      onClick={onEdit}
      className="w-full min-h-[100px] rounded-xl bg-green-50 border-2 border-green-200 hover:border-green-300 transition-colors p-2 text-left"
    >
      <Layers className="h-4 w-4 text-green-600 mb-1" />
      <p className="text-xs font-medium text-green-700 line-clamp-2">
        {slot.custom_title || "Custom"}
      </p>
      <p className="text-[10px] text-green-600 mt-1">
        {slot.program_day_exercises?.length || 0} exercises
      </p>
    </button>
  );
}

function SelectWorkoutDialog({
  workouts,
  onSelect,
  onClose,
}: {
  workouts: Workout[];
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");

  const filtered = workouts.filter((w) =>
    w.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-bold">Select Workout</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-4 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search workouts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {filtered.map((w) => (
            <button
              key={w.id}
              onClick={() => onSelect(w.id)}
              className="w-full flex items-center gap-3 p-3 rounded-xl border hover:border-primary hover:bg-primary/5 transition-colors text-left"
            >
              <Dumbbell className="h-5 w-5 text-primary" />
              <div className="flex-1">
                <p className="font-medium">{w.title}</p>
                <p className="text-sm text-muted-foreground">
                  {w.duration_minutes} min • {w.type === "followAlong" ? "Follow Along" : "Sets & Reps"}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function CreateCustomDayDialog({
  week,
  day,
  exercises,
  onCreate,
  onClose,
}: {
  week: number;
  day: number;
  exercises: Exercise[];
  onCreate: (title: string, exercises: { exercise_id: string; sets: number; reps: number; rest_seconds: number }[]) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(`Week ${week} - ${DAY_NAMES[day - 1]}`);
  const [search, setSearch] = useState("");
  const [selectedExercises, setSelectedExercises] = useState<
    { exercise_id: string; exercise: Exercise; sets: number; reps: number; rest_seconds: number }[]
  >([]);

  const filtered = exercises.filter(
    (e) =>
      e.name.toLowerCase().includes(search.toLowerCase()) &&
      !selectedExercises.some((se) => se.exercise_id === e.id)
  );

  const addExercise = (exercise: Exercise) => {
    setSelectedExercises([
      ...selectedExercises,
      { exercise_id: exercise.id, exercise, sets: 3, reps: 12, rest_seconds: 60 },
    ]);
    setSearch("");
  };

  const updateExercise = (index: number, field: string, value: number) => {
    setSelectedExercises(
      selectedExercises.map((ex, i) => (i === index ? { ...ex, [field]: value } : ex))
    );
  };

  const removeExercise = (index: number) => {
    setSelectedExercises(selectedExercises.filter((_, i) => i !== index));
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-bold">Create Custom Day</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div>
            <Label>Day Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Upper Body Strength"
              className="mt-1"
            />
          </div>

          {/* Selected Exercises */}
          <div>
            <Label className="mb-3 block">Exercises ({selectedExercises.length})</Label>
            {selectedExercises.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No exercises added yet. Search below to add exercises.
              </p>
            ) : (
              <div className="space-y-3">
                {selectedExercises.map((ex, index) => (
                  <div
                    key={ex.exercise_id}
                    className="flex items-center gap-3 p-3 bg-muted rounded-lg"
                  >
                    <GripVertical className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{ex.exercise.name}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        <Input
                          type="number"
                          min={1}
                          value={ex.sets}
                          onChange={(e) => updateExercise(index, "sets", parseInt(e.target.value) || 1)}
                          className="w-14 h-8 text-center"
                        />
                        <span className="text-xs text-muted-foreground">sets</span>
                      </div>
                      <span className="text-muted-foreground">×</span>
                      <div className="flex items-center gap-1">
                        <Input
                          type="number"
                          min={1}
                          value={ex.reps}
                          onChange={(e) => updateExercise(index, "reps", parseInt(e.target.value) || 1)}
                          className="w-14 h-8 text-center"
                        />
                        <span className="text-xs text-muted-foreground">reps</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Input
                          type="number"
                          min={0}
                          value={ex.rest_seconds}
                          onChange={(e) =>
                            updateExercise(index, "rest_seconds", parseInt(e.target.value) || 0)
                          }
                          className="w-14 h-8 text-center"
                        />
                        <span className="text-xs text-muted-foreground">s rest</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeExercise(index)}
                        className="text-red-500 hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add Exercises */}
          <div>
            <Label className="mb-2 block">Add Exercise</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search exercises..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            {search && (
              <div className="mt-2 max-h-48 overflow-y-auto border rounded-lg">
                {filtered.slice(0, 10).map((ex) => (
                  <button
                    key={ex.id}
                    onClick={() => addExercise(ex)}
                    className="w-full flex items-center gap-3 p-2 hover:bg-muted text-left"
                  >
                    <Dumbbell className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{ex.name}</span>
                    <Plus className="h-4 w-4 ml-auto text-primary" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t bg-slate-50">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() =>
              onCreate(
                title,
                selectedExercises.map((ex) => ({
                  exercise_id: ex.exercise_id,
                  sets: ex.sets,
                  reps: ex.reps,
                  rest_seconds: ex.rest_seconds,
                }))
              )
            }
            disabled={selectedExercises.length === 0}
          >
            Create Day
          </Button>
        </div>
      </div>
    </div>
  );
}

function EditSlotDialog({
  slot,
  exercises,
  onAddExercise,
  onUpdateExercise,
  onRemoveExercise,
  onRemoveSlot,
  onClose,
}: {
  slot: ProgramWorkout;
  exercises: Exercise[];
  onAddExercise: (exerciseId: string, sets: number, reps: number, rest: number) => void;
  onUpdateExercise: (entryId: string, sets: number, reps: number, rest: number) => void;
  onRemoveExercise: (entryId: string) => void;
  onRemoveSlot: () => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");

  const isRestDay = slot.is_rest_day;
  const isWorkout = !!slot.workout;
  const isCustom = !isRestDay && !isWorkout;

  const filtered = exercises.filter(
    (e) =>
      e.name.toLowerCase().includes(search.toLowerCase()) &&
      !slot.program_day_exercises?.some((pe) => pe.exercise_id === e.id)
  );

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div>
            <h2 className="text-lg font-bold">
              {isRestDay ? "Rest Day" : isWorkout ? slot.workout?.title : slot.custom_title || "Custom Day"}
            </h2>
            <p className="text-sm text-muted-foreground">
              Week {slot.week_number}, {DAY_NAMES[(slot.day_of_week || 1) - 1]}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {isRestDay && (
            <div className="text-center py-8">
              <Coffee className="h-16 w-16 text-amber-500 mx-auto mb-4" />
              <p className="text-lg font-medium text-amber-700">Rest Day</p>
              <p className="text-sm text-muted-foreground">Recovery is important!</p>
            </div>
          )}

          {isWorkout && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 bg-primary/10 rounded-xl">
                <ListVideo className="h-8 w-8 text-primary" />
                <div>
                  <p className="font-semibold">{slot.workout?.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {slot.workout?.duration_minutes} min •{" "}
                    {slot.workout?.type === "followAlong" ? "Follow Along" : "Sets & Reps"}
                  </p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                This day uses a pre-built workout from your library.
              </p>
            </div>
          )}

          {isCustom && (
            <div className="space-y-6">
              {/* Current Exercises */}
              <div>
                <Label className="mb-3 block">
                  Exercises ({slot.program_day_exercises?.length || 0})
                </Label>
                {(!slot.program_day_exercises || slot.program_day_exercises.length === 0) ? (
                  <p className="text-sm text-muted-foreground">No exercises yet.</p>
                ) : (
                  <div className="space-y-3">
                    {slot.program_day_exercises.map((ex) => (
                      <div
                        key={ex.id}
                        className="flex items-center gap-3 p-3 bg-muted rounded-lg"
                      >
                        <GripVertical className="h-4 w-4 text-muted-foreground" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">
                            {(ex as any).exercise?.name || "Unknown Exercise"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            min={1}
                            value={ex.sets}
                            onChange={(e) =>
                              onUpdateExercise(ex.id, parseInt(e.target.value) || 1, ex.reps, ex.rest_seconds)
                            }
                            className="w-14 h-8 text-center"
                          />
                          <span className="text-xs">×</span>
                          <Input
                            type="number"
                            min={1}
                            value={ex.reps}
                            onChange={(e) =>
                              onUpdateExercise(ex.id, ex.sets, parseInt(e.target.value) || 1, ex.rest_seconds)
                            }
                            className="w-14 h-8 text-center"
                          />
                          <Input
                            type="number"
                            min={0}
                            value={ex.rest_seconds}
                            onChange={(e) =>
                              onUpdateExercise(ex.id, ex.sets, ex.reps, parseInt(e.target.value) || 0)
                            }
                            className="w-16 h-8 text-center"
                          />
                          <span className="text-xs text-muted-foreground">s</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onRemoveExercise(ex.id)}
                            className="text-red-500"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add Exercise */}
              <div>
                <Label className="mb-2 block">Add Exercise</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search exercises..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                {search && (
                  <div className="mt-2 max-h-48 overflow-y-auto border rounded-lg">
                    {filtered.slice(0, 10).map((ex) => (
                      <button
                        key={ex.id}
                        onClick={() => {
                          onAddExercise(ex.id, 3, 12, 60);
                          setSearch("");
                        }}
                        className="w-full flex items-center gap-3 p-2 hover:bg-muted text-left"
                      >
                        <Dumbbell className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{ex.name}</span>
                        <Plus className="h-4 w-4 ml-auto text-primary" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t bg-slate-50">
          <Button variant="destructive" size="sm" onClick={onRemoveSlot}>
            <Trash2 className="h-4 w-4 mr-2" />
            Remove Day
          </Button>
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    </div>
  );
}
