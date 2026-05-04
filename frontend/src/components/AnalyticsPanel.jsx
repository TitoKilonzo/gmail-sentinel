import { Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Cell } from "recharts";

const colors = {
  CRITICAL: "#d93025",
  HIGH: "#fbbc05",
  MEDIUM: "#1a73e8",
  LOW: "#188038",
};

export default function AnalyticsPanel({ emails, stats }) {
  const priorityData = [
    { name: "Critical", value: stats.critical, color: colors.CRITICAL },
    { name: "High", value: stats.high, color: colors.HIGH },
    { name: "Medium", value: stats.medium, color: colors.MEDIUM },
    { name: "Low", value: stats.low, color: colors.LOW },
  ];

  const timelineData = Object.values(
    emails.reduce((acc, item) => {
      const dateKey = new Date(item.timestamp).toLocaleDateString();
      if (!acc[dateKey]) {
        acc[dateKey] = { date: dateKey, total: 0, critical: 0, high: 0, medium: 0, low: 0 };
      }
      acc[dateKey].total += 1;
      const urgency = item.urgency?.toLowerCase();
      if (urgency) {
        acc[dateKey][urgency] += 1;
      }
      return acc;
    }, {})
  ).sort((a, b) => new Date(a.date) - new Date(b.date));

  return (
    <section className="grid gap-6 lg:grid-cols-[0.65fr_0.35fr]">
      <div className="rounded-3xl border border-google-grey-200 bg-white p-6 shadow-card">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Email volume over time</h2>
            <p className="mt-1 text-sm text-slate-500">Track your triage workflow and urgency trends.</p>
          </div>
          <span className="rounded-full bg-google-blue/10 px-3 py-1 text-sm font-semibold text-google-blue">{timelineData.length} days</span>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={timelineData} margin={{ top: 10, right: 24, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#edf2f7" strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fill: "#64748b" }} />
              <YAxis tick={{ fill: "#64748b" }} />
              <Tooltip />
              <Line type="monotone" dataKey="critical" stroke={colors.CRITICAL} strokeWidth={3} dot={false} />
              <Line type="monotone" dataKey="high" stroke={colors.HIGH} strokeWidth={3} dot={false} />
              <Line type="monotone" dataKey="medium" stroke={colors.MEDIUM} strokeWidth={3} dot={false} />
              <Line type="monotone" dataKey="low" stroke={colors.LOW} strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-3xl border border-google-grey-200 bg-white p-6 shadow-card">
        <div className="mb-5">
          <h2 className="text-xl font-semibold text-slate-900">Priority distribution</h2>
          <p className="mt-1 text-sm text-slate-500">See the urgency split for emails processed today.</p>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={priorityData} dataKey="value" nameKey="name" outerRadius={100} innerRadius={60} paddingAngle={3}>
                {priorityData.map(entry => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-5 grid gap-3">
          {priorityData.map(item => (
            <div key={item.name} className="flex items-center justify-between rounded-2xl bg-google-grey-50 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                <p className="text-sm text-slate-500">{item.value} messages</p>
              </div>
              <span className="h-3 w-10 rounded-full" style={{ background: item.color }} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
