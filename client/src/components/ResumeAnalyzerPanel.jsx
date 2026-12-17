import React, { useState } from "react";

export default function ResumeAnalyzerPanel({ apiUrl, token }) {
  const [activeTab, setActiveTab] = useState("analyzer");
  const [resumeText, setResumeText] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [requiredSkills, setRequiredSkills] = useState("");
  const [candidateSkills, setCandidateSkills] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const runAction = async (endpoint, payload) => {
    try {
      setLoading(true);
      setError("");
      setResult(null);
      const res = await fetch(`${apiUrl}/ai/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "AI request failed");
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const tabStyle = (tab) => ({
    padding: "8px 14px",
    borderRadius: "8px",
    border: "1px solid #cbd5e1",
    background: activeTab === tab ? "#2563eb" : "#fff",
    color: activeTab === tab ? "#fff" : "#334155",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "13px"
  });

  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #e2e8f0",
        borderRadius: "12px",
        padding: "20px",
        display: "grid",
        gap: "16px"
      }}
    >
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        <button style={tabStyle("analyzer")} onClick={() => { setActiveTab("analyzer"); setResult(null); }}>
          AI Resume Analyzer
        </button>
        <button style={tabStyle("skill-gap")} onClick={() => { setActiveTab("skill-gap"); setResult(null); }}>
          Skill Gap Analysis
        </button>
        <button style={tabStyle("recommendations")} onClick={() => { setActiveTab("recommendations"); setResult(null); }}>
          AI Job Recommendations
        </button>
      </div>

      {activeTab === "analyzer" && (
        <div style={{ display: "grid", gap: "10px" }}>
          <label style={{ fontSize: "13px", fontWeight: "600" }}>
            Paste your resume text below
          </label>
          <textarea
            rows={7}
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            placeholder="Paste education, skills, projects, and experience from your resume..."
            style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
          />
          <button
            disabled={loading || !resumeText.trim()}
            onClick={() => runAction("resume-analyzer", { resumeText })}
            style={{
              padding: "10px 16px",
              borderRadius: "8px",
              border: "none",
              background: "#2563eb",
              color: "#fff",
              fontWeight: "600",
              cursor: "pointer",
              width: "fit-content"
            }}
          >
            {loading ? "Analyzing..." : "Analyze Resume"}
          </button>
        </div>
      )}

      {activeTab === "skill-gap" && (
        <div style={{ display: "grid", gap: "10px" }}>
          <input
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="Target Role (e.g., Frontend Intern)"
            style={{ padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
          />
          <input
            type="text"
            value={candidateSkills}
            onChange={(e) => setCandidateSkills(e.target.value)}
            placeholder="Your Skills (comma separated, e.g., React, JavaScript, Git)"
            style={{ padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
          />
          <input
            type="text"
            value={requiredSkills}
            onChange={(e) => setRequiredSkills(e.target.value)}
            placeholder="Job Required Skills (e.g., React, TypeScript, Next.js, Testing)"
            style={{ padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
          />
          <button
            disabled={loading}
            onClick={() =>
              runAction("skill-gap", {
                role: targetRole,
                candidateSkills,
                requiredSkills
              })
            }
            style={{
              padding: "10px 16px",
              borderRadius: "8px",
              border: "none",
              background: "#2563eb",
              color: "#fff",
              fontWeight: "600",
              cursor: "pointer",
              width: "fit-content"
            }}
          >
            {loading ? "Analyzing..." : "Run Skill Gap Analysis"}
          </button>
        </div>
      )}

      {activeTab === "recommendations" && (
        <div style={{ display: "grid", gap: "10px" }}>
          <input
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="Preferred Role (e.g., Full-Stack Intern)"
            style={{ padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
          />
          <input
            type="text"
            value={candidateSkills}
            onChange={(e) => setCandidateSkills(e.target.value)}
            placeholder="Your Skills (optional if saved in profile)"
            style={{ padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
          />
          <button
            disabled={loading}
            onClick={() =>
              runAction("recommendations", {
                targetRole,
                skills: candidateSkills
              })
            }
            style={{
              padding: "10px 16px",
              borderRadius: "8px",
              border: "none",
              background: "#2563eb",
              color: "#fff",
              fontWeight: "600",
              cursor: "pointer",
              width: "fit-content"
            }}
          >
            {loading ? "Finding matches..." : "Get AI Recommendations"}
          </button>
        </div>
      )}

      {error && (
        <div style={{ padding: "10px", borderRadius: "8px", background: "#fef2f2", color: "#b91c1c", fontSize: "13px" }}>
          {error}
        </div>
      )}

      {result && activeTab === "analyzer" && result.analysis && (
        <div style={{ background: "#f8fafc", padding: "16px", borderRadius: "10px", display: "grid", gap: "10px", fontSize: "14px" }}>
          <div><strong>Overall Score:</strong> {result.analysis.overallScore}/100 ({result.source})</div>
          <div><strong>Education:</strong> {Array.isArray(result.analysis.education) ? result.analysis.education.join(", ") : result.analysis.education}</div>
          <div><strong>Skills:</strong> {(result.analysis.skills || []).join(", ")}</div>
          <div>
            <strong>Strengths:</strong>
            <ul>{(result.analysis.strengths || []).map((s, i) => <li key={i}>{s}</li>)}</ul>
          </div>
          <div>
            <strong>Improvements:</strong>
            <ul>{(result.analysis.improvements || []).map((s, i) => <li key={i}>{s}</li>)}</ul>
          </div>
        </div>
      )}

      {result && activeTab === "skill-gap" && result.skillGap && (
        <div style={{ background: "#f8fafc", padding: "16px", borderRadius: "10px", display: "grid", gap: "10px", fontSize: "14px" }}>
          <div><strong>Missing Skills:</strong> {(result.skillGap.missingSkills || []).join(", ") || "None"}</div>
          <div>
            <strong>Learning Topics:</strong>
            <ul>{(result.skillGap.learningTopics || []).map((t, i) => <li key={i}>{t}</li>)}</ul>
          </div>
          <div>
            <strong>4-Week Roadmap:</strong>
            <ul>
              {(result.skillGap.roadmap || []).map((r, i) => (
                <li key={i}><strong>{r.week}:</strong> {r.focus}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {result && activeTab === "recommendations" && (
        <div style={{ display: "grid", gap: "10px" }}>
          {(result.recommendations || []).length === 0 ? (
            <p style={{ color: "#64748b", fontSize: "13px" }}>
              No saved opportunities found yet to recommend from.
            </p>
          ) : (
            result.recommendations.map((rec, i) => (
              <div
                key={rec.id || i}
                style={{
                  padding: "12px",
                  borderRadius: "10px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  fontSize: "13px"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <strong>{rec.role} — {rec.company}</strong>
                  <span style={{ color: "#059669", fontWeight: "700" }}>{rec.matchScore}% match</span>
                </div>
                <div style={{ color: "#64748b", marginTop: "4px" }}>{rec.location}</div>
                <div style={{ marginTop: "4px" }}>{rec.reason}</div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}