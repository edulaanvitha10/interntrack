import React, { useMemo } from "react";

export default function CalendarExportPanel({ applications = [] }) {
  const events = useMemo(() => {
    const list = [];
    applications.forEach((app) => {
      if (app.deadline) {
        list.push({
          type: "Deadline",
          date: new Date(app.deadline),
          company: app.company,
          role: app.role,
          color: "#dc2626"
        });
      }
      if (app.interviewDate) {
        list.push({
          type: "Interview",
          date: new Date(app.interviewDate),
          company: app.company,
          role: app.role,
          color: "#d97706"
        });
      }
    });
    return list.sort((a, b) => a.date - b.date);
  }, [applications]);

  const downloadCSV = () => {
    const headers = ["Company", "Role", "Status", "Application Date", "Location", "Notes"];
    const rows = applications.map((app) => [
      app.company || "",
      app.role || "",
      app.status || "",
      app.appliedDate ? new Date(app.appliedDate).toLocaleDateString() : "",
      app.location || "",
      String(app.notes || "").replace(/\r?\n/g, " ")
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "interntrack-applications.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadPDF = () => {
    const rowsHtml = applications
      .map(
        (app) => `
        <tr>
          <td>${app.company || ""}</td>
          <td>${app.role || ""}</td>
          <td>${app.status || ""}</td>
          <td>${app.appliedDate ? new Date(app.appliedDate).toLocaleDateString() : ""}</td>
          <td>${app.location || ""}</td>
          <td>${app.notes || ""}</td>
        </tr>`
      )
      .join("");

    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`
      <html>
        <head>
          <title>InternTrack Application Report</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; }
            h1 { margin-bottom: 16px; }
            table { width: 100%; border-collapse: collapse; font-size: 13px; }
            th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
            th { background: #f1f5f9; }
          </style>
        </head>
        <body>
          <h1>InternTrack — Application Report</h1>
          <table>
            <thead>
              <tr>
                <th>Company</th>
                <th>Role</th>
                <th>Status</th>
                <th>Application Date</th>
                <th>Location</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <div style={{ display: "grid", gap: "16px" }}>
      <div
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          padding: "20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px"
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: "16px" }}>Export Application Report</h3>
          <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#64748b" }}>
            Download {applications.length} application(s) with status, date, location, and notes.
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            onClick={downloadCSV}
            style={{
              padding: "9px 14px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              background: "#fff",
              cursor: "pointer",
              fontWeight: "600"
            }}
          >
            Download CSV
          </button>
          <button
            onClick={downloadPDF}
            style={{
              padding: "9px 14px",
              borderRadius: "8px",
              border: "none",
              background: "#2563eb",
              color: "#fff",
              cursor: "pointer",
              fontWeight: "600"
            }}
          >
            Download PDF
          </button>
        </div>
      </div>

      <div
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          padding: "20px"
        }}
      >
        <h3 style={{ margin: "0 0 12px", fontSize: "16px" }}>
          Upcoming Interviews & Deadlines
        </h3>
        {events.length === 0 ? (
          <p style={{ color: "#64748b", fontSize: "13px" }}>
            No deadlines or interview dates scheduled yet. Add a deadline or interview date to any application to see it here.
          </p>
        ) : (
          <div style={{ display: "grid", gap: "10px" }}>
            {events.map((ev, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "12px",
                  borderRadius: "8px",
                  background: "#f8fafc",
                  borderLeft: `4px solid ${ev.color}`
                }}
              >
                <div>
                  <strong>{ev.company}</strong> — {ev.role}
                  <div style={{ fontSize: "12px", color: ev.color, fontWeight: "600" }}>
                    {ev.type}
                  </div>
                </div>
                <div style={{ fontSize: "13px", fontWeight: "600" }}>
                  {ev.date.toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}