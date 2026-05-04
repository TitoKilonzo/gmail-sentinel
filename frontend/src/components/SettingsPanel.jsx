import { useState } from "react";
import axios from "axios";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

export default function SettingsPanel({ settings, onSaved }) {
  const [form, setForm] = useState({
    CHECK_INTERVAL: settings.CHECK_INTERVAL || "*/15 * * * *",
    ALERT_THRESHOLD: settings.ALERT_THRESHOLD || "HIGH",
    MAX_EMAILS_PER_CYCLE: settings.MAX_EMAILS_PER_CYCLE || "20",
  });
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  const saveSettings = async () => {
    setSaving(true);
    try {
      await axios.post(`${API_BASE}/api/settings`, form);
      setMessage({ type: "success", text: "Settings updated successfully." });
      onSaved?.();
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.error || err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-3xl border border-google-grey-200 bg-white p-6 shadow-card">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Settings</h2>
          <p className="mt-1 text-sm text-slate-500">Control scan interval, alert threshold, and daily processing limits.</p>
        </div>
        <div className="rounded-2xl bg-google-blue/10 px-4 py-2 text-sm font-semibold text-google-blue">
          API status: {settings.GMAIL_API && settings.ANTHROPIC_API && settings.AT_API ? "Healthy" : "Partial"}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <label className="space-y-2">
          <span className="text-sm font-medium text-slate-700">Check interval</span>
          <input
            value={form.CHECK_INTERVAL}
            onChange={e => setForm(prev => ({ ...prev, CHECK_INTERVAL: e.target.value }))}
            className="w-full rounded-3xl border border-google-grey-200 bg-google-grey-50 px-4 py-3 text-sm text-slate-900 outline-none"
          />
        </label>

        <label className="space-y-2">
          <span className="text-sm font-medium text-slate-700">Alert threshold</span>
          <select
            value={form.ALERT_THRESHOLD}
            onChange={e => setForm(prev => ({ ...prev, ALERT_THRESHOLD: e.target.value }))}
            className="w-full rounded-3xl border border-google-grey-200 bg-google-grey-50 px-4 py-3 text-sm text-slate-900 outline-none"
          >
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
          </select>
        </label>

        <label className="space-y-2">
          <span className="text-sm font-medium text-slate-700">Max emails per cycle</span>
          <input
            value={form.MAX_EMAILS_PER_CYCLE}
            onChange={e => setForm(prev => ({ ...prev, MAX_EMAILS_PER_CYCLE: e.target.value }))}
            type="number"
            min="1"
            className="w-full rounded-3xl border border-google-grey-200 bg-google-grey-50 px-4 py-3 text-sm text-slate-900 outline-none"
          />
        </label>

        <div className="space-y-2">
          <span className="text-sm font-medium text-slate-700">Connected APIs</span>
          <div className="grid gap-3">
            <div className="rounded-3xl bg-google-grey-50 px-4 py-3 text-sm text-slate-800">Gmail API: {settings.GMAIL_API ? "Configured" : "Missing"}</div>
            <div className="rounded-3xl bg-google-grey-50 px-4 py-3 text-sm text-slate-800">Anthropic API: {settings.ANTHROPIC_API ? "Configured" : "Missing"}</div>
            <div className="rounded-3xl bg-google-grey-50 px-4 py-3 text-sm text-slate-800">Africa's Talking API: {settings.AT_API ? "Configured" : "Missing"}</div>
          </div>
        </div>
      </div>

      {message ? (
        <div className={`mt-6 rounded-3xl px-4 py-3 text-sm ${message.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
          {message.text}
        </div>
      ) : null}

      <button
        disabled={saving}
        onClick={saveSettings}
        className="mt-6 inline-flex items-center justify-center rounded-3xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-card transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {saving ? "Saving..." : "Save settings"}
      </button>
    </section>
  );
}
