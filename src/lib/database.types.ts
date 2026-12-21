// Generated from the local PostgreSQL migrations. Public schema only.
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json | undefined };

export type Database = {
  public: {
    Tables: {
      final_flow_progress: {
        Row: { user_id: string; revision: number; snapshot: Json; updated_at: string };
        Insert: { user_id: string; revision: number; snapshot: Json; updated_at?: string };
        Update: Partial<Database["public"]["Tables"]["final_flow_progress"]["Insert"]>;
      };
      episode_progress: {
        Row: {
          session_id: string;
          episode_id: string;
          completed_at: string;
        };
        Insert: {
          session_id: string;
          episode_id: string;
          completed_at: string;
        };
        Update: Partial<Database["public"]["Tables"]["episode_progress"]["Insert"]>;
      };
      gameplay_resume: {
        Row: {
          user_id: string;
          phase: string;
          episode_id: string | null;
          scene_id: string | null;
          shot_id: string | null;
          interaction_id: string | null;
          playback_position_seconds: number | null;
          completed_activities: string[];
          badges: string[];
          snapshot: Json;
          updated_at: string;
        };
        Insert: {
          user_id?: string;
          phase?: string;
          episode_id?: string | null;
          scene_id?: string | null;
          shot_id?: string | null;
          interaction_id?: string | null;
          playback_position_seconds?: number | null;
          completed_activities?: string[];
          badges?: string[];
          snapshot: Json;
          updated_at: string;
        };
        Update: Partial<Database["public"]["Tables"]["gameplay_resume"]["Insert"]>;
      };
      play_sessions: {
        Row: {
          id: string;
          user_id: string;
          content_version: string;
          mode: string;
          entry_id: string;
          status: string;
          started_at: string;
          completed_at: string | null;
          last_activity_at: string;
          created_at: string;
        };
        Insert: {
          id: string;
          user_id?: string;
          content_version: string;
          mode: string;
          entry_id: string;
          status?: string;
          started_at: string;
          completed_at?: string | null;
          last_activity_at?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["play_sessions"]["Insert"]>;
      };
      player_responses: {
        Row: {
          id: string;
          session_id: string | null;
          content_version: string;
          interaction_id: string;
          episode_id: string;
          scene_id: string | null;
          shot_id: string | null;
          interaction_type: string;
          response_schema_version: number;
          selected_option_id: string | null;
          response_data: Json;
          result_data: Json | null;
          is_correct: boolean | null;
          attempt_number: number;
          response_time_ms: number | null;
          playback_position_seconds: number | null;
          client_event_id: string;
          answered_at: string;
          created_at: string;
          research_participant_id: string | null;
          phase: string | null;
          assessment_id: string | null;
          assessment_item_id: string | null;
          assessment_form: string | null;
          answer_state: string | null;
          item_score: number | null;
        };
        Insert: {
          id?: string;
          session_id?: string | null;
          content_version: string;
          interaction_id: string;
          episode_id: string;
          scene_id?: string | null;
          shot_id?: string | null;
          interaction_type: string;
          response_schema_version: number;
          selected_option_id?: string | null;
          response_data: Json;
          result_data?: Json | null;
          is_correct?: boolean | null;
          attempt_number: number;
          response_time_ms?: number | null;
          playback_position_seconds?: number | null;
          client_event_id: string;
          answered_at: string;
          created_at?: string;
          research_participant_id?: string | null;
          phase?: string | null;
          assessment_id?: string | null;
          assessment_item_id?: string | null;
          assessment_form?: string | null;
          answer_state?: string | null;
          item_score?: number | null;
        };
        Update: Partial<Database["public"]["Tables"]["player_responses"]["Insert"]>;
      };
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          gender: string | null;
          age: number | null;
          china_experience: string | null;
          onboarding_completed: boolean;
          created_at: string;
          updated_at: string;
          avatar_id: string | null;
          profile_version: number;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          gender?: string | null;
          age?: number | null;
          china_experience?: string | null;
          onboarding_completed?: boolean;
          created_at?: string;
          updated_at?: string;
          avatar_id?: string | null;
          profile_version?: number;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
      };
    };
    Functions: {
      save_final_flow: { Args: { p_snapshot: Json }; Returns: boolean };
      research_state: { Args: Record<never, never>; Returns: Json };
      answer_research_assessment: { Args: { p_assessment: string; p_item: string; p_event: string; p_state: string; p_answer?: Json }; Returns: Json };
      begin_research_assessment: { Args: { p_kind: string; p_attempt: string }; Returns: Json };
      record_movie_event: { Args: { p_event: Json }; Returns: undefined };
      record_research_events: { Args: { p_session: string; p_events: Json }; Returns: undefined };
      record_research_journey_response: { Args: { p_owner: string; p_event: Json }; Returns: undefined };
      save_gameplay_resume: { Args: { p_snapshot: Json; p_updated_at: string }; Returns: undefined };
      set_research_consent: { Args: { p_decision: string; p_instrument: string; p_consent_version: string; p_demographics?: Json }; Returns: Json };
      submit_research_assessment: { Args: { p_assessment: string }; Returns: Json };
    };
  };
};
