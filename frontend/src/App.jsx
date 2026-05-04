import { useEffect, useState } from "react";
import axios from "axios";
import OverviewCards from "./components/OverviewCards";
import EmailTable from "./components/EmailTable";
import AlertsPanel from "./components/AlertsPanel";
import AnalyticsPanel from "./components/AnalyticsPanel";
import ActionsPanel from "./components/ActionsPanel";
import SettingsPanel from "./components/SettingsPanel";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

function fetchApi(path) {
  return axios.get(`${API_BASE}${path}`).then(res => res.data);
}

const pages = [
  { id: "overview", label: "Overview" },
  { id: "analytics", label: "Analytics" },
  { id: "actions", label: "Actions" },
  { id: "settings", label: "Settings" },
];

function App() {
  const [selectedPage, setSelectedPage] = useState("overview");
  const [stats, setStats] = useState(null);
  const [emails, setEmails] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [statsData, emailsData, alertsData, settingsData] = await Promise.all([
        fetchApi("/api/stats"),
        fetchApi("/api/emails"),
        fetchApi("/api/alerts"),
        fetchApi("/api/settings"),
      ]);
      setStats(statsData);
      setEmails(emailsData.results || []);
      setAlerts(alertsData.alerts || []);
      setSettings(settingsData.settings || {});
      setError(null);
    } catch (err) {
      setError(err.message || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    const interval = setInterval(loadDashboard, 25000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-google-grey-50 text-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-google-blue">Gmail Sentinel AI</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-900">Inbox triage dashboard</h1>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              Monitor email urgency, alerts, and system health in real time with a Material-inspired dashboard experience.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {pages.map(page => (
              <button
                key={page.id}
                onClick={() => setSelectedPage(page.id)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${selectedPage === page.id ? "bg-slate-900 text-white shadow-card" : "bg-white text-slate-700 shadow-sm hover:bg-google-grey-100"}`}
              >
                {page.label}
              </button>
            ))}
          </div>
        </header>

        {error ? (
          <div className="rounded-3xl border border-red-200 bg-red-50 px-6 py-5 text-sm text-red-700 shadow-sm">
            <strong>Error:</strong> {error}
          </div>
        ) : null}

        {loading ? (
          <div className="rounded-3xl border border-google-grey-200 bg-white p-8 text-center text-slate-600 shadow-card">
            Loading dashboard data...
          </div>
        ) : (
          <main className="space-y-6">
            {selectedPage === "overview" && stats ? (
              <>
                <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
                  <div className="space-y-6">
                    <OverviewCards stats={stats.counts} lastScan={stats.lastScan} status={stats.status} />
                    <EmailTable emails={emails} />
                  </div>
                  <AlertsPanel alerts={alerts} />
                </div>
              </>
            ) : null}

            {selectedPage === "analytics" && stats ? (
              <AnalyticsPanel emails={emails} stats={stats.counts} />
            ) : null}

            {selectedPage === "actions" && stats ? (
              <ActionsPanel stats={stats} onComplete={loadDashboard} />
            ) : null}

            {selectedPage === "settings" && settings ? (
              <SettingsPanel settings={settings} onSaved={loadDashboard} />
            ) : null}
          </main>
        )}
      </div>
    </div>
  );
}

export default App;
