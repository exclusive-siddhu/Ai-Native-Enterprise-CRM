export interface ToolCall {
  id: string;
  tool_name: string;
  arguments: Record<string, any>;
  result?: any;
  result_summary?: string;
  status: "success" | "error" | "pending";
  latency_ms?: number;
  duration_ms?: number;
  created_at: string;
}

export interface AgentRun {
  id: string;
  agent_name: string;
  user_id?: string;
  session_id?: string;
  status: "running" | "completed" | "failed" | "awaiting_approval";
  prompt?: string;
  input_prompt?: string;
  response?: string | null;
  output_result?: string | null;
  tool_calls: ToolCall[];
  proposed_approval_id?: string | null;
  error?: string | null;
  duration_ms?: number;
  created_at: string;
  completed_at?: string | null;
}

export interface AgentUsedItem {
  id: string;
  label: string;
}

export interface ActionDraft {
  id: string;
  action: string;
  tier: "tier1" | "tier2" | string;
  status: "DRAFT" | "CONFIRMED" | "CANCELLED" | "EXPIRED" | string;
  summary: string;
  payload: Record<string, any>;
  defaults_applied?: string[];
  duplicate_warning?: string | null;
  missing_fields?: string[];
  expires_at?: string | null;
  result?: {
    id?: string;
    label?: string;
    link?: string;
    approval_id?: string;
    status?: string;
    [key: string]: any;
  } | null;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "assistant" | "system";
  content: string;
  agents_used?: AgentUsedItem[];
  action_drafts?: ActionDraft[];
  tool_calls?: ToolCall[];
  proposed_approval_id?: string | null;
  retryPrompt?: string;
  created_at: string;
}
