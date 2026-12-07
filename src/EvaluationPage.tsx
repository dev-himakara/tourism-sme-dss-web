import { useEffect, useState } from "react";
import { api, ApiError, errorMessage, type Assessment, type Evaluation } from "./api";
import { AssessmentResults } from "./AssessmentResults";
import { AssessmentProgress } from "./AssessmentProgress";
import { GNDivisionDetail } from "./GNDivisionDetail";

const failureMessages: Record<string, string> = {
  collection_budget_exceeded: "Collecting evidence for this area exceeded the allowed search limit. Ask your administrator to review the limit before trying again.",
  collection_failed: "We couldn’t gather all the evidence needed for this area.",
  capture_failed: "We couldn’t prepare the saved evidence for this assessment.",
  assessment_failed: "We couldn’t finish comparing the locations in this area.",
  worker_interrupted: "The assessment was interrupted. Start a new assessment to try again.",
};

export function EvaluationPage({ id, gnRoute }: { id: string; gnRoute?: string }) {
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [reconnecting, setReconnecting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let timer: number | undefined;
    let receivedStatus = false;

    async function poll() {
      try {
        const job = await api.evaluation(id, controller.signal);
        if (controller.signal.aborted) return;
        receivedStatus = true;
        setReconnecting(false);
        setEvaluation(job);
        if (job.status === "completed") {
          const result = await api.results(id, controller.signal);
          if (!controller.signal.aborted) setAssessment(result);
        } else if (job.status !== "failed") {
          timer = window.setTimeout(poll, 2500);
        }
      } catch (cause) {
        if (controller.signal.aborted) return;
        if (receivedStatus && (!(cause instanceof ApiError) || cause.status >= 500)) {
          setReconnecting(true);
          timer = window.setTimeout(poll, 5000);
        } else {
          setError(errorMessage(cause));
        }
      }
    }

    api.results(id, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setAssessment(result);
      })
      .catch((cause) => {
        if (controller.signal.aborted) return;
        if (cause instanceof ApiError && cause.status === 409) void poll();
        else setError(errorMessage(cause));
      });
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [attempt, id]);

  const showProgress = evaluation && evaluation.status !== "failed" && !assessment && !error;
  const dsName = assessment?.ds_name ?? evaluation?.ds_name ?? assessment?.ds_id;
  const category = assessment?.business_category ?? evaluation?.business_category;
  const district = assessment?.district ?? evaluation?.district;
  const gn = gnRoute && assessment?.divisions.find((row) => encodeURIComponent(row.gn_id) === gnRoute);

  if (assessment && gnRoute) {
    return (
      <div className="evaluation">
        <a className="back-link" href={`#/evaluations/${id}`}>← Assessment overview</a>
        {gn && assessment.has_gn_details ? (
          <GNDivisionDetail key={gn.gn_id} assessment={assessment} row={gn} />
        ) : <p className="panel" role="status">GN details are unavailable for this assessment link.</p>}
      </div>
    );
  }

  return (
    <div className="evaluation">
      <a className="back-link" href="#/">← New assessment</a>
      <section className="hero result-hero">
        <div>
          <p className="eyebrow">{category ? [category, district].filter(Boolean).join(" · ") : "Suitability assessment"}</p>
          <h1>{dsName ?? "Assessment"}</h1>
          {dsName && <p>GN division suitability in {dsName} DS ({assessment?.ds_id ?? evaluation?.ds_id}).</p>}
        </div>
      </section>
      {error && (
        <section className="panel" role="alert">
          <h2>Could not load the assessment</h2>
          <p className="muted">{error}</p>
          <button type="button" className="secondary" onClick={() => {
            setError("");
            setAttempt(attempt + 1);
          }}>Reload assessment</button>
        </section>
      )}
      {!evaluation && !assessment && !error && <p className="panel" role="status">Loading assessment…</p>}
      {evaluation?.status === "failed" && !assessment && !error && (
        <section className="panel" role="alert">
          <h2>Assessment failed</h2>
          <p className="muted">{failureMessages[evaluation.error_code ?? ""] ?? "The assessment could not be completed."}</p>
          <a className="secondary" href="#/">Start a new assessment</a>
        </section>
      )}
      {showProgress && (
        <AssessmentProgress evaluation={evaluation} reconnecting={reconnecting} />
      )}
      {assessment && <AssessmentResults assessment={assessment} />}
    </div>
  );
}
