import { useCallback, useEffect, useState } from "react";
import Head from "next/head";
import { api } from "@/lib/api";
import RoomsPanel from "@/components/RoomsPanel";
import BookingPaymentPanel from "@/components/BookingPaymentPanel";
import ComplaintsPanel from "@/components/ComplaintsPanel";
import AuditLogPanel from "@/components/AuditLogPanel";

const TABS = [
  { id: "kamar", label: "Kamar" },
  { id: "sewa", label: "Sewa & Bayar" },
  { id: "keluhan", label: "Keluhan" },
  { id: "audit", label: "Audit Log" },
];

export default function Home() {
  const [activeTab, setActiveTab] = useState("kamar");
  const [rooms, setRooms] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [auditLogs, setAuditLogs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setApiError(null);
    try {
      const [roomsData, complaintsData, logsData] = await Promise.all([
        api.getRooms(),
        api.getComplaints(),
        api.getAuditLogs(),
      ]);
      setRooms(Array.isArray(roomsData) ? roomsData : []);
      setComplaints(Array.isArray(complaintsData) ? complaintsData : []);
      setAuditLogs(logsData);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const totalKamar = rooms.length;
  const tersedia = rooms.filter((r) => r.status === "tersedia").length;
  const terisi = rooms.filter((r) => r.status === "terisi").length;

  return (
    <>
      <Head>
        <title>Sistem Manajemen Kos</title>
        <meta
          name="description"
          content="Dashboard operasional Sistem Manajemen Kos untuk pengelolaan kamar, sewa, pembayaran, keluhan, dan audit log."
        />
      </Head>

      <div className="min-h-screen flex flex-col">
        {/* Header */}
        <header className="bg-white border-b border-[#e5e1d8]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-[#1c1b18]">
                Sistem Manajemen Kos
              </h1>
              <p className="text-sm text-[#6b665c]">
                Operasional kamar, transaksi sewa, keluhan penghuni, dan audit log
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                  apiError
                    ? "bg-red-50 text-red-800 border-red-200"
                    : "bg-emerald-50 text-emerald-800 border-emerald-200"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    apiError ? "bg-red-600" : "bg-emerald-600"
                  }`}
                />
                {apiError ? "API Terputus" : "API Terhubung"}
              </span>

              <button
                type="button"
                onClick={loadAll}
                disabled={loading}
                className="px-3 py-1.5 rounded-lg border border-[#e5e1d8] bg-[#f7f5f0] hover:bg-[#ebe6dc] text-sm font-medium text-[#1c1b18] disabled:opacity-50 cursor-pointer"
              >
                {loading ? "Memuat..." : "Segarkan"}
              </button>
            </div>
          </div>

          {/* Navigation Tabs + Reconciled Summary */}
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e1d8]">
            <nav className="flex gap-1 -mb-px" aria-label="Menu utama">
              {TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                      active
                        ? "border-[#9a3412] text-[#9a3412]"
                        : "border-transparent text-[#6b665c] hover:text-[#1c1b18]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            <div className="py-2 flex items-center gap-4 text-xs text-[#6b665c] tabular-nums">
              <span>
                Total: <strong className="text-[#1c1b18]">{totalKamar} kamar</strong>
              </span>
              <span>
                Tersedia: <strong className="text-emerald-700">{tersedia}</strong>
              </span>
              <span>
                Terisi: <strong className="text-sky-700">{terisi}</strong>
              </span>
              <span>
                Keluhan: <strong className="text-[#1c1b18]">{complaints.length}</strong>
              </span>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
          {apiError && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
              <p className="font-medium">Gagal terhubung ke backend API</p>
              <p className="mt-0.5 text-red-700">
                Pastikan server FastAPI berjalan di{" "}
                <code className="font-mono">http://localhost:8000</code> ({apiError}).
              </p>
            </div>
          )}

          {activeTab === "kamar" && (
            <RoomsPanel rooms={rooms} onRefresh={loadAll} />
          )}

          {activeTab === "sewa" && (
            <BookingPaymentPanel rooms={rooms} onRefresh={loadAll} />
          )}

          {activeTab === "keluhan" && (
            <ComplaintsPanel
              complaints={complaints}
              rooms={rooms}
              onRefresh={loadAll}
            />
          )}

          {activeTab === "audit" && (
            <AuditLogPanel auditLogs={auditLogs} onRefresh={loadAll} />
          )}
        </main>
      </div>
    </>
  );
}
