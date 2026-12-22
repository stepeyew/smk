import { useState } from "react";
import { api, formatRupiah } from "@/lib/api";

export default function AssignTenantPanel({ rooms, users, onRefresh }) {
  const availableRooms = rooms.filter((r) => r.status === "tersedia");
  const tenants = users.filter((u) => u.role === "penghuni");

  const [roomId, setRoomId] = useState("");
  const [nama, setNama] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [noHp, setNoHp] = useState("");
  const [durasi, setDurasi] = useState("1");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function handleAssign(e) {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await api.assignTenant({
        room_id: Number(roomId),
        nama: nama.trim(),
        username: username.trim(),
        password,
        no_hp: noHp.trim() || "-",
        durasi_bulan: Number(durasi),
      });
      setFeedback({ type: "success", text: res.message });
      setRoomId("");
      setNama("");
      setUsername("");
      setPassword("");
      setNoHp("");
      setDurasi("1");
      await onRefresh();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Daftar Penghuni Aktif */}
      <section className="lg:col-span-7 bg-white border border-[#e5e1d8] rounded-xl p-5">
        <div className="pb-4 border-b border-[#e5e1d8]">
          <h2 className="text-lg font-semibold text-[#1c1b18]">
            Daftar Penghuni Kos ({tenants.length})
          </h2>
          <p className="text-sm text-[#6b665c]">
            Akun penghuni aktif beserta kamar yang sedang ditempati.
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          {tenants.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#6b665c]">
              Belum ada penghuni yang ditempatkan ke kamar.
            </p>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#e5e1d8] text-[#6b665c]">
                  <th className="py-2.5 pr-4 font-medium">Nama Penghuni</th>
                  <th className="py-2.5 pr-4 font-medium">Username Login</th>
                  <th className="py-2.5 pr-4 font-medium">No. HP</th>
                  <th className="py-2.5 font-medium">Kamar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e1d8]">
                {tenants.map((t) => (
                  <tr key={t.id} className="hover:bg-[#faf8f5]">
                    <td className="py-3 pr-4 font-medium text-[#1c1b18]">{t.nama}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-[#6b665c]">{t.username}</td>
                    <td className="py-3 pr-4 text-[#1c1b18]">{t.no_hp || "-"}</td>
                    <td className="py-3">
                      <span className="px-2.5 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 text-xs font-medium">
                        {t.nomor_kamar || "Belum ada"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Form Tambah Penghuni ke Kamar */}
      <section className="lg:col-span-5 bg-white border border-[#e5e1d8] rounded-xl p-5">
        <h2 className="text-lg font-semibold text-[#1c1b18]">Tempatkan Penghuni Baru</h2>
        <p className="text-sm text-[#6b665c] mt-0.5">
          Pilih kamar kosong dan buat akun username & password untuk penghuni.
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

        <form onSubmit={handleAssign} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-sm font-medium text-[#1c1b18] mb-1">
              Pilih Kamar Tersedia ({availableRooms.length})
            </label>
            <select
              required
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
            >
              <option value="">-- Pilih kamar kosong --</option>
              {availableRooms.map((r) => (
                <option key={r.id} value={r.id}>
                  Kamar {r.nomor_kamar} ({r.tipe}) — {formatRupiah(r.harga_bulanan)}/bln
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1c1b18] mb-1">
              Nama Lengkap Penghuni
            </label>
            <input
              type="text"
              required
              minLength={2}
              placeholder="Contoh: Budi Santoso"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#1c1b18] mb-1">
                Username Login
              </label>
              <input
                type="text"
                required
                minLength={3}
                placeholder="budi_kamar01"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#1c1b18] mb-1">
                Password Awal
              </label>
              <input
                type="text"
                required
                minLength={4}
                placeholder="Minimal 4 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#1c1b18] mb-1">
                No. HP Penghuni
              </label>
              <input
                type="text"
                placeholder="0812..."
                value={noHp}
                onChange={(e) => setNoHp(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#1c1b18] mb-1">
                Durasi Awal (Bulan)
              </label>
              <input
                type="number"
                required
                min={1}
                max={24}
                value={durasi}
                onChange={(e) => setDurasi(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !roomId}
            className="w-full py-2.5 px-4 rounded-lg bg-[#9a3412] hover:bg-[#7c2d12] text-white text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "Memproses..." : "Daftarkan & Tempatkan Penghuni"}
          </button>
        </form>
      </section>
    </div>
  );
}
