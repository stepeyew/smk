import { useState } from "react";
import { api } from "@/lib/api";

export default function ProfilePanel({ user, onProfileUpdated }) {
  const [nama, setNama] = useState(user?.nama || "");
  const [email, setEmail] = useState(user?.email || "");
  const [noHp, setNoHp] = useState(user?.no_hp || "");
  const [passwordBaru, setPasswordBaru] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const payload = {
        nama: nama.trim(),
        email: email.trim() || null,
        no_hp: noHp.trim() || null,
      };
      if (passwordBaru.trim()) {
        payload.password_baru = passwordBaru.trim();
      }

      const res = await api.updateProfile(user.id, payload);
      setPasswordBaru("");
      setFeedback({ type: "success", text: res.message });
      if (onProfileUpdated) {
        onProfileUpdated(res.user);
      }
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto bg-white border border-[#e5e1d8] rounded-xl p-6">
      <div className="pb-4 border-b border-[#e5e1d8] flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#1c1b18]">Pengaturan Profil & Akun</h2>
          <p className="text-sm text-[#6b665c]">
            Perbarui informasi pribadi serta ubah password login Anda.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#f7f5f0] border border-[#e5e1d8] text-[#1c1b18] uppercase">
          Role: {user?.role === "admin" ? "Pemilik Kos" : "Penghuni Kos"}
        </span>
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

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[#1c1b18] mb-1">
              Username (Tidak dapat diubah)
            </label>
            <input
              type="text"
              disabled
              value={user?.username || ""}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-[#f7f5f0] text-sm text-[#6b665c]"
            />
          </div>

          <div>
            <label
              htmlFor="profile_nama"
              className="block text-sm font-medium text-[#1c1b18] mb-1"
            >
              Nama Lengkap
            </label>
            <input
              id="profile_nama"
              type="text"
              required
              minLength={2}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="profile_email"
              className="block text-sm font-medium text-[#1c1b18] mb-1"
            >
              Email
            </label>
            <input
              id="profile_email"
              type="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
            />
          </div>

          <div>
            <label
              htmlFor="profile_hp"
              className="block text-sm font-medium text-[#1c1b18] mb-1"
            >
              Nomor HP / WhatsApp
            </label>
            <input
              id="profile_hp"
              type="text"
              placeholder="0812..."
              value={noHp}
              onChange={(e) => setNoHp(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-[#e5e1d8]">
          <label
            htmlFor="profile_pass"
            className="block text-sm font-medium text-[#1c1b18] mb-1"
          >
            Password Baru (Kosongkan jika tidak ingin mengganti password)
          </label>
          <input
            id="profile_pass"
            type="password"
            minLength={4}
            placeholder="Minimal 4 karakter"
            value={passwordBaru}
            onChange={(e) => setPasswordBaru(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 px-4 rounded-lg bg-[#9a3412] hover:bg-[#7c2d12] text-white text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
        >
          {submitting ? "Menyimpan..." : "Simpan Perubahan Profil"}
        </button>
      </form>
    </div>
  );
}
