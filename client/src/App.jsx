import { useEffect, useState } from "react";
import "./App.css";
import AnalyticsPanel from "./components/AnalyticsPanel";
import ResumeAnalyzerPanel from "./components/ResumeAnalyzerPanel";
import CalendarExportPanel from "./components/CalendarExportPanel";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const emptyForm = {
  company: "",
  role: "",
  location: "",
  status: "Applied",
  jobLink: "",
  notes: ""
};

function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user") || "null")
  );

  const [authMode, setAuthMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [resetToken, setResetToken] = useState(
    new URLSearchParams(window.location.search).get("resetToken") || ""
  );
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetConfirmPassword, setResetConfirmPassword] = useState("");

  const [editName, setEditName] = useState("");
  const [editTargetRole, setEditTargetRole] = useState("");
  const [editSkills, setEditSkills] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editResumeText, setEditResumeText] = useState("");
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  const [applications, setApplications] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [selectedOpportunity, setSelectedOpportunity] = useState(null);
  const [savedInternships, setSavedInternships] = useState([]);

  const [activePage, setActivePage] = useState("Dashboard");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(emptyForm);

  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [opportunityPage, setOpportunityPage] = useState(1);
  const [hasMoreOpportunities, setHasMoreOpportunities] = useState(false);

  const [appSearch, setAppSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // AI Career Copilot state
  const [aiModal, setAiModal] = useState({
    open: false,
    mode: "fit",
    target: null,
    loading: false,
    result: null,
    error: ""
  });

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const showNotice = (msg) => {
    setSuccessMessage(msg);
    setTimeout(() => {
      setSuccessMessage((prev) => (prev === msg ? "" : prev));
    }, 3500);
  };

  // LOGOUT
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken(null);
    setUser(null);
    setApplications([]);
    setOpportunities([]);
    setSavedInternships([]);
    setSelectedOpportunity(null);
    setIsEditingProfile(false);
    setShowPasswordForm(false);
    setAiModal({
      open: false,
      mode: "fit",
      target: null,
      loading: false,
      result: null,
      error: ""
    });
    setActivePage("Dashboard");
  };

  // API REQUEST
  const apiRequest = async (endpoint, options = {}) => {
    const response = await fetch(`${API}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers
      }
    });

    const data = await response.json();

    if (response.status === 401) {
      logout();
      throw new Error("Session expired. Please log in again.");
    }

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong");
    }

    return data;
  };

  // LOGIN
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const response = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      setToken(data.token);
      setUser(data.user);
      setPassword("");
    } catch (err) {
      setError(err.message);
    }
  };

  // REGISTER
  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    try {
      const regResponse = await fetch(`${API}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ name, email, password })
      });

      const regData = await regResponse.json();

      if (!regResponse.ok) {
        throw new Error(regData.message || "Registration failed");
      }

      const loginResponse = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
      });

      const loginData = await loginResponse.json();

      if (!loginResponse.ok) {
        setAuthMode("login");
        showNotice("Account created! Please log in.");
        return;
      }

      localStorage.setItem("token", loginData.token);
      localStorage.setItem("user", JSON.stringify(loginData.user));

      setToken(loginData.token);
      setUser(loginData.user);
      setName("");
      setPassword("");
    } catch (err) {
      setError(err.message);
    }
  };

  // FORGOT PASSWORD - SEND RESET LINK
  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const response = await fetch(`${API}/auth/forgot-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to send reset link");
      }

      showNotice(data.message || "Password reset link sent to your email!");
      setAuthMode("login");
    } catch (err) {
      setError(err.message);
    }
  };

  // RESET PASSWORD USING TOKEN
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");

    if (resetNewPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (resetNewPassword !== resetConfirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      const response = await fetch(`${API}/auth/reset-password/${resetToken}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ newPassword: resetNewPassword })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to reset password");
      }

      showNotice(data.message || "Password reset successful! Please log in.");
      setResetToken("");
      setResetNewPassword("");
      setResetConfirmPassword("");
      window.history.replaceState({}, document.title, window.location.pathname);
      setAuthMode("login");
    } catch (err) {
      setError(err.message);
    }
  };

  // FETCH LATEST PROFILE
  const fetchProfile = async () => {
    try {
      const data = await apiRequest("/auth/profile");
      if (data.user) {
        setUser(data.user);
        localStorage.setItem("user", JSON.stringify(data.user));
      }
    } catch (err) {
      console.error("Profile refresh error:", err.message);
    }
  };

  // UPDATE PROFILE
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const data = await apiRequest("/auth/profile", {
        method: "PUT",
        body: JSON.stringify({
          name: editName.trim(),
          targetRole: editTargetRole.trim(),
          skills: editSkills.trim(),
          bio: editBio.trim(),
          resumeText: editResumeText.trim()
        })
      });

      setUser(data.user);
      localStorage.setItem("user", JSON.stringify(data.user));

      setIsEditingProfile(false);
      showNotice("Profile updated successfully!");
    } catch (err) {
      setError(err.message);
    }
  };

  // CHANGE PASSWORD
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError("");

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match!");
      return;
    }

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters!");
      return;
    }

    try {
      const data = await apiRequest("/auth/change-password", {
        method: "PUT",
        body: JSON.stringify({
          currentPassword,
          newPassword
        })
      });

      showNotice(data.message || "Password changed successfully!");

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordForm(false);
    } catch (err) {
      setError(err.message);
    }
  };

  // FETCH APPLICATIONS
  const fetchApplications = async () => {
    try {
      const data = await apiRequest("/applications");
      setApplications(data);
    } catch (err) {
      setError(err.message);
    }
  };

  // FETCH SAVED INTERNSHIPS
  const fetchSavedInternships = async () => {
    try {
      const data = await apiRequest("/saved-internships");

      if (Array.isArray(data.saved)) {
        setSavedInternships(data.saved);
      } else {
        setSavedInternships([]);
      }
    } catch (error) {
      console.error("Error fetching saved internships:", error);
      setSavedInternships([]);
    }
  };

  // SAVE INTERNSHIP
  const saveInternship = async (opportunity) => {
    setError("");
    try {
      await apiRequest("/saved-internships", {
        method: "POST",
        body: JSON.stringify({
          opportunityId: String(opportunity.id),
          company: opportunity.company,
          role: opportunity.title,
          location: opportunity.city || "",
          jobLink: opportunity.url || "",
          skills: opportunity.skills || ""
        })
      });

      showNotice("Internship saved successfully!");
      await fetchSavedInternships();
    } catch (err) {
      setError(err.message);
    }
  };

  // REMOVE SAVED INTERNSHIP
  const removeSavedInternship = async (id) => {
    if (!window.confirm("Remove this internship from saved list?")) {
      return;
    }

    try {
      await apiRequest(`/saved-internships/${id}`, {
        method: "DELETE"
      });

      await fetchSavedInternships();
      showNotice("Internship removed from saved list.");
    } catch (err) {
      setError(err.message);
    }
  };

  // FETCH LIVE OPPORTUNITIES
  const fetchOpportunities = async (filters = {}, append = false) => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();

      const currentSearch = filters.search ?? search;
      const currentLocation = filters.location ?? locationFilter;
      const targetPage = filters.page ?? 1;

      if (currentSearch.trim()) {
        params.append("search", currentSearch.trim());
      }

      if (currentLocation.trim()) {
        params.append("location", currentLocation.trim());
      }

      params.append("page", String(targetPage));

      const query = params.toString();

      const data = await apiRequest(
        `/opportunities/live${query ? `?${query}` : ""}`
      );

      const incoming = data.opportunities || [];
      setOpportunities((prev) => (append ? [...prev, ...incoming] : incoming));
      setOpportunityPage(targetPage);
      setHasMoreOpportunities(Boolean(data.hasMore));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // OPEN AI CAREER COPILOT
  const openAiCopilot = async (item, mode = "fit") => {
    const target = {
      company: item.company || "",
      role: item.title || item.role || "",
      skills: item.skills || item.notes || "",
      description: item.description || item.notes || "",
      notes: item.notes || ""
    };

    setAiModal({
      open: true,
      mode,
      target,
      loading: true,
      result: null,
      error: ""
    });

    try {
      if (mode === "fit") {
        const data = await apiRequest("/ai/analyze-fit", {
          method: "POST",
          body: JSON.stringify(target)
        });
        setAiModal((prev) => ({
          ...prev,
          loading: false,
          result: data.analysis
        }));
      } else if (mode === "cover-letter") {
        const data = await apiRequest("/ai/cover-letter", {
          method: "POST",
          body: JSON.stringify(target)
        });
        setAiModal((prev) => ({
          ...prev,
          loading: false,
          result: data.coverLetter
        }));
      } else if (mode === "interview") {
        const data = await apiRequest("/ai/interview-prep", {
          method: "POST",
          body: JSON.stringify(target)
        });
        setAiModal((prev) => ({
          ...prev,
          loading: false,
          result: data.prep
        }));
      }
    } catch (err) {
      setAiModal((prev) => ({
        ...prev,
        loading: false,
        error: err.message
      }));
    }
  };

  const closeAiCopilot = () => {
    setAiModal({
      open: false,
      mode: "fit",
      target: null,
      loading: false,
      result: null,
      error: ""
    });
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      showNotice("Copied to clipboard!");
    } catch {
      setError("Unable to copy text automatically.");
    }
  };

  // LOAD DATA AFTER LOGIN
  useEffect(() => {
    if (token) {
      fetchProfile();
      fetchApplications();
      fetchSavedInternships();
    }
  }, [token]);

  // LOAD OPPORTUNITIES
  useEffect(() => {
    if (token && activePage === "Find Internships") {
      fetchOpportunities({ page: 1 }, false);
    }
  }, [token, activePage]);

  // RESET FORM
  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  // OPEN ADD FORM
  const openAddForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
    setActivePage("Add Internship");
    setSelectedOpportunity(null);
    setError("");
  };

  // ADD OR UPDATE APPLICATION
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      if (editingId) {
        await apiRequest(`/applications/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(form)
        });
        showNotice("Application updated!");
      } else {
        await apiRequest("/applications", {
          method: "POST",
          body: JSON.stringify(form)
        });
        showNotice("Application added!");
      }

      resetForm();
      setActivePage("My Applications");

      await fetchApplications();
    } catch (err) {
      setError(err.message);
    }
  };

  // QUICK INLINE STATUS CHANGE
  const handleStatusChange = async (id, newStatus) => {
    setError("");
    try {
      await apiRequest(`/applications/${id}`, {
        method: "PUT",
        body: JSON.stringify({ status: newStatus })
      });
      await fetchApplications();
      showNotice(`Status updated to ${newStatus}`);
    } catch (err) {
      setError(err.message);
    }
  };

  // EDIT APPLICATION
  const handleEdit = (application) => {
    setForm({
      company: application.company,
      role: application.role,
      location: application.location || "",
      status: application.status,
      jobLink: application.jobLink || "",
      notes: application.notes || ""
    });

    setEditingId(application._id);
    setShowForm(true);
    setActivePage("Add Internship");
    setError("");
  };

  // DELETE APPLICATION
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this application?")) {
      return;
    }

    try {
      await apiRequest(`/applications/${id}`, {
        method: "DELETE"
      });

      await fetchApplications();
      showNotice("Application deleted.");
    } catch (err) {
      setError(err.message);
    }
  };

  // TRACK LIVE OR SAVED INTERNSHIP
  const trackInternship = async (opportunity) => {
    setError("");
    const roleTitle = opportunity.title || opportunity.role;
    const isAlreadyTracked = applications.some(
      (app) =>
        app.company.toLowerCase() === opportunity.company.toLowerCase() &&
        app.role.toLowerCase() === roleTitle.toLowerCase()
    );

    if (isAlreadyTracked) {
      showNotice("This internship is already in My Applications.");
      return;
    }

    try {
      await apiRequest("/applications", {
        method: "POST",
        body: JSON.stringify({
          company: opportunity.company,
          role: roleTitle,
          location: opportunity.city || opportunity.location || "",
          status: "Applied",
          jobLink: opportunity.url || opportunity.jobLink || "",
          notes: opportunity.skills || ""
        })
      });

      await fetchApplications();
      showNotice("Internship added to My Applications!");
    } catch (err) {
      setError(err.message);
    }
  };

  // APPLICATION COUNTS & FILTERED LIST
  const count = (status) =>
    applications.filter((a) => a.status === status).length;

  const interviewRate =
    applications.length > 0
      ? Math.round(
          ((count("Interview") +
            count("Interview Scheduled") +
            count("Selected")) /
            applications.length) *
            100
        )
      : 0;

  const activeInterviewApp = applications.find(
    (app) =>
      app.status === "Interview" || app.status === "Interview Scheduled"
  );

  const filteredApplications = applications.filter((app) => {
    const matchesStatus =
      statusFilter === "All" || app.status === statusFilter;
    const q = appSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      app.company.toLowerCase().includes(q) ||
      app.role.toLowerCase().includes(q) ||
      (app.location && app.location.toLowerCase().includes(q));
    return matchesStatus && matchesQuery;
  });

  const isOpportunitySaved = (opportunity) =>
    savedInternships.some(
      (item) => String(item.opportunityId) === String(opportunity.id)
    );

  const isOpportunityTracked = (company, roleTitle) =>
    applications.some(
      (app) =>
        app.company.toLowerCase() === company.toLowerCase() &&
        app.role.toLowerCase() === roleTitle.toLowerCase()
    );

  // SIDEBAR ITEMS
  const navItems = [
    { name: "Dashboard", icon: "⊞" },
    { name: "My Applications", icon: "▤" },
    { name: "Find Internships", icon: "⌕" },
    { name: "Saved Internships", icon: "★" },
    { name: "AI Career Tools", icon: "✦" },
    { name: "Add Internship", icon: "+" },
    { name: "Profile", icon: "◉" }
  ];

  // LOGIN / REGISTER / FORGOT / RESET PASSWORD PAGE
  if (!token) {
    // 1. Reset Password screen (when opened from the email link ?resetToken=...)
    if (resetToken) {
      return (
        <div className="login-container">
          <form onSubmit={handleResetPassword} className="login-card">
            <h1>InternTrack</h1>
            <p>Set your new password.</p>

            {error && <p className="error">{error}</p>}
            {successMessage && <p className="success-msg">{successMessage}</p>}

            <input
              type="password"
              placeholder="New Password (min 8 characters)"
              value={resetNewPassword}
              onChange={(e) => setResetNewPassword(e.target.value)}
              required
            />

            <input
              type="password"
              placeholder="Confirm New Password"
              value={resetConfirmPassword}
              onChange={(e) => setResetConfirmPassword(e.target.value)}
              required
            />

            <button type="submit">Reset Password</button>

            <p className="auth-switch">
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setResetToken("");
                  window.history.replaceState(
                    {},
                    document.title,
                    window.location.pathname
                  );
                  setAuthMode("login");
                  setError("");
                }}
              >
                Back to Login
              </button>
            </p>
          </form>
        </div>
      );
    }

    // 2. Login / Register / Forgot Password screen
    return (
      <div className="login-container">
        <form
          onSubmit={
            authMode === "login"
              ? handleLogin
              : authMode === "register"
              ? handleRegister
              : handleForgotPassword
          }
          className="login-card"
        >
          <h1>InternTrack</h1>
          <p>
            {authMode === "login"
              ? "Track your internship journey."
              : authMode === "register"
              ? "Create your InternTrack account."
              : "Enter your email to receive a reset link."}
          </p>

          {error && <p className="error">{error}</p>}
          {successMessage && <p className="success-msg">{successMessage}</p>}

          {authMode === "register" && (
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          {authMode !== "forgot" && (
            <input
              type="password"
              placeholder={
                authMode === "register"
                  ? "Password (min 8 characters)"
                  : "Password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          )}

          {authMode === "login" && (
            <p
              className="auth-switch"
              style={{ textAlign: "right", marginTop: "-6px" }}
            >
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setAuthMode("forgot");
                  setError("");
                }}
              >
                Forgot password?
              </button>
            </p>
          )}

          <button type="submit">
            {authMode === "login"
              ? "Login"
              : authMode === "register"
              ? "Create Account"
              : "Send Reset Link"}
          </button>

          <p className="auth-switch">
            {authMode === "login" ? (
              <>
                New to InternTrack?{" "}
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    setAuthMode("register");
                    setError("");
                  }}
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Remember your password?{" "}
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    setAuthMode("login");
                    setError("");
                  }}
                >
                  Sign in
                </button>
              </>
            )}
          </p>
        </form>
      </div>
    );
  }

  const pageHeading = selectedOpportunity
    ? "Internship Details"
    : activePage === "Add Internship" && editingId
    ? "Edit Application"
    : activePage;

  return (
    <div className="dashboard">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <h2>InternTrack</h2>

        <p className="menu-label">MENU</p>

        <nav className="sidebar-menu">
          {navItems.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${
                activePage === item.name ? "active" : ""
              }`}
              onClick={() => {
                if (item.name === "Add Internship") {
                  openAddForm();
                } else {
                  resetForm();
                  setSelectedOpportunity(null);
                  setActivePage(item.name);
                  setError("");

                  if (item.name === "Saved Internships") {
                    fetchSavedInternships();
                  }
                }
              }}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="avatar">
              {user?.name?.charAt(0).toUpperCase() || "U"}
            </div>

            <span>{user?.name || "User"}</span>
          </div>

          <button className="logout-button" onClick={logout}>
            Logout
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">
        <header>
          <div>
            <p className="breadcrumb">
              Workspace / <strong>{pageHeading}</strong>
            </p>

            <h1>{pageHeading}</h1>

            <p>Welcome, {user?.name || "User"}!</p>
          </div>

          {(activePage !== "Add Internship" || editingId) && (
            <button onClick={openAddForm}>+ Add Internship</button>
          )}
        </header>

        {error && <p className="error">{error}</p>}
        {successMessage && <p className="success-msg">{successMessage}</p>}

        {/* DASHBOARD */}
        {activePage === "Dashboard" && (
          <>
            <section className="stats">
              <div className="stat-card">
                <h3>Total Applications</h3>
                <h2>{applications.length}</h2>
              </div>

              <div className="stat-card">
                <h3>Applied</h3>
                <h2>{count("Applied")}</h2>
              </div>

              <div className="stat-card">
                <h3>Interviews</h3>
                <h2>{count("Interview") + count("Interview Scheduled")}</h2>
              </div>

              <div className="stat-card">
                <h3>Selected</h3>
                <h2>{count("Selected")}</h2>
              </div>
            </section>

            {/* NEW ANALYTICS CHARTS & CONVERSION PANEL */}
            <section style={{ marginBottom: "24px" }}>
              <AnalyticsPanel apiUrl={API} token={token} />
            </section>

            {/* AI PIPELINE INSIGHTS */}
            <section className="ai-insights-banner">
              <div>
                <span className="ai-pill">AI Career Copilot</span>
                <h3>
                  Pipeline Conversion Rate: <strong>{interviewRate}%</strong>
                </h3>
                <p>
                  {!user?.skills
                    ? "Add your technical skills and resume summary in Profile to unlock tailored AI match scores and cover letters."
                    : activeInterviewApp
                    ? `You have an active interview with ${activeInterviewApp.company} (${activeInterviewApp.role}). Launch AI Interview Prep to practice role-specific questions.`
                    : savedInternships.length > 0
                    ? `You have ${savedInternships.length} saved internship(s). Run AI Fit Analysis to prioritize your strongest matches.`
                    : "Explore Find Internships and use AI Fit Analysis to see how well your skills match live openings."}
                </p>
              </div>

              <div className="ai-banner-actions">
                {!user?.skills ? (
                  <button onClick={() => setActivePage("Profile")}>
                    Complete AI Profile
                  </button>
                ) : activeInterviewApp ? (
                  <button
                    onClick={() =>
                      openAiCopilot(activeInterviewApp, "interview")
                    }
                  >
                    Prep Interview
                  </button>
                ) : (
                  <button onClick={() => setActivePage("AI Career Tools")}>
                    Open AI Tools
                  </button>
                )}
              </div>
            </section>

            <section className="applications">
              <div className="section-heading">
                <div>
                  <h2>Recent Applications</h2>
                  <p>Your latest internship applications.</p>
                </div>

                <button
                  className="text-button"
                  onClick={() => setActivePage("My Applications")}
                >
                  View all →
                </button>
              </div>

              {applications.length === 0 ? (
                <p>No applications yet. Start tracking your journey!</p>
              ) : (
                applications.slice(0, 5).map((application) => (
                  <ApplicationCard
                    key={application._id}
                    application={application}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    onStatusChange={handleStatusChange}
                    onOpenAi={openAiCopilot}
                  />
                ))
              )}
            </section>
          </>
        )}

        {/* AI CAREER TOOLS */}
        {activePage === "AI Career Tools" && (
          <section className="applications">
            <div className="section-heading">
              <div>
                <h2>AI Resume Analyzer, Skill Gap & Recommendations</h2>
                <p>
                  Analyze your resume, identify skill gaps, and get tailored
                  internship recommendations powered by Gemini.
                </p>
              </div>
            </div>
            <ResumeAnalyzerPanel apiUrl={API} token={token} />
          </section>
        )}

        {/* MY APPLICATIONS */}
        {activePage === "My Applications" && (
          <section className="applications">
            <div className="section-heading">
              <div>
                <h2>All Applications ({filteredApplications.length})</h2>
                <p>Your complete internship application history.</p>
              </div>
            </div>

            {/* NEW CALENDAR & CSV/PDF EXPORT PANEL */}
            <div style={{ marginBottom: "20px" }}>
              <CalendarExportPanel applications={applications} />
            </div>

            <div className="app-filter-bar">
              <input
                type="text"
                placeholder="Filter by company, role, or location..."
                value={appSearch}
                onChange={(e) => setAppSearch(e.target.value)}
              />

              <div className="status-tabs">
                {[
                  "All",
                  "Applied",
                  "Under Review",
                  "Shortlisted",
                  "Interview Scheduled",
                  "Interview",
                  "Selected",
                  "Rejected",
                  "Withdrawn"
                ].map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`status-tab ${
                      statusFilter === status ? "active" : ""
                    }`}
                    onClick={() => setStatusFilter(status)}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {filteredApplications.length === 0 ? (
              <p>
                {applications.length === 0
                  ? "No applications found. Add your first internship!"
                  : "No applications match your current filter."}
              </p>
            ) : (
              filteredApplications.map((application) => (
                <ApplicationCard
                  key={application._id}
                  application={application}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onStatusChange={handleStatusChange}
                  onOpenAi={openAiCopilot}
                />
              ))
            )}
          </section>
        )}

        {/* ADD / EDIT INTERNSHIP */}
        {activePage === "Add Internship" && showForm && (
          <form className="application-form" onSubmit={handleSubmit}>
            <h2>{editingId ? "Edit Application" : "Add New Internship"}</h2>

            <input
              placeholder="Company Name"
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              required
            />

            <input
              placeholder="Job Role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              required
            />

            <input
              placeholder="Location"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />

            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option>Applied</option>
              <option>Under Review</option>
              <option>Shortlisted</option>
              <option>Interview Scheduled</option>
              <option>Interview</option>
              <option>Selected</option>
              <option>Rejected</option>
              <option>Withdrawn</option>
            </select>

            <input
              placeholder="Job Link"
              value={form.jobLink}
              onChange={(e) => setForm({ ...form, jobLink: e.target.value })}
            />

            <textarea
              placeholder="Notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />

            <button type="submit">
              {editingId ? "Update Application" : "Save Application"}
            </button>

            <button
              type="button"
              onClick={() => {
                resetForm();
                setActivePage("Dashboard");
              }}
            >
              Cancel
            </button>
          </form>
        )}

        {/* FIND INTERNSHIPS */}
        {activePage === "Find Internships" && !selectedOpportunity && (
          <section className="applications">
            <h2>Discover Internships</h2>

            <p>Find opportunities that match your career interests.</p>

            <div className="internship-filters">
              <input
                type="text"
                placeholder="Search company, role or skills..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    fetchOpportunities({ page: 1 }, false);
                  }
                }}
              />

              <input
                type="text"
                placeholder="Location"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    fetchOpportunities({ page: 1 }, false);
                  }
                }}
              />

              <button onClick={() => fetchOpportunities({ page: 1 }, false)}>
                Search
              </button>

              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setLocationFilter("");
                  fetchOpportunities(
                    {
                      search: "",
                      location: "",
                      page: 1
                    },
                    false
                  );
                }}
              >
                Clear Filters
              </button>
            </div>

            {loading && opportunities.length === 0 ? (
              <p>Loading opportunities...</p>
            ) : opportunities.length === 0 ? (
              <p>No internships found. Try different filters.</p>
            ) : (
              <>
                <div className="opportunity-grid">
                  {opportunities.map((opportunity) => {
                    const alreadySaved = isOpportunitySaved(opportunity);
                    const alreadyTracked = isOpportunityTracked(
                      opportunity.company,
                      opportunity.title
                    );

                    return (
                      <div className="opportunity-card" key={opportunity.id}>
                        <h3>{opportunity.company}</h3>

                        <h4>{opportunity.title}</h4>

                        <p>
                          Location:{" "}
                          {opportunity.city || "Location not specified"}
                        </p>

                        <p>Type: {opportunity.type || "Internship"}</p>

                        <p>
                          Skills: {opportunity.skills || "Skills not specified"}
                        </p>

                        <p>Posted: {opportunity.posted || "Not specified"}</p>

                        <div className="opportunity-actions">
                          <button
                            onClick={() => setSelectedOpportunity(opportunity)}
                          >
                            View Details
                          </button>

                          <button
                            className="btn-ai"
                            onClick={() => openAiCopilot(opportunity, "fit")}
                          >
                            AI Fit
                          </button>

                          <button
                            disabled={alreadySaved}
                            className={alreadySaved ? "btn-muted" : ""}
                            onClick={() => saveInternship(opportunity)}
                          >
                            {alreadySaved ? "Saved" : "Save"}
                          </button>

                          <button
                            disabled={alreadyTracked}
                            className={alreadyTracked ? "btn-muted" : ""}
                            onClick={() => trackInternship(opportunity)}
                          >
                            {alreadyTracked ? "Tracked" : "+ Track"}
                          </button>

                          {opportunity.url && (
                            <a
                              href={opportunity.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Apply Now →
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {hasMoreOpportunities && (
                  <div className="load-more-wrap">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        fetchOpportunities({ page: opportunityPage + 1 }, true)
                      }
                    >
                      {loading ? "Loading..." : "Load More Internships"}
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* SAVED INTERNSHIPS */}
        {activePage === "Saved Internships" && (
          <section className="applications">
            <h2>My Saved Internships</h2>

            <p>Internships you have bookmarked for later.</p>

            {savedInternships.length === 0 ? (
              <p>You haven't saved any internships yet.</p>
            ) : (
              <div className="opportunity-grid">
                {savedInternships.map((internship) => {
                  const alreadyTracked = isOpportunityTracked(
                    internship.company,
                    internship.role
                  );

                  return (
                    <div className="opportunity-card" key={internship._id}>
                      <h3>{internship.company}</h3>

                      <h4>{internship.role}</h4>

                      <p>
                        Location:{" "}
                        {internship.location || "Location not specified"}
                      </p>

                      <p>
                        Skills: {internship.skills || "Skills not specified"}
                      </p>

                      <div className="opportunity-actions">
                        <button
                          className="btn-ai"
                          onClick={() => openAiCopilot(internship, "fit")}
                        >
                          AI Fit
                        </button>

                        <button
                          className="btn-ai"
                          onClick={() =>
                            openAiCopilot(internship, "cover-letter")
                          }
                        >
                          AI Cover Letter
                        </button>

                        <button
                          disabled={alreadyTracked}
                          className={alreadyTracked ? "btn-muted" : ""}
                          onClick={() => trackInternship(internship)}
                        >
                          {alreadyTracked ? "Tracked" : "+ Track Internship"}
                        </button>

                        {internship.jobLink && (
                          <a
                            href={internship.jobLink}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Apply Now →
                          </a>
                        )}

                        <button
                          className="btn-danger"
                          onClick={() => removeSavedInternship(internship._id)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* INTERNSHIP DETAILS */}
        {activePage === "Find Internships" && selectedOpportunity && (
          <section className="applications internship-details">
            <button
              className="text-button"
              onClick={() => setSelectedOpportunity(null)}
            >
              ← Back to Internships
            </button>

            <h2>{selectedOpportunity.company}</h2>

            <h3>{selectedOpportunity.title}</h3>

            <p>
              Location: {selectedOpportunity.city || "Location not specified"}
            </p>

            <p>Type: {selectedOpportunity.type || "Internship"}</p>

            <p>Skills: {selectedOpportunity.skills || "Not specified"}</p>

            <p>Posted: {selectedOpportunity.posted || "Not specified"}</p>

            <p>
              Experience:{" "}
              {selectedOpportunity.experienceYears || "Not specified"}
            </p>

            <h3>Job Description</h3>

            <p>
              {selectedOpportunity.description ||
                "Job description is available on the original listing."}
            </p>

            <div className="opportunity-actions">
              <button
                className="btn-ai"
                onClick={() => openAiCopilot(selectedOpportunity, "fit")}
              >
                AI Fit Analysis
              </button>

              <button
                className="btn-ai"
                onClick={() =>
                  openAiCopilot(selectedOpportunity, "cover-letter")
                }
              >
                AI Cover Letter
              </button>

              <button
                disabled={isOpportunitySaved(selectedOpportunity)}
                className={
                  isOpportunitySaved(selectedOpportunity) ? "btn-muted" : ""
                }
                onClick={() => saveInternship(selectedOpportunity)}
              >
                {isOpportunitySaved(selectedOpportunity) ? "Saved" : "Save"}
              </button>

              <button
                disabled={isOpportunityTracked(
                  selectedOpportunity.company,
                  selectedOpportunity.title
                )}
                className={
                  isOpportunityTracked(
                    selectedOpportunity.company,
                    selectedOpportunity.title
                  )
                    ? "btn-muted"
                    : ""
                }
                onClick={() => trackInternship(selectedOpportunity)}
              >
                {isOpportunityTracked(
                  selectedOpportunity.company,
                  selectedOpportunity.title
                )
                  ? "Tracked"
                  : "+ Track Internship"}
              </button>

              {selectedOpportunity.url && (
                <a
                  href={selectedOpportunity.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Apply Now →
                </a>
              )}
            </div>
          </section>
        )}

        {/* PROFILE */}
        {activePage === "Profile" && (
          <section className="applications profile-section">
            <h2>My Profile</h2>

            <div className="profile-avatar">
              {user?.name?.charAt(0).toUpperCase() || "U"}
            </div>

            {!isEditingProfile ? (
              <>
                <div className="profile-detail">
                  <span>Full Name</span>
                  <strong>{user?.name || "Not available"}</strong>
                </div>

                <div className="profile-detail">
                  <span>Email Address</span>
                  <strong>{user?.email || "Not available"}</strong>
                </div>

                <div className="profile-detail">
                  <span>Target Role</span>
                  <strong>{user?.targetRole || "Not set yet"}</strong>
                </div>

                <div className="profile-detail">
                  <span>Technical Skills</span>
                  <strong>{user?.skills || "Not set yet"}</strong>
                </div>

                <div className="profile-detail">
                  <span>Bio</span>
                  <strong>{user?.bio || "Not set yet"}</strong>
                </div>

                <div className="profile-detail">
                  <span>
                    Resume / Experience Summary (Used by AI Copilot)
                  </span>
                  <strong>{user?.resumeText || "Not set yet"}</strong>
                </div>

                <div className="profile-detail">
                  <span>Total Applications</span>
                  <strong>{applications.length}</strong>
                </div>

                <div className="profile-actions">
                  <button
                    onClick={() => {
                      setEditName(user?.name || "");
                      setEditTargetRole(user?.targetRole || "");
                      setEditSkills(user?.skills || "");
                      setEditBio(user?.bio || "");
                      setEditResumeText(user?.resumeText || "");
                      setIsEditingProfile(true);
                    }}
                  >
                    Edit Career Profile
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowPasswordForm(!showPasswordForm)}
                  >
                    Change Password
                  </button>

                  <button className="logout-button" onClick={logout}>
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={handleUpdateProfile} className="application-form">
                <h2>Edit Career Profile</h2>

                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Full Name"
                  required
                />

                <input
                  type="text"
                  value={editTargetRole}
                  onChange={(e) => setEditTargetRole(e.target.value)}
                  placeholder="Target Role (e.g., Full Stack Developer Intern)"
                />

                <input
                  type="text"
                  className="span-full"
                  value={editSkills}
                  onChange={(e) => setEditSkills(e.target.value)}
                  placeholder="Skills (comma-separated, e.g., React, Node.js, MongoDB, Python)"
                />

                <textarea
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Short bio (degree, graduation year, interests)"
                />

                <textarea
                  value={editResumeText}
                  onChange={(e) => setEditResumeText(e.target.value)}
                  placeholder="Paste key projects, achievements, or resume summary for AI Fit & Cover Letter generation"
                />

                <button type="submit">Save Changes</button>

                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                >
                  Cancel
                </button>
              </form>
            )}

            {/* CHANGE PASSWORD FORM */}
            {showPasswordForm && (
              <form
                className="application-form"
                onSubmit={handleChangePassword}
              >
                <h2>Change Password</h2>

                <input
                  type="password"
                  placeholder="Current Password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />

                <input
                  type="password"
                  placeholder="New Password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />

                <input
                  type="password"
                  placeholder="Confirm New Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />

                <button type="submit">Update Password</button>

                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordForm(false);
                    setCurrentPassword("");
                    setNewPassword("");
                    setConfirmPassword("");
                  }}
                >
                  Cancel
                </button>
              </form>
            )}
          </section>
        )}
      </main>

      {/* AI CAREER COPILOT MODAL */}
      {aiModal.open && aiModal.target && (
        <div className="ai-modal-backdrop" onClick={closeAiCopilot}>
          <div className="ai-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ai-modal-header">
              <div>
                <span className="ai-pill">AI Career Copilot</span>
                <h2>
                  {aiModal.target.role} — {aiModal.target.company}
                </h2>
              </div>

              <button
                type="button"
                className="ai-close-btn"
                onClick={closeAiCopilot}
              >
                ✕
              </button>
            </div>

            <div className="ai-mode-tabs">
              <button
                type="button"
                className={`status-tab ${
                  aiModal.mode === "fit" ? "active" : ""
                }`}
                onClick={() => openAiCopilot(aiModal.target, "fit")}
              >
                Fit Analysis
              </button>

              <button
                type="button"
                className={`status-tab ${
                  aiModal.mode === "cover-letter" ? "active" : ""
                }`}
                onClick={() => openAiCopilot(aiModal.target, "cover-letter")}
              >
                Cover Letter
              </button>

              <button
                type="button"
                className={`status-tab ${
                  aiModal.mode === "interview" ? "active" : ""
                }`}
                onClick={() => openAiCopilot(aiModal.target, "interview")}
              >
                Interview Prep
              </button>
            </div>

            <div className="ai-modal-body">
              {aiModal.loading && (
                <p className="ai-loading">
                  Analyzing role and generating personalized insights...
                </p>
              )}

              {aiModal.error && <p className="error">{aiModal.error}</p>}

              {!aiModal.loading &&
                !aiModal.error &&
                aiModal.mode === "fit" &&
                aiModal.result && (
                  <div className="ai-fit-view">
                    <div className="ai-score-card">
                      <div>
                        <span>Estimated Match Score</span>
                        <h3>{aiModal.result.matchScore}%</h3>
                      </div>
                      <p>{aiModal.result.summary}</p>
                    </div>

                    <div className="ai-skill-columns">
                      <div>
                        <h4>Matching Skills</h4>
                        {aiModal.result.matchingSkills?.length > 0 ? (
                          <div className="ai-chip-group">
                            {aiModal.result.matchingSkills.map((s) => (
                              <span key={s} className="ai-chip match">
                                {s}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p>No direct keyword matches yet.</p>
                        )}
                      </div>

                      <div>
                        <h4>Skills to Highlight / Build</h4>
                        {aiModal.result.missingSkills?.length > 0 ? (
                          <div className="ai-chip-group">
                            {aiModal.result.missingSkills.map((s) => (
                              <span key={s} className="ai-chip gap">
                                {s}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p>Strong coverage across listed skills.</p>
                        )}
                      </div>
                    </div>

                    <h4>Resume Tailoring Tips</h4>
                    <ul className="ai-list">
                      {(aiModal.result.resumeTips || []).map((tip, idx) => (
                        <li key={idx}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}

              {!aiModal.loading &&
                !aiModal.error &&
                aiModal.mode === "cover-letter" &&
                typeof aiModal.result === "string" && (
                  <div className="ai-letter-view">
                    <textarea readOnly value={aiModal.result} rows={12} />
                    <button
                      type="button"
                      onClick={() => copyToClipboard(aiModal.result)}
                    >
                      Copy Cover Letter
                    </button>
                  </div>
                )}

              {!aiModal.loading &&
                !aiModal.error &&
                aiModal.mode === "interview" &&
                aiModal.result && (
                  <div className="ai-prep-view">
                    <h4>Technical Questions</h4>
                    <ul className="ai-list">
                      {(aiModal.result.technicalQuestions || []).map(
                        (q, idx) => (
                          <li key={idx}>{q}</li>
                        )
                      )}
                    </ul>

                    <h4>Behavioral Questions</h4>
                    <ul className="ai-list">
                      {(aiModal.result.behavioralQuestions || []).map(
                        (q, idx) => (
                          <li key={idx}>{q}</li>
                        )
                      )}
                    </ul>

                    <h4>Pre-Interview Checklist</h4>
                    <ul className="ai-list">
                      {(aiModal.result.prepChecklist || []).map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// REUSABLE APPLICATION CARD
function ApplicationCard({
  application,
  onEdit,
  onDelete,
  onStatusChange,
  onOpenAi
}) {
  return (
    <div className="application-card">
      <div>
        <h3>{application.company}</h3>
        <p>{application.role}</p>
        <p>{application.location || "Location not specified"}</p>

        <div className="status-row">
          <span
            className={`status-badge status-${application.status
              .toLowerCase()
              .replace(/\s+/g, "-")}`}
          >
            {application.status}
          </span>

          {onStatusChange && (
            <select
              aria-label="Update status"
              className="inline-status-select"
              value={application.status}
              onChange={(e) => onStatusChange(application._id, e.target.value)}
            >
              <option value="Applied">Applied</option>
              <option value="Under Review">Under Review</option>
              <option value="Shortlisted">Shortlisted</option>
              <option value="Interview Scheduled">Interview Scheduled</option>
              <option value="Interview">Interview</option>
              <option value="Selected">Selected</option>
              <option value="Rejected">Rejected</option>
              <option value="Withdrawn">Withdrawn</option>
            </select>
          )}
        </div>

        {application.notes && (
          <p className="application-notes">Notes: {application.notes}</p>
        )}

        {application.jobLink && (
          <p>
            <a
              href={application.jobLink}
              target="_blank"
              rel="noopener noreferrer"
            >
              View Original Job →
            </a>
          </p>
        )}
      </div>

      <div className="actions">
        {onOpenAi && (
          <>
            <button
              type="button"
              className="btn-ai-subtle"
              onClick={() => onOpenAi(application, "cover-letter")}
            >
              AI Letter
            </button>

            <button
              type="button"
              className="btn-ai-subtle"
              onClick={() => onOpenAi(application, "interview")}
            >
              AI Prep
            </button>
          </>
        )}

        <button onClick={() => onEdit(application)}>Edit</button>

        <button onClick={() => onDelete(application._id)}>Delete</button>
      </div>
    </div>
  );
}

export default App;