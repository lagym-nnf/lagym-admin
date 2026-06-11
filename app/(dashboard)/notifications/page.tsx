"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { Plus, Bell, X, Trash2, Pencil, Send, Clock, CheckCircle, AlertCircle } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface Notification {
  id: string;
  title: string;
  body: string;
  image_url: string | null;
  action_url: string | null;
  target_audience: string;
  scheduled_at: string | null;
  sent_at: string | null;
  status: string;
  sent_count: number;
  created_at: string;
}

const AUDIENCES = [
  { value: "all", label: "All Users" },
  { value: "premium", label: "Premium Users" },
  { value: "free", label: "Free Users" },
  { value: "inactive", label: "Inactive Users (7+ days)" },
];

export default function NotificationsPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingNotification, setEditingNotification] = useState<Notification | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const supabase = createClient();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ["push-notifications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("push_notifications")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Notification[];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("push_notifications").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["push-notifications"] });
      setDeleteId(null);
    },
  });

  const sendMutation = useMutation({
    mutationFn: async (id: string) => {
      // In production, this would trigger actual push notification sending
      const { error } = await (supabase
        .from("push_notifications") as any)
        .update({ status: "sent", sent_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["push-notifications"] });
    },
  });

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingNotification(null);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "sent":
        return <span className="flex items-center gap-1 px-2 py-1 rounded-lg bg-green-100 text-green-700 text-xs font-medium"><CheckCircle className="h-3 w-3" /> Sent</span>;
      case "scheduled":
        return <span className="flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-100 text-blue-700 text-xs font-medium"><Clock className="h-3 w-3" /> Scheduled</span>;
      case "failed":
        return <span className="flex items-center gap-1 px-2 py-1 rounded-lg bg-red-100 text-red-700 text-xs font-medium"><AlertCircle className="h-3 w-3" /> Failed</span>;
      default:
        return <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-medium">Draft</span>;
    }
  };

  return (
    <div className="min-h-full bg-slate-50 p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Push Notifications</h1>
          <p className="text-slate-500 mt-1">Send notifications to app users</p>
        </div>
        <button
          onClick={() => setIsDialogOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors"
        >
          <Plus className="h-5 w-5" />
          New Notification
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
        </div>
      ) : notifications?.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto mb-4">
            <Bell className="h-8 w-8 text-primary-300" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No notifications yet</h3>
          <p className="text-slate-500 mb-6">Send your first push notification to users</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications?.map((notification) => (
            <div key={notification.id} className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-slate-900">{notification.title}</h3>
                    {getStatusBadge(notification.status)}
                  </div>
                  <p className="text-slate-600 mb-3">{notification.body}</p>
                  <div className="flex items-center gap-4 text-sm text-slate-500">
                    <span>To: {AUDIENCES.find(a => a.value === notification.target_audience)?.label}</span>
                    {notification.scheduled_at && (
                      <span>Scheduled: {formatDate(notification.scheduled_at)}</span>
                    )}
                    {notification.sent_at && (
                      <span>Sent: {formatDate(notification.sent_at)}</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {notification.status === "draft" && (
                    <button
                      onClick={() => sendMutation.mutate(notification.id)}
                      disabled={sendMutation.isPending}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-green-500 hover:bg-green-600 text-white font-medium text-sm transition-colors disabled:opacity-50"
                    >
                      <Send className="h-4 w-4" />
                      Send Now
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setEditingNotification(notification);
                      setIsDialogOpen(true);
                    }}
                    className="p-2 rounded-lg text-slate-400 hover:text-primary-500 hover:bg-primary-50"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setDeleteId(notification.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Dialog */}
      {isDialogOpen && (
        <NotificationDialog
          notification={editingNotification}
          onClose={handleCloseDialog}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["push-notifications"] });
            handleCloseDialog();
          }}
        />
      )}

      {/* Delete Confirmation */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Delete Notification</h3>
            <p className="text-slate-500 mb-6">Are you sure you want to delete this notification?</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50">
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(deleteId)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-medium disabled:opacity-50"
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

function NotificationDialog({
  notification,
  onClose,
  onSuccess,
}: {
  notification: Notification | null;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const supabase = createClient();
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    title: notification?.title || "",
    body: notification?.body || "",
    target_audience: notification?.target_audience || "all",
    scheduled_at: notification?.scheduled_at ? notification.scheduled_at.slice(0, 16) : "",
    action_url: notification?.action_url || "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const payload = {
        title: formData.title,
        body: formData.body,
        target_audience: formData.target_audience,
        scheduled_at: formData.scheduled_at || null,
        action_url: formData.action_url || null,
        status: formData.scheduled_at ? "scheduled" : "draft",
      };

      if (notification) {
        const { error } = await (supabase.from("push_notifications") as any).update(payload).eq("id", notification.id);
        if (error) throw error;
      } else {
        const { error } = await (supabase.from("push_notifications") as any).insert(payload);
        if (error) throw error;
      }
      onSuccess();
    } catch (error) {
      console.error("Error saving notification:", error);
      alert("Error saving notification");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-xl font-bold text-slate-900">{notification ? "Edit Notification" : "New Notification"}</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Title *</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              placeholder="New Workout Available!"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Message *</label>
            <textarea
              value={formData.body}
              onChange={(e) => setFormData({ ...formData, body: e.target.value })}
              required
              rows={3}
              placeholder="Check out our new HIIT workout..."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Target Audience</label>
            <select
              value={formData.target_audience}
              onChange={(e) => setFormData({ ...formData, target_audience: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none bg-white"
            >
              {AUDIENCES.map((aud) => (
                <option key={aud.value} value={aud.value}>{aud.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Schedule (optional)</label>
            <input
              type="datetime-local"
              value={formData.scheduled_at}
              onChange={(e) => setFormData({ ...formData, scheduled_at: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Deep Link (optional)</label>
            <input
              type="text"
              value={formData.action_url}
              onChange={(e) => setFormData({ ...formData, action_url: e.target.value })}
              placeholder="/workouts/123"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !formData.title || !formData.body}
              className="px-6 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold disabled:opacity-50"
            >
              {saving ? "Saving..." : notification ? "Save" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
