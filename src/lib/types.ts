export type AiInsight = {
  id: number;
  related_table: string;
  related_id: string;
  insight_type: string;
  content: string;
  created_at: string;
};

export type Account = {
  account_id: string;
  company_name: string;
  industry: string | null;
  account_owner: string | null;
  region: string | null;
  last_contact_date: string | null;
  account_status: string | null;
};

export type Contact = {
  contact_id: string;
  account_id: string;
  full_name: string;
  job_title: string | null;
  email: string | null;
  phone: string | null;
};

export type Deal = {
  deal_id: string;
  account_id: string;
  deal_name: string;
  stage: string;
  value_eur: number;
  expected_close_date: string | null;
  probability_pct: number | null;
};

export type Note = {
  note_id: string;
  account_id: string;
  note_date: string | null;
  author: string | null;
  note_text: string;
  sentiment: string | null;
};

export type ActivityStep = {
  type: "thinking" | "tool_call" | "tool_result" | "write" | "final" | "error" | "structured";
  text: string;
  detail?: string;
  structuredKind?: string;
  data?: unknown;
};

// Nezávisle dopočítané appkou (nie modelom) - rovnaký princíp presnosti ako pri Farma projekte.
export type RiskAccountRow = {
  account_id: string;
  company_name: string;
  account_owner: string | null;
  days_since_contact: number | null;
  negative_notes: number;
  reason: string;
};

export type PipelineStageSummary = {
  stage: string;
  count: number;
  value_eur: number;
};

export type ContactRecencyBucket = {
  bucket: string;
  label: string;
  count: number;
};

export type DashboardMetrics = {
  generated_at: string;
  total_accounts: number;
  active_accounts: number;
  at_risk_count: number;
  open_pipeline_value_eur: number;
  closing_this_month_value_eur: number;
  win_rate_pct: number;
  pipeline_by_stage: PipelineStageSummary[];
  at_risk_accounts: RiskAccountRow[];
  contact_recency: ContactRecencyBucket[];
};

export type ChartData = {
  title: string;
  data: { label: string; value: number }[];
};

// Obchody, ktoré sa uzatvárajú v najbližších dňoch - nezávisle dopočítané appkou,
// zámerne INÁ informácia než na dashboarde (ten má len súhrnnú sumu za mesiac).
export type DealClosingSoon = {
  deal_id: string;
  deal_name: string;
  account_id: string;
  company_name: string;
  stage: string;
  value_eur: number;
  expected_close_date: string;
  account_owner: string | null;
};

// Prienik rizikových účtov (computeAtRiskAccounts) a otvorených obchodov - ukazuje,
// ktoré rizikové účty majú aj reálny obchodný dopad, aby digest nebol len duplicitou
// zoznamu na dashboarde/stránke Rizikové účty.
export type AtRiskWithOpenDeals = RiskAccountRow & {
  open_deal_value_eur: number;
  open_deal_count: number;
};

export type DailyDigestData = {
  generated_at: string;
  deals_closing_soon: DealClosingSoon[];
  deals_closing_soon_value_eur: number;
  at_risk_with_open_deals: AtRiskWithOpenDeals[];
  summary: string;
  recommendations: string[];
};
