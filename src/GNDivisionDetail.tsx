import { useEffect, useState } from "react";
import { Readiness } from "./AssessmentResults";
import { api, errorMessage, type AssessedDivision, type Assessment, type GNDetail } from "./api";

const unavailable = "Unavailable";
const numberFormat = new Intl.NumberFormat("en-LK", { maximumSignificantDigits: 6 });

function readableLabel(value: string) {
  const text = value.replaceAll("_", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function ScoreExplanation({ explanation }: { explanation: string | null }) {
  if (explanation === null) return <p className="muted">Score explanation unavailable.</p>;
  const [intro, contributions] = explanation.split(" Weighted contributions: ");
  if (!contributions) return <p>{explanation}</p>;
  return (
    <div>
      <p>{intro}</p>
      <h3>Weighted contributions</h3>
      <p className="muted">Normalised value × effective weight = contribution to the score.</p>
      <ul className="contributions">
        {contributions.replace(/\.$/, "").split(", ").map((entry) => {
          const [indicator, calculation] = entry.split(": ");
          return <li key={entry}><strong>{readableLabel(indicator)}</strong> {calculation?.replace(" x ", " × ")}</li>;
        })}
      </ul>
    </div>
  );
}

function EvidenceRecords({ detail }: { detail: GNDetail }) {
  return (
    <section className="panel detail-panel" aria-labelledby="snapshot-evidence">
      <h2 id="snapshot-evidence">Evidence recorded in this snapshot</h2>
      <p className="muted">These records were captured in the same snapshot as this assessment.</p>
      <h3>Businesses ({detail.businesses.length})</h3>
      {detail.businesses.length === 0 ? <p className="muted">No businesses were recorded for this GN in the snapshot.</p> : (
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Businesses">
          <table>
            <thead><tr><th scope="col">Business</th><th scope="col">Recorded categories</th><th scope="col">Recorded status</th></tr></thead>
            <tbody>{detail.businesses.map((business) => (
              <tr key={business.iri}>
                <th scope="row">{business.name ?? unavailable}{business.id && <small>{business.id}</small>}</th>
                <td>{business.categories.map(readableLabel).join(", ") || unavailable}</td>
                <td>{business.status ? readableLabel(business.status.toLowerCase()) : unavailable}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <h3>Attractions ({detail.attractions.length})</h3>
      {detail.attractions.length === 0 ? <p className="muted">No attraction assignments or intersections were recorded for this GN.</p> : (
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Attractions">
          <table>
            <thead><tr><th scope="col">Attraction</th><th scope="col">Group</th><th scope="col">Relationship to this GN</th></tr></thead>
            <tbody>{detail.attractions.map((attraction) => (
              <tr key={attraction.iri}>
                <th scope="row">
                  {attraction.name ?? unavailable}
                  {attraction.id && <small>{attraction.id}</small>}
                  {(attraction.attribution || attraction.license) && <small>{[attraction.attribution, attraction.license].filter(Boolean).join(" · ")}</small>}
                </th>
                <td>{attraction.group ? readableLabel(attraction.group) : unavailable}</td>
                <td>
                  {attraction.primary_for_gn && <div>Primary assignment</div>}
                  {attraction.intersects_gn && <div>Intersection</div>}
                  {!attraction.primary_for_gn && <small>Primary GN · {attraction.primary_gn_id ?? unavailable}</small>}
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function GNDivisionDetail({ assessment, row }: { assessment: Assessment; row: AssessedDivision }) {
  const [detail, setDetail] = useState<GNDetail | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.gnDetail(assessment.evaluation_id, row.gn_id, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setDetail(result);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(errorMessage(cause));
      });
    return () => controller.abort();
  }, [assessment.evaluation_id, row.gn_id, attempt]);

  return (
    <>
      <section className="hero result-hero">
        <div>
          <p className="eyebrow">{[assessment.ds_name ?? assessment.ds_id, assessment.business_category].join(" · ")}</p>
          <h1>{row.gn_name}</h1>
          {row.gn_name !== row.gn_id && <p>GN division {row.gn_id}</p>}
        </div>
      </section>
      <section className="panel detail-panel">
        <h2>Assessment result</h2>
        <dl className="assessment-context">
          <div><dt>Suitability score</dt><dd>{row.score === null ? unavailable : numberFormat.format(row.score)}</dd></div>
          <div><dt>Rank</dt><dd>{row.rank ?? unavailable}</dd></div>
          <div><dt>Readiness</dt><dd><Readiness row={row} /></dd></div>
        </dl>
        {detail && <ScoreExplanation explanation={detail.explanation} />}
      </section>
      {error && (
        <section className="panel detail-panel" role="alert">
          <h2>Could not load GN details</h2>
          <p className="muted">{error}</p>
          <button type="button" className="secondary" onClick={() => { setError(""); setAttempt(attempt + 1); }}>Reload GN details</button>
        </section>
      )}
      {!detail && !error && <p className="panel detail-panel" role="status">Loading GN details…</p>}
      {detail && (
        <>
          <section className="panel detail-panel" aria-labelledby="indicators">
            <h2 id="indicators">Assessment indicators</h2>
            {detail.indicators.length === 0 ? <p className="muted">Exported indicators are unavailable for this GN.</p> : (
              <div className="table-wrap" tabIndex={0} role="region" aria-label="Assessment indicators">
                <table>
                  <thead><tr><th scope="col">Indicator</th><th scope="col">Value</th><th scope="col">Method</th><th scope="col">Rule</th></tr></thead>
                  <tbody>{detail.indicators.map((indicator) => (
                    <tr key={`${indicator.id}/${indicator.rule_id}`}>
                      <th scope="row">{readableLabel(indicator.id)}</th>
                      <td>{indicator.value === null ? unavailable : [numberFormat.format(indicator.value), indicator.unit].filter(Boolean).join(" ")}</td>
                      <td>{indicator.method ? readableLabel(indicator.method) : unavailable}</td>
                      <td>
                        {indicator.rule_id ?? unavailable}{indicator.rule_version && ` · v${indicator.rule_version}`}
                        {indicator.rule_description && <small>{indicator.rule_description}</small>}
                      </td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </section>
          <EvidenceRecords detail={detail} />
        </>
      )}
    </>
  );
}
