"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { extractYouTubeId, getYouTubeThumbnail } from "@/lib/utils";
import {
  Plus,
  Search,
  Clock,
  Flame,
  Pencil,
  Trash2,
  Play,
  MoreVertical,
  ListVideo,
} from "lucide-react";

interface Workout {
  id: string;
  title: string;
  description: string;
  duration_minutes: number;
  type: "followAlong" | "setsReps";
  difficulty: string;
  calories_burned: number | null;
  thumbnail_url: string | null;
  youtube_url: string | null;
  created_at: string;
}

export default function WorkoutsPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterDifficulty, setFilterDifficulty] = useState<string>("all");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const supabase = createClient();

  const { data: workouts, isLoading } = useQuery({
    queryKey: ["workouts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workouts")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Workout[];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("workouts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workouts"] });
      setDeleteId(null);
    },
  });

  const filteredWorkouts = workouts?.filter((w) => {
    const matchesSearch = w.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === "all" || w.type === filterType;
    const matchesDifficulty = filterDifficulty === "all" || w.difficulty === filterDifficulty;
    return matchesSearch && matchesType && matchesDifficulty;
  });

  const getThumbnail = (workout: Workout): string | null => {
    if (workout.youtube_url) {
      const videoId = extractYouTubeId(workout.youtube_url);
      if (videoId) return getYouTubeThumbnail(videoId);
    }
    return workout.thumbnail_url;
  };

  return (
    <div className="min-h-full bg-slate-50 p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Workouts</h1>
          <p className="text-slate-500 mt-1">Manage your workout library</p>
        </div>
        <button
          onClick={() => router.push("/workouts/new")}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Workout
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search workouts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors bg-white"
          />
        </div>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors bg-white text-slate-700"
        >
          <option value="all">All Types</option>
          <option value="followAlong">Follow Along</option>
          <option value="setsReps">Sets & Reps</option>
        </select>
        <select
          value={filterDifficulty}
          onChange={(e) => setFilterDifficulty(e.target.value)}
          className="px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors bg-white text-slate-700"
        >
          <option value="all">All Levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>

      {/* Workouts Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
        </div>
      ) : filteredWorkouts?.length === 0 ? (
        <EmptyState onCreateClick={() => router.push("/workouts/new")} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredWorkouts?.map((workout) => (
            <WorkoutCard
              key={workout.id}
              workout={workout}
              thumbnail={getThumbnail(workout)}
              onEdit={() => router.push(`/workouts/${workout.id}`)}
              onDelete={() => setDeleteId(workout.id)}
            />
          ))}
        </div>
      )}

      {/* Delete Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Delete Workout</h3>
            <p className="text-slate-500 mb-6">
              Are you sure? This action cannot be undone.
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
        <ListVideo className="h-8 w-8 text-slate-400" />
      </div>
      <h3 className="text-lg font-semibold text-slate-900 mb-2">No workouts yet</h3>
      <p className="text-slate-500 mb-6">Create your first workout to get started</p>
      <button
        onClick={onCreateClick}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors"
      >
        <Plus className="h-4 w-4" />
        Create Workout
      </button>
    </div>
  );
}

function WorkoutCard({
  workout,
  thumbnail,
  onEdit,
  onDelete,
}: {
  workout: Workout;
  thumbnail: string | null;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [showMenu, setShowMenu] = useState(false);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg hover:border-primary-200 transition-all group">
      {/* Thumbnail */}
      <div className="aspect-video bg-gradient-to-br from-primary-100 to-primary-50 relative">
        {thumbnail ? (
          <Image
            src={thumbnail}
            alt={workout.title}
            fill
            className="object-cover"
            unoptimized
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Play className="h-12 w-12 text-primary-300" />
          </div>
        )}

        {/* Play overlay on hover */}
        {thumbnail && (
          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center">
              <Play className="h-6 w-6 text-slate-900 ml-1" />
            </div>
          </div>
        )}

        {/* Type Badge */}
        <div className="absolute top-3 left-3">
          <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-white/90 text-slate-700">
            {workout.type === "followAlong" ? "Follow Along" : "Sets & Reps"}
          </span>
        </div>

        {/* Menu */}
        <div className="absolute bottom-3 right-3">
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(!showMenu);
              }}
              className="p-2 rounded-lg bg-white/90 hover:bg-white text-slate-600 transition-colors"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
            {showMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
                <div className="absolute right-0 bottom-full mb-2 w-36 bg-white rounded-xl shadow-lg border border-slate-200 py-1 z-20">
                  <button
                    onClick={() => { setShowMenu(false); onEdit(); }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-4 w-4" />
                    Edit
                  </button>
                  <button
                    onClick={() => { setShowMenu(false); onDelete(); }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-bold text-slate-900 mb-1 line-clamp-1">{workout.title}</h3>
        <p className="text-sm text-slate-500 line-clamp-2 mb-3">
          {workout.description || "No description"}
        </p>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 text-sm text-slate-500">
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {workout.duration_minutes}m
            </span>
            {workout.calories_burned && (
              <span className="flex items-center gap-1">
                <Flame className="h-4 w-4" />
                {workout.calories_burned}
              </span>
            )}
          </div>
          <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${
            workout.difficulty === "beginner"
              ? "bg-green-100 text-green-700"
              : workout.difficulty === "intermediate"
              ? "bg-yellow-100 text-yellow-700"
              : "bg-red-100 text-red-700"
          }`}>
            {workout.difficulty}
          </span>
        </div>
      </div>
    </div>
  );
}
