export default function AlertsPanel({ alerts }) {
  return (
    <section className="rounded-3xl border border-google-grey-200 bg-white p-6 shadow-card">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Alerts panel</h2>
          <p className="mt-1 text-sm text-slate-500">SMS alert history for HIGH and CRITICAL messages.</p>
        </div>
        <span className="rounded-full bg-google-blue/10 px-3 py-1 text-sm font-semibold text-google-blue">{alerts.length} alerts</span>
      </div>
      <div className="space-y-4">
        {alerts.slice(0, 10).map(alert => (
          <article key={alert.id} className="rounded-3xl border border-google-grey-200 bg-google-grey-50 p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-slate-900">{alert.subject}</p>
                <p className="text-sm text-slate-600">{alert.sender}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                <span>{new Date(alert.timestamp).toLocaleString()}</span>
                <span className="rounded-full bg-green-100 px-2 py-1 text-green-700">{alert.deliveryStatus}</span>
              </div>
            </div>
            <p className="mt-3 text-sm text-slate-700">{alert.messagePreview}</p>
          </article>
        ))}
        {alerts.length === 0 ? <p className="text-sm text-slate-500">No alert history available yet.</p> : null}
      </div>
    </section>
  );
}
