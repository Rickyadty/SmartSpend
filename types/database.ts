export type TransactionType = "income" | "expense";

export type ActionStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "cancelled"
  | "executed"
  | "failed";

export type AgentSessionStatus = "running" | "completed" | "failed";

export interface BudgetProposalItem {
  category_id: string;
  category_name: string;
  current_limit: number;
  proposed_limit: number;
  difference: number;
  reason?: string;
}

export interface BudgetProposalPayload {
  period_start: string;
  period_end: string;
  summary: string;
  assumptions?: string[];
  items: BudgetProposalItem[];
}

export interface AgentActionExecutionResult {
  applied_count: number;
  period_start: string;
  period_end: string;
}

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserProfile = {
  id: string;
  full_name: string;
  monthly_allowance: number;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
};

export type Category = {
  id: string;
  user_id: string;
  name: string;
  type: TransactionType;
  is_default: boolean;
  created_at: string;
};

export type Transaction = {
  id: string;
  user_id: string;
  category_id: string;
  amount: number;
  type: TransactionType;
  description: string;
  transaction_date: string;
  created_at: string;
  updated_at: string;
};

export type Budget = {
  id: string;
  user_id: string;
  category_id: string;
  limit_amount: number;
  period_start: string;
  period_end: string;
  created_at: string;
  updated_at: string;
};

export type AgentSession = {
  id: string;
  user_id: string;
  user_instruction: string;
  assistant_response: string | null;
  status: AgentSessionStatus;
  created_at: string;
  updated_at: string;
};

export type AgentAction = {
  id: string;
  session_id: string;
  user_id: string;
  action_type: "propose_budget";
  payload: BudgetProposalPayload;
  status: ActionStatus;
  execution_result: AgentActionExecutionResult | null;
  error_message: string | null;
  approved_at: string | null;
  executed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      users: {
        Row: UserProfile;
        Insert: {
          id: string;
          full_name?: string;
          monthly_allowance?: number;
          onboarding_completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string;
          monthly_allowance?: number;
          onboarding_completed?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: Category;
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          type: TransactionType;
          is_default?: boolean;
          created_at?: string;
        };
        Update: {
          name?: string;
          type?: TransactionType;
          is_default?: boolean;
        };
        Relationships: [];
      };
      transactions: {
        Row: Transaction;
        Insert: {
          id?: string;
          user_id: string;
          category_id: string;
          amount: number;
          type: TransactionType;
          description?: string;
          transaction_date: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          amount?: number;
          type?: TransactionType;
          description?: string;
          transaction_date?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      budgets: {
        Row: Budget;
        Insert: {
          id?: string;
          user_id: string;
          category_id: string;
          limit_amount: number;
          period_start: string;
          period_end: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          limit_amount?: number;
          period_start?: string;
          period_end?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      agent_sessions: {
        Row: AgentSession;
        Insert: {
          id?: string;
          user_id: string;
          user_instruction: string;
          assistant_response?: string | null;
          status?: AgentSessionStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          assistant_response?: string | null;
          status?: AgentSessionStatus;
          updated_at?: string;
        };
        Relationships: [];
      };
      agent_actions: {
        Row: {
          id: string;
          session_id: string;
          user_id: string;
          action_type: "propose_budget";
          payload: Json;
          status: ActionStatus;
          execution_result: Json | null;
          error_message: string | null;
          approved_at: string | null;
          executed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          user_id: string;
          action_type: "propose_budget";
          payload: Json;
          status?: ActionStatus;
          execution_result?: Json | null;
          error_message?: string | null;
          approved_at?: string | null;
          executed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          payload?: Json;
          status?: ActionStatus;
          execution_result?: Json | null;
          error_message?: string | null;
          approved_at?: string | null;
          executed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      approve_and_apply_budget_action: {
        Args: { p_action_id: string };
        Returns: Json;
      };
      seed_default_categories_for_user: {
        Args: { p_user_id: string };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
