export interface Division {
  ds_id: string;
  name: string;
  district: string;
}

export interface Category {
  id: string;
  label: string;
}

export type Status = "queued" | "collecting" | "capturing" | "scoring" | "completed" | "failed";

export type CollectionProgress =
  | { stage: "boundaries" | "organising_businesses" | "accessibility" | "attractions" | "checking_evidence" | "saving_evidence" }
  | { stage: "businesses"; gn_name: string | null; category: string; completed_gns: number; total_gns: number };

export interface Evaluation {
  id: string;
  ds_id: string;
  ds_name: string;
  district: string;
  business_category: string;
  status: Status;
  error_code: string | null;
  progress?: CollectionProgress | null;
}

export interface AssessedDivision {
  gn_id: string;
  gn_name: string;
  readiness_status: "READY_FOR_SCORING" | "INSUFFICIENT_EVIDENCE" | "INVALID_INPUT";
  reason_codes: string[];
  affected_inputs: string[];
  warnings: string[];
  score: number | null;
  rank: number | null;
}

export interface Assessment {
  evaluation_id: string;
  ds_id: string;
  ds_name: string | null;
  district: string | null;
  business_category: string;
  pipeline_run_id: string | null;
  snapshot_id: string;
  rule_set_version: string | null;
  scenario_id: string | null;
  scenario_version: string | null;
  readiness_policy_version: string | null;
  evaluated_at: string;
  has_gn_details: boolean;
  divisions: AssessedDivision[];
}

interface EvidenceRecord {
  iri: string;
  id: string | null;
  name: string | null;
}

export interface RankFactor {
  id: string;
  relation: "lower" | "higher" | null;
}

export interface GNDetail {
  evaluation_id: string;
  snapshot_id: string;
  gn_id: string;
  explanation: string | null;
  rank_comparison?: {
    gn_name: string;
    rank: number;
    score?: number | null;
    advantages: RankFactor[];
    disadvantages: RankFactor[];
  } | null;
  factor_breakdown?: Record<string, { points: number | null; peer_points: number | null; peer_value: number | null }>;
  indicators: {
    id: string;
    value: number | null;
    unit: string | null;
    method: string | null;
    rule_id: string | null;
    rule_version: string | null;
    rule_description: string | null;
    sources?: { type: string; value: number; unit: string; label: string | null }[];
  }[];
  businesses: (EvidenceRecord & { status: string | null; categories: string[] })[];
  attractions: (EvidenceRecord & {
    group: string | null;
    primary_for_gn: boolean;
    intersects_gn: boolean;
    primary_gn_id: string | null;
    license: string | null;
    attribution: string | null;
  })[];
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch("/api" + path, options);
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    const message = typeof error?.detail === "string" ? error.detail : "The server could not complete the request.";
    throw new ApiError(message, response.status);
  }
  return response.json() as Promise<T>;
}

export const api = {
  divisions: (signal: AbortSignal) => request<Division[]>("/ds-divisions", { signal }),
  categories: (signal: AbortSignal) => request<Category[]>("/business-categories", { signal }),
  start: (dsId: string, category: string) => request<Evaluation>("/evaluations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ds_id: dsId, business_category: category }),
  }),
  evaluation: (id: string, signal: AbortSignal) => request<Evaluation>("/evaluations/" + id, { signal }),
  results: (id: string, signal: AbortSignal) => request<Assessment>("/evaluations/" + id + "/results", { signal }),
  gnDetail: (id: string, gnId: string, signal: AbortSignal) => request<GNDetail>(
    `/evaluations/${id}/results/divisions/${encodeURIComponent(gnId)}`, { signal },
  ),
};

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : "Could not connect to the service. Please try again.";
}
