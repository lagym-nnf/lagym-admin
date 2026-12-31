"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Dumbbell,
  ListVideo,
  BookOpen,
  Calendar,
  Users,
  Users2,
  MessageSquare,
  LogOut,
  Settings,
  HelpCircle,
  BarChart3,
  Trophy,
  UtensilsCrossed,
  Quote,
  Heart,
  Bell,
  ShoppingBag,
  CreditCard,
  BadgePercent,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUser } from "@/lib/hooks";
import { createClient } from "@/lib/supabase/client";

interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: ("admin" | "coach" | "employee")[];
}

const navItems: NavItem[] = [
  {
    title: "Dashboard",
    href: "/",
    icon: LayoutDashboard,
    roles: ["admin", "coach", "employee"],
  },
  {
    title: "Analytics",
    href: "/analytics",
    icon: BarChart3,
    roles: ["admin"],
  },
  {
    title: "Daily Workouts",
    href: "/daily-workouts",
    icon: Calendar,
    roles: ["admin", "employee"],
  },
  {
    title: "Clients",
    href: "/clients",
    icon: Users,
    roles: ["admin", "coach"],
  },
  {
    title: "Team",
    href: "/team",
    icon: Users2,
    roles: ["admin"],
  },
  {
    title: "Programs",
    href: "/programs",
    icon: BookOpen,
    roles: ["admin", "coach"],
  },
  {
    title: "Workouts",
    href: "/workouts",
    icon: ListVideo,
    roles: ["admin", "coach"],
  },
  {
    title: "Exercises",
    href: "/exercises",
    icon: Dumbbell,
    roles: ["admin", "coach"],
  },
  {
    title: "Challenges",
    href: "/challenges",
    icon: Trophy,
    roles: ["admin", "employee"],
  },
  {
    title: "Recipes",
    href: "/recipes",
    icon: UtensilsCrossed,
    roles: ["admin", "employee"],
  },
  {
    title: "Requests",
    href: "/coaching-requests",
    icon: MessageSquare,
    roles: ["admin", "coach"],
  },
  {
    title: "Quotes",
    href: "/quotes",
    icon: Quote,
    roles: ["admin", "employee"],
  },
  {
    title: "Habits",
    href: "/habits",
    icon: Heart,
    roles: ["admin"],
  },
  {
    title: "Notifications",
    href: "/notifications",
    icon: Bell,
    roles: ["admin"],
  },
  {
    title: "Shop",
    href: "/shop",
    icon: ShoppingBag,
    roles: ["admin"],
  },
  {
    title: "Subscriptions",
    href: "/subscriptions",
    icon: CreditCard,
    roles: ["admin"],
  },
  {
    title: "Promo Codes",
    href: "/promo-codes",
    icon: BadgePercent,
    roles: ["admin"],
  },
  {
    title: "Featured",
    href: "/featured",
    icon: Sparkles,
    roles: ["admin", "employee"],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { adminUser, role } = useUser();
  const supabase = createClient();

  const filteredNavItems = navItems.filter(
    (item) => role && item.roles.includes(role)
  );

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const handleNavClick = (href: string) => {
    router.push(href);
  };

  return (
    <div className="flex h-full w-[260px] flex-col bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950">
      {/* Logo */}
      <div className="flex h-24 items-center justify-center border-b border-white/5">
        <div
          onClick={() => handleNavClick("/")}
          className="cursor-pointer transition-transform hover:scale-105"
        >
          <div className="relative w-16 h-16">
            <Image
              src="/logo.png"
              alt="LA Gym"
              fill
              className="object-contain"
            />
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest mb-4 px-3">
          Menu
        </p>
        {filteredNavItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href));

          return (
            <button
              key={item.href}
              onClick={() => handleNavClick(item.href)}
              className={cn(
                "w-full flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all text-left group",
                isActive
                  ? "bg-primary-500 text-white shadow-glow"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              )}
            >
              <item.icon className={cn(
                "h-5 w-5 flex-shrink-0 transition-colors",
                isActive ? "text-white" : "text-slate-500 group-hover:text-primary-400"
              )} />
              <span>{item.title}</span>
              {isActive && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Section */}
      <div className="p-4 border-t border-white/5">
        {/* Settings & Help */}
        <div className="space-y-1 mb-4">
          <button
            onClick={() => handleNavClick("/settings")}
            className={cn(
              "w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all text-left",
              pathname === "/settings"
                ? "bg-white/10 text-white"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            )}
          >
            <Settings className="h-5 w-5 flex-shrink-0 text-slate-500" />
            <span>Settings</span>
          </button>
          <button
            onClick={() => handleNavClick("/help")}
            className={cn(
              "w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all text-left",
              pathname === "/help"
                ? "bg-white/10 text-white"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            )}
          >
            <HelpCircle className="h-5 w-5 flex-shrink-0 text-slate-500" />
            <span>Help</span>
          </button>
        </div>

        {/* User Profile */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5">
          <div className="w-10 h-10 rounded-xl bg-primary-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
            {adminUser?.full_name?.[0]?.toUpperCase() || "A"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white truncate">
              {adminUser?.full_name || "Admin User"}
            </p>
            <p className="text-xs text-slate-500 capitalize">
              {role}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg hover:bg-white/10 text-slate-500 hover:text-red-400 transition-colors"
            title="Log out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
