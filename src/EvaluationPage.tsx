import { useEffect, useState } from "react";
import { api, errorMessage, type Assessment, type Evaluation } from "./api";
import { AssessmentResults } from "./AssessmentResults";

const stages = [
  { status: "queued", label: "Waiting to start" },
  { status: "collecting", label: "Collecting and publishing evidence" },
  { status: "capturing", label: "Saving the evidence snapshot" },
  { status: "scoring", label: "Assessing GN divisions" },
  { status: "completed", label: "Assessment ready" },
] as const;

const failureMessages: Record<string, string> = {
  collection_failed: "The pipeline could not collect and publish a complete batch for this division.",
  capture_failed: "The DSS could not save the published evidence batch.",
  assessment_failed: "The DSS could not complete scoring for the saved evidence.",
  worker_interrupted: "The worker stopped during this assessment. Start a new assessment to try again.",
};

export function EvaluationPage({ id }: { id: string }) {
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let timer: number | undefined;

    async function poll() {
      try {
        const job = await api.evaluation(id, controller.signal);
        if (controller.signal.aborted) return;
        setEvaluation(job);
        if (job.status === "completed") {
          const result = await api.results(id, controller.signal);
          if (!controller.signal.aborted) setAssessment(result);
        } else if (job.status !== "failed") {
          timer = window.setTimeout(poll, 2500);
        }
      } catch (cause) {
        if (!controller.signal.aborted) setError(errorMessage(cause));
      }
    }
    void poll();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [attempt, id]);

  const currentStage = stages.findIndex((stage) => stage.status === evaluation?.status);
  const showProgress = evaluation && evaluation.status !== "failed" && !assessment && !error;

  return (
    <div className="evaluation">
      <a className="back-link" href="#/">← New assessment</a>
      <section className="hero result-hero">
        <div>
          <p className="eyebrow">{evaluation ? [evaluation.business_category, evaluation.district].filter(Boolean).join(" · ") : "SUITABILITY ASSESSMENT"}</p>
          <h1>{evaluation?.ds_name ?? "Assessment"}</h1>
          {evaluation && <p>GN division suitability in {evaluation.ds_name} DS ({evaluation.ds_id}).</p>}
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
      {!evaluation && !error && <p className="panel" role="status">Loading assessment…</p>}
      {evaluation?.status === "failed" && !error && (
        <section className="panel" role="alert">
          <h2>Assessment failed</h2>
          <p className="muted">{failureMessages[evaluation.error_code ?? ""] ?? "The assessment could not be completed."}</p>
          <a className="secondary" href="#/">Start a new assessment</a>
        </section>
      )}
      {showProgress && (
        <section className="panel progress-panel">
          <h2>Assessment progress</h2>
          <p className="muted" role="status">{stages[currentStage]?.label}. You can return to this page while the assessment runs.</p>
          <ol className="progress-list" aria-label="Assessment stages">
            {stages.map((stage, index) => (
              <li key={stage.status} className={index < currentStage ? "done" : index === currentStage ? "current" : ""}
                aria-current={index === currentStage ? "step" : undefined}>
                <span className="stage-dot" aria-hidden="true">{index < currentStage ? "✓" : ""}</span>{stage.label}
              </li>
            ))}
          </ol>
        </section>
      )}
      {assessment && <AssessmentResults assessment={assessment} />}
    </div>
  );
}
