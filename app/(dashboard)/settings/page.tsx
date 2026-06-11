"use client";

import { useState } from "react";
import { useUser } from "@/lib/hooks";
import { User, Bell, Shield, Palette, Check } from "lucide-react";

type SettingsTab = "profile" | "notifications" | "security" | "appearance";

export default function SettingsPage() {
  const { adminUser, role } = useUser();
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");

  return (
    <div className="min-h-full bg-slate-50 p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Settings</h1>
        <p className="text-slate-500 mt-1">Manage your account and preferences</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Settings Navigation */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <nav className="space-y-1">
              <SettingsNavItem
                icon={User}
                label="Profile"
                active={activeTab === "profile"}
                onClick={() => setActiveTab("profile")}
              />
              <SettingsNavItem
                icon={Bell}
                label="Notifications"
                active={activeTab === "notifications"}
                onClick={() => setActiveTab("notifications")}
              />
              <SettingsNavItem
                icon={Shield}
                label="Security"
                active={activeTab === "security"}
                onClick={() => setActiveTab("security")}
              />
              <SettingsNavItem
                icon={Palette}
                label="Appearance"
                active={activeTab === "appearance"}
                onClick={() => setActiveTab("appearance")}
              />
            </nav>
          </div>
        </div>

        {/* Right Column - Settings Content */}
        <div className="lg:col-span-2 space-y-6">
          {activeTab === "profile" && (
            <ProfileSettings adminUser={adminUser} role={role} />
          )}
          {activeTab === "notifications" && <NotificationSettings />}
          {activeTab === "security" && <SecuritySettings />}
          {activeTab === "appearance" && <AppearanceSettings />}
        </div>
      </div>
    </div>
  );
}

function SettingsNavItem({
  icon: Icon,
  label,
  active = false,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
        active
          ? "bg-primary-50 text-primary-600"
          : "text-slate-600 hover:bg-slate-50"
      }`}
    >
      <Icon className="h-5 w-5" />
      {label}
    </button>
  );
}

function ProfileSettings({ adminUser, role }: { adminUser: any; role: string | null }) {
  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-6">Profile Information</h2>

        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-xl bg-primary-500 flex items-center justify-center text-white text-2xl font-bold">
            {adminUser?.full_name?.[0]?.toUpperCase() || "A"}
          </div>
          <div>
            <p className="font-semibold text-slate-900">{adminUser?.full_name || "Admin User"}</p>
            <p className="text-sm text-slate-500">{adminUser?.email}</p>
            <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-primary-50 text-primary-600 text-xs font-medium capitalize">
              {role}
            </span>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              defaultValue={adminUser?.full_name || ""}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              defaultValue={adminUser?.email || ""}
              disabled
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed"
            />
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-slate-100">
          <button className="px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-medium transition-colors">
            Save Changes
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Role & Permissions</h2>
        <p className="text-slate-500 text-sm mb-4">
          Your current role determines what you can access in the admin dashboard.
        </p>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center">
              <Shield className="h-5 w-5 text-primary-600" />
            </div>
            <div>
              <p className="font-semibold text-slate-900 capitalize">{role}</p>
              <p className="text-sm text-slate-500">
                {role === "admin" && "Full access to all features"}
                {role === "coach" && "Access to clients, programs, workouts, and exercises"}
                {role === "employee" && "Access to daily workouts management"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function NotificationSettings() {
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [coachingRequests, setCoachingRequests] = useState(true);
  const [clientUpdates, setClientUpdates] = useState(false);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
      <h2 className="text-lg font-bold text-slate-900 mb-6">Notification Preferences</h2>

      <div className="space-y-4">
        <ToggleItem
          title="Email Notifications"
          description="Receive email updates about important activities"
          checked={emailNotifs}
          onChange={setEmailNotifs}
        />
        <ToggleItem
          title="Coaching Requests"
          description="Get notified when new coaching requests arrive"
          checked={coachingRequests}
          onChange={setCoachingRequests}
        />
        <ToggleItem
          title="Client Updates"
          description="Receive updates about client progress"
          checked={clientUpdates}
          onChange={setClientUpdates}
        />
      </div>

      <div className="mt-6 pt-6 border-t border-slate-100">
        <button className="px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-medium transition-colors">
          Save Preferences
        </button>
      </div>
    </div>
  );
}

function SecuritySettings() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
      <h2 className="text-lg font-bold text-slate-900 mb-6">Security Settings</h2>

      <div className="space-y-6">
        <div>
          <h3 className="font-medium text-slate-900 mb-2">Change Password</h3>
          <p className="text-sm text-slate-500 mb-4">Update your password to keep your account secure</p>

          <div className="space-y-3">
            <input
              type="password"
              placeholder="Current password"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
            />
            <input
              type="password"
              placeholder="New password"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
            />
            <input
              type="password"
              placeholder="Confirm new password"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-colors"
            />
          </div>
        </div>
      </div>

      <div className="mt-6 pt-6 border-t border-slate-100">
        <button className="px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-medium transition-colors">
          Update Password
        </button>
      </div>
    </div>
  );
}

function AppearanceSettings() {
  const [theme, setTheme] = useState<"light" | "dark" | "system">("light");

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
      <h2 className="text-lg font-bold text-slate-900 mb-6">Appearance</h2>

      <div>
        <h3 className="font-medium text-slate-900 mb-3">Theme</h3>
        <div className="grid grid-cols-3 gap-3">
          <ThemeOption
            label="Light"
            active={theme === "light"}
            onClick={() => setTheme("light")}
          />
          <ThemeOption
            label="Dark"
            active={theme === "dark"}
            onClick={() => setTheme("dark")}
          />
          <ThemeOption
            label="System"
            active={theme === "system"}
            onClick={() => setTheme("system")}
          />
        </div>
      </div>

      <div className="mt-6 pt-6 border-t border-slate-100">
        <button className="px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-medium transition-colors">
          Save Preferences
        </button>
      </div>
    </div>
  );
}

function ToggleItem({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors">
      <div>
        <p className="font-medium text-slate-900">{title}</p>
        <p className="text-sm text-slate-500">{description}</p>
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`w-12 h-7 rounded-full transition-colors relative ${
          checked ? "bg-primary-500" : "bg-slate-300"
        }`}
      >
        <div
          className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

function ThemeOption({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`p-4 rounded-xl border-2 transition-all ${
        active
          ? "border-primary-500 bg-primary-50"
          : "border-slate-200 hover:border-slate-300"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="font-medium text-slate-900">{label}</span>
        {active && <Check className="h-4 w-4 text-primary-500" />}
      </div>
    </button>
  );
}
