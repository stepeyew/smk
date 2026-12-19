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
  // Kamar
  getRooms: () => request("/rooms"),
  createRoom: (payload) =>
    request("/rooms", { method: "POST", body: JSON.stringify(payload) }),
  updateRoomStatus: (roomId, status) =>
    request(`/rooms/${roomId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  deleteRoom: (roomId) => request(`/rooms/${roomId}`, { method: "DELETE" }),

  // Sewa & Pembayaran
  createBooking: (payload) =>
    request("/bookings", { method: "POST", body: JSON.stringify(payload) }),
  processPayment: (payload) =>
    request("/payments", { method: "POST", body: JSON.stringify(payload) }),

  // Keluhan
  getComplaints: () => request("/complaints"),
  submitComplaint: (payload) =>
    request("/complaints", { method: "POST", body: JSON.stringify(payload) }),

  // Audit Log
  getAuditLogs: () => request("/audit-logs"),
};

export function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}
