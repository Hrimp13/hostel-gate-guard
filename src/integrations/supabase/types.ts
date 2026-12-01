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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata?: NonNullable<Json>
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata?: NonNullable<Json>
        }
        Relationships: []
      }
      chief_warden: {
        Row: {
          created_at: string
          id: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          title?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      hostel_blocks: {
        Row: {
          code: string
          created_at: string
          floors: number
          gender: string
          id: string
          name: string
          rooms_per_floor: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          floors?: number
          gender?: string
          id?: string
          name: string
          rooms_per_floor?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          floors?: number
          gender?: string
          id?: string
          name?: string
          rooms_per_floor?: number
          updated_at?: string
        }
        Relationships: []
      }
      misconduct_history: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          description: string
          id: string
          occurred_at: string
          permission_request_id: string | null
          severity: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          created_by?: string | null
          description: string
          id?: string
          occurred_at?: string
          permission_request_id?: string | null
          severity?: string
          student_id: string
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          occurred_at?: string
          permission_request_id?: string | null
          severity?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "misconduct_history_permission_request_id_fkey"
            columns: ["permission_request_id"]
            isOneToOne: false
            referencedRelation: "permission_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "misconduct_history_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          message: string
          notification_type: string
          read_at: string | null
          title: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          notification_type: string
          read_at?: string | null
          title: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          notification_type?: string
          read_at?: string | null
          title?: string
          user_id?: string | null
        }
        Relationships: []
      }
      permission_requests: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          cancelled_by_parent_at: string | null
          completed_at: string | null
          created_at: string
          destination: string
          emergency_contact: string
          expected_return_at: string
          id: string
          out_at: string
          permission_type: Database["public"]["Enums"]["permission_type"]
          preferred_warden_id: string | null
          reason: string
          rejection_reason: string | null
          risk_flag: boolean
          status: Database["public"]["Enums"]["permission_status"]
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          cancelled_by_parent_at?: string | null
          completed_at?: string | null
          created_at?: string
          destination: string
          emergency_contact: string
          expected_return_at: string
          id?: string
          out_at: string
          permission_type: Database["public"]["Enums"]["permission_type"]
          preferred_warden_id?: string | null
          reason: string
          rejection_reason?: string | null
          risk_flag?: boolean
          status?: Database["public"]["Enums"]["permission_status"]
          student_id: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          cancelled_by_parent_at?: string | null
          completed_at?: string | null
          created_at?: string
          destination?: string
          emergency_contact?: string
          expected_return_at?: string
          id?: string
          out_at?: string
          permission_type?: Database["public"]["Enums"]["permission_type"]
          preferred_warden_id?: string | null
          reason?: string
          rejection_reason?: string | null
          risk_flag?: boolean
          status?: Database["public"]["Enums"]["permission_status"]
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "permission_requests_preferred_warden_id_fkey"
            columns: ["preferred_warden_id"]
            isOneToOne: false
            referencedRelation: "wardens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permission_requests_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          must_change_password: boolean
          onboarding_complete: boolean
          phone: string | null
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id: string
          must_change_password?: boolean
          onboarding_complete?: boolean
          phone?: string | null
          updated_at?: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          must_change_password?: boolean
          onboarding_complete?: boolean
          phone?: string | null
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      qr_permissions: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          in_scanned_at: string | null
          out_scanned_at: string | null
          permission_code: string
          qr_payload: string
          request_id: string
          revoked_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          in_scanned_at?: string | null
          out_scanned_at?: string | null
          permission_code: string
          qr_payload: string
          request_id: string
          revoked_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          in_scanned_at?: string | null
          out_scanned_at?: string | null
          permission_code?: string
          qr_payload?: string
          request_id?: string
          revoked_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "qr_permissions_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "permission_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      rooms: {
        Row: {
          block_id: string
          capacity: number
          created_at: string
          floor: number
          id: string
          occupied: number
          room_number: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          block_id: string
          capacity?: number
          created_at?: string
          floor?: number
          id?: string
          occupied?: number
          room_number: string
          updated_at?: string
        }
        Update: {
          block_id?: string
          capacity?: number
          created_at?: string
          floor?: number
          id?: string
          occupied?: number
          room_number?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rooms_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "hostel_blocks"
            referencedColumns: ["id"]
          },
        ]
      }
      scan_logs: {
        Row: {
          created_at: string
          device_label: string | null
          gps_lat: number | null
          gps_lng: number | null
          id: string
          qr_permission_id: string
          scan_type: Database["public"]["Enums"]["scan_type"]
          scanned_at: string
          watchman_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_label?: string | null
          gps_lat?: number | null
          gps_lng?: number | null
          id?: string
          qr_permission_id: string
          scan_type: Database["public"]["Enums"]["scan_type"]
          scanned_at?: string
          watchman_id?: string | null
        }
        Update: {
          created_at?: string
          device_label?: string | null
          gps_lat?: number | null
          gps_lng?: number | null
          id?: string
          qr_permission_id?: string
          scan_type?: Database["public"]["Enums"]["scan_type"]
          scanned_at?: string
          watchman_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "scan_logs_qr_permission_id_fkey"
            columns: ["qr_permission_id"]
            isOneToOne: false
            referencedRelation: "qr_permissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scan_logs_watchman_id_fkey"
            columns: ["watchman_id"]
            isOneToOne: false
            referencedRelation: "watchmen"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          assigned_warden_id: string | null
          block_id: string | null
          branch: string
          created_at: string
          email: string
          floor: number
          full_name: string
          id: string
          late_count: number
          mobile: string
          parent_mobile: string
          photo_url: string | null
          room_id: string | null
          status: string
          updated_at: string
          user_id: string | null
          usn: string
          year: number
        }
        ComputedFields: never
        Insert: {
          assigned_warden_id?: string | null
          block_id?: string | null
          branch: string
          created_at?: string
          email: string
          floor?: number
          full_name: string
          id?: string
          late_count?: number
          mobile: string
          parent_mobile: string
          photo_url?: string | null
          room_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
          usn: string
          year: number
        }
        Update: {
          assigned_warden_id?: string | null
          block_id?: string | null
          branch?: string
          created_at?: string
          email?: string
          floor?: number
          full_name?: string
          id?: string
          late_count?: number
          mobile?: string
          parent_mobile?: string
          photo_url?: string | null
          room_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
          usn?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "students_assigned_warden_id_fkey"
            columns: ["assigned_warden_id"]
            isOneToOne: false
            referencedRelation: "wardens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "hostel_blocks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      warden_blocks: {
        Row: {
          block_id: string
          created_at: string
          warden_id: string
        }
        ComputedFields: never
        Insert: {
          block_id: string
          created_at?: string
          warden_id: string
        }
        Update: {
          block_id?: string
          created_at?: string
          warden_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "warden_blocks_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "hostel_blocks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warden_blocks_warden_id_fkey"
            columns: ["warden_id"]
            isOneToOne: false
            referencedRelation: "wardens"
            referencedColumns: ["id"]
          },
        ]
      }
      wardens: {
        Row: {
          created_at: string
          email: string
          employee_id: string
          full_name: string
          id: string
          phone: string
          status: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          employee_id: string
          full_name: string
          id?: string
          phone: string
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          employee_id?: string
          full_name?: string
          id?: string
          phone?: string
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      watchmen: {
        Row: {
          created_at: string
          email: string
          employee_id: string
          full_name: string
          id: string
          phone: string
          status: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          employee_id: string
          full_name: string
          id?: string
          phone: string
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          employee_id?: string
          full_name?: string
          id?: string
          phone?: string
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hpms_can_manage_request: { Args: { _req: string }; Returns: boolean }
      hpms_can_manage_student: { Args: { _student: string }; Returns: boolean }
      hpms_cw_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      hpms_decide: {
        Args: { _action: string; _reason?: string; _req: string }
        Returns: Json
      }
      hpms_delete_block: { Args: { _id: string }; Returns: undefined }
      hpms_my_notifications: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          id: string
          message: string
          notification_type: string
          read_at: string | null
          title: string
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "notifications"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      hpms_my_requests: { Args: Record<PropertyKey, never>; Returns: Json }
      hpms_old_records: { Args: { _months?: number }; Returns: Json }
      hpms_purge_old: { Args: { _months?: number }; Returns: number }
      hpms_recent_scans: { Args: Record<PropertyKey, never>; Returns: Json }
      hpms_request_json: { Args: { _req: string }; Returns: Json }
      hpms_save_block:
        | {
            Args: { _code: string; _floors: number; _id: string; _name: string }
            Returns: string
          }
        | {
            Args: {
              _code: string
              _floors: number
              _id: string
              _name: string
              _rooms_per_floor: number
            }
            Returns: string
          }
      hpms_scan: { Args: { _code: string; _commit: boolean }; Returns: Json }
      hpms_submit_permission:
        | {
            Args: {
              _contact: string
              _destination: string
              _out_at: string
              _reason: string
              _return_at: string
              _type: Database["public"]["Enums"]["permission_type"]
            }
            Returns: string
          }
        | {
            Args: {
              _contact: string
              _destination: string
              _out_at: string
              _reason: string
              _return_at: string
              _type: Database["public"]["Enums"]["permission_type"]
              _warden: string
            }
            Returns: string
          }
      hpms_update_my_photo: { Args: { _photo_url: string }; Returns: undefined }
      hpms_update_my_placement: {
        Args: {
          _block: string
          _floor: number
          _room_number: string
          _year: number
        }
        Returns: undefined
      }
      hpms_update_student_placement: {
        Args: {
          _block: string
          _photo_url?: string
          _room: string
          _student: string
          _year: number
        }
        Returns: undefined
      }
      hpms_warden_requests: { Args: Record<PropertyKey, never>; Returns: Json }
      resolve_login_identifier: {
        Args: { _identifier: string }
        Returns: {
          email: string
        }[]
      }
    }
    Enums: {
      app_role: "chief_warden" | "warden" | "student" | "watchman"
      permission_status:
        | "pending"
        | "approved"
        | "rejected"
        | "cancelled"
        | "outside"
        | "completed"
        | "late_return"
      permission_type: "outing" | "home_going" | "others"
      scan_type: "exit" | "return"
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
      app_role: ["chief_warden", "warden", "student", "watchman"],
      permission_status: [
        "pending",
        "approved",
        "rejected",
        "cancelled",
        "outside",
        "completed",
        "late_return",
      ],
      permission_type: ["outing", "home_going", "others"],
      scan_type: ["exit", "return"],
    },
  },
} as const
