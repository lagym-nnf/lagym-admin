"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/lib/hooks";
import { createClient } from "@/lib/supabase/client";
import {
  BookOpen,
  Dumbbell,
  ListVideo,
  Users,
  MessageSquare,
  Bell,
  Calendar,
  TrendingUp,
  ArrowUpRight,
  Plus,
  Sparkles,
} from "lucide-react";

interface DashboardStats {
  programs: number;
  workouts: number;
  exercises: number;
  clients: number;
  pendingRequests: number;
}

export default function DashboardPage() {
  const router = useRouter();
  const { adminUser, role, isCoach, coachId } = useUser();
  const [stats, setStats] = useState<DashboardStats>({
    programs: 0,
    workouts: 0,
    exercises: 0,
    clients: 0,
    pendingRequests: 0,
  });
  const supabase = createClient();

  useEffect(() => {
    const fetchStats = async () => {
      const [programs, workouts, exercises, clients, requests] = await Promise.all([
        supabase.from("programs").select("id", { count: "exact", head: true }),
        supabase.from("workouts").select("id", { count: "exact", head: true }),
        supabase.from("exercises").select("id", { count: "exact", head: true }),
        isCoach && coachId
          ? supabase
              .from("private_coaching_clients")
              .select("id", { count: "exact", head: true })
              .eq("coach_id", coachId)
              .eq("status", "active")
          : supabase
              .from("private_coaching_clients")
              .select("id", { count: "exact", head: true })
              .eq("status", "active"),
        isCoach && coachId
          ? supabase
              .from("coaching_requests")
              .select("id", { count: "exact", head: true })
              .eq("coach_id", coachId)
              .eq("status", "pending")
          : supabase
              .from("coaching_requests")
              .select("id", { count: "exact", head: true })
              .eq("status", "pending"),
      ]);

      setStats({
        programs: programs.count || 0,
        workouts: workouts.count || 0,
        exercises: exercises.count || 0,
        clients: clients.count || 0,
        pendingRequests: requests.count || 0,
      });
    };

    fetchStats();
  }, [supabase, isCoach, coachId]);

  const firstName = adminUser?.full_name?.split(" ")[0] || "Admin";

  return (
    <div className="min-h-full bg-slate-50 p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Welcome back, {firstName}
          </h1>
          <p className="text-slate-500 mt-1">
            Here&apos;s what&apos;s happening with your fitness platform today.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-700 hover:border-slate-300 transition-all shadow-sm">
            <Bell className="h-5 w-5" />
          </button>
          <button
            onClick={() => router.push("/workouts/new")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold shadow-lg shadow-primary-500/25 hover:shadow-xl hover:shadow-primary-500/30 transition-all"
          >
            <Plus className="h-4 w-4" />
            New Workout
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <StatsCard
          icon={BookOpen}
          label="Programs"
          value={stats.programs}
          change="+2 this week"
          onClick={() => router.push("/programs")}
        />
        <StatsCard
          icon={ListVideo}
          label="Workouts"
          value={stats.workouts}
          change="+5 this week"
          onClick={() => router.push("/workouts")}
        />
        <StatsCard
          icon={Users}
          label="Active Clients"
          value={stats.clients}
          change="+3 this month"
          onClick={() => router.push("/clients")}
        />
        <StatsCard
          icon={MessageSquare}
          label="Pending Requests"
          value={stats.pendingRequests}
          change="Needs attention"
          highlight={stats.pendingRequests > 0}
          onClick={() => router.push("/coaching-requests")}
        />
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Actions */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900">Quick Actions</h2>
              <Sparkles className="h-5 w-5 text-primary-500" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <QuickAction
                icon={ListVideo}
                label="Add Workout"
                onClick={() => router.push("/workouts/new")}
              />
              <QuickAction
                icon={BookOpen}
                label="New Program"
                onClick={() => router.push("/programs/new")}
              />
              <QuickAction
                icon={Dumbbell}
                label="Add Exercise"
                onClick={() => router.push("/exercises")}
              />
              <QuickAction
                icon={Calendar}
                label="Schedule"
                onClick={() => router.push("/daily-workouts")}
              />
            </div>
          </div>

          {/* Content Overview */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900">Content Overview</h2>
              <button className="text-sm font-medium text-primary-500 hover:text-primary-600 flex items-center gap-1">
                View all <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <ContentItem
                icon={BookOpen}
                title="Programs"
                count={stats.programs}
                description="Active fitness programs"
              />
              <ContentItem
                icon={ListVideo}
                title="Workouts"
                count={stats.workouts}
                description="Video workouts available"
              />
              <ContentItem
                icon={Dumbbell}
                title="Exercises"
                count={stats.exercises}
                description="Exercise library items"
              />
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Activity Feed */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900">Activity</h2>
              <TrendingUp className="h-5 w-5 text-primary-500" />
            </div>
            <div className="space-y-4">
              {stats.pendingRequests > 0 && (
                <ActivityItem
                  title="New coaching request"
                  description={`${stats.pendingRequests} pending`}
                  time="Just now"
                  isNew
                />
              )}
              <ActivityItem
                title="System ready"
                description="Dashboard loaded"
                time="Now"
              />
              <ActivityItem
                title="Content stats"
                description={`${stats.programs} programs, ${stats.workouts} workouts`}
                time="Updated"
              />
            </div>
          </div>

          {/* Pro Tip Card */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 text-white">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center mb-4">
              <Sparkles className="h-5 w-5 text-primary-400" />
            </div>
            <h3 className="font-bold text-lg mb-2">Pro Tip</h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              Add YouTube URLs to your workouts for seamless video playback in the mobile app.
            </p>
            <button
              onClick={() => router.push("/workouts/new")}
              className="mt-4 w-full py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-medium text-sm transition-colors"
            >
              Create Workout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatsCard({
  icon: Icon,
  label,
  value,
  change,
  highlight = false,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  change: string;
  highlight?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative overflow-hidden bg-white rounded-2xl border border-slate-200 p-5 text-left transition-all hover:shadow-lg hover:border-primary-200 group ${
        highlight ? "ring-2 ring-primary-500/50" : ""
      }`}
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary-500 to-accent opacity-5 rounded-full -translate-y-1/2 translate-x-1/2 group-hover:opacity-10 transition-opacity" />
      <div className="inline-flex p-2.5 rounded-xl bg-slate-100 group-hover:bg-primary-50 mb-4 transition-colors">
        <Icon className="h-5 w-5 text-slate-600 group-hover:text-primary-600 transition-colors" />
      </div>
      <p className="text-3xl font-bold text-slate-900">{value}</p>
      <p className="text-sm font-medium text-slate-500 mt-1">{label}</p>
      <p className="text-xs text-slate-400 mt-2">{change}</p>
      {highlight && (
        <span className="absolute top-4 right-4 flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-primary-500"></span>
        </span>
      )}
    </button>
  );
}

function QuickAction({
  icon: Icon,
  label,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-3 p-4 rounded-xl bg-slate-50 hover:bg-primary-50 border border-transparent hover:border-primary-100 transition-all group"
    >
      <div className="w-12 h-12 rounded-xl bg-white shadow-sm flex items-center justify-center group-hover:shadow-md group-hover:scale-105 transition-all">
        <Icon className="h-5 w-5 text-slate-500 group-hover:text-primary-600 transition-colors" />
      </div>
      <span className="text-sm font-medium text-slate-600 group-hover:text-slate-900">{label}</span>
    </button>
  );
}

function ContentItem({
  icon: Icon,
  title,
  count,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  count: number;
  description: string;
}) {
  return (
    <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 hover:bg-primary-50 transition-colors group">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-slate-200 group-hover:bg-primary-100 flex items-center justify-center transition-colors">
          <Icon className="h-5 w-5 text-slate-600 group-hover:text-primary-600 transition-colors" />
        </div>
        <div>
          <p className="font-semibold text-slate-900">{title}</p>
          <p className="text-sm text-slate-500">{description}</p>
        </div>
      </div>
      <span className="text-2xl font-bold text-slate-900">{count}</span>
    </div>
  );
}

function ActivityItem({
  title,
  description,
  time,
  isNew = false,
}: {
  title: string;
  description: string;
  time: string;
  isNew?: boolean;
}) {
  return (
    <div className={`flex items-start gap-3 p-3 rounded-xl ${isNew ? "bg-primary-50" : "hover:bg-slate-50"} transition-colors`}>
      <div className={`w-2 h-2 rounded-full mt-2 ${isNew ? "bg-primary-500" : "bg-slate-300"}`} />
      <div className="flex-1 min-w-0">
        <p className="font-medium text-slate-900 text-sm">{title}</p>
        <p className="text-xs text-slate-500">{description}</p>
      </div>
      <span className="text-xs text-slate-400">{time}</span>
    </div>
  );
}
