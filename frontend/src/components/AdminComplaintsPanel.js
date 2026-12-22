import { useState } from "react";
import { api } from "@/lib/api";

const STATUS_BADGE = {
  menunggu: "bg-amber-50 text-amber-800 border-amber-200",
  proses: "bg-sky-50 text-sky-800 border-sky-200",
  selesai: "bg-emerald-50 text-emerald-800 border-emerald-200",
};

const TEMPLATE_BALASAN = [
  "Laporan diterima. Teknisi kos akan segera mengecek ke kamar Anda hari ini.",
  "Mohon maaf atas ketidaknyamanannya. Perbaikan sedang dalam proses pengerjaan.",
  "Perbaikan fasilitas kamar telah selesai dilakukan. Silakan dicek kembali.",
  "Terima kasih atas laporannya, akan kami tindak lanjuti pada jadwal pemeliharaan rutin.",
];

export default function AdminComplaintsPanel({ complaints, onRefresh }) {
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [balasan, setBalasan] = useState("");
  const [statusPenanganan, setStatusPenanganan] = useState("proses");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  function handleSelectComplaint(c) {
    setFeedback(null);
    setSelectedComplaint(c);
    setBalasan(c.balasan_pengelola || "");
    setStatusPenanganan(c.status_penanganan || "proses");
  }

  async function handleSendReply(e) {
    e.preventDefault();
    if (!selectedComplaint) return;
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await api.replyComplaint(selectedComplaint.id, {
        balasan_pengelola: balasan.trim(),
        status_penanganan: statusPenanganan,
      });
      setFeedback({ type: "success", text: res.message });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Daftar Pengaduan Masuk (Klik untuk merespon) */}
      <section className="lg:col-span-6 bg-white border border-[#e5e1d8] rounded-xl p-5">
        <div className="pb-4 border-b border-[#e5e1d8]">
          <h2 className="text-lg font-semibold text-[#1c1b18]">
            Daftar Pengaduan Penghuni ({complaints.length})
          </h2>
          <p className="text-sm text-[#6b665c]">
            Klik salah satu pengaduan dari kamar penghuni untuk melihat detail dan membalas.
          </p>
        </div>

        <div className="mt-4 space-y-2.5 max-h-[520px] overflow-y-auto">
          {complaints.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#6b665c]">
              Belum ada pengaduan dari penghuni.
            </p>
          ) : (
            complaints.map((c) => {
              const isSelected = selectedComplaint?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectComplaint(c)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-amber-50/70 border-[#9a3412]"
                      : "bg-[#faf8f5] border-[#e5e1d8] hover:bg-[#f2efe9]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-[#1c1b18]">
                      Keluhan dari Kamar {c.nomor_kamar} — {c.penghuni_nama}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-xs font-medium capitalize ${
                        STATUS_BADGE[c.status_penanganan] || STATUS_BADGE.menunggu
                      }`}
                    >
                      {c.status_penanganan}
                    </span>
                  </div>
                  <p className="text-sm text-[#1c1b18] mt-1.5 line-clamp-2">
                    {c.deskripsi_keluhan}
                  </p>
                  <div className="flex items-center justify-between mt-2 text-xs text-[#6b665c]">
                    <span>Prioritas AI: Grade {c.grade}</span>
                    <span>{c.created_at}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Panel Detail & Balas Pengaduan */}
      <section className="lg:col-span-6 bg-white border border-[#e5e1d8] rounded-xl p-5">
        <h2 className="text-lg font-semibold text-[#1c1b18]">Detail & Respon Pengaduan</h2>

        {!selectedComplaint ? (
          <div className="py-16 text-center text-sm text-[#6b665c]">
            Pilih salah satu keluhan di sebelah kiri untuk melihat isi lengkap dan memberikan balasan.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="p-4 rounded-xl bg-[#f7f5f0] border border-[#e5e1d8] space-y-2">
              <div className="flex justify-between text-xs text-[#6b665c]">
                <span>
                  Dari: <strong className="text-[#1c1b18]">{selectedComplaint.penghuni_nama}</strong> (Kamar {selectedComplaint.nomor_kamar})
                </span>
                <span>AI Grade: <strong>{selectedComplaint.grade}</strong></span>
              </div>
              <p className="text-sm font-medium text-[#1c1b18]">
                &ldquo;{selectedComplaint.deskripsi_keluhan}&rdquo;
              </p>
              <p className="text-xs text-[#6b665c]">
                Catatan AI: {selectedComplaint.notes}
              </p>
            </div>

            {feedback && (
              <div
                className={`px-3.5 py-2.5 rounded-lg text-sm border ${
                  feedback.type === "error"
                    ? "bg-red-50 text-red-800 border-red-200"
                    : "bg-emerald-50 text-emerald-800 border-emerald-200"
                }`}
              >
                {feedback.text}
              </div>
            )}

            <form onSubmit={handleSendReply} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#6b665c] mb-1.5">
                  Pilih Template Balasan Cepat (Klik untuk mengisi otomatis):
                </label>
                <div className="grid grid-cols-1 gap-1.5">
                  {TEMPLATE_BALASAN.map((tpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setBalasan(tpl)}
                      className="text-left text-xs px-3 py-2 rounded-lg border border-[#e5e1d8] bg-[#faf8f5] hover:bg-[#ebe6dc] text-[#1c1b18] cursor-pointer"
                    >
                      {tpl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1c1b18] mb-1">
                  Isi Balasan Pengelola (Manual / Edit Template)
                </label>
                <textarea
                  required
                  minLength={3}
                  maxLength={500}
                  rows={3}
                  placeholder="Tulis balasan untuk penghuni kamar ini..."
                  value={balasan}
                  onChange={(e) => setBalasan(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1c1b18] mb-1">
                  Ubah Status Pengaduan
                </label>
                <select
                  value={statusPenanganan}
                  onChange={(e) => setStatusPenanganan(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
                >
                  <option value="menunggu">Menunggu</option>
                  <option value="proses">Proses</option>
                  <option value="selesai">Selesai</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#9a3412] hover:bg-[#7c2d12] text-white text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Menyimpan..." : "Kirim Balasan & Perbarui Status"}
              </button>
            </form>
          </div>
        )}
      </section>
    </div>
  );
}
