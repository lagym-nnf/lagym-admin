"use client";

import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/lib/hooks";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { Tables } from "@/lib/supabase/types";
import {
  DollarSign,
  Users,
  TrendingUp,
  CreditCard,
  Crown,
  Clock,
  UserPlus,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

type Profile = Tables<"profiles">;

// Pricing assumptions (adjust to your actual pricing)
const MONTHLY_PRICE = 19.99;
const YEARLY_PRICE = 149.99;

export default function AnalyticsPage() {
  const { isAdmin, loading: userLoading } = useUser();
  const router = useRouter();
  const supabase = createClient();

  // Redirect non-admins
  useEffect(() => {
    if (!userLoading && !isAdmin) {
      router.push("/");
    }
  }, [isAdmin, userLoading, router]);

  const { data: stats, isLoading } = useQuery({
    queryKey: ["financial-analytics"],
    queryFn: async () => {
      // Get all profiles
      const { data, error } = await supabase
        .from("profiles")
        .select("subscription_tier, subscription_status, trial_start_date, trial_end_date, subscription_start_date, created_at");

      if (error) throw error;
      const profiles = data as Profile[];

      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      // Calculate metrics
      const totalUsers = profiles?.length || 0;

      const activeSubscribers = profiles?.filter(
        (p) => p.subscription_status === "active" && p.subscription_tier !== "free"
      ).length || 0;

      const freeUsers = profiles?.filter(
        (p) => p.subscription_tier === "free" || !p.subscription_tier
      ).length || 0;

      const trialUsers = profiles?.filter(
        (p) => p.subscription_status === "trialing" ||
        (p.trial_end_date && new Date(p.trial_end_date) > now)
      ).length || 0;

      const cancelledUsers = profiles?.filter(
        (p) => p.subscription_status === "cancelled"
      ).length || 0;

      // New users this month
      const newUsersThisMonth = profiles?.filter(
        (p) => new Date(p.created_at) >= thirtyDaysAgo
      ).length || 0;

      // New users last 7 days
      const newUsersThisWeek = profiles?.filter(
        (p) => new Date(p.created_at) >= sevenDaysAgo
      ).length || 0;

      // Trial conversions (users who started trial and now have active subscription)
      const trialConverted = profiles?.filter(
        (p) => p.trial_start_date && p.subscription_status === "active" && p.subscription_tier !== "free"
      ).length || 0;

      const totalTrials = profiles?.filter(
        (p) => p.trial_start_date
      ).length || 0;

      const trialConversionRate = totalTrials > 0
        ? Math.round((trialConverted / totalTrials) * 100)
        : 0;

      // Estimated MRR (Monthly Recurring Revenue)
      // Assuming all active subscribers are on monthly plan for simplicity
      const estimatedMRR = activeSubscribers * MONTHLY_PRICE;

      // Premium tier breakdown
      const premiumMonthly = profiles?.filter(
        (p) => p.subscription_tier === "premium_monthly" && p.subscription_status === "active"
      ).length || 0;

      const premiumYearly = profiles?.filter(
        (p) => p.subscription_tier === "premium_yearly" && p.subscription_status === "active"
      ).length || 0;

      // Calculate actual MRR if we have tier data
      const actualMRR = (premiumMonthly * MONTHLY_PRICE) + (premiumYearly * (YEARLY_PRICE / 12));

      return {
        totalUsers,
        activeSubscribers,
        freeUsers,
        trialUsers,
        cancelledUsers,
        newUsersThisMonth,
        newUsersThisWeek,
        trialConversionRate,
        estimatedMRR: actualMRR > 0 ? actualMRR : estimatedMRR,
        premiumMonthly,
        premiumYearly,
        conversionRate: totalUsers > 0 ? Math.round((activeSubscribers / totalUsers) * 100) : 0,
      };
    },
    enabled: isAdmin,
  });

  // Get user growth data for chart
  const { data: growthData } = useQuery({
    queryKey: ["user-growth"],
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("created_at")
        .order("created_at");

      if (!data) return [];
      const profiles = data as Pick<Profile, "created_at">[];

      // Group by month
      const monthlyData: { [key: string]: number } = {};
      profiles.forEach((p) => {
        const date = new Date(p.created_at);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
        monthlyData[key] = (monthlyData[key] || 0) + 1;
      });

      // Convert to cumulative
      let cumulative = 0;
      return Object.entries(monthlyData)
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-6) // Last 6 months
        .map(([month, count]) => {
          cumulative += count;
          return { month, newUsers: count, totalUsers: cumulative };
        });
    },
    enabled: isAdmin,
  });

  if (userLoading || isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-full bg-slate-50 p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Financial Analytics</h1>
        <p className="text-slate-500 mt-1">Revenue and subscription metrics</p>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <MetricCard
          title="Estimated MRR"
          value={`$${stats?.estimatedMRR.toFixed(2) || "0.00"}`}
          icon={DollarSign}
          trend={12}
          color="emerald"
        />
        <MetricCard
          title="Active Subscribers"
          value={stats?.activeSubscribers || 0}
          icon={Crown}
          subtitle={`${stats?.conversionRate || 0}% of users`}
          color="primary"
        />
        <MetricCard
          title="Total Users"
          value={stats?.totalUsers || 0}
          icon={Users}
          subtitle={`+${stats?.newUsersThisMonth || 0} this month`}
          color="blue"
        />
        <MetricCard
          title="Trial Conversion"
          value={`${stats?.trialConversionRate || 0}%`}
          icon={TrendingUp}
          subtitle={`${stats?.trialUsers || 0} in trial`}
          color="amber"
        />
      </div>

      {/* Detailed Stats */}
      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        {/* Subscription Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Subscription Breakdown</h2>
          <div className="space-y-4">
            <BreakdownItem
              label="Premium Monthly"
              value={stats?.premiumMonthly || 0}
              total={stats?.totalUsers || 1}
              color="bg-primary-500"
            />
            <BreakdownItem
              label="Premium Yearly"
              value={stats?.premiumYearly || 0}
              total={stats?.totalUsers || 1}
              color="bg-emerald-500"
            />
            <BreakdownItem
              label="Active Trial"
              value={stats?.trialUsers || 0}
              total={stats?.totalUsers || 1}
              color="bg-amber-500"
            />
            <BreakdownItem
              label="Free Users"
              value={stats?.freeUsers || 0}
              total={stats?.totalUsers || 1}
              color="bg-slate-300"
            />
            <BreakdownItem
              label="Cancelled"
              value={stats?.cancelledUsers || 0}
              total={stats?.totalUsers || 1}
              color="bg-red-400"
            />
          </div>
        </div>

        {/* User Growth */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 lg:col-span-2">
          <h2 className="text-lg font-bold text-slate-900 mb-4">User Growth (Last 6 Months)</h2>
          {growthData && growthData.length > 0 ? (
            <div className="space-y-3">
              {growthData.map((item, index) => (
                <div key={item.month} className="flex items-center gap-4">
                  <span className="text-sm text-slate-500 w-20">{item.month}</span>
                  <div className="flex-1 h-8 bg-slate-100 rounded-lg overflow-hidden relative">
                    <div
                      className="h-full bg-gradient-to-r from-primary-400 to-primary-500 rounded-lg transition-all duration-500"
                      style={{
                        width: `${(item.totalUsers / (growthData[growthData.length - 1]?.totalUsers || 1)) * 100}%`,
                      }}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-600">
                      {item.totalUsers} total (+{item.newUsers})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-slate-400">
              No growth data available yet
            </div>
          )}
        </div>
      </div>

      {/* Revenue Projections */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Revenue Overview</h2>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
            <div className="flex items-center gap-2 text-emerald-600 mb-2">
              <DollarSign className="h-5 w-5" />
              <span className="text-sm font-medium">Monthly Revenue</span>
            </div>
            <p className="text-2xl font-bold text-emerald-700">
              ${stats?.estimatedMRR.toFixed(2) || "0.00"}
            </p>
            <p className="text-xs text-emerald-600 mt-1">
              Based on {stats?.activeSubscribers || 0} active subscribers
            </p>
          </div>

          <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
            <div className="flex items-center gap-2 text-blue-600 mb-2">
              <TrendingUp className="h-5 w-5" />
              <span className="text-sm font-medium">Projected ARR</span>
            </div>
            <p className="text-2xl font-bold text-blue-700">
              ${((stats?.estimatedMRR || 0) * 12).toFixed(2)}
            </p>
            <p className="text-xs text-blue-600 mt-1">
              Annual recurring revenue
            </p>
          </div>

          <div className="p-4 rounded-xl bg-purple-50 border border-purple-100">
            <div className="flex items-center gap-2 text-purple-600 mb-2">
              <UserPlus className="h-5 w-5" />
              <span className="text-sm font-medium">Avg Revenue/User</span>
            </div>
            <p className="text-2xl font-bold text-purple-700">
              ${stats?.totalUsers ? ((stats.estimatedMRR / stats.totalUsers) || 0).toFixed(2) : "0.00"}
            </p>
            <p className="text-xs text-purple-600 mt-1">
              ARPU across all users
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  icon: Icon,
  trend,
  subtitle,
  color,
}: {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  trend?: number;
  subtitle?: string;
  color: "emerald" | "primary" | "blue" | "amber";
}) {
  const colorClasses = {
    emerald: "bg-emerald-50 text-emerald-600",
    primary: "bg-primary-50 text-primary-600",
    blue: "bg-blue-50 text-blue-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorClasses[color]}`}>
          <Icon className="h-6 w-6" />
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 text-sm font-medium ${trend >= 0 ? "text-emerald-600" : "text-red-500"}`}>
            {trend >= 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="text-sm text-slate-500 mt-1">{subtitle || title}</p>
    </div>
  );
}

function BreakdownItem({
  label,
  value,
  total,
  color,
}: {
  label: string;
  value: number;
  total: number;
  color: string;
}) {
  const percentage = Math.round((value / total) * 100);

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-sm text-slate-600">{label}</span>
        <span className="text-sm font-semibold text-slate-900">{value}</span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
