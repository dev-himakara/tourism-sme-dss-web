import { useEffect, useState, type FormEvent } from "react";
import { api, errorMessage, type Category, type Division } from "./api";

export function EvaluationForm() {
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState("");
  const [dsId, setDsId] = useState("");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([api.divisions(controller.signal), api.categories(controller.signal)])
      .then(([availableDivisions, availableCategories]) => {
        setDivisions(availableDivisions);
        setCategories(availableCategories);
        if (availableCategories.length === 1) setCategory(availableCategories[0].id);
        setLoading(false);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setLoadError(errorMessage(error));
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [attempt]);

  const matching = divisions.filter((division) =>
    [division.name, division.district, division.ds_id].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !dsId || !category) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const evaluation = await api.start(dsId, category);
      window.location.hash = "/evaluations/" + evaluation.id;
    } catch (error) {
      setSubmitError(errorMessage(error));
      setSubmitting(false);
    }
  }

  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">SRI LANKA · SPATIAL DECISION SUPPORT</p>
          <h1>Where is your tourism<br className="wide-break" /> business best suited?</h1>
          <p>Compare Grama Niladhari (GN) divisions within a selected Divisional Secretariat (DS) using business, attraction, and accessibility evidence.</p>
        </div>
      </section>

      <div className="start-layout">
        <section className="panel" aria-labelledby="new-assessment">
          <h2 id="new-assessment">New assessment</h2>
          <p className="muted">Choose one DS division and the type of business you want to assess.</p>
          {loadError ? (
            <div className="notice" role="alert">
              <p>{loadError}</p>
              <button type="button" className="secondary" onClick={() => {
                setLoadError("");
                setLoading(true);
                setAttempt(attempt + 1);
              }}>Reload options</button>
            </div>
          ) : (
            <form onSubmit={submit}>
              <label htmlFor="search">Find a DS division</label>
              <input id="search" type="search" placeholder="Search by division, district, or code"
                value={query} disabled={loading || submitting} onChange={(event) => {
                  setQuery(event.target.value);
                  setDsId("");
                }} />
              <label htmlFor="division">DS division</label>
              <select id="division" value={dsId} required disabled={loading || submitting}
                onChange={(event) => setDsId(event.target.value)}>
                <option value="">{loading ? "Loading divisions…" : matching.length ? "Select a division" : "No matching divisions"}</option>
                {matching.map((division) => (
                  <option key={division.ds_id} value={division.ds_id}>
                    {division.name}{division.district ? " · " + division.district : ""} ({division.ds_id})
                  </option>
                ))}
              </select>
              <label htmlFor="category">Business category</label>
              <select id="category" value={category} required disabled={loading || submitting}
                onChange={(event) => setCategory(event.target.value)}>
                {categories.length !== 1 && <option value="">Select a category</option>}
                {categories.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
              {submitError && <p className="notice" role="alert">{submitError}</p>}
              <button className="primary" disabled={loading || submitting || !dsId || !category}>
                {submitting ? "Starting assessment…" : "Start assessment"} <span aria-hidden="true">→</span>
              </button>
            </form>
          )}
        </section>
        <aside className="panel guide">
          <h2>How it works</h2>
          <ol>
            <li><strong>Prepare local evidence</strong><p>Use the published batch for this area, or collect evidence if no batch is available.</p></li>
            <li><strong>Check evidence readiness</strong><p>Identify GN divisions with enough evidence to score.</p></li>
            <li><strong>Compare suitability</strong><p>View the ranks and the reasons for any withheld scores.</p></li>
          </ol>
          <p className="source-note">Data sources include Google Places and OpenStreetMap contributors.</p>
        </aside>
      </div>
    </>
  );
}
