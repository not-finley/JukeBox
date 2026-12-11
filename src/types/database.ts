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
    PostgrestVersion: "13.0.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      admins: {
        Row: {
          user_id: string
        }
        ComputedFields: never
        Insert: {
          user_id: string
        }
        Update: {
          user_id?: string
        }
        Relationships: []
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      content_reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          reason: string
          reported_user_id: string | null
          reporter_id: string | null
          resolved_at: string | null
          resolved_by: string | null
          snapshot: string | null
          status: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reported_user_id?: string | null
          reporter_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          snapshot?: string | null
          status?: string
          target_id: string
          target_type: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reported_user_id?: string | null
          reporter_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          snapshot?: string | null
          status?: string
          target_id?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_reports_reported_user_id_fkey"
            columns: ["reported_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "content_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "content_reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      album_listens: {
        Row: {
          album_id: string
          listen_date: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          album_id: string
          listen_date?: string | null
          user_id: string
        }
        Update: {
          album_id?: string
          listen_date?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "album_listens_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["album_id"]
          },
          {
            foreignKeyName: "album_listens_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "trending_albums"
            referencedColumns: ["album_id"]
          },
          {
            foreignKeyName: "album_listens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      album_rating: {
        Row: {
          album_id: string
          rating: number | null
          rating_date: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          album_id: string
          rating?: number | null
          rating_date?: string | null
          user_id: string
        }
        Update: {
          album_id?: string
          rating?: number | null
          rating_date?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "album_raiting_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["album_id"]
          },
          {
            foreignKeyName: "album_raiting_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "trending_albums"
            referencedColumns: ["album_id"]
          },
          {
            foreignKeyName: "album_raiting_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      albums: {
        Row: {
          album_cover_url: string | null
          album_id: string
          album_type: string | null
          fully_loaded: boolean | null
          release_date: string | null
          spotify_url: string | null
          title: string
          total_tracks: number | null
        }
        ComputedFields: never
        Insert: {
          album_cover_url?: string | null
          album_id: string
          album_type?: string | null
          fully_loaded?: boolean | null
          release_date?: string | null
          spotify_url?: string | null
          title: string
          total_tracks?: number | null
        }
        Update: {
          album_cover_url?: string | null
          album_id?: string
          album_type?: string | null
          fully_loaded?: boolean | null
          release_date?: string | null
          spotify_url?: string | null
          title?: string
          total_tracks?: number | null
        }
        Relationships: []
      }
      artist_genres: {
        Row: {
          artist_id: string
          genre_id: string
        }
        ComputedFields: never
        Insert: {
          artist_id: string
          genre_id: string
        }
        Update: {
          artist_id?: string
          genre_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "artist_genres_genre_id_fkey"
            columns: ["genre_id"]
            isOneToOne: false
            referencedRelation: "genres"
            referencedColumns: ["genre_id"]
          },
          {
            foreignKeyName: "genres_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["artist_id"]
          },
        ]
      }
      artistalbum: {
        Row: {
          album_id: string
          artist_id: string
        }
        ComputedFields: never
        Insert: {
          album_id: string
          artist_id: string
        }
        Update: {
          album_id?: string
          artist_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "artistalbum_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["album_id"]
          },
          {
            foreignKeyName: "artistalbum_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "trending_albums"
            referencedColumns: ["album_id"]
          },
          {
            foreignKeyName: "artistalbum_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["artist_id"]
          },
        ]
      }
      artists: {
        Row: {
          artist_id: string
          discography_loaded: boolean | null
          fully_loaded: boolean | null
          image_url: string | null
          name: string
          spotify_url: string | null
        }
        ComputedFields: never
        Insert: {
          artist_id: string
          discography_loaded?: boolean | null
          fully_loaded?: boolean | null
          image_url?: string | null
          name: string
          spotify_url?: string | null
        }
        Update: {
          artist_id?: string
          discography_loaded?: boolean | null
          fully_loaded?: boolean | null
          image_url?: string | null
          name?: string
          spotify_url?: string | null
        }
        Relationships: []
      }
      artistsongs: {
        Row: {
          artist_id: string
          song_id: string
        }
        ComputedFields: never
        Insert: {
          artist_id: string
          song_id: string
        }
        Update: {
          artist_id?: string
          song_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "artistsongs_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["artist_id"]
          },
          {
            foreignKeyName: "artistsongs_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["song_id"]
          },
          {
            foreignKeyName: "artistsongs_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "trending_songs"
            referencedColumns: ["song_id"]
          },
        ]
      }
      followers: {
        Row: {
          follow_date: string | null
          follower_id: string
          following_id: string
        }
        ComputedFields: never
        Insert: {
          follow_date?: string | null
          follower_id: string
          following_id: string
        }
        Update: {
          follow_date?: string | null
          follower_id?: string
          following_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "userfollows_followee_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "userfollows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      genres: {
        Row: {
          genre_id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          genre_id?: string
          name: string
        }
        Update: {
          genre_id?: string
          name?: string
        }
        Relationships: []
      }
      import_queue: {
        Row: {
          artist: string | null
          created_at: string | null
          id: string
          metadata: NonNullable<Json>
          musicboard_url: string | null
          processed_at: string | null
          rating: number | null
          review_text: string | null
          source: string | null
          spotify_id: string | null
          status: string | null
          title: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          artist?: string | null
          created_at?: string | null
          id?: string
          metadata: NonNullable<Json>
          musicboard_url?: string | null
          processed_at?: string | null
          rating?: number | null
          review_text?: string | null
          source?: string | null
          spotify_id?: string | null
          status?: string | null
          title?: string | null
          user_id?: string | null
        }
        Update: {
          artist?: string | null
          created_at?: string | null
          id?: string
          metadata?: NonNullable<Json>
          musicboard_url?: string | null
          processed_at?: string | null
          rating?: number | null
          review_text?: string | null
          source?: string | null
          spotify_id?: string | null
          status?: string | null
          title?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "import_queue_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_id: string
          created_at: string | null
          entity_id: string | null
          id: string
          is_read: boolean | null
          recipient_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string | null
          entity_id?: string | null
          id?: string
          is_read?: boolean | null
          recipient_id: string
          type: string
        }
        Update: {
          actor_id?: string
          created_at?: string | null
          entity_id?: string | null
          id?: string
          is_read?: boolean | null
          recipient_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "notifications_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      playlist_creators: {
        Row: {
          playlist_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          playlist_id?: string | null
          user_id?: string | null
        }
        Update: {
          playlist_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "playlist_creators_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["playlist_id"]
          },
          {
            foreignKeyName: "playlist_creators_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      playlist_items: {
        Row: {
          album_id: string | null
          id: string
          order: number
          playlist_id: string
          song_id: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          album_id?: string | null
          id: string
          order: number
          playlist_id: string
          song_id?: string | null
          type: string
        }
        Update: {
          album_id?: string | null
          id?: string
          order?: number
          playlist_id?: string
          song_id?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "playlist_items_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["album_id"]
          },
          {
            foreignKeyName: "playlist_items_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "trending_albums"
            referencedColumns: ["album_id"]
          },
          {
            foreignKeyName: "playlist_items_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["playlist_id"]
          },
          {
            foreignKeyName: "playlist_items_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["song_id"]
          },
          {
            foreignKeyName: "playlist_items_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "trending_songs"
            referencedColumns: ["song_id"]
          },
        ]
      }
      playlist_songs: {
        Row: {
          order: number
          playlist_id: string
          song_id: string
        }
        ComputedFields: never
        Insert: {
          order: number
          playlist_id: string
          song_id: string
        }
        Update: {
          order?: number
          playlist_id?: string
          song_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "playlist_songs_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["playlist_id"]
          },
          {
            foreignKeyName: "playlist_songs_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["song_id"]
          },
          {
            foreignKeyName: "playlist_songs_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "trending_songs"
            referencedColumns: ["song_id"]
          },
        ]
      }
      playlists: {
        Row: {
          cover_url: string | null
          created_at: string | null
          description: string | null
          name: string
          playlist_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          cover_url?: string | null
          created_at?: string | null
          description?: string | null
          name: string
          playlist_id: string
          updated_at?: string | null
        }
        Update: {
          cover_url?: string | null
          created_at?: string | null
          description?: string | null
          name?: string
          playlist_id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      reviewcomment: {
        Row: {
          comment_id: string
          content: string
          created_at: string | null
          parent_id: string | null
          review_id: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          content: string
          created_at?: string | null
          parent_id?: string | null
          review_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          comment_id?: string
          content?: string
          created_at?: string | null
          parent_id?: string | null
          review_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviewcomment_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "reviewcomment"
            referencedColumns: ["comment_id"]
          },
          {
            foreignKeyName: "reviewcomment_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "reviews"
            referencedColumns: ["review_id"]
          },
          {
            foreignKeyName: "reviewcomment_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "searchable_reviews"
            referencedColumns: ["review_id"]
          },
          {
            foreignKeyName: "reviewcomment_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "trending_reviews"
            referencedColumns: ["review_id"]
          },
          {
            foreignKeyName: "reviewcomment_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      reviewlikes: {
        Row: {
          like_date: string | null
          review_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          like_date?: string | null
          review_id: string
          user_id: string
        }
        Update: {
          like_date?: string | null
          review_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviewLikes_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "reviews"
            referencedColumns: ["review_id"]
          },
          {
            foreignKeyName: "reviewLikes_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "searchable_reviews"
            referencedColumns: ["review_id"]
          },
          {
            foreignKeyName: "reviewLikes_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "trending_reviews"
            referencedColumns: ["review_id"]
          },
        ]
      }
      reviews: {
        Row: {
          album_id: string | null
          created_at: string | null
          review_id: string
          review_text: string | null
          review_title: string | null
          review_type: string | null
          song_id: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          album_id?: string | null
          created_at?: string | null
          review_id: string
          review_text?: string | null
          review_title?: string | null
          review_type?: string | null
          song_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          album_id?: string | null
          created_at?: string | null
          review_id?: string
          review_text?: string | null
          review_title?: string | null
          review_type?: string | null
          song_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["album_id"]
          },
          {
            foreignKeyName: "reviews_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "trending_albums"
            referencedColumns: ["album_id"]
          },
          {
            foreignKeyName: "reviews_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["song_id"]
          },
          {
            foreignKeyName: "reviews_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "trending_songs"
            referencedColumns: ["song_id"]
          },
          {
            foreignKeyName: "reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      song_listens: {
        Row: {
          listen_date: string
          song_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          listen_date: string
          song_id: string
          user_id: string
        }
        Update: {
          listen_date?: string
          song_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "song_listens_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["song_id"]
          },
          {
            foreignKeyName: "song_listens_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "trending_songs"
            referencedColumns: ["song_id"]
          },
          {
            foreignKeyName: "song_listens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      song_rating: {
        Row: {
          rating: number | null
          rating_date: string | null
          song_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          rating?: number | null
          rating_date?: string | null
          song_id: string
          user_id: string
        }
        Update: {
          rating?: number | null
          rating_date?: string | null
          song_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "song_raiting_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["song_id"]
          },
          {
            foreignKeyName: "song_raiting_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "trending_songs"
            referencedColumns: ["song_id"]
          },
          {
            foreignKeyName: "song_raiting_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      songs: {
        Row: {
          album_id: string
          isrc: string | null
          pop: number | null
          preview_url: string | null
          song_id: string
          spotify_url: string | null
          title: string
          track_number: number | null
        }
        ComputedFields: never
        Insert: {
          album_id: string
          isrc?: string | null
          pop?: number | null
          preview_url?: string | null
          song_id: string
          spotify_url?: string | null
          title: string
          track_number?: number | null
        }
        Update: {
          album_id?: string
          isrc?: string | null
          pop?: number | null
          preview_url?: string | null
          song_id?: string
          spotify_url?: string | null
          title?: string
          track_number?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "songs_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["album_id"]
          },
          {
            foreignKeyName: "songs_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "trending_albums"
            referencedColumns: ["album_id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          created_at: string
          id: string
          message: string | null
          page_url: string | null
          status: string | null
          type: string | null
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message?: string | null
          page_url?: string | null
          status?: string | null
          type?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          message?: string | null
          page_url?: string | null
          status?: string | null
          type?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      users: {
        Row: {
          avatar_url: string | null
          bio: string | null
          email: string | null
          lastfm_username: string | null
          name: string | null
          top_five: Json | null
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          email?: string | null
          lastfm_username?: string | null
          name?: string | null
          top_five?: Json | null
          user_id: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          email?: string | null
          lastfm_username?: string | null
          name?: string | null
          top_five?: Json | null
          user_id?: string
          username?: string
        }
        Relationships: []
      }
    }
    Views: {
      recent_activity: {
        Row: {
          action_type: string | null
          activity_id: string | null
          album_cover_url: string | null
          created_at: string | null
          rating: number | null
          target_id: string | null
          target_name: string | null
          target_type: string | null
          user_id: string | null
          username: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      searchable_reviews: {
        Row: {
          album_id: string | null
          album_title: string | null
          created_at: string | null
          effective_cover_url: string | null
          review_id: string | null
          review_text: string | null
          review_title: string | null
          review_type: string | null
          song_id: string | null
          song_title: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "reviews_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["album_id"]
          },
          {
            foreignKeyName: "reviews_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "trending_albums"
            referencedColumns: ["album_id"]
          },
          {
            foreignKeyName: "reviews_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["song_id"]
          },
          {
            foreignKeyName: "reviews_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "trending_songs"
            referencedColumns: ["song_id"]
          },
          {
            foreignKeyName: "reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      trending_albums: {
        Row: {
          album_cover_url: string | null
          album_id: string | null
          album_title: string | null
          avg_rating: number | null
          play_count: number | null
          rating_count: number | null
          recent_plays: number | null
          trending_score: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      trending_reviews: {
        Row: {
          album_cover_url: string | null
          album_id: string | null
          created_at: string | null
          hot_score: number | null
          like_count: number | null
          review_id: string | null
          review_text: string | null
          review_type: string | null
          song_id: string | null
          target_name: string | null
          user_id: string | null
          username: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "reviews_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["album_id"]
          },
          {
            foreignKeyName: "reviews_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "trending_albums"
            referencedColumns: ["album_id"]
          },
          {
            foreignKeyName: "reviews_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["song_id"]
          },
          {
            foreignKeyName: "reviews_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "trending_songs"
            referencedColumns: ["song_id"]
          },
          {
            foreignKeyName: "reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      trending_songs: {
        Row: {
          album_cover_url: string | null
          album_id: string | null
          album_title: string | null
          avg_rating: number | null
          play_count: number | null
          rating_count: number | null
          recent_plays: number | null
          song_id: string | null
          song_title: string | null
          trending_score: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "songs_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["album_id"]
          },
          {
            foreignKeyName: "songs_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "trending_albums"
            referencedColumns: ["album_id"]
          },
        ]
      }
      user_history_view: {
        Row: {
          album_cover_url: string | null
          item_id: string | null
          listen_date: string | null
          name: string | null
          type: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      user_ratings_view: {
        Row: {
          album_cover_url: string | null
          item_id: string | null
          rating: number | null
          rating_date: string | null
          title: string | null
          type: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      delete_comment: {
        Args: { p_comment_id: string }
        Returns: boolean
      }
      admin_stats: {
        Args: { p_days?: number }
        Returns: Json
      }
      admin_taste_stats: {
        Args: { p_days?: number }
        Returns: Json
      }
      get_artist_overview: {
        Args: { p_artist_id: string }
        Returns: Json
      }
      get_genres_for_artists: {
        Args: { p_artist_ids: string[]; p_limit?: number }
        Returns: string[]
      }
      get_user_taste: {
        Args: { p_user_id: string }
        Returns: Json
      }
      get_genre_overview: {
        Args: { p_genre: string }
        Returns: Json
      }
      get_album_recommendations: {
        Args: { p_user_id: string; p_per_seed?: number }
        Returns: Json
      }
      set_artist_genres: {
        Args: { p_artist_id: string; p_genres: string[] }
        Returns: number
      }
      delete_review: {
        Args: { p_review_id: string }
        Returns: boolean
      }
      get_active_user_stats: {
        Args: { batch_limit: number }
        Returns: {
          album_listen_count: number
          album_rating_count: number
          email: string
          listen_count: number
          name: string
          rating_count: number
          review_count: number
          user_id: string
        }[]
      }
      get_followed_activity_feed: {
        Args: {
          p_cursor_key?: string
          p_cursor_ts?: string
          p_limit?: number
          p_viewer: string
        }
        Returns: {
          album_cover_url: string
          album_id: string
          album_title: string
          cursor_key: string
          event_kind: string
          event_ts: string
          rating: number
          review_id: string
          review_text: string
          review_type: string
          song_album_id: string
          song_album_title: string
          song_id: string
          song_title: string
          user_id: string
          username: string
        }[]
      }
      get_top_mutual_suggestions: {
        Args: { target_user_id: string }
        Returns: {
          mutual_count: number
          suggested_user: string
        }[]
      }
      reorder_items_on_delete: {
        Args: { p_deleted_order: number; p_playlist_id: string }
        Returns: undefined
      }
      reorder_songs_on_delete: {
        Args: { p_deleted_order: number; p_playlist_id: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
