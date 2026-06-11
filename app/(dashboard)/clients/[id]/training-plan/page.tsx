"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/types";
import { useUser } from "@/lib/hooks";
import { formatDate } from "@/lib/utils";
import {
  ArrowLeft,
  Plus,
  Calendar,
  Clock,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  Target,
  MapPin,
  Search,
  Play,
} from "lucide-react";
import {
  addDays,
  startOfWeek,
  endOfWeek,
  format,
  isSameDay,
  addWeeks,
  subWeeks,
} from "date-fns";

type Profile = Tables<"profiles">;
type Workout = Tables<"workouts">;
type TrainingPlan = Tables<"training_plans">;
type TrainingPlanWorkout = Tables<"training_plan_workouts"> & {
  workout: Workout;
};

export default function TrainingPlanPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = params.id as string;
  const { coachId } = useUser();
  const supabase = createClient();
  const queryClient = useQueryClient();

  const [currentWeekStart, setCurrentWeekStart] = useState(
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const [isCreatePlanOpen, setIsCreatePlanOpen] = useState(false);
  const [isAddWorkoutOpen, setIsAddWorkoutOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [newPlanData, setNewPlanData] = useState({
    title: "",
    description: "",
    duration_weeks: 4,
  });

  const { data: client } = useQuery({
    queryKey: ["client", clientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", clientId)
        .single();
      if (error) throw error;
      return data as Profile;
    },
  });

  const { data: activePlan } = useQuery({
    queryKey: ["training-plan", clientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("training_plans")
        .select("*")
        .eq("client_user_id", clientId)
        .in("status", ["draft", "active"])
        .order("created_at", { ascending: false })
        .limit(1)
        .single();
      if (error && error.code !== "PGRST116") throw error;
      return data as TrainingPlan | null;
    },
  });

  const { data: planWorkouts } = useQuery({
    queryKey: ["plan-workouts", activePlan?.id],
    queryFn: async () => {
      if (!activePlan) return [];
      const { data, error } = await supabase
        .from("training_plan_workouts")
        .select("*, workout:workouts(*)")
        .eq("training_plan_id", activePlan.id)
        .order("scheduled_date");
      if (error) throw error;
      return data as TrainingPlanWorkout[];
    },
    enabled: !!activePlan,
  });

  const { data: workouts } = useQuery({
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

  const createPlanMutation = useMutation({
    mutationFn: async () => {
      if (!coachId) throw new Error("No coach ID");
      const startDate = new Date();
      const endDate = addWeeks(startDate, newPlanData.duration_weeks);

      const { data, error } = await (supabase
        .from("training_plans") as any)
        .insert({
          coach_id: coachId,
          client_user_id: clientId,
          title: newPlanData.title,
          description: newPlanData.description || null,
          start_date: startDate.toISOString().split("T")[0],
          end_date: endDate.toISOString().split("T")[0],
          duration_weeks: newPlanData.duration_weeks,
          status: "draft",
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["training-plan", clientId] });
      setIsCreatePlanOpen(false);
      setNewPlanData({ title: "", description: "", duration_weeks: 4 });
    },
  });

  const addWorkoutMutation = useMutation({
    mutationFn: async ({
      workoutId,
      date,
      notes,
    }: {
      workoutId: string;
      date: Date;
      notes?: string;
    }) => {
      if (!activePlan) throw new Error("No active plan");

      const dayOfWeek = date.getDay() === 0 ? 7 : date.getDay();
      const weekNumber = Math.ceil(
        (date.getTime() - new Date(activePlan.start_date).getTime()) /
          (7 * 24 * 60 * 60 * 1000)
      );

      const { error } = await (supabase
        .from("training_plan_workouts") as any)
        .insert({
          training_plan_id: activePlan.id,
          workout_id: workoutId,
          scheduled_date: date.toISOString().split("T")[0],
          week_number: weekNumber,
          day_of_week: dayOfWeek,
          coach_notes: notes || null,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["plan-workouts", activePlan?.id] });
      setIsAddWorkoutOpen(false);
      setSelectedDate(null);
    },
  });

  const updatePlanStatusMutation = useMutation({
    mutationFn: async (status: string) => {
      if (!activePlan) throw new Error("No active plan");
      const { error } = await (supabase
        .from("training_plans") as any)
        .update({ status })
        .eq("id", activePlan.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["training-plan", clientId] });
    },
  });

  const removeWorkoutMutation = useMutation({
    mutationFn: async (workoutId: string) => {
      const { error } = await (supabase
        .from("training_plan_workouts") as any)
        .delete()
        .eq("id", workoutId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["plan-workouts", activePlan?.id] });
    },
  });

  const weekDays = Array.from({ length: 7 }, (_, i) =>
    addDays(currentWeekStart, i)
  );

  const getWorkoutsForDate = (date: Date) => {
    return planWorkouts?.filter((pw) =>
      isSameDay(new Date(pw.scheduled_date), date)
    );
  };

  return (
    <div className="min-h-full bg-slate-50 p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push("/clients")}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-white border border-slate-200 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Training Plan</h1>
            <p className="text-slate-500 mt-1">{client?.full_name || "Client"}</p>
          </div>
        </div>
      </div>

      {/* Client Info Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-primary-100 flex items-center justify-center text-primary-600 font-bold text-2xl">
            {client?.full_name?.[0]?.toUpperCase() || "U"}
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-slate-900">
              {client?.full_name}
            </h2>
            <p className="text-slate-500">{client?.email}</p>
            <div className="flex items-center gap-2 mt-2">
              {client?.fitness_level && (
                <span className="px-2.5 py-1 rounded-lg bg-primary-50 text-primary-700 text-xs font-medium capitalize">
                  {client.fitness_level}
                </span>
              )}
              {client?.workout_location && (
                <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs">
                  <MapPin className="h-3 w-3" />
                  {client.workout_location}
                </span>
              )}
            </div>
          </div>
          {client?.fitness_goals && client.fitness_goals.length > 0 && (
            <div className="text-right">
              <p className="text-sm text-slate-400 mb-2">Goals</p>
              <div className="flex flex-wrap gap-1 justify-end">
                {client.fitness_goals.map((goal) => (
                  <span
                    key={goal}
                    className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-xs"
                  >
                    {goal}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* No Plan State */}
      {!activePlan && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
            <Calendar className="h-8 w-8 text-slate-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            No Active Training Plan
          </h3>
          <p className="text-slate-500 mb-6">
            Create a personalized training plan for this client
          </p>
          <button
            onClick={() => setIsCreatePlanOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors"
          >
            <Plus className="h-4 w-4" />
            Create Training Plan
          </button>
        </div>
      )}

      {/* Active Plan */}
      {activePlan && (
        <>
          {/* Plan Header */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {activePlan.title}
                </h2>
                <p className="text-slate-500 mt-1">
                  {formatDate(activePlan.start_date)} —{" "}
                  {activePlan.end_date ? formatDate(activePlan.end_date) : "Ongoing"}
                  {" · "}
                  {activePlan.duration_weeks} weeks
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                    activePlan.status === "active"
                      ? "bg-green-50 text-green-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {activePlan.status}
                </span>
                {activePlan.status === "draft" && (
                  <button
                    onClick={() => updatePlanStatusMutation.mutate("active")}
                    className="px-4 py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-sm font-medium transition-colors"
                  >
                    Publish Plan
                  </button>
                )}
              </div>
            </div>
            {activePlan.description && (
              <p className="text-slate-600 mt-4 pt-4 border-t border-slate-100">
                {activePlan.description}
              </p>
            )}
          </div>

          {/* Calendar Navigation */}
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => setCurrentWeekStart(subWeeks(currentWeekStart, 1))}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-white border border-slate-200 transition-colors"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <h3 className="font-semibold text-slate-900">
              {format(currentWeekStart, "MMM d")} —{" "}
              {format(endOfWeek(currentWeekStart, { weekStartsOn: 1 }), "MMM d, yyyy")}
            </h3>
            <button
              onClick={() => setCurrentWeekStart(addWeeks(currentWeekStart, 1))}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-white border border-slate-200 transition-colors"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* Weekly Calendar */}
          <div className="grid grid-cols-7 gap-3">
            {weekDays.map((date) => {
              const dayWorkouts = getWorkoutsForDate(date);
              const isToday = isSameDay(date, new Date());

              return (
                <div
                  key={date.toISOString()}
                  className={`bg-white rounded-2xl border min-h-[200px] ${
                    isToday ? "border-primary-300 ring-1 ring-primary-100" : "border-slate-200"
                  }`}
                >
                  {/* Day Header */}
                  <div className="flex items-center justify-between p-3 border-b border-slate-100">
                    <div>
                      <p className="text-xs text-slate-400 uppercase">
                        {format(date, "EEE")}
                      </p>
                      <p
                        className={`text-lg font-bold ${
                          isToday ? "text-primary-600" : "text-slate-900"
                        }`}
                      >
                        {format(date, "d")}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedDate(date);
                        setIsAddWorkoutOpen(true);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-primary-50 transition-colors"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Day Workouts */}
                  <div className="p-2 space-y-2">
                    {dayWorkouts?.map((pw) => (
                      <div
                        key={pw.id}
                        className={`p-2.5 rounded-xl text-xs ${
                          pw.is_completed
                            ? "bg-green-50 border border-green-200"
                            : "bg-slate-50"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <p className="font-semibold text-slate-900 line-clamp-2">
                            {pw.workout.title}
                          </p>
                          <button
                            onClick={() => removeWorkoutMutation.mutate(pw.id)}
                            className="p-0.5 rounded text-slate-400 hover:text-red-500 transition-colors flex-shrink-0"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="flex items-center gap-2 mt-1.5 text-slate-500">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {pw.workout.duration_minutes}m
                          </span>
                          {pw.is_completed && (
                            <span className="flex items-center gap-1 text-green-600 ml-auto">
                              <Check className="h-3 w-3" />
                              Done
                            </span>
                          )}
                        </div>
                        {pw.coach_notes && (
                          <p className="mt-1.5 text-slate-400 italic line-clamp-1">
                            {pw.coach_notes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Create Plan Modal */}
      {isCreatePlanOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              Create Training Plan
            </h3>
            <p className="text-slate-500 text-sm mb-6">
              Set up a new personalized training plan for {client?.full_name}
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Plan Title
                </label>
                <input
                  type="text"
                  value={newPlanData.title}
                  onChange={(e) =>
                    setNewPlanData({ ...newPlanData, title: e.target.value })
                  }
                  placeholder="e.g., Strength Building Program"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Description
                </label>
                <textarea
                  value={newPlanData.description}
                  onChange={(e) =>
                    setNewPlanData({ ...newPlanData, description: e.target.value })
                  }
                  placeholder="Describe the plan goals and approach..."
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors resize-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Duration
                </label>
                <select
                  value={newPlanData.duration_weeks.toString()}
                  onChange={(e) =>
                    setNewPlanData({
                      ...newPlanData,
                      duration_weeks: parseInt(e.target.value),
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                >
                  {[2, 4, 6, 8, 12].map((weeks) => (
                    <option key={weeks} value={weeks.toString()}>
                      {weeks} weeks
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setIsCreatePlanOpen(false)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => createPlanMutation.mutate()}
                disabled={!newPlanData.title || createPlanMutation.isPending}
                className="flex-1 px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-medium transition-colors disabled:opacity-50"
              >
                {createPlanMutation.isPending ? "Creating..." : "Create Plan"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Workout Modal */}
      {isAddWorkoutOpen && selectedDate && (
        <AddWorkoutModal
          date={selectedDate}
          workouts={workouts || []}
          onSubmit={(workoutId, notes) => {
            addWorkoutMutation.mutate({
              workoutId,
              date: selectedDate,
              notes,
            });
          }}
          isSubmitting={addWorkoutMutation.isPending}
          onClose={() => {
            setIsAddWorkoutOpen(false);
            setSelectedDate(null);
          }}
        />
      )}
    </div>
  );
}

function AddWorkoutModal({
  date,
  workouts,
  onSubmit,
  isSubmitting,
  onClose,
}: {
  date: Date;
  workouts: Workout[];
  onSubmit: (workoutId: string, notes?: string) => void;
  isSubmitting: boolean;
  onClose: () => void;
}) {
  const [selectedWorkout, setSelectedWorkout] = useState("");
  const [notes, setNotes] = useState("");
  const [search, setSearch] = useState("");

  const filteredWorkouts = workouts.filter((w) =>
    w.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Add Workout</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {format(date, "EEEE, MMMM d")}
            </p>
          </div>
          <button
            onClick={onClose}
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
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search workouts..."
              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
            />
          </div>
        </div>

        {/* Workout List */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-2">
            {filteredWorkouts.map((w) => (
              <button
                key={w.id}
                onClick={() => setSelectedWorkout(w.id)}
                className={`w-full p-3 rounded-xl border text-left transition-all ${
                  selectedWorkout === w.id
                    ? "border-primary-500 bg-primary-50"
                    : "border-slate-200 hover:border-primary-300"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      selectedWorkout === w.id
                        ? "bg-primary-500 text-white"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <Play className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-slate-900">{w.title}</p>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {w.duration_minutes} min
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-100">
                        {w.type === "followAlong" ? "Follow Along" : "Sets & Reps"}
                      </span>
                    </div>
                  </div>
                  {selectedWorkout === w.id && (
                    <Check className="h-5 w-5 text-primary-500" />
                  )}
                </div>
              </button>
            ))}
            {filteredWorkouts.length === 0 && (
              <div className="text-center py-8 text-slate-500">
                No workouts found
              </div>
            )}
          </div>
        </div>

        {/* Notes & Actions */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50">
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Coach Notes (optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add specific instructions for this client..."
              rows={2}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors resize-none"
            />
          </div>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-white transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => onSubmit(selectedWorkout, notes)}
              disabled={!selectedWorkout || isSubmitting}
              className="flex-1 px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-medium transition-colors disabled:opacity-50"
            >
              {isSubmitting ? "Adding..." : "Add Workout"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
