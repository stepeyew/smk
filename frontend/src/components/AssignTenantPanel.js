import { useState } from "react";
import { api, formatRupiah } from "@/lib/api";

export default function AssignTenantPanel({ rooms, users, onRefresh }) {
  const availableRooms = rooms.filter((r) => r.status === "tersedia");
  const activeTenants = users.filter(
    (u) => u.role === "penghuni" && u.status_akun !== "keluar"
  );
  const pastTenants = users.filter(
    (u) => u.role === "penghuni" && u.status_akun === "keluar"
  );

  const [editingTenant, setEditingTenant] = useState(null);
  const [roomId, setRoomId] = useState("");
  const [nama, setNama] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [noHp, setNoHp] = useState("");
  const [durasi, setDurasi] = useState("1");
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  // Pengecekan ketersediaan username hanya terhadap akun yang masih aktif
  const trimmedUsername = username.trim();
  const isUsernameTaken =
    trimmedUsername.length > 0 &&
    users.some(
      (u) =>
        u.status_akun !== "keluar" &&
        u.username.toLowerCase() === trimmedUsername.toLowerCase() &&
        u.id !== editingTenant?.id
    );
  const isUsernameAvailable = trimmedUsername.length >= 3 && !isUsernameTaken;

  const hasDigitInName = /\d/.test(nama);
  const hasNonDigitInPhone = noHp.length > 0 && !/^\d+$/.test(noHp);

  function handleStartEdit(tenant) {
    setFeedback(null);
    setEditingTenant(tenant);
    setRoomId(tenant.room_id ? String(tenant.room_id) : "");
    setNama(tenant.nama);
    setUsername(tenant.username);
    setNoHp(tenant.no_hp && tenant.no_hp !== "-" ? tenant.no_hp : "");
    setPassword("");
  }

  function handleCancelEdit() {
    setEditingTenant(null);
    setRoomId("");
    setNama("");
    setUsername("");
    setPassword("");
    setNoHp("");
    setDurasi("1");
  }

  async function handleCheckout(tenant) {
    const konfirmasi = window.confirm(
      `Apakah Anda yakin ingin memproses Check-Out untuk ${tenant.nama} dari Kamar ${tenant.nomor_kamar}? Akun login penghuni akan dinonaktifkan dan kamar akan kembali tersedia.`
    );
    if (!konfirmasi) return;

    setFeedback(null);
    setBusyId(tenant.id);
    try {
      const res = await api.checkoutTenant(tenant.id);
      if (editingTenant?.id === tenant.id) handleCancelEdit();
      setFeedback({ type: "success", text: res.message });
      await onRefresh();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setBusyId(null);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFeedback(null);

    if (hasDigitInName) {
      setFeedback({
        type: "error",
        text: "Nama lengkap penghuni tidak boleh mengandung angka.",
      });
      return;
    }
    if (!/^\d+$/.test(noHp.trim())) {
      setFeedback({
        type: "error",
        text: "Nomor HP wajib berupa angka saja (tidak boleh huruf).",
      });
      return;
    }
    if (isUsernameTaken) {
      setFeedback({
        type: "error",
        text: `Username "${trimmedUsername}" sudah digunakan. Silakan gunakan username lain.`,
      });
      return;
    }

    setSubmitting(true);
    try {
      if (editingTenant) {
        const payload = {
          nama: nama.trim(),
          username: trimmedUsername,
          no_hp: noHp.trim(),
          room_id: roomId ? Number(roomId) : null,
        };
        if (password.trim()) {
          payload.password_baru = password.trim();
        }
        const res = await api.updateTenant(editingTenant.id, payload);
        setFeedback({ type: "success", text: res.message });
        handleCancelEdit();
      } else {
        const res = await api.assignTenant({
          room_id: Number(roomId),
          nama: nama.trim(),
          username: trimmedUsername,
          password,
          no_hp: noHp.trim(),
          durasi_bulan: Number(durasi),
        });
        setFeedback({ type: "success", text: res.message });
        handleCancelEdit();
      }
      await onRefresh();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  const selectableRooms = editingTenant
    ? rooms.filter(
        (r) => r.status === "tersedia" || r.id === editingTenant.room_id
      )
    : availableRooms;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Kolom Kiri: Daftar Penghuni Aktif + Riwayat Penghuni Keluar */}
      <div className="lg:col-span-7 space-y-6">
        {/* Tabel Penghuni Aktif */}
        <section className="bg-white border border-[#e5e1d8] rounded-xl p-5">
          <div className="pb-4 border-b border-[#e5e1d8]">
            <h2 className="text-lg font-semibold text-[#1c1b18]">
              Daftar Penghuni Aktif ({activeTenants.length})
            </h2>
            <p className="text-sm text-[#6b665c]">
              Akun penghuni aktif beserta kamar yang sedang ditempati.
            </p>
          </div>

          <div className="mt-4 overflow-x-auto">
            {activeTenants.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#6b665c]">
                Belum ada penghuni aktif yang menempati kamar.
              </p>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#e5e1d8] text-[#6b665c]">
                    <th className="py-2.5 pr-3 font-medium">Nama</th>
                    <th className="py-2.5 pr-3 font-medium">Username</th>
                    <th className="py-2.5 pr-3 font-medium">No. HP</th>
                    <th className="py-2.5 pr-3 font-medium">Kamar</th>
                    <th className="py-2.5 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5e1d8]">
                  {activeTenants.map((t) => (
                    <tr
                      key={t.id}
                      className={`hover:bg-[#faf8f5] ${
                        editingTenant?.id === t.id ? "bg-amber-50/60" : ""
                      }`}
                    >
                      <td className="py-3 pr-3 font-medium text-[#1c1b18]">
                        {t.nama}
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs text-[#6b665c]">
                        {t.username}
                      </td>
                      <td className="py-3 pr-3 tabular-nums text-[#1c1b18]">
                        {t.no_hp || "-"}
                      </td>
                      <td className="py-3 pr-3">
                        <span className="px-2.5 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 text-xs font-medium">
                          {t.nomor_kamar || "Belum ada"}
                        </span>
                      </td>
                      <td className="py-3 text-right space-x-2.5">
                        <button
                          type="button"
                          disabled={busyId === t.id}
                          onClick={() => handleStartEdit(t)}
                          className="text-xs font-medium text-sky-700 hover:text-sky-900 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={busyId === t.id}
                          onClick={() => handleCheckout(t)}
                          className="text-xs font-medium text-red-700 hover:text-red-900 cursor-pointer"
                        >
                          Check-Out
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* Tabel Riwayat Penghuni Keluar */}
        <section className="bg-white border border-[#e5e1d8] rounded-xl p-5">
          <div className="pb-4 border-b border-[#e5e1d8]">
            <h2 className="text-base font-semibold text-[#1c1b18]">
              Riwayat Penghuni Sebelumnya ({pastTenants.length})
            </h2>
            <p className="text-xs text-[#6b665c]">
              Penghuni yang sudah keluar (akun login dihapus/nonaktif, riwayat tetap tersimpan).
            </p>
          </div>

          <div className="mt-4 overflow-x-auto">
            {pastTenants.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#6b665c]">
                Belum ada riwayat penghuni yang keluar.
              </p>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#e5e1d8] text-[#6b665c] text-xs">
                    <th className="py-2 pr-3 font-medium">Nama Penghuni</th>
                    <th className="py-2 pr-3 font-medium">No. HP</th>
                    <th className="py-2 pr-3 font-medium">Riwayat Kamar</th>
                    <th className="py-2 text-right font-medium">Status Akun</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5e1d8]">
                  {pastTenants.map((t) => (
                    <tr key={t.id} className="text-xs text-[#6b665c]">
                      <td className="py-2.5 pr-3 font-medium text-[#1c1b18]">
                        {t.nama}
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums">
                        {t.no_hp || "-"}
                      </td>
                      <td className="py-2.5 pr-3">
                        Kamar {t.nomor_kamar || "-"}
                      </td>
                      <td className="py-2.5 text-right">
                        <span className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-700 border border-stone-200 font-medium">
                          Sudah Keluar
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>

      {/* Kolom Kanan: Form Tambah / Edit Penghuni */}
      <section className="lg:col-span-5 bg-white border border-[#e5e1d8] rounded-xl p-5">
        <h2 className="text-lg font-semibold text-[#1c1b18]">
          {editingTenant
            ? `Edit Penghuni: ${editingTenant.nama}`
            : "Tempatkan Penghuni Baru"}
        </h2>
        <p className="text-sm text-[#6b665c] mt-0.5">
          {editingTenant
            ? "Perbarui data penghuni, pindah kamar, atau ubah akun login."
            : "Pilih kamar kosong dan buat akun username & password untuk penghuni."}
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-sm font-medium text-[#1c1b18] mb-1">
              {editingTenant
                ? "Kamar Ditempati"
                : `Pilih Kamar Tersedia (${availableRooms.length})`}
            </label>
            <select
              required
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
            >
              <option value="">-- Pilih kamar --</option>
              {selectableRooms.map((r) => (
                <option key={r.id} value={r.id}>
                  Kamar {r.nomor_kamar} ({r.tipe}) —{" "}
                  {formatRupiah(r.harga_bulanan)}/bln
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
              className={`w-full px-3 py-2 rounded-lg border text-sm focus:outline-none ${
                hasDigitInName
                  ? "border-red-500 bg-red-50 text-red-900"
                  : "border-[#e5e1d8] bg-white focus:border-[#9a3412]"
              }`}
            />
            {hasDigitInName && (
              <p className="text-xs text-red-600 mt-1">
                Nama lengkap tidak boleh mengandung angka.
              </p>
            )}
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
                placeholder="Bebas & unik"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border text-sm font-medium focus:outline-none transition-colors ${
                  isUsernameTaken
                    ? "border-red-500 bg-red-50 text-red-700"
                    : isUsernameAvailable
                    ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                    : "border-[#e5e1d8] bg-white text-[#1c1b18] focus:border-[#9a3412]"
                }`}
              />
              {isUsernameTaken && (
                <p className="text-xs text-red-600 mt-1 font-medium">
                  Username sudah dipakai!
                </p>
              )}
              {isUsernameAvailable && (
                <p className="text-xs text-emerald-600 mt-1 font-medium">
                  Username aman digunakan.
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[#1c1b18] mb-1">
                {editingTenant ? "Password Baru (Opsional)" : "Password Awal"}
              </label>
              <input
                type="text"
                required={!editingTenant}
                minLength={4}
                placeholder={
                  editingTenant ? "Kosongkan jika tetap" : "Minimal 4 karakter"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
              />
            </div>
          </div>

          <div className={editingTenant ? "" : "grid grid-cols-2 gap-3"}>
            <div>
              <label className="block text-sm font-medium text-[#1c1b18] mb-1">
                No. HP Penghuni
              </label>
              <input
                type="text"
                required
                minLength={8}
                placeholder="081234567890"
                value={noHp}
                onChange={(e) => setNoHp(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border text-sm tabular-nums focus:outline-none ${
                  hasNonDigitInPhone
                    ? "border-red-500 bg-red-50 text-red-900"
                    : "border-[#e5e1d8] bg-white focus:border-[#9a3412]"
                }`}
              />
              {hasNonDigitInPhone && (
                <p className="text-xs text-red-600 mt-1">
                  No. HP hanya boleh berisi angka.
                </p>
              )}
            </div>

            {!editingTenant && (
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
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={
                submitting ||
                !roomId ||
                isUsernameTaken ||
                hasDigitInName ||
                hasNonDigitInPhone
              }
              className="flex-1 py-2.5 px-4 rounded-lg bg-[#9a3412] hover:bg-[#7c2d12] text-white text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? "Menyimpan..."
                : editingTenant
                ? "Simpan Perubahan"
                : "Daftarkan & Tempatkan Penghuni"}
            </button>

            {editingTenant && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="py-2.5 px-4 rounded-lg border border-[#e5e1d8] bg-[#f7f5f0] hover:bg-[#ebe6dc] text-sm font-medium text-[#1c1b18] cursor-pointer"
              >
                Batal
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}
