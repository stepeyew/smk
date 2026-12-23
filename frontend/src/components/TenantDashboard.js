import { useState } from "react";
import Link from "next/link";
import { api, formatRupiah } from "@/lib/api";
import ProfilePanel from "@/components/ProfilePanel";
import ChatNotificationWidget from "@/components/ChatNotificationWidget";

const STATUS_BADGE = {
  menunggu: "bg-amber-50 text-amber-800 border-amber-200",
  proses: "bg-sky-50 text-sky-800 border-sky-200",
  selesai: "bg-emerald-50 text-emerald-800 border-emerald-200",
};

export default function TenantDashboard({
  user,
  payments,
  complaints,
  onRefresh,
  onProfileUpdated,
  onLogout,
}) {
  const [activeTab, setActiveTab] = useState("kamar_tagihan");
  const [unreadChat, setUnreadChat] = useState(0);
  const [selectedMetode, setSelectedMetode] = useState({});
  const [payingId, setPayingId] = useState(null);
  const [payFeedback, setPayFeedback] = useState(null);

  // State Pengaduan Penghuni
  const [deskripsi, setDeskripsi] = useState("");
  const [failureMode, setFailureMode] = useState("none");
  const [submittingComplaint, setSubmittingComplaint] = useState(false);
  const [complaintFeedback, setComplaintFeedback] = useState(null);

  const unpaidBills = payments.filter((p) => p.status_bayar !== "lunas");

  async function handlePayBill(billId) {
    setPayFeedback(null);
    setPayingId(billId);
    const metode = selectedMetode[billId] || "transfer";
    try {
      const res = await api.payTenantBill(billId, metode);
      setPayFeedback({
        type: "success",
        text: `${res.message} Kode Transaksi: ${res.detail.kode_transaksi}`,
      });
      await onRefresh();
    } catch (err) {
      setPayFeedback({ type: "error", text: err.message });
    } finally {
      setPayingId(null);
    }
  }

  async function handleSendComplaint(e) {
    e.preventDefault();
    if (!user?.room_id) return;
    setComplaintFeedback(null);
    setSubmittingComplaint(true);
    try {
      const res = await api.submitComplaint({
        user_id: user.id,
        room_id: user.room_id,
        deskripsi_keluhan: deskripsi.trim(),
        simulate_failure_mode: failureMode,
      });
      setDeskripsi("");
      setComplaintFeedback({
        type: "success",
        text: `Pengaduan berhasil dikirim (Evaluasi AI: Grade ${res.evaluation?.grade}).`,
      });
      await onRefresh();
    } catch (err) {
      setComplaintFeedback({ type: "error", text: err.message });
    } finally {
      setSubmittingComplaint(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f5f0]">
      {/* Header Khusus Penghuni */}
      <header className="bg-white border-b border-[#e5e1d8]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-[#1c1b18]">
              Portal Penghuni Kos — {user?.nama}
            </h1>
            <p className="text-sm text-[#6b665c]">
              Kamar {user?.room?.nomor_kamar || "-"} ({user?.room?.tipe || "-"})
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/monitoring"
              onClick={() => setUnreadChat(0)}
              className="relative inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-sm font-medium text-[#9a3412] transition-colors"
            >
              <span>Chat & Grup Kos</span>
              {unreadChat > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold">
                  {unreadChat}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={onRefresh}
              className="px-3 py-1.5 rounded-lg border border-[#e5e1d8] bg-[#f7f5f0] hover:bg-[#ebe6dc] text-sm font-medium text-[#1c1b18] cursor-pointer"
            >
              Segarkan
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="px-3.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 text-sm font-medium cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex gap-2 border-t border-[#e5e1d8]">
          {[
            { id: "kamar_tagihan", label: `Kamar & Pembayaran (${unpaidBills.length} Tagihan)` },
            { id: "pengaduan", label: `Pengaduan (${complaints.length})` },
            { id: "profil", label: "Profil & Password" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? "border-[#9a3412] text-[#9a3412]"
                  : "border-transparent text-[#6b665c] hover:text-[#1c1b18]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* TAB 1: DESKRIPSI KAMAR & PEMBAYARAN */}
        {activeTab === "kamar_tagihan" && (
          <>
            {/* Deskripsi Kamar yang Dihuni */}
            <section className="bg-white border border-[#e5e1d8] rounded-xl p-6">
              <h2 className="text-lg font-semibold text-[#1c1b18]">
                Informasi Kamar yang Anda Tempati
              </h2>
              {user?.room ? (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-[#faf8f5] border border-[#e5e1d8]">
                    <p className="text-xs text-[#6b665c]">Nomor & Tipe Kamar</p>
                    <p className="text-lg font-bold text-[#1c1b18] mt-1">
                      Kamar {user.room.nomor_kamar} ({user.room.tipe})
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#faf8f5] border border-[#e5e1d8]">
                    <p className="text-xs text-[#6b665c]">Biaya Sewa Bulanan</p>
                    <p className="text-lg font-bold text-[#9a3412] mt-1">
                      {formatRupiah(user.room.harga_bulanan)} / bulan
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#faf8f5] border border-[#e5e1d8]">
                    <p className="text-xs text-[#6b665c]">Fasilitas & Deskripsi</p>
                    <p className="text-sm font-medium text-[#1c1b18] mt-1">
                      {user.room.deskripsi}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-[#6b665c] mt-2">
                  Anda belum terhubung dengan kamar mana pun.
                </p>
              )}
            </section>

            {/* Daftar Tagihan & Pembayaran */}
            <section className="bg-white border border-[#e5e1d8] rounded-xl p-6">
              <h2 className="text-lg font-semibold text-[#1c1b18]">
                Tagihan Sewa & Riwayat Pembayaran
              </h2>
              <p className="text-sm text-[#6b665c]">
                Tagihan yang dikirim oleh pengelola kos beserta tanggal jatuh temponya.
              </p>

              {payFeedback && (
                <div
                  className={`mt-4 px-3.5 py-2.5 rounded-lg text-sm border ${
                    payFeedback.type === "error"
                      ? "bg-red-50 text-red-800 border-red-200"
                      : "bg-emerald-50 text-emerald-800 border-emerald-200"
                  }`}
                >
                  {payFeedback.text}
                </div>
              )}

              <div className="mt-4 space-y-3">
                {payments.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#6b665c]">
                    Belum ada tagihan sewa yang dikirimkan oleh pengelola kos.
                  </p>
                ) : (
                  payments.map((bill) => (
                    <div
                      key={bill.id}
                      className="p-4 rounded-xl border border-[#e5e1d8] bg-[#faf8f5] flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#1c1b18]">
                            {bill.bulan_tagihan}
                          </span>
                          {bill.status_bayar === "lunas" ? (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                              Lunas
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-800 border border-red-200">
                              Perlu Dibayar
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-[#1c1b18] font-medium">
                          Nominal: {formatRupiah(bill.jumlah_bayar)} · Jatuh Tempo:{" "}
                          <span className="text-[#9a3412]">{bill.jatuh_tempo}</span>
                        </p>
                        {bill.status_bayar === "lunas" && (
                          <p className="text-xs text-[#6b665c]">
                            Dibayar via {bill.metode_bayar} pada {bill.tanggal_bayar} · Kode:{" "}
                            <code className="font-mono">{bill.kode_transaksi}</code>
                          </p>
                        )}
                      </div>

                      {bill.status_bayar !== "lunas" && (
                        <div className="flex items-center gap-2">
                          <select
                            value={selectedMetode[bill.id] || "transfer"}
                            onChange={(e) =>
                              setSelectedMetode({
                                ...selectedMetode,
                                [bill.id]: e.target.value,
                              })
                            }
                            className="px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm"
                          >
                            <option value="transfer">Transfer Bank</option>
                            <option value="ewallet">E-Wallet</option>
                            <option value="cash">Tunai</option>
                          </select>
                          <button
                            type="button"
                            disabled={payingId === bill.id}
                            onClick={() => handlePayBill(bill.id)}
                            className="px-4 py-2 rounded-lg bg-[#9a3412] hover:bg-[#7c2d12] text-white text-sm font-medium disabled:opacity-50 cursor-pointer"
                          >
                            {payingId === bill.id ? "Memproses..." : "Bayar Tagihan"}
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        )}

        {/* TAB 2: PENGADUAN & RESPON PENGELOLA */}
        {activeTab === "pengaduan" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-5 bg-white border border-[#e5e1d8] rounded-xl p-5">
              <h2 className="text-lg font-semibold text-[#1c1b18]">Buat Pengaduan Baru</h2>
              <p className="text-sm text-[#6b665c] mt-0.5">
                Laporkan kerusakan fasilitas di Kamar {user?.room?.nomor_kamar || "-"}.
              </p>

              {complaintFeedback && (
                <div
                  className={`mt-4 px-3.5 py-2.5 rounded-lg text-sm border ${
                    complaintFeedback.type === "error"
                      ? "bg-red-50 text-red-800 border-red-200"
                      : "bg-emerald-50 text-emerald-800 border-emerald-200"
                  }`}
                >
                  {complaintFeedback.text}
                </div>
              )}

              <form onSubmit={handleSendComplaint} className="mt-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#1c1b18] mb-1">
                    Deskripsi Keluhan
                  </label>
                  <textarea
                    required
                    minLength={5}
                    maxLength={500}
                    rows={4}
                    placeholder="Contoh: Keran kamar mandi bocor dan air tidak mengalir lancar"
                    value={deskripsi}
                    onChange={(e) => setDeskripsi(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1c1b18] mb-1">
                    Simulasi AI Evaluator (Materi 8)
                  </label>
                  <select
                    value={failureMode}
                    onChange={(e) => setFailureMode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
                  >
                    <option value="none">Normal (none)</option>
                    <option value="transient">Gangguan Sementara (transient)</option>
                    <option value="permanent">Gagal Permanen (fallback)</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={submittingComplaint || !user?.room_id}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#9a3412] hover:bg-[#7c2d12] text-white text-sm font-medium disabled:opacity-50 cursor-pointer"
                >
                  {submittingComplaint ? "Mengirim..." : "Kirim Pengaduan"}
                </button>
              </form>
            </section>

            <section className="lg:col-span-7 bg-white border border-[#e5e1d8] rounded-xl p-5">
              <h2 className="text-lg font-semibold text-[#1c1b18] pb-4 border-b border-[#e5e1d8]">
                Riwayat Pengaduan & Balasan Pengelola ({complaints.length})
              </h2>

              <div className="mt-4 space-y-3">
                {complaints.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#6b665c]">
                    Anda belum pernah mengirimkan pengaduan.
                  </p>
                ) : (
                  complaints.map((c) => (
                    <div
                      key={c.id}
                      className="p-4 rounded-xl border border-[#e5e1d8] bg-[#faf8f5] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-[#6b665c]">{c.created_at}</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-xs font-medium capitalize ${
                            STATUS_BADGE[c.status_penanganan] || STATUS_BADGE.menunggu
                          }`}
                        >
                          Status: {c.status_penanganan}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[#1c1b18]">{c.deskripsi_keluhan}</p>
                      <div className="p-3 rounded-lg bg-white border border-[#e5e1d8] text-xs space-y-1">
                        <p className="font-semibold text-[#9a3412]">Respon Pengelola Kos:</p>
                        <p className="text-[#1c1b18]">
                          {c.balasan_pengelola
                            ? c.balasan_pengelola
                            : "Belum ada balasan dari pengelola kos."}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: PROFIL */}
        {activeTab === "profil" && (
          <ProfilePanel user={user} onProfileUpdated={onProfileUpdated} />
        )}
      </main>

      <ChatNotificationWidget
        user={user}
        onUnreadChange={setUnreadChat}
      />
    </div>
  );
}
