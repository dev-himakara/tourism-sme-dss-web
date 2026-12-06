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

export interface Evaluation {
  id: string;
  ds_id: string;
  ds_name: string;
  district: string;
  business_category: string;
  status: Status;
  error_code: string | null;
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
  pipeline_run_id: string;
  snapshot_id: string;
  rule_set_version: string;
  scenario_id: string;
  scenario_version: string;
  readiness_policy_version: string;
  evaluated_at: string;
  divisions: AssessedDivision[];
}

class ApiError extends Error {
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
};

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : "Could not connect to the service. Please try again.";
}
