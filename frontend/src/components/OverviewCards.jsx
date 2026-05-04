const priorityStyles = {
  CRITICAL: "bg-google-red text-white",
  HIGH: "bg-google-yellow text-slate-900",
  MEDIUM: "bg-google-blue text-white",
  LOW: "bg-google-green text-white",
};

export default function OverviewCards({ stats, lastScan, status }) {
  const cards = [
    { title: "Emails processed today", value: stats.total, accent: "bg-google-blue/10 text-google-blue" },
    { title: "Critical", value: stats.critical, accent: "bg-google-red/10 text-google-red" },
    { title: "High", value: stats.high, accent: "bg-google-yellow/10 text-google-yellow-700" },
    { title: "Medium", value: stats.medium, accent: "bg-google-blue/10 text-google-blue" },
    { title: "Low", value: stats.low, accent: "bg-google-green/10 text-google-green" },
  ];

  return (
    <div className="grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(card => (
          <div key={card.title} className="rounded-3xl border border-google-grey-200 bg-white p-5 shadow-card">
            <p className="text-sm font-semibold text-slate-500">{card.title}</p>
            <p className="mt-3 text-3xl font-semibold text-slate-900">{card.value}</p>
            <span className={`mt-4 inline-flex rounded-full px-3 py-1 text-sm font-medium ${card.accent}`}>Live</span>
          </div>
        ))}
      </div>

      <div className="rounded-3xl border border-google-grey-200 bg-white p-5 shadow-card">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-500">System status</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900 capitalize">{status}</p>
          </div>
          <div className={`rounded-full px-4 py-2 text-sm font-semibold ${status === "running" ? "bg-green-100 text-google-green" : "bg-red-100 text-google-red"}`}>
            {status.toUpperCase()}
          </div>
        </div>
        <div className="mt-6 space-y-3 text-sm text-slate-600">
          <div>
            <span className="font-semibold text-slate-800">Last scan:</span> {lastScan ? new Date(lastScan).toLocaleString() : "No scan data"}
          </div>
          <div>
            <span className="font-semibold text-slate-800">Priority colors:</span>
            <span className={`ml-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${priorityStyles.CRITICAL}`}>CRITICAL</span>
            <span className={`ml-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${priorityStyles.HIGH}`}>HIGH</span>
            <span className={`ml-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${priorityStyles.MEDIUM}`}>MEDIUM</span>
            <span className={`ml-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${priorityStyles.LOW}`}>LOW</span>
          </div>
        </div>
      </div>
    </div>
  );
}
