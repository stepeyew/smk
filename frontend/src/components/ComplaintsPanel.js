import { useEffect, useState } from "react";
import { api } from "@/lib/api";

const GRADE_STYLES = {
  A: "bg-red-50 text-red-800 border-red-200",
  B: "bg-amber-50 text-amber-800 border-amber-200",
  C: "bg-sky-50 text-sky-800 border-sky-200",
  D: "bg-stone-100 text-stone-700 border-stone-200",
};

export default function ComplaintsPanel({ complaints, rooms, users = [], onRefresh }) {
  const [userId, setUserId] = useState("");
  const [roomId, setRoomId] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [failureMode, setFailureMode] = useState("none");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [lastResult, setLastResult] = useState(null);

  useEffect(() => {
    if (users.length > 0 && !userId) {
      setUserId(String(users[0].id));
    }
  }, [users, userId]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLastResult(null);
    setSubmitting(true);
    try {
      const res = await api.submitComplaint({
        user_id: Number(userId),
        room_id: Number(roomId),
        deskripsi_keluhan: deskripsi.trim(),
        simulate_failure_mode: failureMode,
      });
      setLastResult(res);
      setDeskripsi("");
      await onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Daftar Keluhan */}
      <section className="lg:col-span-7 bg-white border border-[#e5e1d8] rounded-xl p-5">
        <div className="flex items-center justify-between pb-4 border-b border-[#e5e1d8]">
          <div>
            <h2 className="text-lg font-semibold text-[#1c1b18]">
              Riwayat Keluhan ({complaints.length})
            </h2>
            <p className="text-sm text-[#6b665c]">
              Hasil evaluasi prioritas otomatis beserta status fallback.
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

        <div className="mt-4 space-y-3">
          {complaints.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#6b665c]">
              Belum ada keluhan yang masuk.
            </p>
          ) : (
            complaints.map((c) => {
              const isFallback = c.is_fallback === "true" || c.is_fallback === true;
              const owner = users.find((u) => u.id === c.user_id);
              return (
                <article
                  key={c.id}
                  className="p-4 rounded-lg border border-[#e5e1d8] bg-[#faf8f5] space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-semibold text-[#1c1b18] tabular-nums">
                        Keluhan #{c.id}
                      </span>
                      <span className="text-[#6b665c] tabular-nums">
                        · Kamar #{c.room_id} · {owner ? owner.nama : `Penghuni #${c.user_id}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded border text-xs font-semibold ${
                          GRADE_STYLES[c.grade] || GRADE_STYLES.D
                        }`}
                      >
                        Grade {c.grade}
                      </span>
                      {isFallback && (
                        <span className="px-2 py-0.5 rounded border border-amber-300 bg-amber-50 text-amber-900 text-xs font-medium">
                          Fallback
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-[#1c1b18]">{c.deskripsi_keluhan}</p>
                  <p className="text-xs text-[#6b665c]">
                    Skor kemiripan:{" "}
                    <span className="tabular-nums font-medium">
                      {Number(c.similarity_score).toFixed(2)}
                    </span>{" "}
                    — {c.notes}
                  </p>
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* Form Kirim Keluhan */}
      <section className="lg:col-span-5 bg-white border border-[#e5e1d8] rounded-xl p-5">
        <h2 className="text-lg font-semibold text-[#1c1b18]">Kirim Keluhan</h2>
        <p className="text-sm text-[#6b665c] mt-0.5">
          Keluhan akan dievaluasi oleh AI Evaluator dengan mekanisme retry & fallback.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="complaint_user_id"
                className="block text-sm font-medium text-[#1c1b18] mb-1"
              >
                Penghuni
              </label>
              <select
                id="complaint_user_id"
                required
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
              >
                <option value="">-- Pilih --</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    #{u.id} — {u.nama}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="complaint_room_id"
                className="block text-sm font-medium text-[#1c1b18] mb-1"
              >
                Kamar
              </label>
              <select
                id="complaint_room_id"
                required
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
              >
                <option value="">-- Pilih --</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nomor_kamar} (#{r.id})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="deskripsi_keluhan"
              className="block text-sm font-medium text-[#1c1b18] mb-1"
            >
              Deskripsi Keluhan
            </label>
            <textarea
              id="deskripsi_keluhan"
              required
              minLength={5}
              maxLength={500}
              rows={3}
              placeholder="Contoh: Korsleting listrik dan air kamar mandi mati total"
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
            />
          </div>

          <div>
            <label
              htmlFor="failure_mode"
              className="block text-sm font-medium text-[#1c1b18] mb-1"
            >
              Simulasi Mode Evaluator
            </label>
            <select
              id="failure_mode"
              value={failureMode}
              onChange={(e) => setFailureMode(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
            >
              <option value="none">Normal (none)</option>
              <option value="transient">Gangguan Sementara (transient)</option>
              <option value="permanent">Gagal Permanen (permanent / fallback)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting || !roomId || !userId}
            className="w-full py-2.5 px-4 rounded-lg bg-[#9a3412] hover:bg-[#7c2d12] text-white text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "Mengevaluasi..." : "Kirim & Evaluasi"}
          </button>
        </form>

        {error && (
          <div className="mt-4 px-3.5 py-2.5 rounded-lg text-sm bg-red-50 text-red-800 border border-red-200">
            {error}
          </div>
        )}

        {lastResult && (
          <div className="mt-4 p-3.5 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 text-sm space-y-1">
            <p className="font-medium">
              Keluhan #{lastResult.complaint_id} tercatat — Grade{" "}
              {lastResult.evaluation?.grade}
            </p>
            <p>{lastResult.evaluation?.notes}</p>
          </div>
        )}
      </section>
    </div>
  );
}
