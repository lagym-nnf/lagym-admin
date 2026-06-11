import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value,
            ...options,
          });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({
            name,
            value,
            ...options,
          });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value: "",
            ...options,
          });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({
            name,
            value: "",
            ...options,
          });
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Protected routes check
  const isAuthRoute = request.nextUrl.pathname.startsWith("/login");
  const isProtectedRoute = !isAuthRoute;

  if (!user && isProtectedRoute) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (user && isAuthRoute) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // For protected routes, check if user has admin role
  if (user && isProtectedRoute) {
    const { data: adminUser } = await supabase
      .from("admin_users")
      .select("role, is_active")
      .eq("user_id", user.id)
      .single();

    if (!adminUser || !adminUser.is_active) {
      // User is not an admin, redirect to login with error
      return NextResponse.redirect(
        new URL("/login?error=unauthorized", request.url)
      );
    }

    // Role-based route protection
    const path = request.nextUrl.pathname;

    // Employee can only access daily-workouts
    if (adminUser.role === "employee") {
      if (!path.startsWith("/daily-workouts") && path !== "/") {
        return NextResponse.redirect(new URL("/daily-workouts", request.url));
      }
    }

    // Coach can access clients, coaching-requests, programs, workouts, exercises
    if (adminUser.role === "coach") {
      const allowedPaths = [
        "/",
        "/clients",
        "/coaching-requests",
        "/programs",
        "/workouts",
        "/exercises",
      ];
      const isAllowed = allowedPaths.some(
        (p) => path === p || path.startsWith(p + "/")
      );
      if (!isAllowed) {
        return NextResponse.redirect(new URL("/clients", request.url));
      }
    }

    // Admin has full access, no restrictions needed
  }

  return response;
}
