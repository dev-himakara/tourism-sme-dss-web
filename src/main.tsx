import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { EvaluationForm } from "./EvaluationForm";
import { EvaluationPage } from "./EvaluationPage";
import "./styles.css";

function App() {
  const [route, setRoute] = useState(window.location.hash);
  useEffect(() => {
    const updateRoute = () => setRoute(window.location.hash);
    window.addEventListener("hashchange", updateRoute);
    return () => window.removeEventListener("hashchange", updateRoute);
  }, []);
  const match = /^#\/evaluations\/([\da-f-]{36})(?:\/divisions\/([^/]+))?$/i.exec(route);
  const evaluationId = match?.[1]?.toLowerCase();
  const gnId = match?.[2];

  return (
    <>
      <header className="topbar">
        <div className="shell topbar-inner">
          <a href="#/" className="brand">
            <span className="brand-icon" aria-hidden="true">↗</span>
            <span>Tourism SME <strong>Suitability</strong></span>
          </a>
          {evaluationId && <a href="#/" className="top-link">New assessment <span aria-hidden="true">↗</span></a>}
        </div>
      </header>
      <main className="shell">
        {evaluationId ? <EvaluationPage key={evaluationId} id={evaluationId} gnRoute={gnId} /> : <EvaluationForm />}
      </main>
      <footer className="shell footer">
        <span>Tourism SME Spatial Suitability DSS</span>
        <span>University of Ruhuna research project</span>
      </footer>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
