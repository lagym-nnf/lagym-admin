"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import type { Tables, AdminRole } from "@/lib/supabase/types";

interface AdminUserWithRole extends Tables<"admin_users"> {
  coach?: Tables<"coaches"> | null;
}

export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUserWithRole | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);

      if (user) {
        const { data: adminData } = await supabase
          .from("admin_users")
          .select("*, coach:coaches(*)")
          .eq("user_id", user.id)
          .single();

        setAdminUser(adminData as AdminUserWithRole | null);
      }

      setLoading(false);
    };

    getUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        setAdminUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  return {
    user,
    adminUser,
    loading,
    role: adminUser?.role as AdminRole | null,
    isAdmin: adminUser?.role === "admin",
    isCoach: adminUser?.role === "coach",
    isEmployee: adminUser?.role === "employee",
    coachId: adminUser?.coach_id,
  };
}
