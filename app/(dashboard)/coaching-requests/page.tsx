"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/types";
import { useUser } from "@/lib/hooks";
import { formatDateTime } from "@/lib/utils";
import {
  Check,
  X,
  MessageSquare,
  User,
  Clock,
  Target,
  MapPin,
} from "lucide-react";

type Profile = Tables<"profiles">;
type Coach = Tables<"coaches">;
type CoachingRequest = Tables<"coaching_requests"> & {
  user: Profile;
  coach: Coach;
};

export default function CoachingRequestsPage() {
  const { isCoach, coachId, isAdmin } = useUser();
  const [activeTab, setActiveTab] = useState<"pending" | "processed">("pending");
  const [selectedRequest, setSelectedRequest] = useState<CoachingRequest | null>(null);
  const [responseMessage, setResponseMessage] = useState("");
  const [responseAction, setResponseAction] = useState<"accept" | "decline" | null>(null);
  const queryClient = useQueryClient();
  const supabase = createClient();

  const { data: requests, isLoading } = useQuery({
    queryKey: ["coaching-requests", coachId],
    queryFn: async () => {
      let query = supabase
        .from("coaching_requests")
        .select("*, user:profiles(*), coach:coaches(*)")
        .order("created_at", { ascending: false });

      if (isCoach && coachId) {
        query = query.eq("coach_id", coachId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as CoachingRequest[];
    },
  });

  const respondMutation = useMutation({
    mutationFn: async ({
      requestId,
      status,
      message,
    }: {
      requestId: string;
      status: "accepted" | "declined";
      message?: string;
    }) => {
      const { error: requestError } = await (supabase
        .from("coaching_requests") as any)
        .update({
          status,
          response_message: message || null,
          responded_at: new Date().toISOString(),
        })
        .eq("id", requestId);

      if (requestError) throw requestError;

      if (status === "accepted" && selectedRequest) {
        const { error: clientError } = await (supabase
          .from("private_coaching_clients") as any)
          .insert({
            coach_id: selectedRequest.coach_id,
            client_user_id: selectedRequest.user_id,
            status: "active",
            started_at: new Date().toISOString(),
          });

        if (clientError) throw clientError;

        await (supabase
          .from("profiles") as any)
          .update({ private_coach_id: selectedRequest.coach_id })
          .eq("id", selectedRequest.user_id);

        await (supabase as any).rpc("create_notification", {
          p_user_id: selectedRequest.user_id,
          p_type: "coaching_accepted",
          p_title: "Coaching Request Accepted!",
          p_body: `${selectedRequest.coach.name} has accepted your private coaching request.`,
          p_data: { coach_id: selectedRequest.coach_id },
        });
      }

      if (status === "declined" && selectedRequest) {
        await (supabase as any).rpc("create_notification", {
          p_user_id: selectedRequest.user_id,
          p_type: "coaching_declined",
          p_title: "Coaching Request Update",
          p_body: `${selectedRequest.coach.name} is unable to accept your coaching request at this time.`,
          p_data: { coach_id: selectedRequest.coach_id },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coaching-requests"] });
      queryClient.invalidateQueries({ queryKey: ["coaching-clients"] });
      setSelectedRequest(null);
      setResponseMessage("");
      setResponseAction(null);
    },
  });

  const pendingRequests = requests?.filter((r) => r.status === "pending") || [];
  const processedRequests = requests?.filter((r) => r.status !== "pending") || [];

  const handleRespond = (request: CoachingRequest, action: "accept" | "decline") => {
    setSelectedRequest(request);
    setResponseAction(action);
    setResponseMessage("");
  };

  const submitResponse = () => {
    if (!selectedRequest || !responseAction) return;

    respondMutation.mutate({
      requestId: selectedRequest.id,
      status: responseAction === "accept" ? "accepted" : "declined",
      message: responseMessage,
    });
  };

  return (
    <div className="min-h-full bg-slate-50 p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Coaching Requests</h1>
        <p className="text-slate-500 mt-1">
          {pendingRequests.length} pending request{pendingRequests.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveTab("pending")}
          className={`px-4 py-2 rounded-xl font-medium transition-colors ${
            activeTab === "pending"
              ? "bg-primary-500 text-white"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          Pending ({pendingRequests.length})
        </button>
        <button
          onClick={() => setActiveTab("processed")}
          className={`px-4 py-2 rounded-xl font-medium transition-colors ${
            activeTab === "processed"
              ? "bg-primary-500 text-white"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          Processed ({processedRequests.length})
        </button>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
        </div>
      ) : activeTab === "pending" ? (
        pendingRequests.length === 0 ? (
          <EmptyState type="pending" />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {pendingRequests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                onAccept={() => handleRespond(request, "accept")}
                onDecline={() => handleRespond(request, "decline")}
              />
            ))}
          </div>
        )
      ) : processedRequests.length === 0 ? (
        <EmptyState type="processed" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {processedRequests.map((request) => (
            <ProcessedCard key={request.id} request={request} />
          ))}
        </div>
      )}

      {/* Response Modal */}
      {selectedRequest && responseAction && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-lg font-bold text-slate-900 mb-2">
              {responseAction === "accept" ? "Accept" : "Decline"} Coaching Request
            </h3>
            <p className="text-slate-500 mb-4">
              {responseAction === "accept"
                ? `${selectedRequest.user.full_name} will become your private coaching client.`
                : `Let ${selectedRequest.user.full_name} know why you're unable to coach them.`}
            </p>
            <textarea
              value={responseMessage}
              onChange={(e) => setResponseMessage(e.target.value)}
              placeholder={
                responseAction === "accept"
                  ? "Welcome message (optional)..."
                  : "Reason for declining (optional)..."
              }
              rows={3}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors resize-none mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setSelectedRequest(null);
                  setResponseAction(null);
                }}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={submitResponse}
                disabled={respondMutation.isPending}
                className={`flex-1 px-4 py-2.5 rounded-xl font-medium transition-colors disabled:opacity-50 ${
                  responseAction === "accept"
                    ? "bg-primary-500 hover:bg-primary-600 text-white"
                    : "bg-red-500 hover:bg-red-600 text-white"
                }`}
              >
                {respondMutation.isPending
                  ? "Processing..."
                  : responseAction === "accept"
                  ? "Accept"
                  : "Decline"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EmptyState({ type }: { type: "pending" | "processed" }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
      <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
        {type === "pending" ? (
          <MessageSquare className="h-8 w-8 text-slate-400" />
        ) : (
          <User className="h-8 w-8 text-slate-400" />
        )}
      </div>
      <h3 className="text-lg font-semibold text-slate-900 mb-2">
        {type === "pending" ? "No pending requests" : "No processed requests"}
      </h3>
      <p className="text-slate-500">
        {type === "pending"
          ? "New coaching requests from app users will appear here"
          : "Requests you've accepted or declined will appear here"}
      </p>
    </div>
  );
}

function RequestCard({
  request,
  onAccept,
  onDecline,
}: {
  request: CoachingRequest;
  onAccept: () => void;
  onDecline: () => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 hover:shadow-lg hover:border-primary-200 transition-all">
      {/* User Info */}
      <div className="flex items-start gap-3 mb-4">
        <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center text-primary-600 font-bold text-lg">
          {request.user.full_name?.[0]?.toUpperCase() || "U"}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-slate-900 truncate">
            {request.user.full_name || "Unknown User"}
          </p>
          <p className="text-sm text-slate-500 truncate">{request.user.email}</p>
        </div>
      </div>

      {/* User Details */}
      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-4 text-sm">
          {request.user.fitness_level && (
            <span className="px-2 py-0.5 rounded-lg bg-primary-50 text-primary-700 font-medium capitalize">
              {request.user.fitness_level}
            </span>
          )}
          {request.user.workout_location && (
            <span className="flex items-center gap-1 text-slate-500">
              <MapPin className="h-3.5 w-3.5" />
              {request.user.workout_location}
            </span>
          )}
        </div>

        {request.user.fitness_goals && request.user.fitness_goals.length > 0 && (
          <div>
            <p className="text-xs text-slate-400 mb-1">Goals:</p>
            <div className="flex flex-wrap gap-1">
              {request.user.fitness_goals.map((goal) => (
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

        {request.message && (
          <div className="p-3 rounded-xl bg-slate-50 text-sm text-slate-600 italic">
            "{request.message}"
          </div>
        )}
      </div>

      <p className="text-xs text-slate-400 mb-4">
        <Clock className="h-3 w-3 inline mr-1" />
        {formatDateTime(request.created_at)}
      </p>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={onAccept}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-medium transition-colors"
        >
          <Check className="h-4 w-4" />
          Accept
        </button>
        <button
          onClick={onDecline}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors"
        >
          <X className="h-4 w-4" />
          Decline
        </button>
      </div>
    </div>
  );
}

function ProcessedCard({ request }: { request: CoachingRequest }) {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "accepted":
        return (
          <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-green-50 text-green-700">
            Accepted
          </span>
        );
      case "declined":
        return (
          <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-red-50 text-red-700">
            Declined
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
    <div className="bg-white rounded-2xl border border-slate-200 p-5 opacity-80">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 font-semibold">
            {request.user.full_name?.[0]?.toUpperCase() || "U"}
          </div>
          <div>
            <p className="font-semibold text-slate-900">
              {request.user.full_name || "Unknown User"}
            </p>
            <p className="text-sm text-slate-500">{request.user.email}</p>
          </div>
        </div>
        {getStatusBadge(request.status)}
      </div>

      <div className="text-xs text-slate-400 space-y-1">
        <p>Requested {formatDateTime(request.created_at)}</p>
        {request.responded_at && (
          <p>Responded {formatDateTime(request.responded_at)}</p>
        )}
      </div>

      {request.response_message && (
        <p className="text-sm text-slate-500 mt-3 italic">
          "{request.response_message}"
        </p>
      )}
    </div>
  );
}
