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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      bookmarks: {
        Row: {
          created_at: string
          id: string
          item_id: string
          item_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          item_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          item_type?: string
          user_id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          description: string
          id: string
          module_id: string
          slug: string
          sort_order: number
          title: string
        }
        ComputedFields: never
        Insert: {
          description?: string
          id?: string
          module_id: string
          slug: string
          sort_order?: number
          title: string
        }
        Update: {
          description?: string
          id?: string
          module_id?: string
          slug?: string
          sort_order?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "categories_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "topic_overview"
            referencedColumns: ["module_id"]
          },
        ]
      }
      checklist_items: {
        Row: {
          done_at: string
          item_key: string
          list_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          done_at?: string
          item_key: string
          list_key: string
          user_id: string
        }
        Update: {
          done_at?: string
          item_key?: string
          list_key?: string
          user_id?: string
        }
        Relationships: []
      }
      code_submissions: {
        Row: {
          code: string
          created_at: string
          id: string
          language: string
          passed: number
          problem_id: string
          status: string
          total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          language: string
          passed?: number
          problem_id: string
          status: string
          total?: number
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          language?: string
          passed?: number
          problem_id?: string
          status?: string
          total?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "code_submissions_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "coding_problems"
            referencedColumns: ["id"]
          },
        ]
      }
      coding_problems: {
        Row: {
          category: string
          constraints: string
          created_at: string
          description: string
          difficulty: string
          explanation: string
          id: string
          input_format: string
          output_format: string
          slug: string
          sort_order: number
          space_complexity: string
          starter_code: NonNullable<Json>
          time_complexity: string
          title: string
        }
        ComputedFields: never
        Insert: {
          category: string
          constraints?: string
          created_at?: string
          description: string
          difficulty?: string
          explanation?: string
          id?: string
          input_format?: string
          output_format?: string
          slug: string
          sort_order?: number
          space_complexity?: string
          starter_code?: NonNullable<Json>
          time_complexity?: string
          title: string
        }
        Update: {
          category?: string
          constraints?: string
          created_at?: string
          description?: string
          difficulty?: string
          explanation?: string
          id?: string
          input_format?: string
          output_format?: string
          slug?: string
          sort_order?: number
          space_complexity?: string
          starter_code?: NonNullable<Json>
          time_complexity?: string
          title?: string
        }
        Relationships: []
      }
      coding_tests: {
        Row: {
          expected_output: string
          id: string
          input: string
          is_sample: boolean
          problem_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          expected_output: string
          id?: string
          input?: string
          is_sample?: boolean
          problem_id: string
          sort_order?: number
        }
        Update: {
          expected_output?: string
          id?: string
          input?: string
          is_sample?: boolean
          problem_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "coding_tests_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "coding_problems"
            referencedColumns: ["id"]
          },
        ]
      }
      concepts: {
        Row: {
          body: string
          id: string
          kind: string
          sort_order: number
          title: string
          topic_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          id?: string
          kind?: string
          sort_order?: number
          title?: string
          topic_id: string
        }
        Update: {
          body?: string
          id?: string
          kind?: string
          sort_order?: number
          title?: string
          topic_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "concepts_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topic_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "concepts_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      goals: {
        Row: {
          created_at: string
          done: boolean
          due_date: string | null
          id: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          done?: boolean
          due_date?: string | null
          id?: string
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          done?: boolean
          due_date?: string | null
          id?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      hr_answers: {
        Row: {
          answer: string
          created_at: string
          id: string
          seconds: number
          topic_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          created_at?: string
          id?: string
          seconds?: number
          topic_id: string
          user_id: string
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          seconds?: number
          topic_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hr_answers_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topic_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_answers_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_questions: {
        Row: {
          answer: string
          difficulty: string
          id: string
          kind: string
          question: string
          sort_order: number
          topic_id: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          difficulty?: string
          id?: string
          kind?: string
          question: string
          sort_order?: number
          topic_id: string
        }
        Update: {
          answer?: string
          difficulty?: string
          id?: string
          kind?: string
          question?: string
          sort_order?: number
          topic_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "interview_questions_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topic_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interview_questions_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      modules: {
        Row: {
          description: string
          icon: string
          id: string
          slug: string
          sort_order: number
          title: string
        }
        ComputedFields: never
        Insert: {
          description?: string
          icon?: string
          id?: string
          slug: string
          sort_order?: number
          title: string
        }
        Update: {
          description?: string
          icon?: string
          id?: string
          slug?: string
          sort_order?: number
          title?: string
        }
        Relationships: []
      }
      notes: {
        Row: {
          body: string
          created_at: string
          id: string
          title: string
          topic_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          title?: string
          topic_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          title?: string
          topic_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topic_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      practice_questions: {
        Row: {
          correct_index: number
          created_at: string
          difficulty: string
          explanation: string
          id: string
          options: NonNullable<Json>
          origin: string
          question: string
          quiz_eligible: boolean
          sort_order: number
          source: string
          topic_id: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          correct_index: number
          created_at?: string
          difficulty?: string
          explanation?: string
          id?: string
          options: NonNullable<Json>
          origin?: string
          question: string
          quiz_eligible?: boolean
          sort_order?: number
          source?: string
          topic_id: string
          verified?: boolean
        }
        Update: {
          correct_index?: number
          created_at?: string
          difficulty?: string
          explanation?: string
          id?: string
          options?: NonNullable<Json>
          origin?: string
          question?: string
          quiz_eligible?: boolean
          sort_order?: number
          source?: string
          topic_id?: string
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "practice_questions_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topic_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "practice_questions_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      project_tasks: {
        Row: {
          created_at: string
          done: boolean
          due_date: string | null
          id: string
          is_milestone: boolean
          project_id: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          done?: boolean
          due_date?: string | null
          id?: string
          is_milestone?: boolean
          project_id: string
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          done?: boolean
          due_date?: string | null
          id?: string
          is_milestone?: boolean
          project_id?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "user_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      question_attempts: {
        Row: {
          context: string
          created_at: string
          id: string
          is_correct: boolean
          question_id: string
          quiz_attempt_id: string | null
          seconds: number
          selected_index: number | null
          topic_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          context?: string
          created_at?: string
          id?: string
          is_correct: boolean
          question_id: string
          quiz_attempt_id?: string | null
          seconds?: number
          selected_index?: number | null
          topic_id: string
          user_id: string
        }
        Update: {
          context?: string
          created_at?: string
          id?: string
          is_correct?: boolean
          question_id?: string
          quiz_attempt_id?: string | null
          seconds?: number
          selected_index?: number | null
          topic_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "question_attempts_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "practice_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_attempts_quiz_attempt_id_fkey"
            columns: ["quiz_attempt_id"]
            isOneToOne: false
            referencedRelation: "quiz_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_attempts_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topic_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_attempts_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_attempts: {
        Row: {
          answers: NonNullable<Json>
          auto_submitted: boolean
          correct: number
          duration_seconds: number
          id: string
          incorrect: number
          mode: string
          question_ids: string[]
          quiz_date: string
          started_at: string
          status: string
          submitted_at: string | null
          time_spent: NonNullable<Json>
          time_taken_seconds: number
          total: number
          track: string
          unanswered: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          auto_submitted?: boolean
          correct?: number
          duration_seconds: number
          id?: string
          incorrect?: number
          mode?: string
          question_ids: string[]
          quiz_date: string
          started_at?: string
          status?: string
          submitted_at?: string | null
          time_spent?: NonNullable<Json>
          time_taken_seconds?: number
          total?: number
          track: string
          unanswered?: number
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          auto_submitted?: boolean
          correct?: number
          duration_seconds?: number
          id?: string
          incorrect?: number
          mode?: string
          question_ids?: string[]
          quiz_date?: string
          started_at?: string
          status?: string
          submitted_at?: string | null
          time_spent?: NonNullable<Json>
          time_taken_seconds?: number
          total?: number
          track?: string
          unanswered?: number
          user_id?: string
        }
        Relationships: []
      }
      solved_examples: {
        Row: {
          difficulty: string
          id: string
          origin: string
          question: string
          solution: string
          sort_order: number
          topic_id: string
        }
        ComputedFields: never
        Insert: {
          difficulty?: string
          id?: string
          origin?: string
          question: string
          solution: string
          sort_order?: number
          topic_id: string
        }
        Update: {
          difficulty?: string
          id?: string
          origin?: string
          question?: string
          solution?: string
          sort_order?: number
          topic_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "solved_examples_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topic_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solved_examples_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      study_sessions: {
        Row: {
          activity: string
          day: string
          id: string
          seconds: number
          topic_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity?: string
          day: string
          id?: string
          seconds?: number
          topic_id?: string | null
          user_id: string
        }
        Update: {
          activity?: string
          day?: string
          id?: string
          seconds?: number
          topic_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_sessions_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topic_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "study_sessions_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      topic_progress: {
        Row: {
          completed: boolean
          completed_at: string | null
          last_studied_at: string
          topic_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed?: boolean
          completed_at?: string | null
          last_studied_at?: string
          topic_id: string
          user_id: string
        }
        Update: {
          completed?: boolean
          completed_at?: string | null
          last_studied_at?: string
          topic_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "topic_progress_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topic_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "topic_progress_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      topics: {
        Row: {
          category_id: string
          created_at: string
          id: string
          slug: string
          sort_order: number
          sources: NonNullable<Json>
          summary: string
          title: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          slug: string
          sort_order?: number
          sources?: NonNullable<Json>
          summary?: string
          title: string
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          slug?: string
          sort_order?: number
          sources?: NonNullable<Json>
          summary?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "topics_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "topics_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "topic_overview"
            referencedColumns: ["category_id"]
          },
        ]
      }
      user_projects: {
        Row: {
          created_at: string
          dataset_links: string
          description: string
          id: string
          implementation_notes: string
          objectives: string
          paper_references: string
          tech_stack: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dataset_links?: string
          description?: string
          id?: string
          implementation_notes?: string
          objectives?: string
          paper_references?: string
          tech_stack?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          dataset_links?: string
          description?: string
          id?: string
          implementation_notes?: string
          objectives?: string
          paper_references?: string
          tech_stack?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          daily_goal_minutes: number
          display_name: string | null
          quiz_minutes: number
          quiz_question_count: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          daily_goal_minutes?: number
          display_name?: string | null
          quiz_minutes?: number
          quiz_question_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          daily_goal_minutes?: number
          display_name?: string | null
          quiz_minutes?: number
          quiz_question_count?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      topic_overview: {
        Row: {
          category_id: string | null
          category_slug: string | null
          category_sort: number | null
          category_title: string | null
          concept_count: number | null
          example_count: number | null
          id: string | null
          interview_count: number | null
          module_id: string | null
          module_slug: string | null
          module_sort: number | null
          module_title: string | null
          question_count: number | null
          slug: string | null
          sort_order: number | null
          sources: Json | null
          summary: string | null
          title: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      add_study_time: {
        Args: {
          _activity: string
          _day: string
          _seconds: number
          _topic: string
        }
        Returns: undefined
      }
      get_daily_activity: {
        Args: { _days: number; _tz: string }
        Returns: {
          attempted: number
          coding_solved: number
          correct: number
          day: string
          study_seconds: number
        }[]
      }
      get_topic_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          attempted: number
          correct: number
          last_attempt_at: string
          last7_attempted: number
          last7_correct: number
          prev7_attempted: number
          prev7_correct: number
          topic_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      search_content: {
        Args: { _q: string }
        Returns: {
          id: string
          kind: string
          slug: string
          subtitle: string
          title: string
        }[]
      }
      start_quiz: {
        Args: {
          _count: number
          _day: string
          _minutes: number
          _mode: string
          _track: string
        }
        Returns: string
      }
      submit_quiz: {
        Args: {
          _answers: Json
          _attempt: string
          _auto: boolean
          _time_taken: number
          _times: Json
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
