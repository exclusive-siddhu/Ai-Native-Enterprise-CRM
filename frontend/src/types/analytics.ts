import { SourceType } from "./crm";

export interface DashboardMetrics {
  total_leads: number;
  qualified_leads: number;
  active_customers: number;
  total_mrr: number;
  total_pipeline_value: number;
  pending_approvals_count: number;
  churn_risk_count: number;
  source_type: SourceType;
}

export interface ActivityItem {
  id: string;
  action: string;
  details?: Record<string, any> | null;
  created_at: string;
  user_email?: string | null;
}

export interface ChurnSHAPExplanation {
  customer_id: string;
  customer_name: string;
  churn_probability: number;
  risk_category: "Low" | "Medium" | "High";
  top_features: {
    feature: string;
    value: number;
    impact: number;
    direction: "increases_risk" | "decreases_risk";
  }[];
  baseline_risk: number;
  source_type: SourceType;
}

export interface PipelineStageSummary {
  stage: string;
  count: number;
  value: number;
}

export type PipelineStageMetric = PipelineStageSummary;
