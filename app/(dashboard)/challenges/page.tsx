"use client";

import { useState } from "react";
import Image from "next/image";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import {
  Plus,
  Trophy,
  Calendar,
  Target,
  Zap,
  X,
  Trash2,
  Pencil,
  Clock,
  Star,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import { ImageUpload } from "@/components/ui/image-upload";

interface Challenge {
  id: string;
  title: string;
  description: string | null;
  challenge_type: string;
  target_value: number;
  target_unit: string;
  difficulty: string;
  points: number;
  thumbnail_url: string | null;
  scheduled_date: string | null;
  is_active: boolean;
  created_at: string;
}

export default function ChallengesPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingChallenge, setEditingChallenge] = useState<Challenge | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const supabase = createClient();

  const { data: challenges, isLoading } = useQuery({
    queryKey: ["daily-challenges"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("daily_challenges")
        .select("*")
        .order("scheduled_date", { ascending: false, nullsFirst: false });
      if (error) throw error;
      return data as Challenge[];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("daily_challenges")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["daily-challenges"] });
      setDeleteId(null);
    },
  });

  const handleEdit = (challenge: Challenge) => {
    setEditingChallenge(challenge);
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingChallenge(null);
  };

  // Group challenges by date
  const todayChallenges = challenges?.filter(c => {
    if (!c.scheduled_date) return false;
    const today = new Date().toISOString().split('T')[0];
    return c.scheduled_date === today;
  });

  const upcomingChallenges = challenges?.filter(c => {
    if (!c.scheduled_date) return false;
    const today = new Date().toISOString().split('T')[0];
    return c.scheduled_date > today;
  });

  const pastChallenges = challenges?.filter(c => {
    if (!c.scheduled_date) return true; // unscheduled goes to past/library
    const today = new Date().toISOString().split('T')[0];
    return c.scheduled_date < today;
  });

  return (
    <div className="min-h-full bg-slate-50 p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Daily Challenges</h1>
          <p className="text-slate-500 mt-1">Create and schedule daily challenges for users</p>
        </div>
        <button
          onClick={() => setIsDialogOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors"
        >
          <Plus className="h-5 w-5" />
          New Challenge
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Today's Challenge */}
          {todayChallenges && todayChallenges.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
                  <Zap className="h-4 w-4 text-green-600" />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">Today's Challenge</h2>
              </div>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {todayChallenges.map((challenge) => (
                  <ChallengeCard
                    key={challenge.id}
                    challenge={challenge}
                    onEdit={() => handleEdit(challenge)}
                    onDelete={() => setDeleteId(challenge.id)}
                    isToday
                  />
                ))}
              </div>
            </section>
          )}

          {/* Upcoming Challenges */}
          {upcomingChallenges && upcomingChallenges.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Calendar className="h-4 w-4 text-blue-600" />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">Upcoming</h2>
              </div>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {upcomingChallenges.map((challenge) => (
                  <ChallengeCard
                    key={challenge.id}
                    challenge={challenge}
                    onEdit={() => handleEdit(challenge)}
                    onDelete={() => setDeleteId(challenge.id)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Past / Library */}
          {pastChallenges && pastChallenges.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                  <Trophy className="h-4 w-4 text-slate-600" />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">Challenge Library</h2>
              </div>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {pastChallenges.map((challenge) => (
                  <ChallengeCard
                    key={challenge.id}
                    challenge={challenge}
                    onEdit={() => handleEdit(challenge)}
                    onDelete={() => setDeleteId(challenge.id)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Empty State */}
          {challenges?.length === 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto mb-4">
                <Trophy className="h-8 w-8 text-primary-300" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                No challenges yet
              </h3>
              <p className="text-slate-500 mb-6">
                Create your first daily challenge to motivate users
              </p>
              <button
                onClick={() => setIsDialogOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors"
              >
                <Plus className="h-5 w-5" />
                Create Challenge
              </button>
            </div>
          )}
        </div>
      )}

      {/* Create/Edit Dialog */}
      {isDialogOpen && (
        <ChallengeDialog
          challenge={editingChallenge}
          onClose={handleCloseDialog}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["daily-challenges"] });
            handleCloseDialog();
          }}
        />
      )}

      {/* Delete Confirmation */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Delete Challenge</h3>
            <p className="text-slate-500 mb-6">
              Are you sure you want to delete this challenge? This action cannot be undone.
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

function ChallengeCard({
  challenge,
  onEdit,
  onDelete,
  isToday = false,
}: {
  challenge: Challenge;
  onEdit: () => void;
  onDelete: () => void;
  isToday?: boolean;
}) {
  const difficultyColors = {
    beginner: "bg-green-100 text-green-700",
    intermediate: "bg-yellow-100 text-yellow-700",
    advanced: "bg-red-100 text-red-700",
  };

  return (
    <div className={`bg-white rounded-2xl border overflow-hidden hover:shadow-lg transition-all ${isToday ? 'border-green-300 ring-2 ring-green-100' : 'border-slate-200'}`}>
      {/* Thumbnail */}
      {challenge.thumbnail_url ? (
        <div className="relative aspect-video bg-slate-100">
          <Image
            src={challenge.thumbnail_url}
            alt={challenge.title}
            fill
            className="object-cover"
            unoptimized
          />
          {isToday && (
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-green-500 text-white text-xs font-semibold">
              TODAY
            </span>
          )}
        </div>
      ) : (
        <div className="relative aspect-video bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center">
          <Trophy className="h-12 w-12 text-primary-400" />
          {isToday && (
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-green-500 text-white text-xs font-semibold">
              TODAY
            </span>
          )}
        </div>
      )}

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-semibold text-slate-900 line-clamp-1">{challenge.title}</h3>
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

        {challenge.description && (
          <p className="text-sm text-slate-500 line-clamp-2 mb-3">{challenge.description}</p>
        )}

        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-primary-50 text-primary-700 text-xs font-medium">
            <Target className="h-3 w-3" />
            {challenge.target_value} {challenge.target_unit}
          </span>
          <span className={`px-2 py-1 rounded-lg text-xs font-medium ${difficultyColors[challenge.difficulty as keyof typeof difficultyColors] || difficultyColors.intermediate}`}>
            {challenge.difficulty}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-yellow-50 text-yellow-700 text-xs font-medium">
            <Star className="h-3 w-3" />
            {challenge.points} pts
          </span>
        </div>

        {challenge.scheduled_date && (
          <p className="text-xs text-slate-400 mt-3">
            Scheduled: {formatDate(challenge.scheduled_date)}
          </p>
        )}
      </div>
    </div>
  );
}

function ChallengeDialog({
  challenge,
  onClose,
  onSuccess,
}: {
  challenge: Challenge | null;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const supabase = createClient();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [formData, setFormData] = useState({
    title: challenge?.title || "",
    description: challenge?.description || "",
    challenge_type: challenge?.challenge_type || "reps",
    target_value: challenge?.target_value || 100,
    target_unit: challenge?.target_unit || "reps",
    difficulty: challenge?.difficulty || "intermediate",
    points: challenge?.points || 10,
    thumbnail_url: challenge?.thumbnail_url || "",
    scheduled_date: challenge?.scheduled_date || "",
    is_active: challenge?.is_active ?? true,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (challenge) {
        // Update
        const { error } = await (supabase
          .from("daily_challenges") as any)
          .update({
            ...formData,
            scheduled_date: formData.scheduled_date || null,
            thumbnail_url: formData.thumbnail_url || null,
          })
          .eq("id", challenge.id);
        if (error) throw error;
      } else {
        // Create
        const { error } = await (supabase.from("daily_challenges") as any).insert({
          ...formData,
          scheduled_date: formData.scheduled_date || null,
          thumbnail_url: formData.thumbnail_url || null,
        });
        if (error) throw error;
      }
      onSuccess();
    } catch (error) {
      console.error("Error saving challenge:", error);
      alert("Error saving challenge. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-xl font-bold text-slate-900">
            {challenge ? "Edit Challenge" : "New Challenge"}
          </h2>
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
                Challenge Title *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
                placeholder="100 Squats Challenge"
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
                rows={2}
                placeholder="Complete 100 squats before midnight"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Target Value *
                </label>
                <input
                  type="number"
                  min={1}
                  value={formData.target_value}
                  onChange={(e) => setFormData({ ...formData, target_value: parseInt(e.target.value) || 1 })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Unit
                </label>
                <select
                  value={formData.target_unit}
                  onChange={(e) => setFormData({ ...formData, target_unit: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors bg-white"
                >
                  <option value="reps">Reps</option>
                  <option value="seconds">Seconds</option>
                  <option value="minutes">Minutes</option>
                  <option value="meters">Meters</option>
                  <option value="km">Kilometers</option>
                  <option value="steps">Steps</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Difficulty
                </label>
                <select
                  value={formData.difficulty}
                  onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors bg-white"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Points
                </label>
                <input
                  type="number"
                  min={1}
                  value={formData.points}
                  onChange={(e) => setFormData({ ...formData, points: parseInt(e.target.value) || 10 })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Scheduled Date
              </label>
              <input
                type="date"
                value={formData.scheduled_date}
                onChange={(e) => setFormData({ ...formData, scheduled_date: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
              />
              <p className="text-xs text-slate-500 mt-1">Leave empty to add to challenge library</p>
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
                aspectRatio="16/9"
              />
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
            disabled={saving || uploading || !formData.title}
            className="px-6 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors disabled:opacity-50"
          >
            {saving ? "Saving..." : challenge ? "Save Changes" : "Create Challenge"}
          </button>
        </div>
      </div>
    </div>
  );
}
