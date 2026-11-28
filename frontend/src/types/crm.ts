export type UserRole = "admin" | "manager" | "sales_manager" | "sales_rep";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export type SourceType = "rule_based" | "statistical" | "ml_model" | "llm";

export type LeadStatus = "new" | "contacted" | "qualified" | "unqualified" | "converted";

export interface Lead {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  job_title?: string | null;
  industry?: string | null;
  status: LeadStatus;
  lead_score?: number | null;
  score_reasons?: Record<string, any> | null;
  score_source?: SourceType | null;
  owner_id?: string | null;
  converted_customer_id?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export type CustomerTier = "standard" | "premium" | "enterprise";

export interface Customer {
  id: string;
  name: string;
  company_name: string;
  domain?: string | null;
  industry?: string | null;
  tier: CustomerTier;
  mrr: number;
  churn_risk?: number | null;
  churn_reasons?: Record<string, any> | null;
  churn_source?: SourceType | null;
  account_owner_id?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export type OpportunityStage = "discovery" | "new" | "qualified" | "proposal" | "negotiation" | "closed_won" | "closed_lost";

export interface Opportunity {
  id: string;
  title: string;
  value: number;
  stage: OpportunityStage;
  probability: number;
  expected_close_date?: string | null;
  lead_id?: string | null;
  customer_id?: string | null;
  owner_id?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export type InteractionChannel = "email" | "call" | "meeting" | "note";

export interface Interaction {
  id: string;
  lead_id?: string | null;
  customer_id?: string | null;
  type: InteractionChannel;
  raw_notes: string;
  occurred_at?: string | null;
  ai_summary?: string | null;
  action_items?: string[] | null;
  summary_source: SourceType;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export type FollowupStatus = "pending" | "completed" | "cancelled";

export interface Followup {
  id: string;
  title: string;
  description?: string | null;
  lead_id?: string | null;
  customer_id?: string | null;
  assigned_to_id?: string | null;
  due_date: string;
  status: FollowupStatus;
  completed_at?: string | null;
  created_at: string;
}

export type ApprovalStatus = "pending" | "approved" | "rejected" | "executed" | "failed";

export interface Approval {
  id: string;
  action_type: string;
  payload: Record<string, any>;
  status: ApprovalStatus;
  requested_by_user_id?: string | null;
  requested_by_agent?: string | null;
  requested_via?: string | null;
  requested_by_name?: string | null;
  requested_by_role?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  review_notes?: string | null;
  decided_by_user_id?: string | null;
  decided_by_name?: string | null;
  decided_by_role?: string | null;
  decided_at?: string | null;
  decision?: string | null;
  decision_note?: string | null;
  summary?: string | null;
  reviewed_by_user_id?: string | null;
  rejection_reason?: string | null;
  error_message?: string | null;
  executed_at?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface DocumentItem {
  id: string;
  customer_id?: string | null;
  filename: string;
  content_type: string;
  file_size_bytes: number;
  status: "processing" | "indexed" | "failed";
  created_at: string;
}

export interface CitationSource {
  document_id: string;
  filename: string;
  chunk_index: number;
  similarity_score: number;
  snippet: string;
}

export interface KnowledgeQueryResponse {
  query: string;
  answer: string;
  sources: CitationSource[];
  grounded: boolean;
  source_type: SourceType;
}
