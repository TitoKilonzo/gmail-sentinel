import { useState } from "react";
import axios from "axios";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

export default function ActionsPanel({ stats, onComplete }) {
  const [status, setStatus] = useState(null);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState(null);

  const handleScanNow = async () => {
    setWorking(true);
    setStatus("Running manual scan...");
    setMessage(null);
    try {
      const response = await axios.post(`${API_BASE}/api/actions/scan-now`);
      setMessage({ type: "success", text: `Scan complete: ${response.data.status}. Processed ${response.data.processed || 0} email(s).` });
      onComplete?.();
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.error || err.message });
    } finally {
      setWorking(false);
      setStatus(null);
    }
  };

  const handleDownloadExport = () => {
    window.location.href = `${API_BASE}/api/export`;
  };

  return (
    <section className="rounded-3xl border border-google-grey-200 bg-white p-6 shadow-card">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Quick actions</h2>
          <p className="mt-1 text-sm text-slate-500">Run manual scans, export result data, and keep your inbox workflow moving.</p>
        </div>
        <div className="rounded-2xl bg-google-blue/10 px-4 py-2 text-sm font-semibold text-google-blue">Immediate control</div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-3xl border border-google-grey-200 bg-google-grey-50 p-5">
          <p className="text-sm font-semibold text-slate-700">Manual scan</p>
          <p className="mt-2 text-sm text-slate-600">Trigger the triage pipeline now and process unread emails immediately.</p>
          <button
            onClick={handleScanNow}
            disabled={working}
            className="mt-4 inline-flex items-center justify-center rounded-3xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-card transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {working ? "Running scan..." : "Run scan now"}
          </button>
        </div>

        <div className="rounded-3xl border border-google-grey-200 bg-google-grey-50 p-5">
          <p className="text-sm font-semibold text-slate-700">Export results</p>
          <p className="mt-2 text-sm text-slate-600">Download the latest triage result history as JSON for offline review or reporting.</p>
          <button
            onClick={handleDownloadExport}
            className="mt-4 inline-flex items-center justify-center rounded-3xl border border-google-blue bg-white px-5 py-3 text-sm font-semibold text-google-blue shadow-sm transition hover:bg-google-blue/5"
          >
            Download reports
          </button>
        </div>
      </div>

      <div className="mt-6 space-y-4 rounded-3xl border border-google-grey-200 bg-white p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-3xl bg-google-grey-50 p-4">
            <p className="text-sm text-slate-500">Last scan</p>
            <p className="mt-2 text-lg font-semibold text-slate-900">{stats?.lastScan ? new Date(stats.lastScan).toLocaleString() : "No scan recorded"}</p>
          </div>
          <div className="rounded-3xl bg-google-grey-50 p-4">
            <p className="text-sm text-slate-500">Queue status</p>
            <p className="mt-2 text-lg font-semibold text-slate-900">{stats?.status === "processing" ? "Running" : "Idle"}</p>
          </div>
        </div>

        {message ? (
          <div className={`rounded-3xl px-4 py-3 text-sm ${message.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
            {message.text}
          </div>
        ) : null}

        {status ? <p className="text-sm text-slate-600">{status}</p> : null}
      </div>
    </section>
  );
}
