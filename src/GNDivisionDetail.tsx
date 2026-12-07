import { useEffect, useState } from "react";
import { api, errorMessage, type AssessedDivision, type Assessment, type GNDetail } from "./api";
import { describeFactor, describeMeasurement, describeSource, factorName, formatMeasurement, formatPoints, ordinal, withholdingReasons, withholdingTopics } from "./resultLanguage";

const unavailable = "Unavailable";

function readableLabel(value: string) {
  const text = value.replaceAll("_", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function AssessmentExplanation({ assessment, row, detail }: {
  assessment: Assessment; row: AssessedDivision; detail: GNDetail | null;
}) {
  if (row.score === null) {
    const reasons = withholdingReasons(row);
    const topics = withholdingTopics(row);
    return (
      <section className="panel detail-panel">
        <h2>Why the rank was withheld</h2>
        {reasons.map((reason) => <p key={reason}>{reason}</p>)}
        {topics && <p>The affected information covered {topics}.</p>}
      </section>
    );
  }
  if (row.rank === null) {
    return <section className="panel detail-panel"><h2>Rank unavailable</h2><p>The assessment recorded a result for this GN division.</p></section>;
  }

  const ranked = assessment.divisions.filter((division) => division.rank !== null);
  const tied = ranked.filter((division) => division.rank === row.rank).length - 1;
  const comparison = detail?.rank_comparison;
  const advantages = comparison?.advantages.map((factor) => describeFactor(factor, true)).filter(Boolean) ?? [];
  const disadvantages = comparison?.disadvantages.map((factor) => describeFactor(factor, false)).filter(Boolean) ?? [];
  const hasComparison = comparison && (advantages.length > 0 || disadvantages.length > 0);

  return (
    <section className="panel detail-panel" aria-labelledby="assessment-explanation">
      <h2 id="assessment-explanation">Why it placed here</h2>
      <p className="rank-statement"><strong>{ordinal(row.rank)}</strong> out of {ranked.length} ranked {ranked.length === 1 ? "GN division" : "GN divisions"}</p>
      <p className="muted">This ranking compares locations for {assessment.business_category.toLowerCase()} within {assessment.ds_name ?? "the selected DS division"}.</p>
      <p>This location scored <strong>{formatPoints(row.score * 100)} out of 100</strong> in this assessment.</p>
      {comparison?.score != null && row.score !== comparison.score && (
        <p>It scored {formatPoints(Math.abs(row.score - comparison.score) * 100)} points {row.score > comparison.score ? "above" : "below"} <strong>{comparison.gn_name}</strong> ({ordinal(comparison.rank)} place).</p>
      )}
      {tied > 0 && <p>This GN shares its rank with {tied === 1 ? "one other division" : `${tied} other divisions`}.</p>}
      {hasComparison && (
        <>
          <p>These factors made the biggest difference compared with <strong>{comparison.gn_name}</strong>.</p>
          <div className="comparison-factors">
            {advantages.length > 0 && (
              <div><h3>Helped this GN</h3><ul>{advantages.map((reason) => <li key={reason}>{reason}</li>)}</ul></div>
            )}
            {disadvantages.length > 0 && (
              <div><h3>Held this GN back</h3><ul>{disadvantages.map((reason) => <li key={reason}>{reason}</li>)}</ul></div>
            )}
          </div>
        </>
      )}
      {detail && !hasComparison && (ranked.length === 1 ? (
        <p>This was the only GN division with a rank in this assessment.</p>
      ) : ranked.every((division) => division.rank === row.rank) ? (
        <p>All ranked divisions share the same position in this assessment.</p>
      ) : <p>A comparison of the factors behind this position is unavailable for this assessment.</p>)}
    </section>
  );
}

function FactorDetails({ detail }: { detail: GNDetail }) {
  if (!detail.indicators.length) return null;
  const peer = detail.rank_comparison?.gn_name;
  return (
    <section className="panel detail-panel" aria-labelledby="factor-details">
      <h2 id="factor-details">What the assessment found here</h2>
      <p className="muted">The measurements come from this assessment. Points show how much each factor contributed to the overall result.</p>
      <div className="comparison-factors">
        {detail.indicators.map((indicator) => {
          const breakdown = detail.factor_breakdown?.[indicator.id];
          const sources = indicator.sources?.map((source) => describeSource(source.type, source.label, formatMeasurement(source.value, source.unit))).filter(Boolean);
          return (
            <div key={`${indicator.id}/${indicator.rule_id}`}>
              <h3>{readableLabel(factorName(indicator.id))}</h3>
              {indicator.value !== null && <p>
                {describeMeasurement(indicator.id, formatMeasurement(indicator.value, indicator.unit))}
                {peer && breakdown?.peer_value != null && <>, compared with {formatMeasurement(breakdown.peer_value, indicator.unit)} in {peer}</>}.
              </p>}
              {sources && sources.length > 0 && <p>{new Intl.ListFormat("en", { type: "conjunction" }).format(sources.filter((source): source is string => source !== null))}.</p>}
              {breakdown?.points != null && <p className="muted">
                This added {formatPoints(breakdown.points)} points to the result
                {peer && breakdown.peer_points != null && <> compared with {formatPoints(breakdown.peer_points)} points in {peer}</>}.
              </p>}
            </div>
          );
        })}
      </div>
    </section>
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
      <AssessmentExplanation assessment={assessment} row={row} detail={detail} />
      {error && (
        <section className="panel detail-panel" role="alert">
          <h2>Could not load GN details</h2>
          <p className="muted">{error}</p>
          <button type="button" className="secondary" onClick={() => { setError(""); setAttempt(attempt + 1); }}>Reload GN details</button>
        </section>
      )}
      {!detail && !error && <p className="panel detail-panel" role="status">Loading GN details…</p>}
      {detail && <><FactorDetails detail={detail} /><EvidenceRecords detail={detail} /></>}
    </>
  );
}
