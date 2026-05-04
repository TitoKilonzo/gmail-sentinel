import { useMemo, useState } from "react";

const urgencyMap = {
  CRITICAL: "bg-google-red text-white",
  HIGH: "bg-google-yellow text-slate-900",
  MEDIUM: "bg-google-blue text-white",
  LOW: "bg-google-green text-white",
};

export default function EmailTable({ emails }) {
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const filtered = useMemo(() => {
    return emails.filter(item => {
      const searchTerm = search.toLowerCase();
      const matchesSearch = searchTerm
        ? [item.subject, item.sender, item.summary, item.category]
            .some(value => String(value || "").toLowerCase().includes(searchTerm))
        : true;
      const matchesPriority = priority ? item.urgency === priority : true;
      const created = new Date(item.timestamp);
      const fromMatch = dateFrom ? created >= new Date(dateFrom) : true;
      const toMatch = dateTo ? created <= new Date(dateTo) : true;
      return matchesSearch && matchesPriority && fromMatch && toMatch;
    });
  }, [emails, search, priority, dateFrom, dateTo]);

  return (
    <section className="rounded-3xl border border-google-grey-200 bg-white p-6 shadow-card">
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Recent triaged emails</h2>
          <p className="mt-1 text-sm text-slate-500">Search and filter messages by priority and timestamp.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-4">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search subject or sender"
            className="rounded-2xl border border-google-grey-200 bg-google-grey-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-google-blue focus:ring-2 focus:ring-google-blue/15"
          />
          <select
            value={priority}
            onChange={e => setPriority(e.target.value)}
            className="rounded-2xl border border-google-grey-200 bg-google-grey-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-google-blue focus:ring-2 focus:ring-google-blue/15"
          >
            <option value="">All priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="date"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
              className="rounded-2xl border border-google-grey-200 bg-google-grey-50 px-4 py-3 text-sm text-slate-900 outline-none"
            />
            <input
              type="date"
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
              className="rounded-2xl border border-google-grey-200 bg-google-grey-50 px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-google-grey-200 text-left text-sm">
          <thead className="bg-google-grey-50 text-google-grey-700">
            <tr>
              <th className="px-4 py-3 font-semibold">Sender</th>
              <th className="px-4 py-3 font-semibold">Subject</th>
              <th className="px-4 py-3 font-semibold">Priority</th>
              <th className="px-4 py-3 font-semibold">Timestamp</th>
              <th className="px-4 py-3 font-semibold">Alert</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-google-grey-200">
            {filtered.slice(0, 18).map((item, index) => (
              <tr key={`${item.timestamp}-${index}`} className="hover:bg-google-grey-50">
                <td className="px-4 py-4 text-slate-800">{item.sender}</td>
                <td className="px-4 py-4 text-slate-700">{item.subject}</td>
                <td className="px-4 py-4">
                  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${urgencyMap[item.urgency] || "bg-google-grey-200 text-slate-700"}`}>
                    {item.urgency}
                  </span>
                </td>
                <td className="px-4 py-4 text-slate-500">{new Date(item.timestamp).toLocaleString()}</td>
                <td className="px-4 py-4 text-slate-700">{item.urgency === "CRITICAL" || item.urgency === "HIGH" ? "Alert sent" : "No alert"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filtered.length === 0 ? <p className="mt-6 text-sm text-slate-500">No results match your filters.</p> : null}
    </section>
  );
}
