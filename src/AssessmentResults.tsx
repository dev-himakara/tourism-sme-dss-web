import { useState } from "react";
import type { Assessment, AssessedDivision } from "./api";

const statuses = {
  READY_FOR_SCORING: "Scored",
  INSUFFICIENT_EVIDENCE: "Insufficient evidence",
  INVALID_INPUT: "Invalid input",
};

const reasonLabels: Record<string, string> = {
  "INSUFFICIENT_COVERAGE": "Business coverage is insufficient",
  "MISSING_REQUIRED_INPUT": "A required observation is missing",
};

function readable(value: string) {
  return value.replaceAll("_", " ").toLowerCase();
}

function Evidence({ row }: { row: AssessedDivision }) {
  const hasDetails = row.reason_codes.length > 0 || row.affected_inputs.length > 0 || row.warnings.length > 0;
  return (
    <>
      <span className={"status " + (row.score === null ? "withheld" : "scored")}>{statuses[row.readiness_status]}</span>
      {hasDetails && (
        <details className="evidence">
          <summary>Evidence details</summary>
          {row.reason_codes.length > 0 && <ul>{row.reason_codes.map((code) => <li key={code}>{reasonLabels[code] ?? readable(code)}</li>)}</ul>}
          {row.affected_inputs.length > 0 && <p>Affected inputs · {row.affected_inputs.map(readable).join(", ")}</p>}
          {row.warnings.map((warning) => <p key={warning}>{warning}</p>)}
        </details>
      )}
    </>
  );
}

export function AssessmentResults({ assessment }: { assessment: Assessment }) {
  const [filter, setFilter] = useState<"all" | "scored" | "withheld">("all");
  const divisions = assessment.divisions;
  const scoredCount = divisions.filter((row) => row.score !== null).length;
  const visible = divisions.filter((row) => filter === "all" || (row.score !== null) === (filter === "scored"));

  return (
    <>
      <dl className="metrics">
        <div><dt>GN divisions assessed</dt><dd>{divisions.length}</dd></div>
        <div><dt>Scored</dt><dd>{scoredCount}</dd></div>
        <div><dt>Scores withheld</dt><dd>{divisions.length - scoredCount}</dd></div>
      </dl>
      <section className="panel">
        <div className="results-heading">
          <div>
            <h2>GN division results</h2>
            <p className="muted">Scores range from 0 to 1 and are relative to the ready divisions in this assessment.</p>
          </div>
          <div className="filter-field">
            <label htmlFor="result-filter">Show divisions</label>
            <select id="result-filter" value={filter} onChange={(event) => {
              const value = event.target.value;
              if (value === "all" || value === "scored" || value === "withheld") setFilter(value);
            }}>
              <option value="all">All divisions</option>
              <option value="scored">Scored</option>
              <option value="withheld">Scores withheld</option>
            </select>
          </div>
        </div>
        {scoredCount === 0 && <p className="notice">No GN division had enough usable evidence to receive a score.</p>}
        {visible.length === 0 ? <p className="muted">No divisions match this filter.</p> : (
          <div className="table-wrap" tabIndex={0} aria-label="GN division results" role="region">
            <table>
              <thead><tr><th scope="col">Rank</th><th scope="col">GN division</th><th scope="col">Suitability score</th><th scope="col">Evidence readiness</th></tr></thead>
              <tbody>
                {visible.map((row) => (
                  <tr key={row.gn_id}>
                    <td>{row.rank ?? "—"}</td>
                    <th scope="row">{row.gn_name}<small>{row.gn_id}</small></th>
                    <td>{row.score === null ? "—" : (
                      <div className="score"><span>{row.score.toFixed(3)}</span><meter min="0" max="1" value={row.score} aria-label="Suitability score" /></div>
                    )}</td>
                    <td><Evidence row={row} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <details className="panel provenance">
        <summary>Assessment provenance</summary>
        <dl>
          <div><dt>Scoring scenario</dt><dd>{assessment.scenario_id} {assessment.scenario_version && "· " + assessment.scenario_version}</dd></div>
          <div><dt>Rule set version</dt><dd>{assessment.rule_set_version}</dd></div>
          <div><dt>Readiness policy version</dt><dd>{assessment.readiness_policy_version}</dd></div>
          <div><dt>Pipeline run</dt><dd>{assessment.pipeline_run_id}</dd></div>
          <div><dt>Snapshot</dt><dd>{assessment.snapshot_id}</dd></div>
          <div><dt>Evaluated</dt><dd>{new Date(assessment.evaluated_at).toLocaleString()}</dd></div>
        </dl>
      </details>
    </>
  );
}
