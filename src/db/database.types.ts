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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      app_config: {
        Row: {
          checkin_reminders_enabled: boolean
          latest_version: string
          maintenance_enabled: boolean
          maintenance_ends_at: string | null
          maintenance_message: string | null
          min_version: string
          platform: string
          pub_directory_enabled: boolean
          update_message: string | null
          updated_at: string
          wrapped_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          checkin_reminders_enabled?: boolean
          latest_version: string
          maintenance_enabled?: boolean
          maintenance_ends_at?: string | null
          maintenance_message?: string | null
          min_version: string
          platform: string
          pub_directory_enabled?: boolean
          update_message?: string | null
          updated_at?: string
          wrapped_enabled?: boolean
        }
        Update: {
          checkin_reminders_enabled?: boolean
          latest_version?: string
          maintenance_enabled?: boolean
          maintenance_ends_at?: string | null
          maintenance_message?: string | null
          min_version?: string
          platform?: string
          pub_directory_enabled?: boolean
          update_message?: string | null
          updated_at?: string
          wrapped_enabled?: boolean
        }
        Relationships: []
      }
      app_metrics: {
        Row: {
          app_version: string | null
          attempt: number | null
          bytes_after: number | null
          bytes_before: number | null
          created_at: string
          duration_ms: number | null
          error_kind: string | null
          event: string
          id: string
          metadata: NonNullable<Json>
          network_type: string | null
          outcome: string
          photo_count: number | null
          platform: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          attempt?: number | null
          bytes_after?: number | null
          bytes_before?: number | null
          created_at?: string
          duration_ms?: number | null
          error_kind?: string | null
          event: string
          id?: string
          metadata?: NonNullable<Json>
          network_type?: string | null
          outcome: string
          photo_count?: number | null
          platform?: string | null
          user_id: string
        }
        Update: {
          app_version?: string | null
          attempt?: number | null
          bytes_after?: number | null
          bytes_before?: number | null
          created_at?: string
          duration_ms?: number | null
          error_kind?: string | null
          event?: string
          id?: string
          metadata?: NonNullable<Json>
          network_type?: string | null
          outcome?: string
          photo_count?: number | null
          platform?: string | null
          user_id?: string
        }
        Relationships: []
      }
      checkin_cheers: {
        Row: {
          checkin_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checkin_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          checkin_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checkin_cheers_checkin_id_fkey"
            columns: ["checkin_id"]
            isOneToOne: false
            referencedRelation: "checkins"
            referencedColumns: ["id"]
          },
        ]
      }
      checkin_comments: {
        Row: {
          checkin_id: string
          content: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checkin_id: string
          content: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          checkin_id?: string
          content?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checkin_comments_checkin_id_fkey"
            columns: ["checkin_id"]
            isOneToOne: false
            referencedRelation: "checkins"
            referencedColumns: ["id"]
          },
        ]
      }
      checkin_mentions: {
        Row: {
          checkin_id: string
          created_at: string
          id: string
          mentioned_user_id: string
        }
        ComputedFields: never
        Insert: {
          checkin_id: string
          created_at?: string
          id?: string
          mentioned_user_id: string
        }
        Update: {
          checkin_id?: string
          created_at?: string
          id?: string
          mentioned_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checkin_mentions_checkin_id_fkey"
            columns: ["checkin_id"]
            isOneToOne: false
            referencedRelation: "checkins"
            referencedColumns: ["id"]
          },
        ]
      }
      checkin_photos: {
        Row: {
          checkin_id: string
          created_at: string
          id: string
          media_type: string
          media_url: string
          position: number
        }
        ComputedFields: never
        Insert: {
          checkin_id: string
          created_at?: string
          id?: string
          media_type?: string
          media_url: string
          position?: number
        }
        Update: {
          checkin_id?: string
          created_at?: string
          id?: string
          media_type?: string
          media_url?: string
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "checkin_photos_checkin_id_fkey"
            columns: ["checkin_id"]
            isOneToOne: false
            referencedRelation: "checkins"
            referencedColumns: ["id"]
          },
        ]
      }
      checkins: {
        Row: {
          cheers_count: number
          comment_count: number
          crawl_session_id: string | null
          crawl_stop_index: number | null
          created_at: string
          drink_id: string | null
          drink_name: string | null
          drink_type: string | null
          edited_at: string | null
          event_id: string | null
          event_title: string | null
          id: string
          lat: number | null
          lng: number | null
          message: string | null
          place_id: string | null
          user_id: string
          visibility: Database["public"]["Enums"]["checkin_visibility"]
        }
        ComputedFields: never
        Insert: {
          cheers_count?: number
          comment_count?: number
          crawl_session_id?: string | null
          crawl_stop_index?: number | null
          created_at?: string
          drink_id?: string | null
          drink_name?: string | null
          drink_type?: string | null
          edited_at?: string | null
          event_id?: string | null
          event_title?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          message?: string | null
          place_id?: string | null
          user_id: string
          visibility?: Database["public"]["Enums"]["checkin_visibility"]
        }
        Update: {
          cheers_count?: number
          comment_count?: number
          crawl_session_id?: string | null
          crawl_stop_index?: number | null
          created_at?: string
          drink_id?: string | null
          drink_name?: string | null
          drink_type?: string | null
          edited_at?: string | null
          event_id?: string | null
          event_title?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          message?: string | null
          place_id?: string | null
          user_id?: string
          visibility?: Database["public"]["Enums"]["checkin_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "checkins_crawl_session_id_fkey"
            columns: ["crawl_session_id"]
            isOneToOne: false
            referencedRelation: "pub_crawl_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkins_drink_id_fkey"
            columns: ["drink_id"]
            isOneToOne: false
            referencedRelation: "drinks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkins_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["place_id"]
          },
        ]
      }
      comment_cheers: {
        Row: {
          comment_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_cheers_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          cheers_count: number
          content: string
          created_at: string
          deleted_at: string | null
          id: string
          legacy_source: string | null
          parent_id: string | null
          reply_count: number
          target_id: string
          target_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cheers_count?: number
          content: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          legacy_source?: string | null
          parent_id?: string | null
          reply_count?: number
          target_id: string
          target_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cheers_count?: number
          content?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          legacy_source?: string | null
          parent_id?: string | null
          reply_count?: number
          target_id?: string
          target_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
        ]
      }
      content_reports: {
        Row: {
          content_id: string
          content_owner_id: string
          content_type: Database["public"]["Enums"]["content_report_type"]
          created_at: string
          details: string | null
          id: string
          reason: Database["public"]["Enums"]["content_report_reason"]
          reporter_id: string
          resolved_at: string | null
          resolved_by: string | null
          status: Database["public"]["Enums"]["content_report_status"]
        }
        ComputedFields: never
        Insert: {
          content_id: string
          content_owner_id: string
          content_type: Database["public"]["Enums"]["content_report_type"]
          created_at?: string
          details?: string | null
          id?: string
          reason: Database["public"]["Enums"]["content_report_reason"]
          reporter_id: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["content_report_status"]
        }
        Update: {
          content_id?: string
          content_owner_id?: string
          content_type?: Database["public"]["Enums"]["content_report_type"]
          created_at?: string
          details?: string | null
          id?: string
          reason?: Database["public"]["Enums"]["content_report_reason"]
          reporter_id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["content_report_status"]
        }
        Relationships: []
      }
      crawl_cheers: {
        Row: {
          crawl_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          crawl_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          crawl_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crawl_cheers_crawl_id_fkey"
            columns: ["crawl_id"]
            isOneToOne: false
            referencedRelation: "pub_crawls"
            referencedColumns: ["id"]
          },
        ]
      }
      crawl_comments: {
        Row: {
          content: string
          crawl_id: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          crawl_id: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          crawl_id?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crawl_comments_crawl_id_fkey"
            columns: ["crawl_id"]
            isOneToOne: false
            referencedRelation: "pub_crawls"
            referencedColumns: ["id"]
          },
        ]
      }
      crawl_favourites: {
        Row: {
          crawl_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          crawl_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          crawl_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crawl_favourites_crawl_id_fkey"
            columns: ["crawl_id"]
            isOneToOne: false
            referencedRelation: "pub_crawls"
            referencedColumns: ["id"]
          },
        ]
      }
      crawl_ratings: {
        Row: {
          crawl_id: string
          created_at: string
          id: string
          rating: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          crawl_id: string
          created_at?: string
          id?: string
          rating: number
          updated_at?: string
          user_id: string
        }
        Update: {
          crawl_id?: string
          created_at?: string
          id?: string
          rating?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crawl_ratings_crawl_id_fkey"
            columns: ["crawl_id"]
            isOneToOne: false
            referencedRelation: "pub_crawls"
            referencedColumns: ["id"]
          },
        ]
      }
      drink_favourites: {
        Row: {
          brewery: string | null
          created_at: string
          drink_id: string | null
          drink_name: string | null
          drink_type: string
          favourite_category: string | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          brewery?: string | null
          created_at?: string
          drink_id?: string | null
          drink_name?: string | null
          drink_type: string
          favourite_category?: string | null
          id?: string
          user_id: string
        }
        Update: {
          brewery?: string | null
          created_at?: string
          drink_id?: string | null
          drink_name?: string | null
          drink_type?: string
          favourite_category?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "drink_favourites_drink_id_fkey"
            columns: ["drink_id"]
            isOneToOne: false
            referencedRelation: "drinks"
            referencedColumns: ["id"]
          },
        ]
      }
      drink_match_reviews: {
        Row: {
          candidate_drink_id: string | null
          confidence: number | null
          created_at: string
          id: string
          notes: string | null
          raw_name: string
          raw_venue_drink_id: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          candidate_drink_id?: string | null
          confidence?: number | null
          created_at?: string
          id?: string
          notes?: string | null
          raw_name: string
          raw_venue_drink_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Update: {
          candidate_drink_id?: string | null
          confidence?: number | null
          created_at?: string
          id?: string
          notes?: string | null
          raw_name?: string
          raw_venue_drink_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "drink_match_reviews_candidate_drink_id_fkey"
            columns: ["candidate_drink_id"]
            isOneToOne: false
            referencedRelation: "drinks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drink_match_reviews_raw_venue_drink_id_fkey"
            columns: ["raw_venue_drink_id"]
            isOneToOne: false
            referencedRelation: "raw_venue_drinks"
            referencedColumns: ["id"]
          },
        ]
      }
      drinks: {
        Row: {
          abv: number | null
          aliases: string[] | null
          brand: string | null
          category: string
          country: string | null
          created_at: string
          id: string
          image_url: string | null
          is_verified: boolean
          manufacturer: string | null
          name: string
          subcategory: string
        }
        ComputedFields: never
        Insert: {
          abv?: number | null
          aliases?: string[] | null
          brand?: string | null
          category: string
          country?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          is_verified?: boolean
          manufacturer?: string | null
          name: string
          subcategory: string
        }
        Update: {
          abv?: number | null
          aliases?: string[] | null
          brand?: string | null
          category?: string
          country?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          is_verified?: boolean
          manufacturer?: string | null
          name?: string
          subcategory?: string
        }
        Relationships: []
      }
      favourites: {
        Row: {
          created_at: string
          place_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          place_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          place_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favourites_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["place_id"]
          },
        ]
      }
      follow_requests: {
        Row: {
          created_at: string
          requester_id: string
          target_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          requester_id: string
          target_id: string
        }
        Update: {
          created_at?: string
          requester_id?: string
          target_id?: string
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          via_request: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          via_request?: boolean
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          via_request?: boolean
        }
        Relationships: []
      }
      mate_group_invites: {
        Row: {
          created_at: string
          declined_at: string | null
          group_id: string
          invited_by: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          declined_at?: string | null
          group_id: string
          invited_by: string
          user_id: string
        }
        Update: {
          created_at?: string
          declined_at?: string | null
          group_id?: string
          invited_by?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mate_group_invites_group_id_invited_by_fkey"
            columns: ["group_id", "invited_by"]
            isOneToOne: false
            referencedRelation: "mate_group_members"
            referencedColumns: ["group_id", "user_id"]
          },
        ]
      }
      mate_group_members: {
        Row: {
          group_id: string
          joined_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          joined_at?: string
          user_id: string
        }
        Update: {
          group_id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mate_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "mate_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      mate_groups: {
        Row: {
          colour: string
          created_at: string
          icon: string
          id: string
          invite_code: string
          name: string
          owner_id: string | null
          fn_group_join: string | null
        }
        ComputedFields: "fn_group_join"
        Insert: {
          colour: string
          created_at?: string
          icon: string
          id?: string
          invite_code?: string
          name: string
          owner_id?: string | null
        }
        Update: {
          colour?: string
          created_at?: string
          icon?: string
          id?: string
          invite_code?: string
          name?: string
          owner_id?: string | null
        }
        Relationships: []
      }
      night_guest_attempts: {
        Row: {
          client_hash: string
          created_at: string
          id: number
        }
        ComputedFields: never
        Insert: {
          client_hash: string
          created_at?: string
          id?: never
        }
        Update: {
          client_hash?: string
          created_at?: string
          id?: never
        }
        Relationships: []
      }
      night_guest_tokens: {
        Row: {
          person_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          person_id: string
          token_hash: string
        }
        Update: {
          person_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "night_guest_tokens_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "night_people"
            referencedColumns: ["id"]
          },
        ]
      }
      night_options: {
        Row: {
          id: string
          night_id: string
          place_id: string
          position: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          night_id: string
          place_id: string
          position: number
        }
        Update: {
          id?: string
          night_id?: string
          place_id?: string
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "night_options_night_id_fkey"
            columns: ["night_id"]
            isOneToOne: false
            referencedRelation: "nights"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "night_options_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["place_id"]
          },
        ]
      }
      night_people: {
        Row: {
          created_at: string
          guest_name: string | null
          id: string
          night_id: string
          response: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guest_name?: string | null
          id?: string
          night_id: string
          response?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          guest_name?: string | null
          id?: string
          night_id?: string
          response?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "night_people_night_id_fkey"
            columns: ["night_id"]
            isOneToOne: false
            referencedRelation: "nights"
            referencedColumns: ["id"]
          },
        ]
      }
      night_votes: {
        Row: {
          night_id: string
          option_id: string
          person_id: string
        }
        ComputedFields: never
        Insert: {
          night_id: string
          option_id: string
          person_id: string
        }
        Update: {
          night_id?: string
          option_id?: string
          person_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "night_votes_option_id_night_id_fkey"
            columns: ["option_id", "night_id"]
            isOneToOne: false
            referencedRelation: "night_options"
            referencedColumns: ["id", "night_id"]
          },
          {
            foreignKeyName: "night_votes_person_id_night_id_fkey"
            columns: ["person_id", "night_id"]
            isOneToOne: false
            referencedRelation: "night_people"
            referencedColumns: ["id", "night_id"]
          },
        ]
      }
      nights: {
        Row: {
          chosen_place_id: string | null
          created_at: string
          creator_id: string
          group_id: string | null
          id: string
          invite_code: string
          starts_at: string
          status: string
          title: string
          fn_night_check_open: undefined | null
          fn_night_line: string | null
          fn_night_summary: Json | null
        }
        ComputedFields:
          | "fn_night_check_open"
          | "fn_night_line"
          | "fn_night_summary"
        Insert: {
          chosen_place_id?: string | null
          created_at?: string
          creator_id: string
          group_id?: string | null
          id?: string
          invite_code?: string
          starts_at: string
          status?: string
          title: string
        }
        Update: {
          chosen_place_id?: string | null
          created_at?: string
          creator_id?: string
          group_id?: string | null
          id?: string
          invite_code?: string
          starts_at?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "nights_chosen_place_id_fkey"
            columns: ["chosen_place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["place_id"]
          },
          {
            foreignKeyName: "nights_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "mate_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          cheers: boolean
          comments: boolean
          crawls: boolean
          followers: boolean
          friend_checkins: boolean
          mentions: boolean
          pub_offers: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cheers?: boolean
          comments?: boolean
          crawls?: boolean
          followers?: boolean
          friend_checkins?: boolean
          mentions?: boolean
          pub_offers?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          cheers?: boolean
          comments?: boolean
          crawls?: boolean
          followers?: boolean
          friend_checkins?: boolean
          mentions?: boolean
          pub_offers?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          actor_count: number
          actor_ids: string[]
          created_at: string
          first_event_at: string
          id: string
          last_actor_id: string | null
          last_event_at: string
          notification_type: string
          preview_text: string | null
          read_at: string | null
          recipient_id: string
          seen_at: string | null
          send_at: string
          sent_at: string | null
          subject_id: string
          subject_owner_id: string | null
          subject_place_id: string | null
          subject_target_id: string | null
          subject_target_type: string | null
          subject_type: string
        }
        ComputedFields: never
        Insert: {
          actor_count?: number
          actor_ids?: string[]
          created_at?: string
          first_event_at?: string
          id?: string
          last_actor_id?: string | null
          last_event_at?: string
          notification_type: string
          preview_text?: string | null
          read_at?: string | null
          recipient_id: string
          seen_at?: string | null
          send_at: string
          sent_at?: string | null
          subject_id: string
          subject_owner_id?: string | null
          subject_place_id?: string | null
          subject_target_id?: string | null
          subject_target_type?: string | null
          subject_type: string
        }
        Update: {
          actor_count?: number
          actor_ids?: string[]
          created_at?: string
          first_event_at?: string
          id?: string
          last_actor_id?: string | null
          last_event_at?: string
          notification_type?: string
          preview_text?: string | null
          read_at?: string | null
          recipient_id?: string
          seen_at?: string | null
          send_at?: string
          sent_at?: string | null
          subject_id?: string
          subject_owner_id?: string | null
          subject_place_id?: string | null
          subject_target_id?: string | null
          subject_target_type?: string | null
          subject_type?: string
        }
        Relationships: []
      }
      place_analytics_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          place_id: string
          source: string | null
          target_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          place_id: string
          source?: string | null
          target_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          place_id?: string
          source?: string | null
          target_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "place_analytics_events_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["place_id"]
          },
        ]
      }
      place_tap_sightings: {
        Row: {
          brewery: string | null
          checkin_id: string | null
          created_at: string
          drink_id: string | null
          drink_name: string
          drink_normalized: string
          drink_type: string
          id: string
          place_id: string
          promoted_to_tap_id: string | null
          suppressed_by_owner: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          brewery?: string | null
          checkin_id?: string | null
          created_at?: string
          drink_id?: string | null
          drink_name: string
          drink_normalized: string
          drink_type: string
          id?: string
          place_id: string
          promoted_to_tap_id?: string | null
          suppressed_by_owner?: boolean
          user_id: string
        }
        Update: {
          brewery?: string | null
          checkin_id?: string | null
          created_at?: string
          drink_id?: string | null
          drink_name?: string
          drink_normalized?: string
          drink_type?: string
          id?: string
          place_id?: string
          promoted_to_tap_id?: string | null
          suppressed_by_owner?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "place_tap_sightings_checkin_id_fkey"
            columns: ["checkin_id"]
            isOneToOne: false
            referencedRelation: "checkins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "place_tap_sightings_drink_id_fkey"
            columns: ["drink_id"]
            isOneToOne: false
            referencedRelation: "drinks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "place_tap_sightings_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["place_id"]
          },
          {
            foreignKeyName: "place_tap_sightings_promoted_to_tap_id_fkey"
            columns: ["promoted_to_tap_id"]
            isOneToOne: false
            referencedRelation: "venue_taps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "place_tap_sightings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      places: {
        Row: {
          address: string | null
          allows_dogs: boolean | null
          business_status: string | null
          created_at: string
          editorial_summary: string | null
          good_for_children: boolean | null
          good_for_watching_sports: boolean | null
          google_data_fetched_at: string | null
          google_maps_url: string | null
          google_raw_response: Json | null
          has_parking: boolean | null
          is_accessible: boolean | null
          is_reservable: boolean | null
          last_seen_at: string
          lat: number | null
          live_music: boolean | null
          lng: number | null
          name: string | null
          opening_hours_periods: Json | null
          opening_hours_weekday_text: string[] | null
          outdoor_seating: boolean | null
          phone: string | null
          photo_reference: string | null
          place_id: string
          price_level: number | null
          rating: number | null
          user_ratings_total: number | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          allows_dogs?: boolean | null
          business_status?: string | null
          created_at?: string
          editorial_summary?: string | null
          good_for_children?: boolean | null
          good_for_watching_sports?: boolean | null
          google_data_fetched_at?: string | null
          google_maps_url?: string | null
          google_raw_response?: Json | null
          has_parking?: boolean | null
          is_accessible?: boolean | null
          is_reservable?: boolean | null
          last_seen_at?: string
          lat?: number | null
          live_music?: boolean | null
          lng?: number | null
          name?: string | null
          opening_hours_periods?: Json | null
          opening_hours_weekday_text?: string[] | null
          outdoor_seating?: boolean | null
          phone?: string | null
          photo_reference?: string | null
          place_id: string
          price_level?: number | null
          rating?: number | null
          user_ratings_total?: number | null
          website?: string | null
        }
        Update: {
          address?: string | null
          allows_dogs?: boolean | null
          business_status?: string | null
          created_at?: string
          editorial_summary?: string | null
          good_for_children?: boolean | null
          good_for_watching_sports?: boolean | null
          google_data_fetched_at?: string | null
          google_maps_url?: string | null
          google_raw_response?: Json | null
          has_parking?: boolean | null
          is_accessible?: boolean | null
          is_reservable?: boolean | null
          last_seen_at?: string
          lat?: number | null
          live_music?: boolean | null
          lng?: number | null
          name?: string | null
          opening_hours_periods?: Json | null
          opening_hours_weekday_text?: string[] | null
          outdoor_seating?: boolean | null
          phone?: string | null
          photo_reference?: string | null
          place_id?: string
          price_level?: number | null
          rating?: number | null
          user_ratings_total?: number | null
          website?: string | null
        }
        Relationships: []
      }
      point_actions: {
        Row: {
          code: string
          created_at: string
          description: string | null
          label: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          label: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          label?: string
        }
        Relationships: []
      }
      point_balances: {
        Row: {
          current_season_id: string | null
          current_season_points: number
          lifetime_earned: number
          lifetime_net: number | null
          lifetime_spent: number
          spendable_balance: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          current_season_id?: string | null
          current_season_points?: number
          lifetime_earned?: number
          lifetime_net?: never
          lifetime_spent?: number
          spendable_balance?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          current_season_id?: string | null
          current_season_points?: number
          lifetime_earned?: number
          lifetime_net?: never
          lifetime_spent?: number
          spendable_balance?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "point_balances_current_season_id_fkey"
            columns: ["current_season_id"]
            isOneToOne: false
            referencedRelation: "season_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "point_balances_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      point_config: {
        Row: {
          action_code: string
          cooldown_seconds: number | null
          daily_cap: number | null
          is_enabled: boolean
          lifetime_unique: boolean
          notes: string | null
          per_target_unique: boolean
          points: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_code: string
          cooldown_seconds?: number | null
          daily_cap?: number | null
          is_enabled?: boolean
          lifetime_unique?: boolean
          notes?: string | null
          per_target_unique?: boolean
          points: number
          updated_at?: string
        }
        Update: {
          action_code?: string
          cooldown_seconds?: number | null
          daily_cap?: number | null
          is_enabled?: boolean
          lifetime_unique?: boolean
          notes?: string | null
          per_target_unique?: boolean
          points?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "point_config_action_code_fkey"
            columns: ["action_code"]
            isOneToOne: true
            referencedRelation: "point_actions"
            referencedColumns: ["code"]
          },
        ]
      }
      point_daily_caps: {
        Row: {
          action_code: string
          count: number
          day_uk: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_code: string
          count?: number
          day_uk: string
          updated_at?: string
          user_id: string
        }
        Update: {
          action_code?: string
          count?: number
          day_uk?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "point_daily_caps_action_code_fkey"
            columns: ["action_code"]
            isOneToOne: false
            referencedRelation: "point_actions"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "point_daily_caps_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      point_idempotency: {
        Row: {
          action_code: string
          awarded_points: number
          created_at: string
          source_id: string
          source_type: string
          sub_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_code: string
          awarded_points?: number
          created_at?: string
          source_id: string
          source_type: string
          sub_key?: string
          user_id: string
        }
        Update: {
          action_code?: string
          awarded_points?: number
          created_at?: string
          source_id?: string
          source_type?: string
          sub_key?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "point_idempotency_action_code_fkey"
            columns: ["action_code"]
            isOneToOne: false
            referencedRelation: "point_actions"
            referencedColumns: ["code"]
          },
        ]
      }
      point_ledger: {
        Row: {
          action_code: string
          created_at: string
          created_by: string | null
          id: string
          kind: string
          metadata: NonNullable<Json>
          points: number
          season_id: string | null
          source_id: string | null
          source_type: string | null
          sub_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_code: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          metadata?: NonNullable<Json>
          points: number
          season_id?: string | null
          source_id?: string | null
          source_type?: string | null
          sub_key?: string
          user_id: string
        }
        Update: {
          action_code?: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          metadata?: NonNullable<Json>
          points?: number
          season_id?: string | null
          source_id?: string | null
          source_type?: string | null
          sub_key?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "point_ledger_action_code_fkey"
            columns: ["action_code"]
            isOneToOne: false
            referencedRelation: "point_actions"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "point_ledger_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "season_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "point_ledger_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      point_reversals: {
        Row: {
          created_at: string
          reversed_points: number
          source_id: string
          source_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          reversed_points: number
          source_id: string
          source_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          reversed_points?: number
          source_id?: string
          source_type?: string
          user_id?: string
        }
        Relationships: []
      }
      processed_crawl_webhooks: {
        Row: {
          id: string
          processed_at: string | null
          session_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          processed_at?: string | null
          session_id: string
        }
        Update: {
          id?: string
          processed_at?: string | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_processed_crawl_webhooks_session"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "pub_crawl_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      processed_webhooks: {
        Row: {
          boost_key: string | null
          checkin_id: string | null
          checkin_mention_key: string | null
          follow_key: string | null
          id: string
          invite_response_key: string | null
          processed_at: string
          promotion_key: string | null
          session_invite_id: string | null
        }
        ComputedFields: never
        Insert: {
          boost_key?: string | null
          checkin_id?: string | null
          checkin_mention_key?: string | null
          follow_key?: string | null
          id?: string
          invite_response_key?: string | null
          processed_at?: string
          promotion_key?: string | null
          session_invite_id?: string | null
        }
        Update: {
          boost_key?: string | null
          checkin_id?: string | null
          checkin_mention_key?: string | null
          follow_key?: string | null
          id?: string
          invite_response_key?: string | null
          processed_at?: string
          promotion_key?: string | null
          session_invite_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string
          id: string
          is_private: boolean
          onboarded_at: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name: string
          id: string
          is_private?: boolean
          onboarded_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string
          id?: string
          is_private?: boolean
          onboarded_at?: string | null
        }
        Relationships: []
      }
      promotion_claims: {
        Row: {
          claimed_at: string
          id: string
          place_id: string
          promotion_id: string
          redeemed_at: string | null
          status: string
          user_id: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          id?: string
          place_id: string
          promotion_id: string
          redeemed_at?: string | null
          status?: string
          user_id: string
          venue_id: string
        }
        Update: {
          claimed_at?: string
          id?: string
          place_id?: string
          promotion_id?: string
          redeemed_at?: string | null
          status?: string
          user_id?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "promotion_claims_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "venue_promotions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promotion_claims_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      promotion_scans: {
        Row: {
          id: string
          promotion_id: string
          scanned_at: string
          source: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          promotion_id: string
          scanned_at?: string
          source?: string
          user_id?: string | null
        }
        Update: {
          id?: string
          promotion_id?: string
          scanned_at?: string
          source?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "promotion_scans_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "venue_promotions"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_sync_jobs: {
        Row: {
          error: string | null
          finished_at: string | null
          id: string
          items_created: number
          items_found: number
          items_updated: number
          meta: Json | null
          place_id: string | null
          provider: string
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          error?: string | null
          finished_at?: string | null
          id?: string
          items_created?: number
          items_found?: number
          items_updated?: number
          meta?: Json | null
          place_id?: string | null
          provider: string
          started_at?: string
          status?: string
        }
        Update: {
          error?: string | null
          finished_at?: string | null
          id?: string
          items_created?: number
          items_found?: number
          items_updated?: number
          meta?: Json | null
          place_id?: string | null
          provider?: string
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      provider_venues: {
        Row: {
          external_venue_id: string
          first_seen_at: string
          is_closed: boolean
          last_synced_at: string
          lat: number | null
          lng: number | null
          name: string
          postcode: string | null
          provider: string
          raw: Json | null
          source_url: string | null
        }
        ComputedFields: never
        Insert: {
          external_venue_id: string
          first_seen_at?: string
          is_closed?: boolean
          last_synced_at?: string
          lat?: number | null
          lng?: number | null
          name: string
          postcode?: string | null
          provider: string
          raw?: Json | null
          source_url?: string | null
        }
        Update: {
          external_venue_id?: string
          first_seen_at?: string
          is_closed?: boolean
          last_synced_at?: string
          lat?: number | null
          lng?: number | null
          name?: string
          postcode?: string | null
          provider?: string
          raw?: Json | null
          source_url?: string | null
        }
        Relationships: []
      }
      pub_crawl_participants: {
        Row: {
          joined_at: string
          role: string
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          joined_at?: string
          role?: string
          session_id: string
          user_id: string
        }
        Update: {
          joined_at?: string
          role?: string
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pub_crawl_participants_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "pub_crawl_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      pub_crawl_session_stops: {
        Row: {
          added_at: string
          place_id: string
          session_id: string
          stop_index: number
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          place_id: string
          session_id: string
          stop_index: number
        }
        Update: {
          added_at?: string
          place_id?: string
          session_id?: string
          stop_index?: number
        }
        Relationships: [
          {
            foreignKeyName: "pub_crawl_session_stops_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["place_id"]
          },
          {
            foreignKeyName: "pub_crawl_session_stops_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "pub_crawl_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      pub_crawl_sessions: {
        Row: {
          completed_at: string | null
          crawl_id: string | null
          creator_id: string
          current_stop_index: number
          id: string
          name: string
          started_at: string
          status: string
          stop_arrived_at: string[]
          total_stops: number
          visibility: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          crawl_id?: string | null
          creator_id: string
          current_stop_index?: number
          id?: string
          name: string
          started_at?: string
          status?: string
          stop_arrived_at?: string[]
          total_stops?: number
          visibility?: string
        }
        Update: {
          completed_at?: string | null
          crawl_id?: string | null
          creator_id?: string
          current_stop_index?: number
          id?: string
          name?: string
          started_at?: string
          status?: string
          stop_arrived_at?: string[]
          total_stops?: number
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "pub_crawl_sessions_crawl_id_fkey"
            columns: ["crawl_id"]
            isOneToOne: false
            referencedRelation: "pub_crawls"
            referencedColumns: ["id"]
          },
        ]
      }
      pub_crawl_stops: {
        Row: {
          crawl_id: string
          place_id: string
          ride: Json | null
          stop_index: number
        }
        ComputedFields: never
        Insert: {
          crawl_id: string
          place_id: string
          ride?: Json | null
          stop_index: number
        }
        Update: {
          crawl_id?: string
          place_id?: string
          ride?: Json | null
          stop_index?: number
        }
        Relationships: [
          {
            foreignKeyName: "pub_crawl_stops_crawl_id_fkey"
            columns: ["crawl_id"]
            isOneToOne: false
            referencedRelation: "pub_crawls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pub_crawl_stops_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["place_id"]
          },
        ]
      }
      pub_crawls: {
        Row: {
          area_bounds: Json | null
          avg_rating: number | null
          based_on_crawl_id: string | null
          cheers_count: number
          comment_count: number
          created_at: string
          creator_id: string
          estimated_total_time_s: number | null
          id: string
          intensity: string | null
          name: string
          published_at: string | null
          rating_count: number
          route_polyline: string | null
          total_distance_m: number | null
          total_stops: number
          usage_count: number
          visibility: string
          walking_time_s: number | null
        }
        ComputedFields: never
        Insert: {
          area_bounds?: Json | null
          avg_rating?: number | null
          based_on_crawl_id?: string | null
          cheers_count?: number
          comment_count?: number
          created_at?: string
          creator_id: string
          estimated_total_time_s?: number | null
          id?: string
          intensity?: string | null
          name: string
          published_at?: string | null
          rating_count?: number
          route_polyline?: string | null
          total_distance_m?: number | null
          total_stops?: number
          usage_count?: number
          visibility?: string
          walking_time_s?: number | null
        }
        Update: {
          area_bounds?: Json | null
          avg_rating?: number | null
          based_on_crawl_id?: string | null
          cheers_count?: number
          comment_count?: number
          created_at?: string
          creator_id?: string
          estimated_total_time_s?: number | null
          id?: string
          intensity?: string | null
          name?: string
          published_at?: string | null
          rating_count?: number
          route_polyline?: string | null
          total_distance_m?: number | null
          total_stops?: number
          usage_count?: number
          visibility?: string
          walking_time_s?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pub_crawls_based_on_crawl_id_fkey"
            columns: ["based_on_crawl_id"]
            isOneToOne: false
            referencedRelation: "pub_crawls"
            referencedColumns: ["id"]
          },
        ]
      }
      pub_directory: {
        Row: {
          address: string | null
          basis: string | null
          chain_listed: boolean
          confidence: string
          first_seen_at: string
          has_chain_drinks: boolean
          id: string
          lat: number
          lng: number
          locality: string | null
          missed_imports: number
          name: string
          name_norm: string | null
          on_map: boolean | null
          place_id: string | null
          place_link_method: string | null
          place_linked_at: string | null
          postcode: string | null
          status: string
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          basis?: string | null
          chain_listed?: boolean
          confidence: string
          first_seen_at?: string
          has_chain_drinks?: boolean
          id?: string
          lat: number
          lng: number
          locality?: string | null
          missed_imports?: number
          name: string
          name_norm?: never
          on_map?: never
          place_id?: string | null
          place_link_method?: string | null
          place_linked_at?: string | null
          postcode?: string | null
          status?: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          basis?: string | null
          chain_listed?: boolean
          confidence?: string
          first_seen_at?: string
          has_chain_drinks?: boolean
          id?: string
          lat?: number
          lng?: number
          locality?: string | null
          missed_imports?: number
          name?: string
          name_norm?: never
          on_map?: never
          place_id?: string | null
          place_link_method?: string | null
          place_linked_at?: string | null
          postcode?: string | null
          status?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pub_directory_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: true
            referencedRelation: "places"
            referencedColumns: ["place_id"]
          },
        ]
      }
      pub_directory_import: {
        Row: {
          address: string | null
          basis: string | null
          confidence: string
          fhrs_id: string | null
          lat: number
          lng: number
          locality: string | null
          name: string
          overture_id: string | null
          postcode: string | null
          row_no: number
          run_id: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          basis?: string | null
          confidence: string
          fhrs_id?: string | null
          lat: number
          lng: number
          locality?: string | null
          name: string
          overture_id?: string | null
          postcode?: string | null
          row_no: number
          run_id: string
          website?: string | null
        }
        Update: {
          address?: string | null
          basis?: string | null
          confidence?: string
          fhrs_id?: string | null
          lat?: number
          lng?: number
          locality?: string | null
          name?: string
          overture_id?: string | null
          postcode?: string | null
          row_no?: number
          run_id?: string
          website?: string | null
        }
        Relationships: []
      }
      pub_directory_reports: {
        Row: {
          created_at: string
          directory_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          directory_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          directory_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pub_directory_reports_directory_id_fkey"
            columns: ["directory_id"]
            isOneToOne: false
            referencedRelation: "pub_directory"
            referencedColumns: ["id"]
          },
        ]
      }
      pub_directory_sources: {
        Row: {
          directory_id: string
          first_seen_at: string
          match_method: string
          match_score: number | null
          source: string
          source_id: string
        }
        ComputedFields: never
        Insert: {
          directory_id: string
          first_seen_at?: string
          match_method?: string
          match_score?: number | null
          source: string
          source_id: string
        }
        Update: {
          directory_id?: string
          first_seen_at?: string
          match_method?: string
          match_score?: number | null
          source?: string
          source_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pub_directory_sources_directory_id_fkey"
            columns: ["directory_id"]
            isOneToOne: false
            referencedRelation: "pub_directory"
            referencedColumns: ["id"]
          },
        ]
      }
      push_tokens: {
        Row: {
          enabled: boolean
          expo_token: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          expo_token: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          enabled?: boolean
          expo_token?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      rank_snapshots: {
        Row: {
          captured_at: string
          mode: string
          points: number
          rank: number
          scope: string
          season_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          captured_at?: string
          mode?: string
          points: number
          rank: number
          scope?: string
          season_id: string
          user_id: string
        }
        Update: {
          captured_at?: string
          mode?: string
          points?: number
          rank?: number
          scope?: string
          season_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rank_snapshots_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "season_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rank_snapshots_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      raw_venue_drinks: {
        Row: {
          abv: number | null
          currency: string | null
          external_product_id: string | null
          external_venue_id: string
          fetched_at: string
          id: string
          provider: string
          raw_brand: string | null
          raw_category: string | null
          raw_name: string
          raw_payload: Json | null
          raw_payload_hash: string
          raw_price_pence: number | null
          raw_serving_size_ml: number | null
          raw_serving_type: string | null
          source_url: string | null
          sync_job_id: string | null
        }
        ComputedFields: never
        Insert: {
          abv?: number | null
          currency?: string | null
          external_product_id?: string | null
          external_venue_id: string
          fetched_at?: string
          id?: string
          provider: string
          raw_brand?: string | null
          raw_category?: string | null
          raw_name: string
          raw_payload?: Json | null
          raw_payload_hash: string
          raw_price_pence?: number | null
          raw_serving_size_ml?: number | null
          raw_serving_type?: string | null
          source_url?: string | null
          sync_job_id?: string | null
        }
        Update: {
          abv?: number | null
          currency?: string | null
          external_product_id?: string | null
          external_venue_id?: string
          fetched_at?: string
          id?: string
          provider?: string
          raw_brand?: string | null
          raw_category?: string | null
          raw_name?: string
          raw_payload?: Json | null
          raw_payload_hash?: string
          raw_price_pence?: number | null
          raw_serving_size_ml?: number | null
          raw_serving_type?: string | null
          source_url?: string | null
          sync_job_id?: string | null
        }
        Relationships: []
      }
      season_definitions: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          name: string
          season: string
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at: string
          id?: string
          name: string
          season: string
          starts_at: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          name?: string
          season?: string
          starts_at?: string
        }
        Relationships: []
      }
      season_results: {
        Row: {
          archived_at: string
          points: number
          rank: number
          season_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string
          points: number
          rank: number
          season_id: string
          user_id: string
        }
        Update: {
          archived_at?: string
          points?: number
          rank?: number
          season_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "season_results_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "season_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "season_results_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      session_bingo_cards: {
        Row: {
          created_at: string
          created_by: string | null
          item_ids: string[]
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          item_ids: string[]
          session_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          item_ids?: string[]
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_bingo_cards_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "pub_crawl_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      session_bingo_squares: {
        Row: {
          created_at: string
          id: string
          photo_path: string
          place_id: string | null
          position: number
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          photo_path: string
          place_id?: string | null
          position: number
          session_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          photo_path?: string
          place_id?: string | null
          position?: number
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_bingo_squares_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["place_id"]
          },
          {
            foreignKeyName: "session_bingo_squares_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "session_bingo_cards"
            referencedColumns: ["session_id"]
          },
        ]
      }
      session_invites: {
        Row: {
          created_at: string
          id: string
          invited_by_user_id: string
          invited_user_id: string
          responded_at: string | null
          session_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invited_by_user_id: string
          invited_user_id: string
          responded_at?: string | null
          session_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          invited_by_user_id?: string
          invited_user_id?: string
          responded_at?: string | null
          session_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_invites_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "pub_crawl_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      stories: {
        Row: {
          caption: string | null
          cheers_count: number
          comment_count: number
          created_at: string
          expires_at: string
          id: string
          media_type: string
          media_url: string
          pub_place_id: string | null
          text_overlays: Json | null
          user_id: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          cheers_count?: number
          comment_count?: number
          created_at?: string
          expires_at?: string
          id?: string
          media_type?: string
          media_url: string
          pub_place_id?: string | null
          text_overlays?: Json | null
          user_id: string
          view_count?: number
        }
        Update: {
          caption?: string | null
          cheers_count?: number
          comment_count?: number
          created_at?: string
          expires_at?: string
          id?: string
          media_type?: string
          media_url?: string
          pub_place_id?: string | null
          text_overlays?: Json | null
          user_id?: string
          view_count?: number
        }
        Relationships: []
      }
      story_cheers: {
        Row: {
          created_at: string
          story_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          story_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          story_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_cheers_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      story_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          story_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          story_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          story_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_comments_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      story_mentions: {
        Row: {
          created_at: string
          id: string
          mentioned_user_id: string
          story_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mentioned_user_id: string
          story_id: string
        }
        Update: {
          created_at?: string
          id?: string
          mentioned_user_id?: string
          story_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_mentions_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      story_views: {
        Row: {
          story_id: string
          user_id: string
          viewed_at: string
        }
        ComputedFields: never
        Insert: {
          story_id: string
          user_id: string
          viewed_at?: string
        }
        Update: {
          story_id?: string
          user_id?: string
          viewed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_views_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          is_hidden: boolean
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          is_hidden?: boolean
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          is_hidden?: boolean
        }
        Relationships: []
      }
      user_locations: {
        Row: {
          lat: number
          lng: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          lat: number
          lng: number
          updated_at?: string
          user_id: string
        }
        Update: {
          lat?: number
          lng?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_milestones: {
        Row: {
          awarded_at: string
          kind: string
          metadata: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          awarded_at?: string
          kind: string
          metadata?: NonNullable<Json>
          user_id: string
        }
        Update: {
          awarded_at?: string
          kind?: string
          metadata?: NonNullable<Json>
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_milestones_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_points_preferences: {
        Row: {
          leaderboard_opt_out: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          leaderboard_opt_out?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          leaderboard_opt_out?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_points_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          created_at: string
          first_name: string | null
          gender: string | null
          gender_other: string | null
          home_area_label: string | null
          home_area_lat: number | null
          home_area_lng: number | null
          home_postcode_district: string | null
          last_name: string | null
          preferences: NonNullable<Json>
          prompt_completed_at: string | null
          prompt_dismissed_at: string | null
          prompt_shown_at: string | null
          prompt_skipped_at: string | null
          prompt_version: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          first_name?: string | null
          gender?: string | null
          gender_other?: string | null
          home_area_label?: string | null
          home_area_lat?: number | null
          home_area_lng?: number | null
          home_postcode_district?: string | null
          last_name?: string | null
          preferences?: NonNullable<Json>
          prompt_completed_at?: string | null
          prompt_dismissed_at?: string | null
          prompt_shown_at?: string | null
          prompt_skipped_at?: string | null
          prompt_version?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          first_name?: string | null
          gender?: string | null
          gender_other?: string | null
          home_area_label?: string | null
          home_area_lat?: number | null
          home_area_lng?: number | null
          home_postcode_district?: string | null
          last_name?: string | null
          preferences?: NonNullable<Json>
          prompt_completed_at?: string | null
          prompt_dismissed_at?: string | null
          prompt_shown_at?: string | null
          prompt_skipped_at?: string | null
          prompt_version?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      venue_boosts: {
        Row: {
          boost_type: string
          created_at: string
          duration: string
          ends_at: string
          id: string
          starts_at: string
          status: string
          stripe_checkout_session_id: string | null
          target_id: string | null
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          boost_type: string
          created_at?: string
          duration: string
          ends_at: string
          id?: string
          starts_at?: string
          status?: string
          stripe_checkout_session_id?: string | null
          target_id?: string | null
          venue_id: string
        }
        Update: {
          boost_type?: string
          created_at?: string
          duration?: string
          ends_at?: string
          id?: string
          starts_at?: string
          status?: string
          stripe_checkout_session_id?: string | null
          target_id?: string | null
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_boosts_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      venue_drink_prices: {
        Row: {
          currency: string
          id: string
          observed_at: string
          price_pence: number
          provider: string
          raw_venue_drink_id: string | null
          venue_drink_id: string
        }
        ComputedFields: never
        Insert: {
          currency?: string
          id?: string
          observed_at?: string
          price_pence: number
          provider: string
          raw_venue_drink_id?: string | null
          venue_drink_id: string
        }
        Update: {
          currency?: string
          id?: string
          observed_at?: string
          price_pence?: number
          provider?: string
          raw_venue_drink_id?: string | null
          venue_drink_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_drink_prices_raw_venue_drink_id_fkey"
            columns: ["raw_venue_drink_id"]
            isOneToOne: false
            referencedRelation: "raw_venue_drinks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "venue_drink_prices_venue_drink_id_fkey"
            columns: ["venue_drink_id"]
            isOneToOne: false
            referencedRelation: "venue_drinks"
            referencedColumns: ["id"]
          },
        ]
      }
      venue_drinks: {
        Row: {
          availability: string
          currency: string
          current_price_pence: number | null
          drink_id: string | null
          external_venue_id: string
          first_seen_at: string
          id: string
          last_seen_at: string
          last_verified_at: string
          missing_sync_count: number
          place_id: string | null
          price_is_derived: boolean
          provider: string
          raw_name: string
          serving_size_ml: number | null
          serving_type: string
          source_confidence: number | null
          source_provider: string
        }
        ComputedFields: never
        Insert: {
          availability?: string
          currency?: string
          current_price_pence?: number | null
          drink_id?: string | null
          external_venue_id: string
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          last_verified_at?: string
          missing_sync_count?: number
          place_id?: string | null
          price_is_derived?: boolean
          provider: string
          raw_name: string
          serving_size_ml?: number | null
          serving_type?: string
          source_confidence?: number | null
          source_provider: string
        }
        Update: {
          availability?: string
          currency?: string
          current_price_pence?: number | null
          drink_id?: string | null
          external_venue_id?: string
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          last_verified_at?: string
          missing_sync_count?: number
          place_id?: string | null
          price_is_derived?: boolean
          provider?: string
          raw_name?: string
          serving_size_ml?: number | null
          serving_type?: string
          source_confidence?: number | null
          source_provider?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_drinks_drink_id_fkey"
            columns: ["drink_id"]
            isOneToOne: false
            referencedRelation: "drinks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "venue_drinks_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["place_id"]
          },
          {
            foreignKeyName: "venue_drinks_provider_venue_fk"
            columns: ["provider", "external_venue_id"]
            isOneToOne: false
            referencedRelation: "provider_venues"
            referencedColumns: ["provider", "external_venue_id"]
          },
        ]
      }
      venue_events: {
        Row: {
          created_at: string
          description: string | null
          ends_at: string | null
          event_type: string
          id: string
          image_url: string | null
          is_active: boolean
          is_recurring: boolean
          recurrence_rule: string | null
          starts_at: string
          title: string
          updated_at: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          ends_at?: string | null
          event_type: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_recurring?: boolean
          recurrence_rule?: string | null
          starts_at: string
          title: string
          updated_at?: string
          venue_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          ends_at?: string | null
          event_type?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_recurring?: boolean
          recurrence_rule?: string | null
          starts_at?: string
          title?: string
          updated_at?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_events_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      venue_external_ids: {
        Row: {
          created_at: string
          external_url: string | null
          external_venue_id: string
          match_confidence: number | null
          match_method: string | null
          match_status: string
          matched_at: string | null
          place_id: string | null
          provider: string
          raw: Json | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          external_url?: string | null
          external_venue_id: string
          match_confidence?: number | null
          match_method?: string | null
          match_status?: string
          matched_at?: string | null
          place_id?: string | null
          provider: string
          raw?: Json | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          external_url?: string | null
          external_venue_id?: string
          match_confidence?: number | null
          match_method?: string | null
          match_status?: string
          matched_at?: string | null
          place_id?: string | null
          provider?: string
          raw?: Json | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "venue_external_ids_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["place_id"]
          },
          {
            foreignKeyName: "venue_external_ids_provider_venue_fk"
            columns: ["provider", "external_venue_id"]
            isOneToOne: true
            referencedRelation: "provider_venues"
            referencedColumns: ["provider", "external_venue_id"]
          },
        ]
      }
      venue_match_reviews: {
        Row: {
          candidate_place_id: string | null
          confidence: number | null
          created_at: string
          external_venue_id: string
          id: string
          notes: string | null
          provider: string
          resolved_at: string | null
          resolved_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          candidate_place_id?: string | null
          confidence?: number | null
          created_at?: string
          external_venue_id: string
          id?: string
          notes?: string | null
          provider: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Update: {
          candidate_place_id?: string | null
          confidence?: number | null
          created_at?: string
          external_venue_id?: string
          id?: string
          notes?: string | null
          provider?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_match_reviews_candidate_place_id_fkey"
            columns: ["candidate_place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["place_id"]
          },
        ]
      }
      venue_photos: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          photo_url: string
          sort_order: number
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          photo_url: string
          sort_order?: number
          venue_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          photo_url?: string
          sort_order?: number
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_photos_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      venue_promotions: {
        Row: {
          claim_count: number
          created_at: string
          description: string | null
          ends_at: string | null
          id: string
          is_active: boolean
          linked_event_id: string | null
          max_claims: number | null
          promotion_type: string
          redeem_count: number
          starts_at: string
          terms: string | null
          title: string
          updated_at: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          claim_count?: number
          created_at?: string
          description?: string | null
          ends_at?: string | null
          id?: string
          is_active?: boolean
          linked_event_id?: string | null
          max_claims?: number | null
          promotion_type: string
          redeem_count?: number
          starts_at?: string
          terms?: string | null
          title: string
          updated_at?: string
          venue_id: string
        }
        Update: {
          claim_count?: number
          created_at?: string
          description?: string | null
          ends_at?: string | null
          id?: string
          is_active?: boolean
          linked_event_id?: string | null
          max_claims?: number | null
          promotion_type?: string
          redeem_count?: number
          starts_at?: string
          terms?: string | null
          title?: string
          updated_at?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_promotions_linked_event_id_fkey"
            columns: ["linked_event_id"]
            isOneToOne: false
            referencedRelation: "venue_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "venue_promotions_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      venue_sports: {
        Row: {
          competition: string | null
          created_at: string
          event_title: string
          id: string
          is_active: boolean
          sport: string
          starts_at: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          competition?: string | null
          created_at?: string
          event_title: string
          id?: string
          is_active?: boolean
          sport: string
          starts_at: string
          venue_id: string
        }
        Update: {
          competition?: string | null
          created_at?: string
          event_title?: string
          id?: string
          is_active?: boolean
          sport?: string
          starts_at?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_sports_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      venue_taps: {
        Row: {
          abv: number | null
          brewery: string | null
          created_at: string
          drink_id: string | null
          drink_name: string
          drink_type: string
          id: string
          is_featured: boolean
          sort_order: number
          style: string | null
          updated_at: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          abv?: number | null
          brewery?: string | null
          created_at?: string
          drink_id?: string | null
          drink_name: string
          drink_type?: string
          id?: string
          is_featured?: boolean
          sort_order?: number
          style?: string | null
          updated_at?: string
          venue_id: string
        }
        Update: {
          abv?: number | null
          brewery?: string | null
          created_at?: string
          drink_id?: string | null
          drink_name?: string
          drink_type?: string
          id?: string
          is_featured?: boolean
          sort_order?: number
          style?: string | null
          updated_at?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_taps_drink_id_fkey"
            columns: ["drink_id"]
            isOneToOne: false
            referencedRelation: "drinks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "venue_taps_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      venues: {
        Row: {
          claimed_at: string
          comped: boolean
          created_at: string
          description: string | null
          id: string
          owner_id: string
          owner_name: string
          owner_role: string
          place_id: string
          slug: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          tagline: string | null
          tier: string
          updated_at: string
          welcome_tour_completed_at: string | null
          welcome_tour_dismissed_at: string | null
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          comped?: boolean
          created_at?: string
          description?: string | null
          id?: string
          owner_id: string
          owner_name: string
          owner_role?: string
          place_id: string
          slug?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          tagline?: string | null
          tier?: string
          updated_at?: string
          welcome_tour_completed_at?: string | null
          welcome_tour_dismissed_at?: string | null
        }
        Update: {
          claimed_at?: string
          comped?: boolean
          created_at?: string
          description?: string | null
          id?: string
          owner_id?: string
          owner_name?: string
          owner_role?: string
          place_id?: string
          slug?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          tagline?: string | null
          tier?: string
          updated_at?: string
          welcome_tour_completed_at?: string | null
          welcome_tour_dismissed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "venues_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: true
            referencedRelation: "places"
            referencedColumns: ["place_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _parent_belongs_to: {
        Args: {
          p_parent_id: string
          p_target_id: string
          p_target_type: string
        }
        Returns: boolean
      }
      accept_session_invite: { Args: { p_invite_id: string }; Returns: string }
      answer_group_invite: {
        Args: { p_id: string; p_join: boolean }
        Returns: string
      }
      answer_night: {
        Args: { p_code: string; p_option_ids?: string[]; p_response: string }
        Returns: string
      }
      apply_directory_import: {
        Args: { p_min_rows?: number; p_run_id: string }
        Returns: Json
      }
      apply_directory_place_links: {
        Args: { p_min_score?: number }
        Returns: number
      }
      approve_follow_request: {
        Args: { p_requester_id: string }
        Returns: boolean
      }
      award_app_review_milestone: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      blocked_user_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      can_view_checkin: {
        Args: { target_checkin_id: string }
        Returns: boolean
      }
      can_view_comment_target: {
        Args: { t_id: string; t_type: string }
        Returns: boolean
      }
      can_view_crawl: { Args: { target_crawl_id: string }; Returns: boolean }
      can_view_night: { Args: { p_night_id: string }; Returns: boolean }
      can_view_session: {
        Args: { target_session_id: string }
        Returns: boolean
      }
      can_view_story: { Args: { target_story_id: string }; Returns: boolean }
      can_view_user_content: { Args: { owner_id: string }; Returns: boolean }
      cancel_night: { Args: { p_id: string }; Returns: undefined }
      claim_night_guest: {
        Args: { p_code: string; p_token: string }
        Returns: boolean
      }
      claim_pending_notifications: {
        Args: { p_limit?: number }
        Returns: {
          actor_count: number
          actor_ids: string[]
          created_at: string
          first_event_at: string
          id: string
          last_actor_id: string | null
          last_event_at: string
          notification_type: string
          preview_text: string | null
          read_at: string | null
          recipient_id: string
          seen_at: string | null
          send_at: string
          sent_at: string | null
          subject_id: string
          subject_owner_id: string | null
          subject_place_id: string | null
          subject_target_id: string | null
          subject_target_type: string | null
          subject_type: string
        }[]
        SetofOptions: {
          from: "*"
          to: "notifications"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      cleanup_old_crawl_webhooks: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      clear_all_notifications: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      clear_bingo_square: { Args: { p_square_id: string }; Returns: string }
      create_checkin_with_photos: {
        Args: {
          p_checkin_id: string
          p_crawl_session_id?: string
          p_crawl_stop_index?: number
          p_drink_id?: string
          p_drink_name?: string
          p_drink_type?: string
          p_event_id?: string
          p_event_title?: string
          p_lat?: number
          p_lng?: number
          p_mentioned_user_ids?: string[]
          p_message?: string
          p_photo_urls?: string[]
          p_place_id?: string
          p_visibility?: string
        }
        Returns: Json
      }
      create_group: {
        Args: {
          p_colour: string
          p_icon: string
          p_id?: string
          p_name: string
        }
        Returns: {
          colour: string
          created_at: string
          icon: string
          id: string
          invite_code: string
          name: string
          owner_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "mate_groups"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_night: {
        Args: {
          p_group_id?: string
          p_id?: string
          p_invite_user_ids?: string[]
          p_place_ids: string[]
          p_starts_at: string
          p_title: string
        }
        Returns: {
          chosen_place_id: string | null
          created_at: string
          creator_id: string
          group_id: string | null
          id: string
          invite_code: string
          starts_at: string
          status: string
          title: string
        }
        SetofOptions: {
          from: "*"
          to: "nights"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_pub_crawl_session: {
        Args: {
          p_crawl_id?: string
          p_name: string
          p_total_stops?: number
          p_visibility?: string
        }
        Returns: {
          completed_at: string | null
          crawl_id: string | null
          creator_id: string
          current_stop_index: number
          id: string
          name: string
          started_at: string
          status: string
          stop_arrived_at: string[]
          total_stops: number
          visibility: string
        }
        SetofOptions: {
          from: "*"
          to: "pub_crawl_sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      decline_session_invite: {
        Args: { p_invite_id: string }
        Returns: undefined
      }
      delete_auth_user: { Args: { target_user_id: string }; Returns: undefined }
      fill_bingo_square: {
        Args: { p_photo_path: string; p_position: number; p_session_id: string }
        Returns: Json
      }
      fn_award_cheer_points: {
        Args: {
          p_created_at: string
          p_giver: string
          p_target_id: string
          p_target_owner: string
          p_target_type: string
        }
        Returns: undefined
      }
      fn_award_points: {
        Args: {
          p_action_code: string
          p_metadata?: Json
          p_points_override?: number
          p_source_id: string
          p_source_type: string
          p_sub_key?: string
          p_user_id: string
        }
        Returns: number
      }
      fn_bingo_check: { Args: { p_session_id: string }; Returns: undefined }
      fn_capture_rank_snapshot: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fn_chain_venue_name: { Args: { p: string }; Returns: string }
      fn_close_season: { Args: { p_season_id: string }; Returns: number }
      fn_current_season_id: { Args: { at_ts?: string }; Returns: string }
      fn_directory_chain_venues: {
        Args: Record<PropertyKey, never>
        Returns: {
          can_add_pub: boolean
          external_venue_id: string
          is_closed: boolean
          last_synced_at: string
          lat: number
          lng: number
          name: string
          postcode: string
          provider: string
        }[]
      }
      fn_directory_link_chain_venues: {
        Args: { p_ids?: string[] }
        Returns: number
      }
      fn_directory_place_fits: {
        Args: {
          p_dir: Omit<
            Database["public"]["Tables"]["pub_directory"]["Row"],
            Database["public"]["Tables"]["pub_directory"]["ComputedFields"]
          >
          p_lat: number
          p_lng: number
          p_name: string
        }
        Returns: boolean
      }
      fn_group_check_look: {
        Args: { p_colour: string; p_icon: string; p_name: string }
        Returns: undefined
      }
      fn_group_check_own_limit: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      fn_group_join: {
        Args: {
          p_group: Omit<
            Database["public"]["Tables"]["mate_groups"]["Row"],
            Database["public"]["Tables"]["mate_groups"]["ComputedFields"]
          >
        }
        Returns: string
      }
      fn_group_lock_for_owner: {
        Args: { p_id: string }
        Returns: {
          colour: string
          created_at: string
          icon: string
          id: string
          invite_code: string
          name: string
          owner_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "mate_groups"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_group_lock_person: { Args: { p_user_id: string }; Returns: undefined }
      fn_is_brand_only_name: { Args: { p: string }; Returns: boolean }
      fn_is_current_chain_list: {
        Args: { p_provider: string }
        Returns: boolean
      }
      fn_night_check_open: {
        Args: {
          p_night: Omit<
            Database["public"]["Tables"]["nights"]["Row"],
            Database["public"]["Tables"]["nights"]["ComputedFields"]
          >
        }
        Returns: undefined
      }
      fn_night_check_response: {
        Args: { p_response: string }
        Returns: undefined
      }
      fn_night_check_room: { Args: { p_night_id: string }; Returns: undefined }
      fn_night_check_time: { Args: { p_starts_at: string }; Returns: undefined }
      fn_night_ends_at: { Args: { p_starts_at: string }; Returns: string }
      fn_night_guest_cleanup: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      fn_night_host_blocked: {
        Args: {
          p_night: Omit<
            Database["public"]["Tables"]["nights"]["Row"],
            Database["public"]["Tables"]["nights"]["ComputedFields"]
          >
          p_user_id: string
        }
        Returns: boolean
      }
      fn_night_line: {
        Args: {
          p_night: Omit<
            Database["public"]["Tables"]["nights"]["Row"],
            Database["public"]["Tables"]["nights"]["ComputedFields"]
          >
        }
        Returns: string
      }
      fn_night_lock_by_code: {
        Args: { p_code: string }
        Returns: {
          chosen_place_id: string | null
          created_at: string
          creator_id: string
          group_id: string | null
          id: string
          invite_code: string
          starts_at: string
          status: string
          title: string
        }
        SetofOptions: {
          from: "*"
          to: "nights"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_night_lock_for_host: {
        Args: { p_id: string }
        Returns: {
          chosen_place_id: string | null
          created_at: string
          creator_id: string
          group_id: string | null
          id: string
          invite_code: string
          starts_at: string
          status: string
          title: string
        }
        SetofOptions: {
          from: "*"
          to: "nights"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_night_notify: {
        Args: {
          p_night: Omit<
            Database["public"]["Tables"]["nights"]["Row"],
            Database["public"]["Tables"]["nights"]["ComputedFields"]
          >
          p_recipient_id: string
          p_send_at?: string
          p_type: string
        }
        Returns: undefined
      }
      fn_night_notify_response: {
        Args: {
          p_night: Omit<
            Database["public"]["Tables"]["nights"]["Row"],
            Database["public"]["Tables"]["nights"]["ComputedFields"]
          >
          p_person: Omit<
            Database["public"]["Tables"]["night_people"]["Row"],
            Database["public"]["Tables"]["night_people"]["ComputedFields"]
          >
        }
        Returns: undefined
      }
      fn_night_save_votes: {
        Args: {
          p_night: Omit<
            Database["public"]["Tables"]["nights"]["Row"],
            Database["public"]["Tables"]["nights"]["ComputedFields"]
          >
          p_option_ids: string[]
          p_person_id: string
          p_response: string
        }
        Returns: undefined
      }
      fn_night_set_reminder: {
        Args: {
          p_night: Omit<
            Database["public"]["Tables"]["nights"]["Row"],
            Database["public"]["Tables"]["nights"]["ComputedFields"]
          >
          p_response: string
          p_user_id: string
        }
        Returns: undefined
      }
      fn_night_summary: {
        Args: {
          p_night: Omit<
            Database["public"]["Tables"]["nights"]["Row"],
            Database["public"]["Tables"]["nights"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      fn_night_token_hash: { Args: { p_token: string }; Returns: string }
      fn_normalize_venue_name: { Args: { input: string }; Returns: string }
      fn_postcode_key: { Args: { p: string }; Returns: string }
      fn_pub_name_key: {
        Args: { p_locality?: string; p_name: string }
        Returns: string
      }
      fn_pub_name_score: { Args: { a: string; b: string }; Returns: number }
      fn_reverse_points: {
        Args: { p_source_id: string; p_source_type: string }
        Returns: number
      }
      fn_run_season_rollover: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fn_uk_today: { Args: { at_ts?: string }; Returns: string }
      get_active_boosted_content: {
        Args: Record<PropertyKey, never>
        Returns: {
          boost_id: string
          boost_type: string
          duration: string
          ends_at: string
          place_address: string
          place_id: string
          place_lat: number
          place_lng: number
          place_name: string
          place_photo_reference: string
          starts_at: string
          target_id: string
          target_starts_at: string
          target_title: string
          target_type: string
          venue_id: string
        }[]
      }
      get_all_drinks: {
        Args: Record<PropertyKey, never>
        Returns: {
          brewery: string
          category: string
          drink_name: string
          drink_type: string
          id: string
          subcategory: string
        }[]
      }
      get_directory_pub: {
        Args: { p_directory_id: string }
        Returns: {
          address: string
          directory_id: string
          lat: number
          lng: number
          locality: string
          name: string
          place_id: string
          postcode: string
          website: string
        }[]
      }
      get_directory_pubs_in_bounds: {
        Args: {
          p_east: number
          p_limit?: number
          p_north: number
          p_south: number
          p_west: number
        }
        Returns: Json
      }
      get_drinks_for_directory_pub: {
        Args: { p_directory_id: string }
        Returns: {
          abv: number
          availability: string
          brand: string
          category: string
          currency: string
          drink_id: string
          drink_name: string
          last_verified_at: string
          price_is_derived: boolean
          price_pence: number
          serving_size_ml: number
          serving_type: string
          subcategory: string
        }[]
      }
      get_group_by_code: { Args: { p_code: string }; Returns: Json }
      get_group_checkins: {
        Args: { p_before?: string; p_id: string; p_limit?: number }
        Returns: {
          cheers_count: number
          comment_count: number
          crawl_session_id: string | null
          crawl_stop_index: number | null
          created_at: string
          drink_id: string | null
          drink_name: string | null
          drink_type: string | null
          edited_at: string | null
          event_id: string | null
          event_title: string | null
          id: string
          lat: number | null
          lng: number | null
          message: string | null
          place_id: string | null
          user_id: string
          visibility: Database["public"]["Enums"]["checkin_visibility"]
        }[]
        SetofOptions: {
          from: "*"
          to: "checkins"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_group_leaderboard: {
        Args: { p_id: string }
        Returns: {
          avatar_url: string
          display_name: string
          is_me: boolean
          points: number
          rank: number
          user_id: string
        }[]
      }
      get_group_weeks_running: { Args: { p_id: string }; Returns: number }
      get_ingested_drinks_for_place: {
        Args: { p_place_id: string }
        Returns: {
          abv: number
          availability: string
          brand: string
          category: string
          currency: string
          drink_id: string
          drink_name: string
          last_verified_at: string
          price_is_derived: boolean
          price_pence: number
          serving_size_ml: number
          serving_type: string
          subcategory: string
        }[]
      }
      get_leaderboard_alltime: {
        Args: { p_after_rank?: number; p_limit?: number; p_scope?: string }
        Returns: {
          avatar_url: string
          display_name: string
          is_me: boolean
          points: number
          rank: number
          rank_delta: number
          user_id: string
        }[]
      }
      get_leaderboard_season: {
        Args: {
          p_after_rank?: number
          p_limit?: number
          p_scope?: string
          p_season_id?: string
        }
        Returns: {
          avatar_url: string
          display_name: string
          is_me: boolean
          points: number
          rank: number
          rank_delta: number
          season_id: string
          season_name: string
          user_id: string
        }[]
      }
      get_my_group_invites: {
        Args: Record<PropertyKey, never>
        Returns: Json[]
      }
      get_my_past_seasons: {
        Args: Record<PropertyKey, never>
        Returns: {
          breakdown: Json
          ends_at: string
          points: number
          rank: number
          season: string
          season_id: string
          season_name: string
          starts_at: string
          total_players: number
        }[]
      }
      get_my_points: {
        Args: Record<PropertyKey, never>
        Returns: {
          alltime_rank: number
          current_season_id: string
          current_season_name: string
          current_season_points: number
          lifetime_earned: number
          lifetime_net: number
          lifetime_spent: number
          season_rank: number
          spendable_balance: number
          user_id: string
        }[]
      }
      get_my_points_history: {
        Args: { p_limit?: number }
        Returns: {
          action_code: string
          action_label: string
          created_at: string
          id: string
          kind: string
          metadata: Json
          points: number
          source_id: string
          source_type: string
        }[]
      }
      get_nearby_venue_events: {
        Args: Record<PropertyKey, never>
        Returns: {
          description: string
          ends_at: string
          event_id: string
          event_type: string
          is_boosted: boolean
          is_recurring: boolean
          place_address: string
          place_id: string
          place_lat: number
          place_lng: number
          place_name: string
          place_photo_reference: string
          recurrence_rule: string
          starts_at: string
          title: string
          venue_id: string
        }[]
      }
      get_nearby_venue_promotions: {
        Args: Record<PropertyKey, never>
        Returns: {
          claim_count: number
          description: string
          ends_at: string
          max_claims: number
          place_address: string
          place_id: string
          place_lat: number
          place_lng: number
          place_name: string
          place_photo_reference: string
          promotion_id: string
          promotion_type: string
          starts_at: string
          terms: string
          title: string
          venue_id: string
        }[]
      }
      get_nearby_venue_sports: {
        Args: Record<PropertyKey, never>
        Returns: {
          competition: string
          event_title: string
          is_boosted: boolean
          place_address: string
          place_id: string
          place_lat: number
          place_lng: number
          place_name: string
          place_photo_reference: string
          sport: string
          sport_id: string
          starts_at: string
          venue_id: string
        }[]
      }
      get_night_arrivals: {
        Args: { p_id: string }
        Returns: {
          arrived_at: string
          person_id: string
          user_id: string
        }[]
      }
      get_night_by_code: { Args: { p_code: string }; Returns: Json }
      get_points_for_users: {
        Args: { p_user_ids: string[] }
        Returns: {
          current_season_points: number
          lifetime_earned: number
          user_id: string
        }[]
      }
      get_profile_counts: {
        Args: { p_user_id: string }
        Returns: {
          checkins_count: number
          followers_count: number
          following_count: number
        }[]
      }
      get_public_feed: {
        Args: { p_before?: string; p_limit?: number }
        Returns: {
          cheers_count: number
          comment_count: number
          crawl_session_id: string | null
          crawl_stop_index: number | null
          created_at: string
          drink_id: string | null
          drink_name: string | null
          drink_type: string | null
          edited_at: string | null
          event_id: string | null
          event_title: string | null
          id: string
          lat: number | null
          lng: number | null
          message: string | null
          place_id: string | null
          user_id: string
          visibility: Database["public"]["Enums"]["checkin_visibility"]
        }[]
        SetofOptions: {
          from: "*"
          to: "checkins"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_feed_nearest: {
        Args: {
          p_lat: number
          p_limit?: number
          p_lng: number
          p_offset?: number
        }
        Returns: {
          cheers_count: number
          comment_count: number
          crawl_session_id: string | null
          crawl_stop_index: number | null
          created_at: string
          drink_id: string | null
          drink_name: string | null
          drink_type: string | null
          edited_at: string | null
          event_id: string | null
          event_title: string | null
          id: string
          lat: number | null
          lng: number | null
          message: string | null
          place_id: string | null
          user_id: string
          visibility: Database["public"]["Enums"]["checkin_visibility"]
        }[]
        SetofOptions: {
          from: "*"
          to: "checkins"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_recent_checkin_comments: {
        Args: { p_checkin_ids: string[]; p_per?: number }
        Returns: {
          cheers_count: number
          content: string
          created_at: string
          deleted_at: string | null
          id: string
          legacy_source: string | null
          parent_id: string | null
          reply_count: number
          target_id: string
          target_type: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "comments"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_season_results: {
        Args: { p_after_rank?: number; p_limit?: number; p_season_id: string }
        Returns: {
          avatar_url: string
          display_name: string
          points: number
          rank: number
          user_id: string
        }[]
      }
      get_session_bingo: { Args: { p_session_id: string }; Returns: Json }
      get_spotted_taps: {
        Args: { p_days?: number; p_place_id: string }
        Returns: {
          brewery: string
          drink_id: string
          drink_name: string
          drink_normalized: string
          drink_type: string
          last_seen_at: string
          sighting_count: number
          unique_user_count: number
        }[]
      }
      get_suggested_mates: {
        Args: {
          p_after_id?: string
          p_after_mutual_count?: number
          p_limit?: number
        }
        Returns: {
          avatar_url: string
          bio: string
          created_at: string
          display_name: string
          id: string
          mutual_count: number
          mutual_sample: Json
          onboarded_at: string
        }[]
      }
      get_taps_for_place: {
        Args: { p_place_id: string }
        Returns: {
          brewery: string
          category: string
          drink_id: string
          drink_name: string
          drink_type: string
          is_featured: boolean
          subcategory: string
        }[]
      }
      get_user_rank_summary: {
        Args: { p_user_id: string }
        Returns: {
          alltime_rank: number
          current_season_id: string
          current_season_name: string
          current_season_points: number
          friends_season_rank: number
          friends_total: number
          lifetime_earned: number
          opted_out: boolean
          season_rank: number
          user_id: string
        }[]
      }
      get_users_within_radius: {
        Args: { p_lat: number; p_lng: number; p_radius_km?: number }
        Returns: {
          user_id: string
        }[]
      }
      guest_allow_answer: { Args: { p_client_hash: string }; Returns: boolean }
      guest_answer_night: {
        Args: {
          p_code: string
          p_name: string
          p_option_ids?: string[]
          p_response: string
          p_token?: string
        }
        Returns: string
      }
      guest_get_night: {
        Args: { p_code: string; p_token?: string }
        Returns: Json
      }
      hidden_private_user_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      invite_to_group: {
        Args: { p_id: string; p_user_ids: string[] }
        Returns: undefined
      }
      invite_to_night: {
        Args: { p_id: string; p_user_ids: string[] }
        Returns: undefined
      }
      is_blocked_by_or_blocking: {
        Args: { other_user_id: string }
        Returns: boolean
      }
      is_comment_author_blocked: {
        Args: { p_comment_id: string }
        Returns: boolean
      }
      is_comment_target_owner: { Args: { c_id: string }; Returns: boolean }
      is_session_participant: {
        Args: { target_session_id: string }
        Returns: boolean
      }
      is_story_active: { Args: { target_story_id: string }; Returns: boolean }
      is_tagged_in_checkin: {
        Args: { target_checkin_id: string }
        Returns: boolean
      }
      is_tagged_in_story: {
        Args: { target_story_id: string }
        Returns: boolean
      }
      join_group: { Args: { p_code: string }; Returns: string }
      leave_group: { Args: { p_id: string }; Returns: undefined }
      link_directory_chain_venues_to_pubs: {
        Args: { p_min_score?: number }
        Returns: Json
      }
      link_directory_place: {
        Args: { p_directory_id: string; p_place_id: string }
        Returns: string
      }
      lock_in_night: {
        Args: { p_id: string; p_place_id: string }
        Returns: {
          chosen_place_id: string | null
          created_at: string
          creator_id: string
          group_id: string | null
          id: string
          invite_code: string
          starts_at: string
          status: string
          title: string
        }
        SetofOptions: {
          from: "*"
          to: "nights"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mark_all_notifications_read: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      mark_all_notifications_seen: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      mark_notifications_read: { Args: { p_ids: string[] }; Returns: undefined }
      match_directory_place: {
        Args: {
          p_directory_id: string
          p_lat: number
          p_lng: number
          p_name: string
        }
        Returns: boolean
      }
      match_taps_to_favourites: {
        Args: { p_place_ids: string[]; p_user_id: string }
        Returns: {
          match_count: number
          place_id: string
        }[]
      }
      my_group_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      my_night_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      propose_directory_place_links: {
        Args: { p_min_score?: number }
        Returns: {
          directory_id: string
          directory_name: string
          metres: number
          place_id: string
          place_name: string
          score: number
        }[]
      }
      refresh_directory_drink_flags: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      register_push_token: {
        Args: { p_expo_token: string }
        Returns: undefined
      }
      remove_follower: { Args: { p_follower_id: string }; Returns: boolean }
      remove_group_member: {
        Args: { p_id: string; p_user_id: string }
        Returns: undefined
      }
      remove_night_person: {
        Args: { p_id: string; p_person_id: string }
        Returns: undefined
      }
      report_directory_no_match: {
        Args: { p_directory_id: string }
        Returns: undefined
      }
      reset_group_code: { Args: { p_id: string }; Returns: string }
      search_all_drinks: {
        Args: { p_query: string }
        Returns: {
          brewery: string
          category: string
          drink_name: string
          drink_type: string
          id: string
          subcategory: string
        }[]
      }
      search_directory_pubs: {
        Args: {
          p_lat?: number
          p_limit?: number
          p_lng?: number
          p_query: string
        }
        Returns: {
          address: string
          directory_id: string
          distance_km: number
          lat: number
          lng: number
          locality: string
          name: string
          place_id: string
          postcode: string
        }[]
      }
      search_pubs_by_tap: {
        Args: {
          p_drink_name?: string
          p_drink_type?: string
          p_radius_km?: number
          p_user_lat?: number
          p_user_lng?: number
        }
        Returns: {
          distance_km: number
          place_address: string
          place_id: string
          place_lat: number
          place_lng: number
          place_name: string
          place_opening_hours_periods: Json
          place_photo_reference: string
          place_rating: number
          tap_brewery: string
          tap_drink_name: string
          tap_drink_type: string
          tap_is_featured: boolean
        }[]
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      start_session_bingo: {
        Args: { p_item_ids: string[]; p_session_id: string }
        Returns: Json
      }
      top_favourited_drinks: {
        Args: { p_limit?: number }
        Returns: {
          category: string
          drink_name: string
          drink_type: string
          favourite_count: number
          subcategory: string
        }[]
      }
      update_group: {
        Args: {
          p_colour?: string
          p_icon?: string
          p_id: string
          p_name?: string
        }
        Returns: {
          colour: string
          created_at: string
          icon: string
          id: string
          invite_code: string
          name: string
          owner_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "mate_groups"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_night: {
        Args: {
          p_id: string
          p_place_id?: string
          p_starts_at?: string
          p_title?: string
        }
        Returns: {
          chosen_place_id: string | null
          created_at: string
          creator_id: string
          group_id: string | null
          id: string
          invite_code: string
          starts_at: string
          status: string
          title: string
        }
        SetofOptions: {
          from: "*"
          to: "nights"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_points_preferences: {
        Args: { p_opt_out: boolean }
        Returns: undefined
      }
      venue_analytics_summary: {
        Args: { p_from?: string; p_place_id: string; p_to?: string }
        Returns: Json
      }
      venue_boost_performance: {
        Args: { p_from?: string; p_place_id: string; p_to?: string }
        Returns: Json
      }
      venue_checkin_timeseries: {
        Args: { p_from?: string; p_place_id: string; p_to?: string }
        Returns: {
          count: number
          date: string
        }[]
      }
      venue_discovery_funnel: {
        Args: { p_from?: string; p_place_id: string; p_to?: string }
        Returns: Json
      }
      venue_engagement_stats: {
        Args: { p_from?: string; p_place_id: string; p_to?: string }
        Returns: Json
      }
      venue_most_popular_content: {
        Args: { p_from?: string; p_place_id: string; p_to?: string }
        Returns: Json
      }
      venue_peak_times: {
        Args: { p_from?: string; p_place_id: string; p_to?: string }
        Returns: {
          count: number
          day_of_week: number
          hour: number
        }[]
      }
      venue_popular_drinks: {
        Args: { p_from: string; p_place_id: string; p_to: string }
        Returns: {
          category: string
          checkin_count: number
          drink_name: string
          drink_type: string
          subcategory: string
        }[]
      }
      venue_previous_period_summary: {
        Args: { p_from: string; p_place_id: string; p_to: string }
        Returns: Json
      }
      venue_profile_views_timeseries: {
        Args: { p_from?: string; p_place_id: string; p_to?: string }
        Returns: {
          count: number
          date: string
        }[]
      }
      venue_promotion_performance: {
        Args: { p_from?: string; p_place_id: string; p_to?: string }
        Returns: Json
      }
      venue_promotion_stats: {
        Args: { p_from?: string; p_place_id: string; p_to?: string }
        Returns: Json
      }
      venue_traffic_sources: {
        Args: { p_from?: string; p_place_id: string; p_to?: string }
        Returns: Json
      }
      verify_venue_owner: { Args: { p_place_id: string }; Returns: boolean }
    }
    Enums: {
      checkin_visibility: "followers" | "nobody" | "public"
      content_report_reason:
        | "spam"
        | "harassment"
        | "hate_speech"
        | "nudity_sexual"
        | "violence"
        | "self_harm"
        | "misinformation"
        | "impersonation"
        | "other"
      content_report_status: "pending" | "reviewed" | "actioned" | "dismissed"
      content_report_type:
        | "checkin"
        | "comment"
        | "story"
        | "story_comment"
        | "crawl"
        | "crawl_comment"
        | "profile"
        | "night"
        | "group"
        | "bingo_photo"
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
      checkin_visibility: ["followers", "nobody", "public"],
      content_report_reason: [
        "spam",
        "harassment",
        "hate_speech",
        "nudity_sexual",
        "violence",
        "self_harm",
        "misinformation",
        "impersonation",
        "other",
      ],
      content_report_status: ["pending", "reviewed", "actioned", "dismissed"],
      content_report_type: [
        "checkin",
        "comment",
        "story",
        "story_comment",
        "crawl",
        "crawl_comment",
        "profile",
        "night",
        "group",
        "bingo_photo",
      ],
    },
  },
} as const
