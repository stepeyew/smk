import { useCallback, useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { api } from "@/lib/api";
import LoginPanel from "@/components/LoginPanel";
import RoomsPanel from "@/components/RoomsPanel";
import AssignTenantPanel from "@/components/AssignTenantPanel";
import AdminBillingPanel from "@/components/AdminBillingPanel";
import AdminComplaintsPanel from "@/components/AdminComplaintsPanel";
import ProfilePanel from "@/components/ProfilePanel";
import AuditLogPanel from "@/components/AuditLogPanel";
import TenantDashboard from "@/components/TenantDashboard";
import RevenueChartPanel from "@/components/RevenueChartPanel";
import ChatNotificationWidget from "@/components/ChatNotificationWidget";


const ADMIN_TABS = [
  { id: "kamar", label: "Kamar" },
  { id: "penghuni", label: "Penempatan Penghuni" },
  { id: "pembayaran", label: "Pembayaran Penghuni" },
  { id: "pengaduan", label: "Pengaduan Penghuni" },
  { id: "profil", label: "Profil" },
  { id: "audit", label: "Audit Log" },
];

export default function Home() {
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState("kamar");
  const [unreadChat, setUnreadChat] = useState(0);

  // Data Sinkron
  const [rooms, setRooms] = useState([]);
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [auditLogs, setAuditLogs] = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);

  // Pulihkan sesi login dari sessionStorage jika halaman di-refresh
  useEffect(() => {
    const saved = sessionStorage.getItem("smk_user");
    if (saved) {
      try {
        setCurrentUser(JSON.parse(saved));
      } catch {
        sessionStorage.removeItem("smk_user");
      }
    }
  }, []);

  const loadData = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    setApiError(null);
    try {
      if (currentUser.role === "admin") {
        const [roomsData, usersData, paymentsData, complaintsData, logsData] =
          await Promise.all([
            api.getRooms(),
            api.getUsers(),
            api.getPayments(),
            api.getComplaints(),
            api.getAuditLogs(),
          ]);
        setRooms(Array.isArray(roomsData) ? roomsData : []);
        setUsers(Array.isArray(usersData) ? usersData : []);
        setPayments(Array.isArray(paymentsData) ? paymentsData : []);
        setComplaints(Array.isArray(complaintsData) ? complaintsData : []);
        setAuditLogs(logsData);
      } else {
        const [meData, paymentsData, complaintsData] = await Promise.all([
          api.getMe(currentUser.id),
          api.getPayments(currentUser.id),
          api.getComplaints(currentUser.id),
        ]);
        setCurrentUser(meData);
        sessionStorage.setItem("smk_user", JSON.stringify(meData));
        setPayments(Array.isArray(paymentsData) ? paymentsData : []);
        setComplaints(Array.isArray(complaintsData) ? complaintsData : []);
      }
    } catch (err) {
      setApiError(err.message);
    } finally {
      setLoading(false);
    }
  }, [currentUser?.id, currentUser?.role]);

  useEffect(() => {
    if (currentUser) {
      loadData();
    }
  }, [currentUser?.id, loadData]);

  function handleLoginSuccess(user) {
    setCurrentUser(user);
    setActiveTab("kamar");
    sessionStorage.setItem("smk_user", JSON.stringify(user));
  }

  function handleProfileUpdated(updatedUser) {
    const merged = { ...currentUser, ...updatedUser };
    setCurrentUser(merged);
    sessionStorage.setItem("smk_user", JSON.stringify(merged));
    loadData();
  }

  function handleLogout() {
    setCurrentUser(null);
    sessionStorage.removeItem("smk_user");
  }

  // 1. Jika belum login -> tampilkan halaman Login
  if (!currentUser) {
    return (
      <>
        <Head>
          <title>Login — Sistem Manajemen Kos</title>
        </Head>
        <LoginPanel onLoginSuccess={handleLoginSuccess} />
      </>
    );
  }

  // 2. Jika login sebagai Penghuni -> tampilkan Dashboard Khusus Penghuni
  if (currentUser.role === "penghuni") {
    return (
      <>
        <Head>
          <title>Portal Penghuni — Sistem Manajemen Kos</title>
        </Head>
        <TenantDashboard
          user={currentUser}
          payments={payments}
          complaints={complaints}
          onRefresh={loadData}
          onProfileUpdated={handleProfileUpdated}
          onLogout={handleLogout}
        />
      </>
    );
  }

  // 3. Jika login sebagai Pemilik/Pengelola Kos (admin) -> tampilkan Dashboard Pengelola
  const totalKamar = rooms.length;
  const tersedia = rooms.filter((r) => r.status === "tersedia").length;
  const terisi = rooms.filter((r) => r.status === "terisi").length;

  return (
    <>
      <Head>
        <title>Dashboard Pengelola — Sistem Manajemen Kos</title>
      </Head>

      <div className="min-h-screen flex flex-col bg-[#f7f5f0]">
        {/* Header Pengelola */}
        <header className="bg-white border-b border-[#e5e1d8]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-[#1c1b18]">
                Sistem Manajemen Kos — Pengelola
              </h1>
              <p className="text-sm text-[#6b665c]">
                Selamat datang, <strong className="text-[#1c1b18]">{currentUser.nama}</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link href="/csr" className="text-xs text-[#6b665c] hover:underline">
                CSR
              </Link>
              <Link href="/ssr" className="text-xs text-[#6b665c] hover:underline">
                SSR
              </Link>
              <Link
                href="/monitoring"
                onClick={() => setUnreadChat(0)}
                className="relative inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-xs font-medium text-[#9a3412] transition-colors"
              >
                <span>Chat & Grup Kos</span>
                {unreadChat > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold">
                    {unreadChat}
                  </span>
                )}
              </Link>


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
                onClick={loadData}
                disabled={loading}
                className="px-3 py-1.5 rounded-lg border border-[#e5e1d8] bg-[#f7f5f0] hover:bg-[#ebe6dc] text-sm font-medium text-[#1c1b18] disabled:opacity-50 cursor-pointer"
              >
                {loading ? "Memuat..." : "Segarkan"}
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="px-3.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 text-sm font-medium cursor-pointer"
              >
                Logout
              </button>
            </div>
          </div>

          {/* Navigation Tabs & Ringkasan */}
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e1d8]">
            <nav className="flex flex-wrap gap-1 -mb-px" aria-label="Menu pengelola">
              {ADMIN_TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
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
         <>
           <RevenueChartPanel payments={payments} rooms={rooms} />
           <RoomsPanel rooms={rooms} onRefresh={loadData} />
         </>
       )}


          {activeTab === "penghuni" && (
            <AssignTenantPanel
              rooms={rooms}
              users={users}
              onRefresh={loadData}
            />
          )}

          {activeTab === "pembayaran" && (
            <AdminBillingPanel
              users={users}
              payments={payments}
              onRefresh={loadData}
            />
          )}

          {activeTab === "pengaduan" && (
            <AdminComplaintsPanel
              complaints={complaints}
              onRefresh={loadData}
            />
          )}

          {activeTab === "profil" && (
            <ProfilePanel
              user={currentUser}
              onProfileUpdated={handleProfileUpdated}
            />
          )}

          {activeTab === "audit" && (
            <AuditLogPanel auditLogs={auditLogs} onRefresh={loadData} />
          )}
        </main>

        <ChatNotificationWidget
          user={currentUser}
          onUnreadChange={setUnreadChat}
        />
      </div>
    </>
  );
}
