export default function AuditLogPanel({ auditLogs, onRefresh }) {
  return (
    <section className="bg-white border border-[#e5e1d8] rounded-xl p-5">
      <div className="flex items-center justify-between pb-4 border-b border-[#e5e1d8]">
        <div>
          <h2 className="text-lg font-semibold text-[#1c1b18]">Ringkasan Audit Log</h2>
          <p className="text-sm text-[#6b665c]">
            Catatan aktivitas endpoint yang terekam oleh middleware backend.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="px-3 py-1.5 rounded-lg text-sm font-medium bg-[#f7f5f0] hover:bg-[#ebe6dc] text-[#1c1b18] cursor-pointer"
        >
          Muat Ulang
        </button>
      </div>

      {!auditLogs ? (
        <p className="py-8 text-center text-sm text-[#6b665c]">
          Data audit log belum tersedia.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          <pre className="p-4 rounded-lg bg-[#f7f5f0] border border-[#e5e1d8] text-xs text-[#1c1b18] overflow-x-auto leading-relaxed">
            {JSON.stringify(auditLogs, null, 2)}
          </pre>
        </div>
      )}
    </section>
  );
}
