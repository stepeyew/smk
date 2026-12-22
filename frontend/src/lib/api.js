const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message = data?.detail || `Permintaan gagal (${res.status})`;
    throw new Error(typeof message === "string" ? message : JSON.stringify(message));
  }
  return data;
}

export const api = {
  // 1. Autentikasi & Profil
  login: (payload) =>
    request("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  getMe: (userId) => request(`/auth/me/${userId}`),
  updateProfile: (userId, payload) =>
    request(`/auth/profile/${userId}`, { method: "PUT", body: JSON.stringify(payload) }),

  // 2. Penghuni & Penempatan Kamar
  getUsers: () => request("/users"),
  assignTenant: (payload) =>
    request("/admin/assign-tenant", { method: "POST", body: JSON.stringify(payload) }),
  updateTenant: (tenantId, payload) =>
    request(`/admin/tenants/${tenantId}`, { method: "PUT", body: JSON.stringify(payload) }),
  checkoutTenant: (tenantId) =>
    request(`/admin/checkout-tenant/${tenantId}`, { method: "POST" }),

  // 3. CRUD Kamar
  getRooms: () => request("/rooms"),
  createRoom: (payload) =>
    request("/rooms", { method: "POST", body: JSON.stringify(payload) }),
  updateRoom: (roomId, payload) =>
    request(`/rooms/${roomId}`, { method: "PUT", body: JSON.stringify(payload) }),
  updateRoomStatus: (roomId, status) =>
    request(`/rooms/${roomId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  deleteRoom: (roomId) => request(`/rooms/${roomId}`, { method: "DELETE" }),

  // 4. Tagihan & Pembayaran (Sinkron Pengelola & Penghuni)
  sendBill: (payload) =>
    request("/admin/send-bill", { method: "POST", body: JSON.stringify(payload) }),
  deleteBill: (paymentId) =>
    request(`/admin/bills/${paymentId}`, { method: "DELETE" }),
  getPayments: (userId = null) =>
    request(userId ? `/payments?user_id=${userId}` : "/payments"),
  payTenantBill: (paymentId, metode) =>
    request(`/tenant/pay-bill/${paymentId}`, {
      method: "POST",
      body: JSON.stringify({ metode }),
    }),

  // 5. Pengaduan & Balasan
  getComplaints: (userId = null) =>
    request(userId ? `/complaints?user_id=${userId}` : "/complaints"),
  submitComplaint: (payload) =>
    request("/complaints", { method: "POST", body: JSON.stringify(payload) }),
  replyComplaint: (complaintId, payload) =>
    request(`/admin/complaints/${complaintId}/reply`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  // 6. Audit Log
  getAuditLogs: () => request("/audit-logs"),
};

export function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}
