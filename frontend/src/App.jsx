import { useState } from "react";

// ── HELPERS ──────────────────────────────────────────────
function scoreClass(val, max = 20) {
  const pct = (val / max) * 100;
  if (pct >= 75) return "high";
  if (pct >= 50) return "medium";
  if (pct >= 25) return "low";
  return "very-low";
}

function totalClass(score) {
  if (score >= 80) return "high";
  if (score >= 60) return "medium";
  if (score >= 40) return "low";
  return "very-low";
}

function verdictLabel(score) {
  if (score >= 80) return "High";
  if (score >= 60) return "Moderate";
  if (score >= 40) return "Low";
  return "Very Low";
}

// ── SUB-COMPONENTS ────────────────────────────────────────

function ScoreCard({ data }) {
  const { citationScore, scoreBreakdown, url, title } = data;
  const cls = totalClass(citationScore.score);

  const breakdown = [
    { label: "Structure", key: "structure" },
    { label: "Information Density", key: "informationDensity" },
    { label: "Entity Signals", key: "entitySignals" },
    { label: "Differentiation", key: "differentiation" },
    { label: "Answerability", key: "answerability" }
  ];

  return (
    <div className="card">
      <div className="page-title-row">
        <div>
          <div className="page-title-text">{title || url}</div>
          <div className="page-title-url">{url}</div>
        </div>
      </div>

      <div className="card-label">1 — AI Citation Score</div>
      <div className="score-top">
        <div className="score-number-wrap">
          <div className={`score-circle ${cls}`}>
            <span className="score-digit">{citationScore.score}</span>
            <span className="score-out-of">/ 100</span>
          </div>
          <span className={`score-verdict verdict-${cls}`}>
            {verdictLabel(citationScore.score)} Probability
          </span>
        </div>
        <div className="score-right">
          <p className="score-explanation">{citationScore.explanation}</p>
          <div className="breakdown">
            {breakdown.map(({ label, key }) => {
              const val = scoreBreakdown[key];
              const bc = scoreClass(val, 20);
              return (
                <div key={key} className="breakdown-item">
                  <span className="breakdown-label">{label}</span>
                  <div className="bar-track">
                    <div
                      className={`bar-fill ${bc}`}
                      style={{ width: `${(val / 20) * 100}%` }}
                    />
                  </div>
                  <span className="breakdown-pts">{val}/20</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function AnswerSimulation({ data }) {
  const { answerSimulation } = data;
  return (
    <div className="card">
      <div className="card-label">2 — AI Answer Simulation</div>
      <div className="sim-query">"{answerSimulation.query}"</div>
      <ul className="sim-bullets">
        {answerSimulation.bullets.map((b, i) => (
          <li key={i}>{b}</li>
        ))}
      </ul>
      <div className={`sim-note ${answerSimulation.isIncluded ? "included" : "not-included"}`}>
        {answerSimulation.isIncluded ? "✓" : "✕"} {answerSimulation.note}
      </div>
    </div>
  );
}

function WhyNotCited({ data }) {
  const { whyNotCited } = data;
  if (!whyNotCited || whyNotCited.length === 0) return null;

  return (
    <div className="card">
      <div className="card-label">3 — Why This Page Is Not Cited</div>
      <ul className="reason-list">
        {whyNotCited.map((reason, i) => (
          <li key={i}>{reason}</li>
        ))}
      </ul>
    </div>
  );
}

function TopFixes({ data }) {
  const { topFixes } = data;
  return (
    <div className="card">
      <div className="card-label">4 — Top Fixes (with Impact)</div>
      <div className="fixes-list">
        {topFixes.map((fix, i) => (
          <div key={i} className="fix-item">
            <div className="fix-header">
              <span className="fix-action">Fix {i + 1}: {fix.action}</span>
              <span className="fix-impact">{fix.impact}</span>
            </div>
            <p className="fix-reason">Reason: {fix.reason}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function AIRisk({ data }) {
  const { aiContentRisk } = data;
  return (
    <div className="card">
      <div className="card-label">Bonus — AI Content Risk Flag</div>
      <div className="risk-row">
        <div className={`risk-badge ${aiContentRisk.risk}`}>
          <span className="risk-dot" />
          {aiContentRisk.risk} RISK
        </div>
        <div className="risk-reasons">
          {aiContentRisk.reasons.map((r, i) => (
            <span key={i} className="risk-reason-tag">{r}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── MAIN APP ──────────────────────────────────────────────

export default function App() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  async function handleAnalyze() {
    if (!url.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Something went wrong.");
      } else {
        setResult(data);
      }
    } catch {
      setError("Could not reach the server. Make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") handleAnalyze();
  }

  return (
    <div className="app">
      <header className="header">
        <span className="header-badge">AI Visibility Tool</span>
        <h1>AI Citation Predictor</h1>
        <p>
          Find out if your page will be cited in ChatGPT, Gemini, or Claude answers — and why.
        </p>
      </header>

      <div className="input-card">
        <div className="input-row">
          <input
            className="url-input"
            type="text"
            value={url}
            onChange={e => setUrl(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="https://yoursite.com/page"
            disabled={loading}
          />
          <button
            className="analyze-btn"
            onClick={handleAnalyze}
            disabled={loading || !url.trim()}
          >
            {loading ? "Analyzing…" : "Analyze"}
          </button>
        </div>
        {error && <div className="error-box">{error}</div>}
      </div>

      {loading && (
        <div className="loading">
          <div className="spinner" />
          Fetching and evaluating page content…
        </div>
      )}

      {result && (
        <div className="results">
          <ScoreCard data={result} />
          <AnswerSimulation data={result} />
          <WhyNotCited data={result} />
          <TopFixes data={result} />
          <AIRisk data={result} />
        </div>
      )}

      <footer className="footer">
        AI Citation Predictor — built for AI visibility, not SEO
      </footer>
    </div>
  );
}
