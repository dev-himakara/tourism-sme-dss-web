import type { Evaluation } from "./api";

const steps = [
  { status: "collecting", label: "Gather evidence" },
  { status: "capturing", label: "Prepare assessment" },
  { status: "scoring", label: "Compare locations" },
] as const;

const collectionActivities = {
  boundaries: "Finding the GN divisions in this area",
  organising_businesses: "Organising the business listings by GN division",
  accessibility: "Checking access to roads and public transport",
  attractions: "Looking for nearby tourist attractions",
  checking_evidence: "Checking the collected evidence",
  saving_evidence: "Saving evidence for the assessment",
};

const categoryLabels: Record<string, string> = {
  Accommodation: "accommodation businesses",
  Food_Beverage: "food and drink businesses",
  Activity_Tour: "tour and activity businesses",
  Retail_Handicrafts: "retail and craft businesses",
  Wellness: "wellness businesses",
};

export function AssessmentProgress({ evaluation, reconnecting }: { evaluation: Evaluation; reconnecting: boolean }) {
  const activeStep = steps.findIndex((step) => step.status === evaluation.status);
  const progress = evaluation.status === "collecting" ? evaluation.progress : null;
  const business = progress?.stage === "businesses" ? progress : null;
  const activity = progress && progress.stage !== "businesses" ? collectionActivities[progress.stage] : ({
    queued: "Waiting for the assessment to start",
    collecting: business ? "Collecting local business listings" : "Checking for existing evidence",
    capturing: "Preparing the evidence for scoring",
    scoring: "Comparing the GN divisions",
    completed: "Opening your results",
    failed: "Assessment ended",
  })[evaluation.status];

  return (
    <section className="panel progress-panel" aria-labelledby="assessment-progress">
      <h2 id="assessment-progress">Assessment in progress</h2>
      <ol className="progress-list" aria-label="Assessment stages">
        {steps.map((step, index) => {
          const done = index < activeStep || evaluation.status === "completed";
          const current = index === activeStep;
          return (
            <li key={step.status} className={done ? "done" : current ? "current" : ""}
              aria-current={current ? "step" : undefined}>
              <span className="stage-dot" aria-hidden="true">{done ? "✓" : ""}</span>
              {step.label}{done && <span className="screen-reader-only"> complete</span>}
            </li>
          );
        })}
      </ol>
      <div className="activity-panel">
        <div className="activity-heading" role="status">
          <span className="activity-indicator" aria-hidden="true" />
          <p>{reconnecting ? "Reconnecting to check for updates" : activity}</p>
        </div>
        {business && (
          <>
            <p className="activity-detail">
              Looking for {categoryLabels[business.category] ?? "local businesses"} in {business.gn_name || "the current GN division"}.
            </p>
            <progress aria-label="GN divisions checked for businesses" value={business.completed_gns} max={business.total_gns} />
            <p className="activity-count">{business.completed_gns} of {business.total_gns} GN divisions checked for businesses</p>
          </>
        )}
      </div>
      <p className="progress-note muted">You can leave and return to this page while the assessment runs.</p>
    </section>
  );
}
