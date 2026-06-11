export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type AdminRole = "admin" | "coach" | "employee";

export interface Database {
  public: {
    Tables: {
      daily_challenges: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          challenge_type: string;
          target_value: number;
          target_unit: string;
          difficulty: string;
          points: number;
          thumbnail_url: string | null;
          scheduled_date: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          challenge_type: string;
          target_value: number;
          target_unit: string;
          difficulty?: string;
          points?: number;
          thumbnail_url?: string | null;
          scheduled_date?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string | null;
          challenge_type?: string;
          target_value?: number;
          target_unit?: string;
          difficulty?: string;
          points?: number;
          thumbnail_url?: string | null;
          scheduled_date?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
      };
      admin_users: {
        Row: {
          id: string;
          user_id: string | null;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          role: AdminRole;
          coach_id: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          role: AdminRole;
          coach_id?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          role?: AdminRole;
          coach_id?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      coaches: {
        Row: {
          id: string;
          name: string;
          type: string;
          title: string | null;
          bio: string | null;
          avatar_url: string | null;
          specialties: string[];
          rating: number | null;
          total_sessions: number;
          price_per_session: number | null;
          is_available: boolean;
          is_private_coach: boolean;
          accepts_new_clients: boolean;
          private_session_price: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          type?: string;
          title?: string | null;
          bio?: string | null;
          avatar_url?: string | null;
          specialties?: string[];
          rating?: number | null;
          total_sessions?: number;
          price_per_session?: number | null;
          is_available?: boolean;
          is_private_coach?: boolean;
          accepts_new_clients?: boolean;
          private_session_price?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          type?: string;
          title?: string | null;
          bio?: string | null;
          avatar_url?: string | null;
          specialties?: string[];
          rating?: number | null;
          total_sessions?: number;
          price_per_session?: number | null;
          is_available?: boolean;
          is_private_coach?: boolean;
          accepts_new_clients?: boolean;
          private_session_price?: number | null;
          created_at?: string;
        };
      };
      coaching_requests: {
        Row: {
          id: string;
          user_id: string;
          coach_id: string;
          message: string | null;
          status: "pending" | "accepted" | "declined";
          responded_at: string | null;
          response_message: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          coach_id: string;
          message?: string | null;
          status: "pending" | "accepted" | "declined";
          responded_at?: string | null;
          response_message?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          coach_id?: string;
          message?: string | null;
          status?: "pending" | "accepted" | "declined";
          responded_at?: string | null;
          response_message?: string | null;
          created_at?: string;
        };
      };
      exercises: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          thumbnail_url: string | null;
          video_url: string | null;
          mux_playback_id: string | null;
          target_muscles: string[];
          equipment: string[];
          instructions: string[];
          tips: string[];
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          thumbnail_url?: string | null;
          video_url?: string | null;
          mux_playback_id?: string | null;
          target_muscles?: string[];
          equipment?: string[];
          instructions?: string[];
          tips?: string[];
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          thumbnail_url?: string | null;
          video_url?: string | null;
          mux_playback_id?: string | null;
          target_muscles?: string[];
          equipment?: string[];
          instructions?: string[];
          tips?: string[];
          created_at?: string;
        };
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: string;
          title: string;
          body: string | null;
          data: Json | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: string;
          title: string;
          body?: string | null;
          data?: Json | null;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: string;
          title?: string;
          body?: string | null;
          data?: Json | null;
          is_read?: boolean;
          created_at?: string;
        };
      };
      private_coaching_clients: {
        Row: {
          id: string;
          coach_id: string;
          client_user_id: string;
          status: "pending" | "active" | "paused" | "cancelled";
          started_at: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          coach_id: string;
          client_user_id: string;
          status: "pending" | "active" | "paused" | "cancelled";
          started_at?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          coach_id?: string;
          client_user_id?: string;
          status?: "pending" | "active" | "paused" | "cancelled";
          started_at?: string | null;
          notes?: string | null;
          created_at?: string;
        };
      };
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          date_of_birth: string | null;
          weight: number | null;
          height: number | null;
          fitness_goals: string[];
          workout_location: string;
          fitness_level: string;
          subscription_tier: string;
          subscription_status: string;
          trial_start_date: string | null;
          trial_end_date: string | null;
          subscription_start_date: string | null;
          subscription_end_date: string | null;
          revenuecat_customer_id: string | null;
          onboarding_completed: boolean;
          notifications_enabled: boolean;
          private_coach_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          date_of_birth?: string | null;
          weight?: number | null;
          height?: number | null;
          fitness_goals?: string[];
          workout_location?: string;
          fitness_level?: string;
          subscription_tier?: string;
          subscription_status?: string;
          trial_start_date?: string | null;
          trial_end_date?: string | null;
          subscription_start_date?: string | null;
          subscription_end_date?: string | null;
          revenuecat_customer_id?: string | null;
          onboarding_completed?: boolean;
          notifications_enabled?: boolean;
          private_coach_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          date_of_birth?: string | null;
          weight?: number | null;
          height?: number | null;
          fitness_goals?: string[];
          workout_location?: string;
          fitness_level?: string;
          subscription_tier?: string;
          subscription_status?: string;
          trial_start_date?: string | null;
          trial_end_date?: string | null;
          subscription_start_date?: string | null;
          subscription_end_date?: string | null;
          revenuecat_customer_id?: string | null;
          onboarding_completed?: boolean;
          notifications_enabled?: boolean;
          private_coach_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      programs: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          type: "fixed" | "infinity";
          category_id: string | null;
          difficulty: string;
          thumbnail_url: string | null;
          coach_id: string | null;
          duration_weeks: number | null;
          workouts_per_week: number | null;
          total_workouts: number | null;
          is_premium: boolean;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          type: "fixed" | "infinity";
          category_id?: string | null;
          difficulty?: string;
          thumbnail_url?: string | null;
          coach_id?: string | null;
          duration_weeks?: number | null;
          workouts_per_week?: number | null;
          total_workouts?: number | null;
          is_premium?: boolean;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string | null;
          type?: "fixed" | "infinity";
          category_id?: string | null;
          difficulty?: string;
          thumbnail_url?: string | null;
          coach_id?: string | null;
          duration_weeks?: number | null;
          workouts_per_week?: number | null;
          total_workouts?: number | null;
          is_premium?: boolean;
          is_active?: boolean;
          created_at?: string;
        };
      };
      program_workouts: {
        Row: {
          id: string;
          program_id: string;
          workout_id: string | null;
          sequence_number: number;
          week_number: number | null;
          day_of_week: number | null;
          is_rest_day: boolean;
          custom_title: string | null;
          notes: string | null;
          custom_config: any | null;
          created_at?: string;
        };
        Insert: {
          id?: string;
          program_id: string;
          workout_id?: string | null;
          sequence_number: number;
          week_number?: number | null;
          is_rest_day?: boolean;
          custom_title?: string | null;
          notes?: string | null;
          custom_config?: any | null;
          day_of_week?: number | null;
        };
        Update: {
          id?: string;
          program_id?: string;
          workout_id?: string | null;
          sequence_number?: number;
          week_number?: number | null;
          day_of_week?: number | null;
          is_rest_day?: boolean;
          custom_title?: string | null;
          notes?: string | null;
          custom_config?: any | null;
        };
      };
      program_day_exercises: {
        Row: {
          id: string;
          program_workout_id: string;
          exercise_id: string;
          sequence_order: number;
          sets: number;
          reps: number;
          duration_seconds: number | null;
          rest_seconds: number;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          program_workout_id: string;
          exercise_id: string;
          sequence_order?: number;
          sets?: number;
          reps?: number;
          duration_seconds?: number | null;
          rest_seconds?: number;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          program_workout_id?: string;
          exercise_id?: string;
          sequence_order?: number;
          sets?: number;
          reps?: number;
          duration_seconds?: number | null;
          rest_seconds?: number;
          notes?: string | null;
        };
      };
      training_categories: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          thumbnail_url: string | null;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          thumbnail_url?: string | null;
          display_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          thumbnail_url?: string | null;
          display_order?: number;
          created_at?: string;
        };
      };
      training_plans: {
        Row: {
          id: string;
          coach_id: string;
          client_user_id: string;
          title: string;
          description: string | null;
          start_date: string;
          end_date: string | null;
          duration_weeks: number | null;
          status: "draft" | "active" | "completed" | "archived";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          coach_id: string;
          client_user_id: string;
          title: string;
          description?: string | null;
          start_date: string;
          end_date?: string | null;
          duration_weeks?: number | null;
          status: "draft" | "active" | "completed" | "archived";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          coach_id?: string;
          client_user_id?: string;
          title?: string;
          description?: string | null;
          start_date?: string;
          end_date?: string | null;
          duration_weeks?: number | null;
          status?: "draft" | "active" | "completed" | "archived";
          created_at?: string;
          updated_at?: string;
        };
      };
      training_plan_workouts: {
        Row: {
          id: string;
          training_plan_id: string;
          workout_id: string;
          scheduled_date: string;
          week_number: number | null;
          day_of_week: number | null;
          coach_notes: string | null;
          is_completed: boolean;
          completed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          training_plan_id: string;
          workout_id: string;
          scheduled_date: string;
          week_number?: number | null;
          day_of_week?: number | null;
          coach_notes?: string | null;
          is_completed?: boolean;
          completed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          training_plan_id?: string;
          workout_id?: string;
          scheduled_date?: string;
          week_number?: number | null;
          day_of_week?: number | null;
          coach_notes?: string | null;
          is_completed?: boolean;
          completed_at?: string | null;
          created_at?: string;
        };
      };
      workouts: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          type: "setsReps" | "followAlong";
          category_id: string | null;
          difficulty: string;
          location: string;
          duration_minutes: number;
          calories_burned: number | null;
          thumbnail_url: string | null;
          video_url: string | null;
          youtube_url: string | null;
          mux_playback_id: string | null;
          coach_id: string | null;
          is_premium: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          type: "setsReps" | "followAlong";
          category_id?: string | null;
          difficulty?: string;
          location?: string;
          duration_minutes: number;
          calories_burned?: number | null;
          thumbnail_url?: string | null;
          video_url?: string | null;
          youtube_url?: string | null;
          mux_playback_id?: string | null;
          coach_id?: string | null;
          is_premium?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string | null;
          type?: "setsReps" | "followAlong";
          category_id?: string | null;
          difficulty?: string;
          location?: string;
          duration_minutes?: number;
          calories_burned?: number | null;
          thumbnail_url?: string | null;
          video_url?: string | null;
          youtube_url?: string | null;
          mux_playback_id?: string | null;
          coach_id?: string | null;
          is_premium?: boolean;
          created_at?: string;
        };
      };
      workout_exercises: {
        Row: {
          id: string;
          workout_id: string;
          exercise_id: string;
          sequence_order: number;
          sets: number | null;
          reps: number | null;
          duration_seconds: number | null;
          rest_seconds: number;
          notes: string | null;
        };
        Insert: {
          id?: string;
          workout_id: string;
          exercise_id: string;
          sequence_order: number;
          sets?: number | null;
          reps?: number | null;
          duration_seconds?: number | null;
          rest_seconds?: number;
          notes?: string | null;
        };
        Update: {
          id?: string;
          workout_id?: string;
          exercise_id?: string;
          sequence_order?: number;
          sets?: number | null;
          reps?: number | null;
          duration_seconds?: number | null;
          rest_seconds?: number;
          notes?: string | null;
        };
      };
      featured_content: {
        Row: {
          id: string;
          content_type: string;
          content_id: string;
          title: string | null;
          scheduled_date: string;
          position: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          content_type: string;
          content_id: string;
          title?: string | null;
          scheduled_date: string;
          position?: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          content_type?: string;
          content_id?: string;
          title?: string | null;
          scheduled_date?: string;
          position?: string;
          is_active?: boolean;
          created_at?: string;
        };
      };
      habit_configs: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          icon: string;
          target_value: number;
          target_unit: string;
          display_unit: string | null;
          color: string;
          is_active: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          icon?: string;
          target_value: number;
          target_unit: string;
          display_unit?: string | null;
          color?: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          icon?: string;
          target_value?: number;
          target_unit?: string;
          display_unit?: string | null;
          color?: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
      };
      push_notifications: {
        Row: {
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
          created_by: string | null;
        };
        Insert: {
          id?: string;
          title: string;
          body: string;
          image_url?: string | null;
          action_url?: string | null;
          target_audience?: string;
          scheduled_at?: string | null;
          sent_at?: string | null;
          status?: string;
          sent_count?: number;
          created_at?: string;
          created_by?: string | null;
        };
        Update: {
          id?: string;
          title?: string;
          body?: string;
          image_url?: string | null;
          action_url?: string | null;
          target_audience?: string;
          scheduled_at?: string | null;
          sent_at?: string | null;
          status?: string;
          sent_count?: number;
          created_at?: string;
          created_by?: string | null;
        };
      };
      quotes: {
        Row: {
          id: string;
          quote_text: string;
          author: string;
          category: string;
          scheduled_date: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          quote_text: string;
          author?: string;
          category?: string;
          scheduled_date?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          quote_text?: string;
          author?: string;
          category?: string;
          scheduled_date?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
      };
      recipes: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          ingredients: Json;
          instructions: Json;
          prep_time_minutes: number;
          cook_time_minutes: number;
          servings: number;
          calories_per_serving: number | null;
          protein_grams: number | null;
          carbs_grams: number | null;
          fat_grams: number | null;
          category: string;
          dietary_tags: string[];
          thumbnail_url: string | null;
          is_premium: boolean;
          is_active: boolean;
          created_at: string;
          created_by: string | null;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          ingredients?: Json;
          instructions?: Json;
          prep_time_minutes?: number;
          cook_time_minutes?: number;
          servings?: number;
          calories_per_serving?: number | null;
          protein_grams?: number | null;
          carbs_grams?: number | null;
          fat_grams?: number | null;
          category?: string;
          dietary_tags?: string[];
          thumbnail_url?: string | null;
          is_premium?: boolean;
          is_active?: boolean;
          created_at?: string;
          created_by?: string | null;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string | null;
          ingredients?: Json;
          instructions?: Json;
          prep_time_minutes?: number;
          cook_time_minutes?: number;
          servings?: number;
          calories_per_serving?: number | null;
          protein_grams?: number | null;
          carbs_grams?: number | null;
          fat_grams?: number | null;
          category?: string;
          dietary_tags?: string[];
          thumbnail_url?: string | null;
          is_premium?: boolean;
          is_active?: boolean;
          created_at?: string;
          created_by?: string | null;
        };
      };
      shop_products: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          price: number;
          sale_price: number | null;
          currency: string;
          category: string;
          sizes: string[];
          colors: string[];
          images: string[];
          stock_quantity: number;
          is_featured: boolean;
          is_active: boolean;
          external_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          price: number;
          sale_price?: number | null;
          currency?: string;
          category?: string;
          sizes?: string[];
          colors?: string[];
          images?: string[];
          stock_quantity?: number;
          is_featured?: boolean;
          is_active?: boolean;
          external_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          price?: number;
          sale_price?: number | null;
          currency?: string;
          category?: string;
          sizes?: string[];
          colors?: string[];
          images?: string[];
          stock_quantity?: number;
          is_featured?: boolean;
          is_active?: boolean;
          external_url?: string | null;
          created_at?: string;
        };
      };
      subscription_plans: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          price: number;
          currency: string;
          interval: string;
          interval_count: number;
          features: string[];
          is_popular: boolean;
          is_active: boolean;
          stripe_price_id: string | null;
          apple_product_id: string | null;
          google_product_id: string | null;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          price: number;
          currency?: string;
          interval: string;
          interval_count?: number;
          features?: string[];
          is_popular?: boolean;
          is_active?: boolean;
          stripe_price_id?: string | null;
          apple_product_id?: string | null;
          google_product_id?: string | null;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          price?: number;
          currency?: string;
          interval?: string;
          interval_count?: number;
          features?: string[];
          is_popular?: boolean;
          is_active?: boolean;
          stripe_price_id?: string | null;
          apple_product_id?: string | null;
          google_product_id?: string | null;
          sort_order?: number;
          created_at?: string;
        };
      };
      team_members: {
        Row: {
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
          instagram_url: string | null;
          is_featured: boolean;
          is_active: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          role?: string;
          title: string;
          avatar_url?: string | null;
          bio?: string | null;
          specialties?: string[];
          certifications?: string[];
          experience_years?: number;
          email?: string | null;
          phone?: string | null;
          instagram_url?: string | null;
          is_featured?: boolean;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          role?: string;
          title?: string;
          avatar_url?: string | null;
          bio?: string | null;
          specialties?: string[];
          certifications?: string[];
          experience_years?: number;
          email?: string | null;
          phone?: string | null;
          instagram_url?: string | null;
          is_featured?: boolean;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_admin: {
        Args: { p_user_id: string };
        Returns: boolean;
      };
      get_admin_role: {
        Args: { p_user_id: string };
        Returns: string | null;
      };
      get_coach_client_count: {
        Args: { p_coach_id: string };
        Returns: number;
      };
      create_notification: {
        Args: {
          p_user_id: string;
          p_type: string;
          p_title: string;
          p_body?: string | null;
          p_data?: Json | null;
        };
        Returns: string;
      };
    };
    Enums: {
      [_ in never]: never;
    };
  };
}

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
