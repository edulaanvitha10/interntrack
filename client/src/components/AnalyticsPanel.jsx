import React, { useEffect, useState } from "react";

const STATUS_COLORS = {
  Applied: "#3b82f6",
  "Under Review": "#6366f1",
  Shortlisted: "#8b5cf6",
  "Interview Scheduled": "#f59e0b",
  Interview: "#f59e0b",
  Selected: "#10b981",
  Rejected: "#ef4444",
  Withdrawn: "#64748b"
};

export default function AnalyticsPanel({ apiUrl, token }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await fetch(`${apiUrl}/applications/analytics/summary`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || "Failed to load analytics");
        setData(json);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchAnalytics();
  }, [apiUrl, token]);

  if (loading) {
    return (
      <div style={{ padding: "24px", textAlign: "center", color: "#64748b" }}>
        Loading application analytics...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: "16px", color: "#b91c1c", background: "#fef2f2", borderRadius: "10px" }}>
        {error}
      </div>
    );
  }

  if (!data) return null;

  const statusEntries = Object.entries(data.statusCounts || {}).filter(
    ([, count]) => count > 0
  );
  const totalForPie = statusEntries.reduce((sum, [, c]) => sum + c, 0) || 1;

  // Build CSS conic-gradient pie chart
  let cumulative = 0;
  const gradientStops = statusEntries.map(([status, count]) => {
    const start = (cumulative / totalForPie) * 100;
    cumulative += count;
    const end = (cumulative / totalForPie) * 100;
    return `${STATUS_COLORS[status] || "#94a3b8"} ${start}% ${end}%`;
  });
  const pieBackground =
    gradientStops.length > 0
      ? `conic-gradient(${gradientStops.join(", ")})`
      : "#e2e8f0";

  const maxMonthly = Math.max(
    1,
    ...(data.monthlyApplications || []).map((m) => m.count)
  );

  return (
    <div style={{ display: "grid", gap: "20px" }}>
      {/* KPI Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: "12px"
        }}
      >
        {[
          { label: "Total Applications", value: data.total, color: "#0f172a" },
          { label: "Shortlisted", value: data.shortlisted, color: "#7c3aed" },
          { label: "Interviews", value: data.interviews, color: "#d97706" },
          { label: "Selected", value: data.selected, color: "#059669" },
          { label: "Rejected", value: data.rejected, color: "#dc2626" },
          { label: "Interview Rate", value: `${data.interviewConversionRate}%`, color: "#2563eb" },
          { label: "Selection Rate", value: `${data.selectionConversionRate}%`, color: "#059669" }
        ].map((kpi) => (
          <div
            key={kpi.label}
            style={{
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "16px"
            }}
          >
            <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "6px" }}>
              {kpi.label}
            </div>
            <div style={{ fontSize: "24px", fontWeight: "700", color: kpi.color }}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "16px"
        }}
      >
        {/* Status Pie Chart */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "20px"
          }}
        >
          <h3 style={{ margin: "0 0 16px", fontSize: "16px" }}>
            Application Status Breakdown
          </h3>
          <div style={{ display: "flex", alignItems: "center", gap: "20px", flexWrap: "wrap" }}>
            <div
              style={{
                width: "140px",
                height: "140px",
                borderRadius: "50%",
                background: pieBackground,
                flexShrink: 0
              }}
            />
            <div style={{ display: "grid", gap: "6px", fontSize: "13px" }}>
              {statusEntries.length === 0 ? (
                <span style={{ color: "#64748b" }}>No applications yet.</span>
              ) : (
                statusEntries.map(([status, count]) => (
                  <div key={status} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span
                      style={{
                        width: "10px",
                        height: "10px",
                        borderRadius: "50%",
                        background: STATUS_COLORS[status] || "#94a3b8",
                        display: "inline-block"
                      }}
                    />
                    <span>
                      {status}: <strong>{count}</strong>
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Monthly Applications Bar Chart */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "20px"
          }}
        >
          <h3 style={{ margin: "0 0 16px", fontSize: "16px" }}>
            Monthly Applications
          </h3>
          {(data.monthlyApplications || []).length === 0 ? (
            <p style={{ color: "#64748b", fontSize: "14px" }}>
              No monthly activity yet.
            </p>
          ) : (
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: "12px",
                height: "150px",
                paddingTop: "10px"
              }}
            >
              {data.monthlyApplications.map((m) => (
                <div
                  key={m.month}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    height: "100%",
                    justifyContent: "flex-end"
                  }}
                >
                  <span style={{ fontSize: "12px", fontWeight: "600", marginBottom: "4px" }}>
                    {m.count}
                  </span>
                  <div
                    style={{
                      width: "100%",
                      maxWidth: "38px",
                      height: `${Math.max(12, (m.count / maxMonthly) * 100)}%`,
                      background: "#3b82f6",
                      borderRadius: "6px 6px 0 0"
                    }}
                  />
                  <span style={{ fontSize: "11px", color: "#64748b", marginTop: "6px" }}>
                    {m.month}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Upcoming Deadlines & Recent Activity */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "16px"
        }}
      >
        <div
          style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "20px"
          }}
        >
          <h3 style={{ margin: "0 0 12px", fontSize: "16px" }}>Upcoming Deadlines</h3>
          {(data.upcomingDeadlines || []).length === 0 ? (
            <p style={{ color: "#64748b", fontSize: "13px" }}>No upcoming deadlines set.</p>
          ) : (
            <div style={{ display: "grid", gap: "10px" }}>
              {data.upcomingDeadlines.map((item) => (
                <div
                  key={item._id}
                  style={{
                    padding: "10px",
                    borderRadius: "8px",
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    fontSize: "13px"
                  }}
                >
                  <strong>{item.company}</strong> — {item.role}
                  <div style={{ color: "#dc2626", fontSize: "12px", marginTop: "2px" }}>
                    Due: {new Date(item.deadline).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div
          style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "20px"
          }}
        >
          <h3 style={{ margin: "0 0 12px", fontSize: "16px" }}>Recent Activity</h3>
          {(data.recentActivity || []).length === 0 ? (
            <p style={{ color: "#64748b", fontSize: "13px" }}>No recent activity.</p>
          ) : (
            <div style={{ display: "grid", gap: "10px" }}>
              {data.recentActivity.slice(0, 6).map((act, idx) => (
                <div
                  key={`${act.applicationId}-${idx}`}
                  style={{
                    padding: "8px 10px",
                    borderLeft: `3px solid ${STATUS_COLORS[act.status] || "#3b82f6"}`,
                    background: "#f8fafc",
                    fontSize: "13px"
                  }}
                >
                  <strong>{act.company}</strong> ({act.role}) →{" "}
                  <span style={{ fontWeight: "600" }}>{act.status}</span>
                  <div style={{ color: "#64748b", fontSize: "11px" }}>
                    {new Date(act.changedAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}