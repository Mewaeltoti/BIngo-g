export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      games: {
        Row: {
          id: string
          created_at: string
          status: string
          prize_pool: number
          winner_id: string | null
          drawn_numbers: number[]
          pattern: string
        }
        Insert: {
          id?: string
          created_at?: string
          status?: string
          prize_pool?: number
          winner_id?: string | null
          drawn_numbers?: number[]
          pattern?: string
        }
        Update: {
          id?: string
          created_at?: string
          status?: string
          prize_pool?: number
          winner_id?: string | null
          drawn_numbers?: number[]
          pattern?: string
        }
      }
      profiles: {
        Row: {
          id: string
          phone_number: string
          balance: number
          role: string
          created_at: string
        }
        Insert: {
          id: string
          phone_number: string
          balance?: number
          role?: string
          created_at?: string
        }
        Update: {
          id?: string
          phone_number?: string
          balance?: number
          role?: string
          created_at?: string
        }
      }
      user_roles: {
        Row: {
          id: string
          user_id: string
          role: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          role: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          role?: string
          created_at?: string
        }
      }
      tickets: {
        Row: {
          id: string
          game_id: string
          user_id: string
          cartela_id: number
          created_at: string
        }
        Insert: {
          id?: string
          game_id: string
          user_id: string
          cartela_id: number
          created_at?: string
        }
        Update: {
          id?: string
          game_id?: string
          user_id?: string
          cartela_id?: number
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}
