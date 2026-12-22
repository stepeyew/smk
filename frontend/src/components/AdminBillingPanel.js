import { useState } from "react";
import { api, formatRupiah } from "@/lib/api";

export default function AdminBillingPanel({ users, payments, onRefresh }) {
  const tenants = users.filter((u) => u.role === "penghuni" && u.status_akun !== "keluar");

  const [tenantId, setTenantId] = useState("");
  const [bulanTagihan, setBulanTagihan] = useState("");
  const [jatuhTempo, setJatuhTempo] = useState("");
  const [nominalOverride, setNominalOverride] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  async function handleSendBill(e) {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const payload = {
        user_id: Number(tenantId),
        bulan_tagihan: bulanTagihan.trim(),
        jatuh_tempo: jatuhTempo,
      };
      if (nominalOverride && Number(nominalOverride) > 0) {
        payload.jumlah_bayar = Number(nominalOverride);
      }

      const res = await api.sendBill(payload);
      setFeedback({ type: "success", text: res.message });
      setBulanTagihan("");
      setJatuhTempo("");
      setNominalOverride("");
      await onRefresh();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteBill(bill) {
    const konfirmasi = window.confirm(
      `Hapus tagihan "${bill.bulan_tagihan}" milik ${bill.penghuni_nama}?`
    );
    if (!konfirmasi) return;

    setFeedback(null);
    setBusyId(bill.id);
    try {
      const res = await api.deleteBill(bill.id);
      setFeedback({ type: "success", text: res.message });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Daftar Status Pembayaran Penghuni */}
      <section className="lg:col-span-7 bg-white border border-[#e5e1d8] rounded-xl p-5">
        <div className="pb-4 border-b border-[#e5e1d8]">
          <h2 className="text-lg font-semibold text-[#1c1b18]">
            Monitoring Tagihan & Pembayaran ({payments.length})
          </h2>
          <p className="text-sm text-[#6b665c]">
            Sinkron secara langsung dengan status pembayaran pada halaman penghuni.
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          {payments.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#6b665c]">
              Belum ada tagihan yang dikirimkan ke penghuni.
            </p>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#e5e1d8] text-[#6b665c]">
                  <th className="py-2.5 pr-3 font-medium">Penghuni & Kamar</th>
                  <th className="py-2.5 pr-3 font-medium">Periode</th>
                  <th className="py-2.5 pr-3 font-medium">Jatuh Tempo</th>
                  <th className="py-2.5 pr-3 font-medium">Nominal</th>
                  <th className="py-2.5 pr-3 font-medium">Status</th>
                  <th className="py-2.5 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e1d8]">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#faf8f5]">
                    <td className="py-3 pr-3">
                      <p className="font-medium text-[#1c1b18]">{p.penghuni_nama}</p>
                      <p className="text-xs text-[#6b665c]">Kamar {p.nomor_kamar}</p>
                    </td>
                    <td className="py-3 pr-3 text-[#1c1b18]">{p.bulan_tagihan}</td>
                    <td className="py-3 pr-3 tabular-nums text-[#6b665c]">{p.jatuh_tempo}</td>
                    <td className="py-3 pr-3 tabular-nums font-medium text-[#1c1b18]">
                      {formatRupiah(p.jumlah_bayar)}
                    </td>
                    <td className="py-3 pr-3">
                      {p.status_bayar === "lunas" ? (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                          Lunas ({p.metode_bayar})
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-800 border border-red-200">
                          Perlu Dibayar
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      {p.status_bayar !== "lunas" ? (
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() => handleDeleteBill(p)}
                          className="text-xs font-medium text-red-700 hover:text-red-900 disabled:opacity-40 cursor-pointer"
                        >
                          Hapus
                        </button>
                      ) : (
                        <span className="text-xs text-[#6b665c]">Terkunci</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Form Kirim Tagihan & Jatuh Tempo */}
      <section className="lg:col-span-5 bg-white border border-[#e5e1d8] rounded-xl p-5">
        <h2 className="text-lg font-semibold text-[#1c1b18]">Kirim Tagihan Sewa</h2>
        <p className="text-sm text-[#6b665c] mt-0.5">
          Kirim pemberitahuan tagihan dan tanggal jatuh tempo ke penghuni.
        </p>

        {feedback && (
          <div
            className={`mt-4 px-3.5 py-2.5 rounded-lg text-sm border ${
              feedback.type === "error"
                ? "bg-red-50 text-red-800 border-red-200"
                : "bg-emerald-50 text-emerald-800 border-emerald-200"
            }`}
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleSendBill} className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#1c1b18] mb-1">
              Pilih Penghuni
            </label>
            <select
              required
              value={tenantId}
              onChange={(e) => setTenantId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
            >
              <option value="">-- Pilih penghuni --</option>
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nama} (Kamar {t.nomor_kamar || "-"})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1c1b18] mb-1">
              Keterangan / Bulan Tagihan
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Sewa Bulan Januari 2027"
              value={bulanTagihan}
              onChange={(e) => setBulanTagihan(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1c1b18] mb-1">
              Tanggal Jatuh Tempo
            </label>
            <input
              type="date"
              required
              value={jatuhTempo}
              onChange={(e) => setJatuhTempo(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1c1b18] mb-1">
              Nominal Tagihan (Opsional — otomatis sesuai harga kamar jika kosong)
            </label>
            <input
              type="number"
              min={1000}
              placeholder="Kosongkan untuk pakai harga sewa kamar"
              value={nominalOverride}
              onChange={(e) => setNominalOverride(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !tenantId}
            className="w-full py-2.5 px-4 rounded-lg bg-[#9a3412] hover:bg-[#7c2d12] text-white text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "Mengirim..." : "Kirim Tagihan ke Penghuni"}
          </button>
        </form>
      </section>
    </div>
  );
}
