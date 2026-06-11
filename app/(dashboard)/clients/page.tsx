"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/types";
import { useUser } from "@/lib/hooks";
import { formatDate } from "@/lib/utils";
import {
  Search,
  MoreVertical,
  Calendar,
  Pause,
  Play,
  Users,
  UserCheck,
  Clock,
  Target,
} from "lucide-react";

type Profile = Tables<"profiles">;
type CoachingClient = Tables<"private_coaching_clients"> & {
  client: Profile;
};

export default function ClientsPage() {
  const router = useRouter();
  const { isCoach, coachId, isAdmin } = useUser();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const queryClient = useQueryClient();
  const supabase = createClient();

  const { data: clients, isLoading } = useQuery({
    queryKey: ["coaching-clients", coachId],
    queryFn: async () => {
      let query = supabase
        .from("private_coaching_clients")
        .select("*, client:profiles(*)")
        .order("created_at", { ascending: false });

      if (isCoach && coachId) {
        query = query.eq("coach_id", coachId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as CoachingClient[];
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const updates: any = { status };
      if (status === "active" && !clients?.find((c) => c.id === id)?.started_at) {
        updates.started_at = new Date().toISOString();
      }
      const { error } = await (supabase
        .from("private_coaching_clients") as any)
        .update(updates)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coaching-clients"] });
    },
  });

  const filteredClients = clients?.filter((c) => {
    const matchesSearch =
      c.client.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.client.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === "all" || c.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const activeCount = clients?.filter((c) => c.status === "active").length || 0;
  const pendingCount = clients?.filter((c) => c.status === "pending").length || 0;
  const pausedCount = clients?.filter((c) => c.status === "paused").length || 0;

  return (
    <div className="min-h-full bg-slate-50 p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">My Clients</h1>
        <p className="text-slate-500 mt-1">
          {activeCount} active private coaching client{activeCount !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard
          icon={UserCheck}
          label="Active Clients"
          value={activeCount}
          color="green"
        />
        <StatCard
          icon={Clock}
          label="Pending"
          value={pendingCount}
          color="yellow"
        />
        <StatCard
          icon={Pause}
          label="Paused"
          value={pausedCount}
          color="slate"
        />
        <StatCard
          icon={Users}
          label="Total All Time"
          value={clients?.length || 0}
          color="primary"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search clients..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors bg-white"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors bg-white text-slate-700"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="paused">Paused</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Client List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
        </div>
      ) : filteredClients?.length === 0 ? (
        <EmptyState hasClients={(clients?.length || 0) > 0} />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-700">
                  Client
                </th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-700">
                  Status
                </th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-700">
                  Started
                </th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-700">
                  Fitness Level
                </th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-700">
                  Goals
                </th>
                <th className="text-right px-6 py-4 text-sm font-semibold text-slate-700">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredClients?.map((client) => (
                <ClientRow
                  key={client.id}
                  client={client}
                  onUpdateStatus={(status) =>
                    updateStatusMutation.mutate({ id: client.id, status })
                  }
                  onOpenPlan={() =>
                    router.push(`/clients/${client.client_user_id}/training-plan`)
                  }
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  color: "green" | "yellow" | "slate" | "primary";
}) {
  const colors = {
    green: "bg-green-50 text-green-600",
    yellow: "bg-yellow-50 text-yellow-600",
    slate: "bg-slate-100 text-slate-600",
    primary: "bg-primary-50 text-primary-600",
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colors[color]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="text-2xl font-bold text-slate-900">{value}</p>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ hasClients }: { hasClients: boolean }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
      <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
        <Users className="h-8 w-8 text-slate-400" />
      </div>
      <h3 className="text-lg font-semibold text-slate-900 mb-2">
        {hasClients ? "No clients matching your search" : "No clients yet"}
      </h3>
      <p className="text-slate-500">
        {hasClients
          ? "Try adjusting your search or filters"
          : "Accept coaching requests to add clients"}
      </p>
    </div>
  );
}

function ClientRow({
  client,
  onUpdateStatus,
  onOpenPlan,
}: {
  client: CoachingClient;
  onUpdateStatus: (status: string) => void;
  onOpenPlan: () => void;
}) {
  const [showMenu, setShowMenu] = useState(false);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return (
          <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-green-50 text-green-700">
            Active
          </span>
        );
      case "pending":
        return (
          <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-yellow-50 text-yellow-700">
            Pending
          </span>
        );
      case "paused":
        return (
          <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-600">
            Paused
          </span>
        );
      case "cancelled":
        return (
          <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-red-50 text-red-700">
            Cancelled
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-600">
            {status}
          </span>
        );
    }
  };

  return (
    <tr className="hover:bg-slate-50 transition-colors">
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center text-primary-600 font-semibold">
            {client.client.full_name?.[0]?.toUpperCase() || "U"}
          </div>
          <div>
            <p className="font-semibold text-slate-900">
              {client.client.full_name || "Unknown"}
            </p>
            <p className="text-sm text-slate-500">{client.client.email}</p>
          </div>
        </div>
      </td>
      <td className="px-6 py-4">{getStatusBadge(client.status)}</td>
      <td className="px-6 py-4 text-slate-600">
        {client.started_at ? formatDate(client.started_at) : "—"}
      </td>
      <td className="px-6 py-4">
        <span className="capitalize text-slate-600">
          {client.client.fitness_level || "—"}
        </span>
      </td>
      <td className="px-6 py-4">
        <div className="flex flex-wrap gap-1.5">
          {client.client.fitness_goals?.slice(0, 2).map((goal) => (
            <span
              key={goal}
              className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-xs"
            >
              {goal}
            </span>
          ))}
          {(client.client.fitness_goals?.length || 0) > 2 && (
            <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-xs">
              +{(client.client.fitness_goals?.length || 0) - 2}
            </span>
          )}
        </div>
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center justify-end">
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
            {showMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowMenu(false)}
                />
                <div className="absolute right-0 top-full mt-1 w-44 bg-white rounded-xl shadow-lg border border-slate-200 py-1 z-20">
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      onOpenPlan();
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <Calendar className="h-4 w-4" />
                    Training Plan
                  </button>
                  {client.status === "active" && (
                    <button
                      onClick={() => {
                        setShowMenu(false);
                        onUpdateStatus("paused");
                      }}
                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <Pause className="h-4 w-4" />
                      Pause Coaching
                    </button>
                  )}
                  {client.status === "paused" && (
                    <button
                      onClick={() => {
                        setShowMenu(false);
                        onUpdateStatus("active");
                      }}
                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <Play className="h-4 w-4" />
                      Resume Coaching
                    </button>
                  )}
                  {client.status === "pending" && (
                    <button
                      onClick={() => {
                        setShowMenu(false);
                        onUpdateStatus("active");
                      }}
                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <Play className="h-4 w-4" />
                      Activate Client
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </td>
    </tr>
  );
}
