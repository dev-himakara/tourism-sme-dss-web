import { useState } from "react";
import type { Assessment, AssessedDivision } from "./api";
import { withholdingReasons } from "./resultLanguage";

function Readiness({ row }: { row: AssessedDivision }) {
  const withheld = row.score === null;
  return (
    <>
      <span className={"status " + (withheld ? "withheld" : "scored")}>
        {withheld ? "Rank withheld" : row.rank === null ? "Rank unavailable" : "Ranked"}
      </span>
      {withheld && <p className="readiness-notes">{withholdingReasons(row)[0]}</p>}
    </>
  );
}

export function AssessmentResults({ assessment }: { assessment: Assessment }) {
  const [filter, setFilter] = useState<"all" | "scored" | "withheld">("all");
  const divisions = assessment.divisions;
  const scoredCount = divisions.filter((row) => row.score !== null).length;
  const visible = divisions.filter((row) => filter === "all" || (row.score !== null) === (filter === "scored"));
  const date = new Date(assessment.evaluated_at);

  return (
    <>
      <dl className="assessment-context">
        <div><dt>Assessment date</dt><dd>{Number.isNaN(date.getTime()) ? "Unavailable" : (
          <time dateTime={assessment.evaluated_at}>{date.toLocaleString("en-LK", {
            dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Colombo",
          })}</time>
        )}</dd></div>
      </dl>
      <dl className="metrics">
        <div><dt>GN divisions assessed</dt><dd>{divisions.length}</dd></div>
        <div><dt>Results available</dt><dd>{scoredCount}</dd></div>
        <div><dt>Ranks withheld</dt><dd>{divisions.length - scoredCount}</dd></div>
      </dl>
      <section className="panel">
        <div className="results-heading">
          <div>
            <h2>GN division results</h2>
            <p className="muted">Ranks compare locations within this assessment.{assessment.has_gn_details && " Select a GN division to see what shaped its result."}</p>
          </div>
          <div className="filter-field">
            <label htmlFor="result-filter">Show divisions</label>
            <select id="result-filter" value={filter} onChange={(event) => {
              const value = event.target.value;
              if (value === "all" || value === "scored" || value === "withheld") setFilter(value);
            }}>
              <option value="all">All divisions</option>
              <option value="scored">Results available</option>
              <option value="withheld">Ranks withheld</option>
            </select>
          </div>
        </div>
        {scoredCount === 0 && <p className="notice">No GN division had enough usable evidence to receive a score.</p>}
        {visible.length === 0 ? <p className="muted">No divisions match this filter.</p> : (
          <div className="table-wrap" tabIndex={0} aria-label="GN division results" role="region">
            <table>
              <thead><tr><th scope="col">Rank</th><th scope="col">GN division</th><th scope="col">Result</th></tr></thead>
              <tbody>
                {visible.map((row) => (
                  <tr key={row.gn_id}>
                    <td>{row.rank ?? ""}</td>
                    <th scope="row">
                      {assessment.has_gn_details ? (
                        <a className="division-link" href={`#/evaluations/${assessment.evaluation_id}/divisions/${encodeURIComponent(row.gn_id)}`}>
                          {row.gn_name}
                        </a>
                      ) : row.gn_name}
                      {row.gn_name !== row.gn_id && <small>{row.gn_id}</small>}
                    </th>
                    <td><Readiness row={row} /></td>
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
          <div><dt>Scoring scenario</dt><dd>{assessment.scenario_id ?? "Unavailable"}{assessment.scenario_version && ` · v${assessment.scenario_version}`}</dd></div>
          <div><dt>Rule set version</dt><dd>{assessment.rule_set_version ?? "Unavailable"}</dd></div>
          <div><dt>Readiness policy version</dt><dd>{assessment.readiness_policy_version ?? "Unavailable"}</dd></div>
          <div><dt>Pipeline run</dt><dd>{assessment.pipeline_run_id ?? "Unavailable"}</dd></div>
          <div><dt>Snapshot</dt><dd>{assessment.snapshot_id}</dd></div>
        </dl>
      </details>
    </>
  );
}
