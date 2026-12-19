import { useState } from "react";
import { api, formatRupiah } from "@/lib/api";

const STATUS_STYLES = {
  tersedia: "bg-emerald-50 text-emerald-800 border-emerald-200",
  terisi: "bg-sky-50 text-sky-800 border-sky-200",
  perbaikan: "bg-amber-50 text-amber-800 border-amber-200",
};

const STATUS_LABELS = {
  tersedia: "Tersedia",
  terisi: "Terisi",
  perbaikan: "Perbaikan",
};

export default function RoomsPanel({ rooms, onRefresh }) {
  const [filter, setFilter] = useState("semua");
  const [nomorKamar, setNomorKamar] = useState("");
  const [tipe, setTipe] = useState("Reguler");
  const [harga, setHarga] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const filteredRooms =
    filter === "semua" ? rooms : rooms.filter((r) => r.status === filter);

  const counts = {
    semua: rooms.length,
    tersedia: rooms.filter((r) => r.status === "tersedia").length,
    terisi: rooms.filter((r) => r.status === "terisi").length,
    perbaikan: rooms.filter((r) => r.status === "perbaikan").length,
  };

  async function handleCreate(e) {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      await api.createRoom({
        nomor_kamar: nomorKamar.trim(),
        tipe,
        harga_bulanan: Number(harga),
      });
      setNomorKamar("");
      setHarga("");
      setFeedback({ type: "success", text: "Kamar baru berhasil ditambahkan." });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(roomId, newStatus) {
    setFeedback(null);
    setBusyId(roomId);
    try {
      await api.updateRoomStatus(roomId, newStatus);
      await onRefresh();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(room) {
    setFeedback(null);
    setBusyId(room.id);
    try {
      await api.deleteRoom(room.id);
      setFeedback({
        type: "success",
        text: `Kamar ${room.nomor_kamar} dihapus.`,
      });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Daftar Kamar */}
      <section className="lg:col-span-8 bg-white border border-[#e5e1d8] rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#e5e1d8]">
          <div>
            <h2 className="text-lg font-semibold text-[#1c1b18]">Daftar Kamar</h2>
            <p className="text-sm text-[#6b665c]">
              Menampilkan {filteredRooms.length} dari {rooms.length} kamar
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter status kamar">
            {[
              { key: "semua", label: "Semua" },
              { key: "tersedia", label: "Tersedia" },
              { key: "terisi", label: "Terisi" },
              { key: "perbaikan", label: "Perbaikan" },
            ].map((item) => {
              const active = filter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setFilter(item.key)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[#1c1b18] text-white"
                      : "bg-[#f7f5f0] text-[#1c1b18] hover:bg-[#ebe6dc]"
                  }`}
                >
                  {item.label}{" "}
                  <span className="tabular-nums opacity-75">
                    ({counts[item.key]})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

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

        <div className="mt-4 overflow-x-auto">
          {filteredRooms.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#6b665c]">
              Belum ada kamar pada kategori ini.
            </p>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#e5e1d8] text-[#6b665c]">
                  <th className="py-2.5 pr-4 font-medium">Kamar</th>
                  <th className="py-2.5 pr-4 font-medium">Tipe</th>
                  <th className="py-2.5 pr-4 font-medium">Harga / bulan</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e1d8]">
                {filteredRooms.map((room) => (
                  <tr key={room.id} className="hover:bg-[#faf8f5]">
                    <td className="py-3 pr-4 font-medium text-[#1c1b18] tabular-nums">
                      {room.nomor_kamar}
                      <span className="ml-2 text-xs text-[#6b665c]">#{room.id}</span>
                    </td>
                    <td className="py-3 pr-4 text-[#1c1b18]">{room.tipe}</td>
                    <td className="py-3 pr-4 tabular-nums text-[#1c1b18]">
                      {formatRupiah(room.harga_bulanan)}
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        aria-label={`Ubah status kamar ${room.nomor_kamar}`}
                        value={room.status}
                        disabled={busyId === room.id}
                        onChange={(e) => handleStatusChange(room.id, e.target.value)}
                        className={`px-2.5 py-1 rounded-md border text-xs font-medium cursor-pointer ${
                          STATUS_STYLES[room.status] || "bg-stone-100 text-stone-800"
                        }`}
                      >
                        {Object.entries(STATUS_LABELS).map(([val, label]) => (
                          <option key={val} value={val}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        disabled={busyId === room.id}
                        onClick={() => handleDelete(room)}
                        className="text-xs font-medium text-red-700 hover:text-red-900 disabled:opacity-40 cursor-pointer"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Form Tambah Kamar */}
      <section className="lg:col-span-4 bg-white border border-[#e5e1d8] rounded-xl p-5">
        <h2 className="text-lg font-semibold text-[#1c1b18]">Tambah Kamar</h2>
        <p className="text-sm text-[#6b665c] mt-0.5">
          Daftarkan unit kamar baru ke sistem.
        </p>

        <form onSubmit={handleCreate} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="nomor_kamar"
              className="block text-sm font-medium text-[#1c1b18] mb-1"
            >
              Nomor Kamar
            </label>
            <input
              id="nomor_kamar"
              type="text"
              required
              minLength={2}
              maxLength={10}
              placeholder="Contoh: A-01"
              value={nomorKamar}
              onChange={(e) => setNomorKamar(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
            />
          </div>

          <div>
            <label
              htmlFor="tipe_kamar"
              className="block text-sm font-medium text-[#1c1b18] mb-1"
            >
              Tipe Kamar
            </label>
            <select
              id="tipe_kamar"
              value={tipe}
              onChange={(e) => setTipe(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
            >
              <option value="Reguler">Reguler</option>
              <option value="VIP">VIP</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="harga_bulanan"
              className="block text-sm font-medium text-[#1c1b18] mb-1"
            >
              Harga Bulanan (Rp)
            </label>
            <input
              id="harga_bulanan"
              type="number"
              required
              min={1}
              step="1"
              placeholder="1500000"
              value={harga}
              onChange={(e) => setHarga(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm tabular-nums focus:outline-none focus:border-[#9a3412]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-[#9a3412] hover:bg-[#7c2d12] text-white text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "Menyimpan..." : "Simpan Kamar"}
          </button>
        </form>
      </section>
    </div>
  );
}
