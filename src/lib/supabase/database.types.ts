export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      article_tags: {
        Row: {
          article_id: string
          tag_id: string
        }
        Insert: {
          article_id: string
          tag_id: string
        }
        Update: {
          article_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "article_tags_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      article_revisions: {
        Row: {
          article_id: string
          created_at: string
          id: string
          saved_at: string
          snapshot: Json
        }
        Insert: {
          article_id?: string
          created_at?: string
          id?: string
          saved_at?: string
          snapshot?: Json
        }
        Update: {
          article_id?: string
          created_at?: string
          id?: string
          saved_at?: string
          snapshot?: Json
        }
        Relationships: []
      }
      article_views: {
        Row: {
          article_id: string
          day: string
          views: number
        }
        Insert: {
          article_id?: string
          day?: string
          views?: number
        }
        Update: {
          article_id?: string
          day?: string
          views?: number
        }
        Relationships: []
      }
      articles: {
        Row: {
          author_id: string | null
          breaking_until: string | null
          category_id: string
          content: Json
          content_type: Database["public"]["Enums"]["content_type"]
          cover_alt: string
          cover_credit: Json | null
          cover_image: string | null
          created_at: string
          excerpt: string
          id: string
          is_featured: boolean
          key_points: Json
          published_at: string | null
          reading_time: number | null
          related_ids: string[]
          seo_description: string | null
          seo_title: string | null
          slug: string
          sources: Json
          status: Database["public"]["Enums"]["article_status"]
          title: string
          trending_score: number
          updated_at: string
        }
        Insert: {
          author_id?: string | null
          breaking_until?: string | null
          category_id: string
          content?: Json
          content_type?: Database["public"]["Enums"]["content_type"]
          cover_alt?: string
          cover_credit?: Json | null
          cover_image?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          is_featured?: boolean
          key_points?: Json
          published_at?: string | null
          reading_time?: number | null
          related_ids?: string[]
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          sources?: Json
          status?: Database["public"]["Enums"]["article_status"]
          title: string
          trending_score?: number
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          breaking_until?: string | null
          category_id?: string
          content?: Json
          content_type?: Database["public"]["Enums"]["content_type"]
          cover_alt?: string
          cover_credit?: Json | null
          cover_image?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          is_featured?: boolean
          key_points?: Json
          published_at?: string | null
          reading_time?: number | null
          related_ids?: string[]
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          sources?: Json
          status?: Database["public"]["Enums"]["article_status"]
          title?: string
          trending_score?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "articles_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          description: string
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          status: Database["public"]["Enums"]["message_status"]
          subject: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          status?: Database["public"]["Enums"]["message_status"]
          subject: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          status?: Database["public"]["Enums"]["message_status"]
          subject?: string
        }
        Relationships: []
      }
      week_numbers: {
        Row: {
          article_slug: string
          created_at: string
          decimals: number
          id: string
          label: string
          prefix: string
          sort_order: number
          suffix: string
          updated_at: string
          value: number
        }
        Insert: {
          article_slug?: string
          created_at?: string
          decimals?: number
          id?: string
          label: string
          prefix?: string
          sort_order?: number
          suffix?: string
          updated_at?: string
          value: number
        }
        Update: {
          article_slug?: string
          created_at?: string
          decimals?: number
          id?: string
          label?: string
          prefix?: string
          sort_order?: number
          suffix?: string
          updated_at?: string
          value?: number
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          id: number
          settings: Json
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: number
          settings?: Json
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: number
          settings?: Json
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      staff: {
        Row: {
          created_at: string
          display_name: string | null
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          role?: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          role?: Database["public"]["Enums"]["staff_role"]
          user_id?: string
        }
        Relationships: []
      }
      tags: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      videos: {
        Row: {
          category_id: string
          channel_name: string
          created_at: string
          description: string
          duration_label: string | null
          id: string
          is_featured: boolean
          is_published: boolean
          published_at: string
          slug: string
          thumbnail: string | null
          thumbnail_credit: Json | null
          title: string
          updated_at: string
          youtube_video_id: string
        }
        Insert: {
          category_id: string
          channel_name?: string
          created_at?: string
          description?: string
          duration_label?: string | null
          id?: string
          is_featured?: boolean
          is_published?: boolean
          published_at?: string
          slug: string
          thumbnail?: string | null
          thumbnail_credit?: Json | null
          title: string
          updated_at?: string
          youtube_video_id?: string
        }
        Update: {
          category_id?: string
          channel_name?: string
          created_at?: string
          description?: string
          duration_label?: string | null
          id?: string
          is_featured?: boolean
          is_published?: boolean
          published_at?: string
          slug?: string
          thumbnail?: string | null
          thumbnail_credit?: Json | null
          title?: string
          updated_at?: string
          youtube_video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "videos_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      article_view_totals: {
        Args: Record<PropertyKey, never>
        Returns: { article_id: string; last_7_days: number; total: number }[]
      }
      record_article_view: { Args: { p_slug: string }; Returns: undefined }
      trending_article_ids: {
        Args: Record<PropertyKey, never>
        Returns: { article_id: string }[]
      }
    }
    Enums: {
      article_status: "draft" | "published" | "archived"
      content_type: "news" | "analysis" | "opinion"
      message_status: "new" | "read" | "archived"
      staff_role: "admin" | "editor"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      article_status: ["draft", "published", "archived"],
      content_type: ["news", "analysis", "opinion"],
      message_status: ["new", "read", "archived"],
      staff_role: ["admin", "editor"],
    },
  },
} as const
