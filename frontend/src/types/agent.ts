export interface ToolCall {
  id: string;
  tool_name: string;
  arguments: Record<string, any>;
  result?: any;
  status: "success" | "error" | "pending";
  latency_ms?: number;
  created_at: string;
}

export interface AgentRun {
  id: string;
  agent_name: string;
  user_id: string;
  session_id: string;
  status: "running" | "completed" | "failed" | "awaiting_approval";
  prompt: string;
  response?: string | null;
  tool_calls: ToolCall[];
  proposed_approval_id?: string | null;
  error?: string | null;
  created_at: string;
  completed_at?: string | null;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "assistant" | "system";
  content: string;
  tool_calls?: ToolCall[];
  proposed_approval_id?: string | null;
  created_at: string;
}
