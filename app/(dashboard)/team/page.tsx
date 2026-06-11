"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { Plus, Users2, X, Trash2, Pencil, Mail, Instagram, Star } from "lucide-react";
import { ImageUpload } from "@/components/ui/image-upload";

interface TeamMember {
  id: string;
  name: string;
  role: string;
  title: string;
  avatar_url: string | null;
  bio: string | null;
  specialties: string[];
  certifications: string[];
  experience_years: number;
  email: string | null;
  phone: string | null;
  social_instagram: string | null;
  social_linkedin: string | null;
  is_active: boolean;
  is_featured: boolean;
  sort_order: number;
  created_at: string;
}

const ROLES = [
  { value: "coach", label: "Coach" },
  { value: "nutritionist", label: "Nutritionist" },
  { value: "physiotherapist", label: "Physiotherapist" },
];

const ROLE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  coach: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200" },
  nutritionist: { bg: "bg-green-50", text: "text-green-700", border: "border-green-200" },
  physiotherapist: { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" },
};

export default function TeamPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const supabase = createClient();

  const { data: teamMembers, isLoading } = useQuery({
    queryKey: ["team-members"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("team_members")
        .select("*")
        .order("sort_order");
      if (error) throw error;
      return data as TeamMember[];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("team_members").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team-members"] });
      setDeleteId(null);
    },
  });

  const toggleFeaturedMutation = useMutation({
    mutationFn: async ({ id, is_featured }: { id: string; is_featured: boolean }) => {
      const { error } = await (supabase.from("team_members") as any).update({ is_featured }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team-members"] });
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await (supabase.from("team_members") as any).update({ is_active }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team-members"] });
    },
  });

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingMember(null);
  };

  const getRoleStyle = (role: string) => {
    return ROLE_COLORS[role] || { bg: "bg-slate-50", text: "text-slate-700", border: "border-slate-200" };
  };

  // Group by role
  const coaches = teamMembers?.filter((m) => m.role === "coach") || [];
  const nutritionists = teamMembers?.filter((m) => m.role === "nutritionist") || [];
  const physiotherapists = teamMembers?.filter((m) => m.role === "physiotherapist") || [];

  return (
    <div className="min-h-full bg-slate-50 p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Team Members</h1>
          <p className="text-slate-500 mt-1">Manage coaches, nutritionist, and physiotherapist for the app</p>
        </div>
        <button
          onClick={() => setIsDialogOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold transition-colors"
        >
          <Plus className="h-5 w-5" />
          Add Team Member
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-500" />
        </div>
      ) : teamMembers?.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto mb-4">
            <Users2 className="h-8 w-8 text-primary-300" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No team members yet</h3>
          <p className="text-slate-500 mb-6">Add coaches, nutritionists, and physiotherapists to your team</p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Coaches */}
          {coaches.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Users2 className="h-4 w-4 text-blue-600" />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">Coaches ({coaches.length})</h2>
              </div>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {coaches.map((member) => (
                  <TeamMemberCard
                    key={member.id}
                    member={member}
                    onEdit={() => {
                      setEditingMember(member);
                      setIsDialogOpen(true);
                    }}
                    onDelete={() => setDeleteId(member.id)}
                    onToggleFeatured={() => toggleFeaturedMutation.mutate({ id: member.id, is_featured: !member.is_featured })}
                    onToggleActive={() => toggleActiveMutation.mutate({ id: member.id, is_active: !member.is_active })}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Nutritionists */}
          {nutritionists.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
                  <Users2 className="h-4 w-4 text-green-600" />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">Nutritionists ({nutritionists.length})</h2>
              </div>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {nutritionists.map((member) => (
                  <TeamMemberCard
                    key={member.id}
                    member={member}
                    onEdit={() => {
                      setEditingMember(member);
                      setIsDialogOpen(true);
                    }}
                    onDelete={() => setDeleteId(member.id)}
                    onToggleFeatured={() => toggleFeaturedMutation.mutate({ id: member.id, is_featured: !member.is_featured })}
                    onToggleActive={() => toggleActiveMutation.mutate({ id: member.id, is_active: !member.is_active })}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Physiotherapists */}
          {physiotherapists.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center">
                  <Users2 className="h-4 w-4 text-purple-600" />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">Physiotherapists ({physiotherapists.length})</h2>
              </div>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {physiotherapists.map((member) => (
                  <TeamMemberCard
                    key={member.id}
                    member={member}
                    onEdit={() => {
                      setEditingMember(member);
                      setIsDialogOpen(true);
                    }}
                    onDelete={() => setDeleteId(member.id)}
                    onToggleFeatured={() => toggleFeaturedMutation.mutate({ id: member.id, is_featured: !member.is_featured })}
                    onToggleActive={() => toggleActiveMutation.mutate({ id: member.id, is_active: !member.is_active })}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Dialog */}
      {isDialogOpen && (
        <TeamMemberDialog
          member={editingMember}
          onClose={handleCloseDialog}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["team-members"] });
            handleCloseDialog();
          }}
        />
      )}

      {/* Delete Confirmation */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Remove Team Member</h3>
            <p className="text-slate-500 mb-6">Are you sure you want to remove this team member?</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50">
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(deleteId)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-medium disabled:opacity-50"
              >
                {deleteMutation.isPending ? "Removing..." : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TeamMemberCard({
  member,
  onEdit,
  onDelete,
  onToggleFeatured,
  onToggleActive,
}: {
  member: TeamMember;
  onEdit: () => void;
  onDelete: () => void;
  onToggleFeatured: () => void;
  onToggleActive: () => void;
}) {
  const roleStyle = ROLE_COLORS[member.role] || { bg: "bg-slate-50", text: "text-slate-700", border: "border-slate-200" };

  return (
    <div
      className={`bg-white rounded-2xl border p-5 transition-all ${
        member.is_active ? "border-slate-200" : "border-slate-100 opacity-60"
      }`}
    >
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className="relative">
          {member.avatar_url ? (
            <img
              src={member.avatar_url}
              alt={member.name}
              className="w-16 h-16 rounded-xl object-cover"
            />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 text-xl font-bold">
              {member.name[0]}
            </div>
          )}
          {member.is_featured && (
            <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-yellow-400 flex items-center justify-center">
              <Star className="h-3 w-3 text-white fill-white" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-semibold text-slate-900 truncate">{member.name}</h3>
              <p className="text-sm text-slate-500">{member.title}</p>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                onClick={onEdit}
                className="p-1.5 rounded-lg text-slate-400 hover:text-primary-500 hover:bg-primary-50"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                onClick={onDelete}
                className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Role Badge */}
          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium mt-2 ${roleStyle.bg} ${roleStyle.text}`}>
            {member.role}
          </span>
        </div>
      </div>

      {/* Specialties */}
      {member.specialties && member.specialties.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {member.specialties.slice(0, 3).map((specialty, i) => (
            <span key={i} className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs">
              {specialty}
            </span>
          ))}
          {member.specialties.length > 3 && (
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-xs">
              +{member.specialties.length - 3}
            </span>
          )}
        </div>
      )}

      {/* Contact & Toggles */}
      <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {member.email && (
            <a href={`mailto:${member.email}`} className="text-slate-400 hover:text-slate-600">
              <Mail className="h-4 w-4" />
            </a>
          )}
          {member.social_instagram && (
            <a href={member.social_instagram} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-pink-500">
              <Instagram className="h-4 w-4" />
            </a>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Featured Toggle */}
          <button
            onClick={onToggleFeatured}
            className={`p-1.5 rounded-lg transition-colors ${
              member.is_featured
                ? "text-yellow-500 bg-yellow-50"
                : "text-slate-300 hover:text-yellow-500 hover:bg-yellow-50"
            }`}
            title={member.is_featured ? "Remove from featured" : "Add to featured"}
          >
            <Star className={`h-4 w-4 ${member.is_featured ? "fill-yellow-500" : ""}`} />
          </button>

          {/* Active Toggle */}
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={member.is_active}
              onChange={onToggleActive}
              className="sr-only peer"
            />
            <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary-500"></div>
          </label>
        </div>
      </div>
    </div>
  );
}

function TeamMemberDialog({
  member,
  onClose,
  onSuccess,
}: {
  member: TeamMember | null;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const supabase = createClient();
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"basic" | "details" | "contact">("basic");
  const [formData, setFormData] = useState({
    name: member?.name || "",
    role: member?.role || "coach",
    title: member?.title || "",
    avatar_url: member?.avatar_url || "",
    bio: member?.bio || "",
    specialties: member?.specialties?.join("\n") || "",
    certifications: member?.certifications?.join("\n") || "",
    experience_years: member?.experience_years || 0,
    email: member?.email || "",
    phone: member?.phone || "",
    social_instagram: member?.social_instagram || "",
    social_linkedin: member?.social_linkedin || "",
    is_active: member?.is_active ?? true,
    is_featured: member?.is_featured ?? true,
    sort_order: member?.sort_order || 0,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const payload = {
        name: formData.name,
        role: formData.role,
        title: formData.title,
        avatar_url: formData.avatar_url || null,
        bio: formData.bio || null,
        specialties: formData.specialties.split("\n").filter(s => s.trim()),
        certifications: formData.certifications.split("\n").filter(c => c.trim()),
        experience_years: formData.experience_years,
        email: formData.email || null,
        phone: formData.phone || null,
        social_instagram: formData.social_instagram || null,
        social_linkedin: formData.social_linkedin || null,
        is_active: formData.is_active,
        is_featured: formData.is_featured,
        sort_order: formData.sort_order,
      };

      if (member) {
        const { error } = await (supabase.from("team_members") as any).update(payload).eq("id", member.id);
        if (error) throw error;
      } else {
        const { error } = await (supabase.from("team_members") as any).insert(payload);
        if (error) throw error;
      }
      onSuccess();
    } catch (error) {
      console.error("Error saving team member:", error);
      alert("Error saving team member");
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: "basic", label: "Basic Info" },
    { id: "details", label: "Details" },
    { id: "contact", label: "Contact" },
  ] as const;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-xl font-bold text-slate-900">{member ? "Edit Team Member" : "Add Team Member"}</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 px-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? "border-primary-500 text-primary-600"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {activeTab === "basic" && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    placeholder="Marko Petrović"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Role *</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none bg-white"
                  >
                    {ROLES.map((role) => (
                      <option key={role.value} value={role.value}>{role.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Title *</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                    placeholder="Head Coach"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Photo</label>
                <ImageUpload
                  bucket="team"
                  value={formData.avatar_url || undefined}
                  onChange={(url) => setFormData({ ...formData, avatar_url: url || "" })}
                  aspectRatio="1/1"
                  maxSizeMB={5}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Bio</label>
                <textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  rows={3}
                  placeholder="Brief introduction..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none resize-none"
                />
              </div>

              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.is_featured}
                    onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-primary-500"
                  />
                  <span className="text-sm text-slate-700">Show in "Meet Our Team"</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-primary-500"
                  />
                  <span className="text-sm text-slate-700">Active</span>
                </label>
              </div>
            </>
          )}

          {activeTab === "details" && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Specialties (one per line)</label>
                <textarea
                  value={formData.specialties}
                  onChange={(e) => setFormData({ ...formData, specialties: e.target.value })}
                  rows={4}
                  placeholder="Strength Training&#10;HIIT&#10;Athletic Performance"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Certifications (one per line)</label>
                <textarea
                  value={formData.certifications}
                  onChange={(e) => setFormData({ ...formData, certifications: e.target.value })}
                  rows={3}
                  placeholder="NASM CPT&#10;CrossFit Level 2"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Years of Experience</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.experience_years}
                    onChange={(e) => setFormData({ ...formData, experience_years: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Sort Order</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.sort_order}
                    onChange={(e) => setFormData({ ...formData, sort_order: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === "contact" && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="coach@lagym.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Phone</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+385 91 234 5678"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Instagram URL</label>
                <input
                  type="url"
                  value={formData.social_instagram}
                  onChange={(e) => setFormData({ ...formData, social_instagram: e.target.value })}
                  placeholder="https://instagram.com/username"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">LinkedIn URL</label>
                <input
                  type="url"
                  value={formData.social_linkedin}
                  onChange={(e) => setFormData({ ...formData, social_linkedin: e.target.value })}
                  placeholder="https://linkedin.com/in/username"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 outline-none"
                />
              </div>
            </>
          )}
        </form>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
          <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-100">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving || !formData.name || !formData.title}
            className="px-6 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold disabled:opacity-50"
          >
            {saving ? "Saving..." : member ? "Save" : "Add Member"}
          </button>
        </div>
      </div>
    </div>
  );
}
