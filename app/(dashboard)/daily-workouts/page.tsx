"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/types";
import {
  Plus,
  Clock,
  Infinity,
  Search,
  Calendar,
  Play,
  X,
  Zap,
  Youtube,
  Trash2,
  Pencil,
  Layers,
  Dumbbell,
} from "lucide-react";
import { formatDate, extractYouTubeId, getYouTubeThumbnail } from "@/lib/utils";
import { ImageUpload } from "@/components/ui/image-upload";
import {
  ExerciseListBuilder,
  computeSupersetGroups,
  toBuilderExercises,
  type BuilderExercise,
} from "@/components/exercise-list-builder";

type Program = Tables<"programs">;
type Workout = Tables<"workouts">;
type Exercise = Tables<"exercises">;
type ProgramDayExercise = Tables<"program_day_exercises"> & {
  exercise: Exercise | null;
};
type ProgramWorkout = Tables<"program_workouts"> & {
  workout: Workout | null;
  program_day_exercises: ProgramDayExercise[];
};

export default function DailyWorkoutsPage() {
  const [selectedProgram, setSelectedProgram] = useState<string>("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editingDay, setEditingDay] = useState<ProgramWorkout | null>(null);
  const queryClient = useQueryClient();
  const supabase = createClient();

  const { data: infinityPrograms } = useQuery({
    queryKey: ["infinity-programs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("programs")
        .select("*")
        .eq("type", "infinity")
        .eq("is_active", true)
        .order("title");
      if (error) throw error;
      return data as Program[];
    },
  });

  const { data: programWorkouts, isLoading: workoutsLoading } = useQuery({
    queryKey: ["program-workouts", selectedProgram],
    queryFn: async () => {
      if (!selectedProgram) return [];
      const { data, error } = await supabase
        .from("program_workouts")
        .select("*, workout:workouts(*), program_day_exercises(*, exercise:exercises(*))")
        .eq("program_id", selectedProgram)
        .order("sequence_number", { ascending: false });
      if (error) throw error;
      return data as unknown as ProgramWorkout[];
    },
    enabled: !!selectedProgram,
  });

  const { data: allWorkouts } = useQuery({
    queryKey: ["workouts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workouts")
        .select("*")
        .order("title");
      if (error) throw error;
      return data as Workout[];
    },
  });

  const addWorkoutMutation = useMutation({
    mutationFn: async (workoutId: string) => {
      const nextSequence = (programWorkouts?.length || 0) + 1;
      const { error } = await (supabase.from("program_workouts") as any).insert({
        program_id: selectedProgram,
        workout_id: workoutId,
        sequence_number: nextSequence,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["program-workouts", selectedProgram] });
      setIsAddDialogOpen(false);
      setSearchQuery("");
    },
  });

  const deleteWorkoutMutation = useMutation({
    mutationFn: async (programWorkoutId: string) => {
      await (supabase.from("program_day_exercises") as any)
        .delete()
        .eq("program_workout_id", programWorkoutId);
      const { error } = await (supabase.from("program_workouts") as any)
        .delete()
        .eq("id", programWorkoutId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["program-workouts", selectedProgram] });
      setDeleteId(null);
    },
  });

  const filteredWorkouts = allWorkouts?.filter(
    (w) =>
      w.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !programWorkouts?.some((pw) => pw.workout_id === w.id)
  );

  const nextSequenceNumber = (programWorkouts?.length || 0) + 1;
  const selectedProgramData = infinityPrograms?.find((p) => p.id === selectedProgram);

  return (
    <div className="min-h-full bg-slate-50 p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Daily Workouts</h1>
        <p className="text-slate-500 mt-1">Add daily workouts to infinity programs</p>
      </div>

      {/* Program Selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
            <Infinity className="h-5 w-5 text-primary-500" />
          </div>
          <div>
            <h2 className="font-semibold text-slate-900">Select Infinity Program</h2>
            <p className="text-sm text-slate-500">Choose a program to add the next daily workout</p>
          </div>
        </div>
        <select
          value={selectedProgram}
          onChange={(e) => setSelectedProgram(e.target.value)}
          className="w-full max-w-md px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors bg-white text-slate-700"
        >
          <option value="">Select an infinity program</option>
          {infinityPrograms?.map((program) => (
            <option key={program.id} value={program.id}>
              {program.title}
            </option>
          ))}
        </select>
      </div>

      {selectedProgram && (
        <>
          {/* Add Workout Section */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {selectedProgramData?.title} - Workout Sequence
              </h2>
              <p className="text-sm text-slate-500">
                Next workout will be Day #{nextSequenceNumber}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsQuickAddOpen(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors"
              >
                <Zap className="h-4 w-4" />
                Quick Add Day #{nextSequenceNumber}
              </button>
              <button
                onClick={() => setIsAddDialogOpen(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition-colors"
              >
                <Search className="h-4 w-4" />
                From Library
              </button>
            </div>
          </div>

          {/* Workout List */}
          {workoutsLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
            </div>
          ) : programWorkouts?.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
                <Calendar className="h-8 w-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                No workouts yet
              </h3>
              <p className="text-slate-500 mb-6">
                Click "Quick Add" to add your first daily workout
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {programWorkouts?.map((pw) => (
                <WorkoutCard
                  key={pw.id}
                  programWorkout={pw}
                  onDelete={() => setDeleteId(pw.id)}
                  onEdit={() => setEditingDay(pw)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {!selectedProgram && infinityPrograms && infinityPrograms.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto mb-4">
            <Infinity className="h-8 w-8 text-primary-300" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            Select a Program
          </h3>
          <p className="text-slate-500">
            Choose an infinity program above to manage its daily workouts
          </p>
        </div>
      )}

      {infinityPrograms?.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
            <Infinity className="h-8 w-8 text-slate-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            No Infinity Programs
          </h3>
          <p className="text-slate-500">
            Create an infinity program first in the Programs section
          </p>
        </div>
      )}

      {/* Add Workout Dialog */}
      {isAddDialogOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Add Workout for Day #{nextSequenceNumber}
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  Select a workout to add to the sequence
                </p>
              </div>
              <button
                onClick={() => {
                  setIsAddDialogOpen(false);
                  setSearchQuery("");
                }}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Search */}
            <div className="px-6 py-4 border-b border-slate-100">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search workouts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                />
              </div>
            </div>

            {/* Workout List */}
            <div className="flex-1 overflow-y-auto p-4">
              <div className="space-y-2">
                {filteredWorkouts?.map((workout) => (
                  <button
                    key={workout.id}
                    onClick={() => addWorkoutMutation.mutate(workout.id)}
                    disabled={addWorkoutMutation.isPending}
                    className="w-full flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-primary-300 hover:bg-primary-50 transition-all text-left disabled:opacity-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center">
                        <Play className="h-5 w-5 text-primary-500" />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">
                          {workout.title}
                        </p>
                        <div className="flex items-center gap-3 text-sm text-slate-500">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {workout.duration_minutes} min
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-xs">
                            {workout.type === "followAlong" ? "Follow Along" : "Sets & Reps"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Plus className="h-5 w-5 text-slate-400" />
                  </button>
                ))}
                {filteredWorkouts?.length === 0 && (
                  <div className="text-center py-8 text-slate-500">
                    No workouts found
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Add Dialog */}
      {isQuickAddOpen && (
        <QuickAddDialog
          programId={selectedProgram}
          programTitle={selectedProgramData?.title || ""}
          dayNumber={nextSequenceNumber}
          categoryId={selectedProgramData?.category_id || null}
          coachId={selectedProgramData?.coach_id || null}
          onClose={() => setIsQuickAddOpen(false)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["program-workouts", selectedProgram] });
            setIsQuickAddOpen(false);
          }}
        />
      )}

      {/* Edit Gym Day Dialog */}
      {editingDay && (
        <EditGymDayDialog
          programWorkout={editingDay}
          onClose={() => setEditingDay(null)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["program-workouts", selectedProgram] });
            setEditingDay(null);
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-lg font-bold text-slate-900 mb-2">
              Remove from Program
            </h3>
            <p className="text-slate-500 mb-6">
              This will remove the workout from this program's sequence. The workout itself will remain in the library.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteWorkoutMutation.mutate(deleteId)}
                disabled={deleteWorkoutMutation.isPending}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-medium transition-colors disabled:opacity-50"
              >
                {deleteWorkoutMutation.isPending ? "Removing..." : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function WorkoutCard({
  programWorkout,
  onDelete,
  onEdit,
}: {
  programWorkout: ProgramWorkout;
  onDelete: () => void;
  onEdit: () => void;
}) {
  // Structured gym day: no linked workout, exercises attached directly
  if (!programWorkout.workout) {
    const exerciseCount = programWorkout.program_day_exercises?.length || 0;
    const supersetCount = new Set(
      programWorkout.program_day_exercises
        ?.map((ex) => ex.superset_group)
        .filter((g) => g != null)
    ).size;
    return (
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg hover:border-primary-200 transition-all group">
        <div className="relative aspect-video bg-gradient-to-br from-emerald-50 to-emerald-100 flex flex-col items-center justify-center">
          <Layers className="h-12 w-12 text-emerald-400" />
          <span className="mt-2 px-2 py-0.5 rounded bg-emerald-200/60 text-emerald-700 text-xs font-semibold">
            Gym Day
          </span>
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
            Day {programWorkout.sequence_number}
          </span>
        </div>
        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-slate-900 line-clamp-2">
              {programWorkout.custom_title || `Day ${programWorkout.sequence_number}`}
            </h3>
            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                onClick={onEdit}
                className="p-1.5 rounded-lg text-slate-400 hover:text-primary-500 hover:bg-primary-50 transition-colors"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                onClick={onDelete}
                className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-500 mt-2">
            <span className="flex items-center gap-1">
              <Dumbbell className="h-4 w-4" />
              {exerciseCount} exercises
            </span>
            {supersetCount > 0 && (
              <span className="px-2 py-0.5 rounded bg-primary-50 text-primary-700 text-xs font-medium">
                {supersetCount} superset{supersetCount > 1 ? "s" : ""}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-2">
            Added {formatDate(programWorkout.created_at || new Date().toISOString())}
          </p>
        </div>
      </div>
    );
  }

  const thumbnail = programWorkout.workout.thumbnail_url;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg hover:border-primary-200 transition-all group">
      {/* Thumbnail */}
      {thumbnail ? (
        <div className="relative aspect-video bg-slate-100">
          <Image
            src={thumbnail}
            alt={programWorkout.workout.title}
            fill
            className="object-cover"
            unoptimized
          />
          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Play className="h-12 w-12 text-white" fill="white" />
          </div>
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-black/70 text-white text-xs font-semibold">
            Day {programWorkout.sequence_number}
          </span>
        </div>
      ) : (
        <div className="relative aspect-video bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center">
          <Play className="h-12 w-12 text-primary-400" />
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-primary-500 text-white text-xs font-semibold">
            Day {programWorkout.sequence_number}
          </span>
        </div>
      )}

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-slate-900 line-clamp-2">
            {programWorkout.workout.title}
          </h3>
          <button
            onClick={onDelete}
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors flex-shrink-0"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-3 text-sm text-slate-500 mt-2">
          <span className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            {programWorkout.workout.duration_minutes} min
          </span>
          {programWorkout.workout.youtube_url && (
            <span className="flex items-center gap-1 text-red-500">
              <Youtube className="h-4 w-4" />
            </span>
          )}
        </div>

        <p className="text-xs text-slate-400 mt-2">
          Added {formatDate(programWorkout.created_at || new Date().toISOString())}
        </p>
      </div>
    </div>
  );
}

function EditGymDayDialog({
  programWorkout,
  onClose,
  onSuccess,
}: {
  programWorkout: ProgramWorkout;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const supabase = createClient();
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(
    programWorkout.custom_title || `Day ${programWorkout.sequence_number}`
  );
  const [notes, setNotes] = useState(programWorkout.notes || "");
  const [builderRows, setBuilderRows] = useState<BuilderExercise[]>(() =>
    toBuilderExercises(
      [...(programWorkout.program_day_exercises || [])].sort(
        (a, b) => (a.sequence_order ?? 0) - (b.sequence_order ?? 0)
      ) as any
    )
  );

  const { data: exercises } = useQuery({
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const { error: pwError } = await (supabase
        .from("program_workouts") as any)
        .update({
          custom_title: title,
          notes: notes || null,
        })
        .eq("id", programWorkout.id);

      if (pwError) throw pwError;

      // Supersets are defined across the whole list, so saving replaces the
      // day's exercise rows in one go (nothing references their ids elsewhere).
      const { error: deleteError } = await (supabase
        .from("program_day_exercises") as any)
        .delete()
        .eq("program_workout_id", programWorkout.id);

      if (deleteError) throw deleteError;

      const groups = computeSupersetGroups(builderRows);
      const { error: insertError } = await (supabase
        .from("program_day_exercises") as any)
        .insert(
          builderRows.map((row, i) => ({
            program_workout_id: programWorkout.id,
            exercise_id: row.exercise.id,
            sequence_order: i + 1,
            sets: row.sets,
            reps: row.reps,
            reps_max: row.reps_max,
            rep_unit: row.rep_unit,
            duration_seconds: row.duration_seconds,
            rest_seconds: row.rest_seconds,
            notes: row.notes || null,
            superset_group: groups[i],
            set_type: row.set_type,
            dropset_count:
              row.set_type === "dropset" ? row.dropset_count : null,
              rep_scheme: row.set_type === "rep_dropset" ? row.rep_scheme : null,
          }))
        );

      if (insertError) throw insertError;

      onSuccess();
    } catch (error) {
      console.error("Error updating gym day:", error);
      alert("Error updating gym day. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Edit Day #{programWorkout.sequence_number}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Structured gym day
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
                Day Name *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder={`Day ${programWorkout.sequence_number} - Upper Body`}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Notes (optional)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="Coach notes for this day"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors resize-none"
              />
            </div>

            <ExerciseListBuilder
              exercises={exercises || []}
              value={builderRows}
              onChange={setBuilderRows}
            />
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
            disabled={saving || !title || builderRows.length === 0}
            className="px-6 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

function QuickAddDialog({
  programId,
  programTitle,
  dayNumber,
  categoryId,
  coachId,
  onClose,
  onSuccess,
}: {
  programId: string;
  programTitle: string;
  dayNumber: number;
  categoryId: string | null;
  coachId: string | null;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const supabase = createClient();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [youtubePreview, setYoutubePreview] = useState<string | null>(null);
  const [customThumbnail, setCustomThumbnail] = useState("");
  const [mode, setMode] = useState<"video" | "structured">("video");
  const [structuredTitle, setStructuredTitle] = useState(`Day ${dayNumber}`);
  const [structuredNotes, setStructuredNotes] = useState("");
  const [builderRows, setBuilderRows] = useState<BuilderExercise[]>([]);

  const { data: exercises } = useQuery({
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

  const [formData, setFormData] = useState({
    title: "",
    youtube_url: "",
    duration_minutes: 30,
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (mode === "video") {
        // Create the workout
        const { data: workout, error: workoutError } = await (supabase
          .from("workouts") as any)
          .insert({
            title: formData.title,
            type: "followAlong",
            youtube_url: formData.youtube_url || null,
            thumbnail_url: customThumbnail || youtubePreview,
            duration_minutes: formData.duration_minutes,
            difficulty: "intermediate",
            location: "home",
            category_id: categoryId,
            coach_id: coachId,
            is_premium: false,
          })
          .select()
          .single();

        if (workoutError) throw workoutError;

        // Add to program
        const { error: programError } = await (supabase
          .from("program_workouts") as any)
          .insert({
            program_id: programId,
            workout_id: workout.id,
            sequence_number: dayNumber,
          });

        if (programError) throw programError;
      } else {
        // Structured gym day: program_workouts row without a workout,
        // exercises attached via program_day_exercises
        const { data: pw, error: pwError } = await (supabase
          .from("program_workouts") as any)
          .insert({
            program_id: programId,
            workout_id: null,
            sequence_number: dayNumber,
            is_rest_day: false,
            custom_title: structuredTitle,
            notes: structuredNotes || null,
          })
          .select()
          .single();

        if (pwError) throw pwError;

        const groups = computeSupersetGroups(builderRows);
        const { error: exercisesError } = await (supabase
          .from("program_day_exercises") as any)
          .insert(
            builderRows.map((row, i) => ({
              program_workout_id: pw.id,
              exercise_id: row.exercise.id,
              sequence_order: i + 1,
              sets: row.sets,
              reps: row.reps,
              reps_max: row.reps_max,
              rep_unit: row.rep_unit,
              duration_seconds: row.duration_seconds,
              rest_seconds: row.rest_seconds,
              notes: row.notes || null,
              superset_group: groups[i],
              set_type: row.set_type,
              dropset_count:
                row.set_type === "dropset" ? row.dropset_count : null,
                rep_scheme: row.set_type === "rep_dropset" ? row.rep_scheme : null,
            }))
          );

        if (exercisesError) throw exercisesError;
      }

      onSuccess();
    } catch (error) {
      console.error("Error creating daily workout:", error);
      alert("Error creating workout. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div
        className={`bg-white rounded-2xl w-full ${
          mode === "structured" ? "max-w-2xl" : "max-w-xl"
        } max-h-[90vh] overflow-hidden flex flex-col`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Quick Add Day #{dayNumber}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {programTitle}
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
          {/* Mode switch */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              type="button"
              onClick={() => setMode("video")}
              className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-colors text-left ${
                mode === "video"
                  ? "border-primary-500 bg-primary-50"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                <Youtube className="h-5 w-5 text-red-500" />
              </div>
              <div>
                <p className="font-semibold text-sm text-slate-900">Video workout</p>
                <p className="text-xs text-slate-500">Follow-along YouTube video</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setMode("structured")}
              className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-colors text-left ${
                mode === "structured"
                  ? "border-emerald-500 bg-emerald-50"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                <Layers className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="font-semibold text-sm text-slate-900">Structured gym day</p>
                <p className="text-xs text-slate-500">Exercises, sets, reps, supersets</p>
              </div>
            </button>
          </div>

          {mode === "structured" ? (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Day Name *
                </label>
                <input
                  type="text"
                  value={structuredTitle}
                  onChange={(e) => setStructuredTitle(e.target.value)}
                  required
                  placeholder={`Day ${dayNumber} - Upper Body`}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Notes (optional)
                </label>
                <textarea
                  value={structuredNotes}
                  onChange={(e) => setStructuredNotes(e.target.value)}
                  rows={2}
                  placeholder="Coach notes for this day"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors resize-none"
                />
              </div>

              <ExerciseListBuilder
                exercises={exercises || []}
                value={builderRows}
                onChange={setBuilderRows}
              />
            </div>
          ) : (
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Workout Name *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
                placeholder={`Day ${dayNumber} - HIIT Workout`}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                YouTube URL *
              </label>
              <input
                type="url"
                value={formData.youtube_url}
                onChange={(e) => setFormData({ ...formData, youtube_url: e.target.value })}
                required
                placeholder="https://www.youtube.com/watch?v=..."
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
                  <div className="w-14 h-14 bg-red-600 rounded-full flex items-center justify-center">
                    <Play className="h-6 w-6 text-white ml-1" fill="white" />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Duration (minutes)
              </label>
              <input
                type="number"
                min={1}
                value={formData.duration_minutes}
                onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) || 30 })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Custom Thumbnail (optional)
              </label>
              <p className="text-sm text-slate-500 mb-3">
                Override the YouTube thumbnail with a custom image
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
          )}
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
            disabled={
              saving ||
              uploading ||
              (mode === "video"
                ? !formData.title || !formData.youtube_url
                : !structuredTitle || builderRows.length === 0)
            }
            className="px-6 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors disabled:opacity-50"
          >
            {saving ? "Creating..." : `Add Day #${dayNumber}`}
          </button>
        </div>
      </div>
    </div>
  );
}
