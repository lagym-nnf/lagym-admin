"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import {
  Plus,
  Search,
  Calendar,
  ListVideo,
  Pencil,
  Trash2,
  Infinity,
  MoreVertical,
  Eye,
} from "lucide-react";

interface Program {
  id: string;
  title: string;
  description: string;
  duration_weeks: number | null;
  type: "fixed" | "infinity";
  difficulty: string;
  is_active: boolean;
  is_premium: boolean;
  thumbnail_url: string | null;
  workouts_per_week: number | null;
  created_at: string;
  _count?: { workouts: number };
}

export default function ProgramsPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const supabase = createClient();

  const { data: programs, isLoading } = useQuery({
    queryKey: ["programs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("programs")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;

      const programsWithCounts = await Promise.all(
        (data as any[]).map(async (program: any) => {
          const { count } = await supabase
            .from("program_workouts")
            .select("*", { count: "exact", head: true })
            .eq("program_id", program.id);
          return { ...program, _count: { workouts: count || 0 } };
        })
      );

      return programsWithCounts as Program[];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase.from("programs") as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["programs"] });
      setDeleteId(null);
    },
  });

  const filteredPrograms = programs?.filter((p) => {
    const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === "all" || p.type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="min-h-full bg-slate-50 p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Programs</h1>
          <p className="text-slate-500 mt-1">Manage your fitness programs</p>
        </div>
        <button
          onClick={() => router.push("/programs/new")}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Program
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search programs..."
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
          <option value="fixed">Fixed (12-week)</option>
          <option value="infinity">Infinity</option>
        </select>
      </div>

      {/* Programs Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
        </div>
      ) : filteredPrograms?.length === 0 ? (
        <EmptyState onCreateClick={() => router.push("/programs/new")} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPrograms?.map((program) => (
            <ProgramCard
              key={program.id}
              program={program}
              onEdit={() => router.push(`/programs/${program.id}`)}
              onDelete={() => setDeleteId(program.id)}
            />
          ))}
        </div>
      )}

      {/* Delete Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Delete Program</h3>
            <p className="text-slate-500 mb-6">
              Are you sure? This will also remove all workout assignments.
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
        <Calendar className="h-8 w-8 text-slate-400" />
      </div>
      <h3 className="text-lg font-semibold text-slate-900 mb-2">No programs yet</h3>
      <p className="text-slate-500 mb-6">Create your first fitness program to get started</p>
      <button
        onClick={onCreateClick}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors"
      >
        <Plus className="h-4 w-4" />
        Create Program
      </button>
    </div>
  );
}

function ProgramCard({
  program,
  onEdit,
  onDelete,
}: {
  program: Program;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [showMenu, setShowMenu] = useState(false);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg hover:border-primary-200 transition-all">
      {/* Image */}
      <div className="h-40 bg-gradient-to-br from-primary-100 to-primary-50 relative">
        {program.thumbnail_url ? (
          <Image
            src={program.thumbnail_url}
            alt={program.title}
            fill
            className="object-cover"
            unoptimized
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            {program.type === "infinity" ? (
              <Infinity className="h-12 w-12 text-primary-300" />
            ) : (
              <Calendar className="h-12 w-12 text-primary-300" />
            )}
          </div>
        )}

        {/* Type Badge */}
        <div className="absolute top-3 left-3">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white/90 text-slate-700">
            {program.type === "infinity" ? (
              <Infinity className="h-3 w-3" />
            ) : (
              <Calendar className="h-3 w-3" />
            )}
            {program.type === "infinity" ? "Infinity" : `${program.duration_weeks || 12}w`}
          </span>
        </div>

        {/* Status */}
        <div className="absolute top-3 right-3">
          <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
            program.is_active
              ? "bg-green-100 text-green-700"
              : "bg-slate-100 text-slate-600"
          }`}>
            {program.is_active ? "Active" : "Inactive"}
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
      <div className="p-5">
        <h3 className="font-bold text-slate-900 mb-1 line-clamp-1">{program.title}</h3>
        <p className="text-sm text-slate-500 line-clamp-2 mb-3">
          {program.description || "No description"}
        </p>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 text-sm text-slate-500">
            <span className="flex items-center gap-1">
              <ListVideo className="h-4 w-4" />
              {program._count?.workouts || 0}
            </span>
            {program.workouts_per_week && (
              <span>{program.workouts_per_week}x/week</span>
            )}
          </div>
          <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${
            program.difficulty === "beginner"
              ? "bg-green-100 text-green-700"
              : program.difficulty === "intermediate"
              ? "bg-yellow-100 text-yellow-700"
              : "bg-red-100 text-red-700"
          }`}>
            {program.difficulty || "All"}
          </span>
        </div>
      </div>
    </div>
  );
}
