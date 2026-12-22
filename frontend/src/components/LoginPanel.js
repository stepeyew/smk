import { useState } from "react";
import { api } from "@/lib/api";

export default function LoginPanel({ onLoginSuccess }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.login({
        username: username.trim(),
        password,
      });
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f5f0] flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white border border-[#e5e1d8] rounded-2xl p-7 shadow-sm">
        <div className="mb-6">
          <span className="inline-block px-2.5 py-1 rounded-md bg-amber-50 text-[#9a3412] border border-amber-200 text-xs font-medium mb-2">
            Portal Autentikasi
          </span>
          <h1 className="text-2xl font-semibold text-[#1c1b18] tracking-tight">
            Sistem Manajemen Kos
          </h1>
          <p className="text-sm text-[#6b665c] mt-1">
            Silakan masuk menggunakan akun Pemilik Kos atau akun Penghuni yang telah didaftarkan.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login_username"
              className="block text-sm font-medium text-[#1c1b18] mb-1"
            >
              Username
            </label>
            <input
              id="login_username"
              type="text"
              required
              placeholder="Masukkan username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
            />
          </div>

          <div>
            <label
              htmlFor="login_password"
              className="block text-sm font-medium text-[#1c1b18] mb-1"
            >
              Password
            </label>
            <input
              id="login_password"
              type="password"
              required
              placeholder="Masukkan password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-[#9a3412] hover:bg-[#7c2d12] text-white text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Memverifikasi..." : "Masuk ke Sistem"}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#e5e1d8] text-xs text-[#6b665c] space-y-1">
          <p className="font-medium text-[#1c1b18]">Informasi Akses:</p>
          <p>• Pemilik Kos default: <code className="font-mono bg-[#f7f5f0] px-1.5 py-0.5 rounded">admin</code> / <code className="font-mono bg-[#f7f5f0] px-1.5 py-0.5 rounded">admin123</code></p>
          <p>• Penghuni Kos: Akun dibuat oleh Pemilik Kos saat penempatan kamar.</p>
        </div>
      </div>
    </div>
  );
}
