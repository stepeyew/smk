import { useEffect, useState } from "react";
import { api, formatRupiah } from "@/lib/api";

export default function BookingPaymentPanel({ rooms, users = [], onRefresh }) {
  const availableRooms = rooms.filter((r) => r.status === "tersedia");

  const [userId, setUserId] = useState("");
  const [roomId, setRoomId] = useState("");
  const [durasi, setDurasi] = useState("1");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingResult, setBookingResult] = useState(null);
  const [bookingError, setBookingError] = useState(null);

  const [paymentBookingId, setPaymentBookingId] = useState("");
  const [metode, setMetode] = useState("transfer");
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentResult, setPaymentResult] = useState(null);
  const [paymentError, setPaymentError] = useState(null);

  useEffect(() => {
    if (users.length > 0 && !userId) {
      setUserId(String(users[0].id));
    }
  }, [users, userId]);

  const selectedRoom = rooms.find((r) => String(r.id) === String(roomId));
  const estimatedTotal = selectedRoom
    ? Number(selectedRoom.harga_bulanan) * Number(durasi || 0)
    : 0;

  async function handleBooking(e) {
    e.preventDefault();
    setBookingError(null);
    setBookingResult(null);
    setBookingLoading(true);
    try {
      const res = await api.createBooking({
        user_id: Number(userId),
        room_id: Number(roomId),
        durasi_bulan: Number(durasi),
      });
      setBookingResult(res);
      if (res?.id) {
        setPaymentBookingId(String(res.id));
      }
      await onRefresh();
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setBookingLoading(false);
    }
  }

  async function handlePayment(e) {
    e.preventDefault();
    setPaymentError(null);
    setPaymentResult(null);
    setPaymentLoading(true);
    try {
      const res = await api.processPayment({
        booking_id: Number(paymentBookingId),
        metode,
      });
      setPaymentResult(res);
      await onRefresh();
    } catch (err) {
      setPaymentError(err.message);
    } finally {
      setPaymentLoading(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      {/* Form Booking */}
      <section className="bg-white border border-[#e5e1d8] rounded-xl p-5">
        <h2 className="text-lg font-semibold text-[#1c1b18]">Buat Sewa Kamar</h2>
        <p className="text-sm text-[#6b665c] mt-0.5">
          Pilih penghuni, kamar yang tersedia, dan durasi sewa (1–24 bulan).
        </p>

        <form onSubmit={handleBooking} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="booking_user_id"
                className="block text-sm font-medium text-[#1c1b18] mb-1"
              >
                Penghuni
              </label>
              <select
                id="booking_user_id"
                required
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
              >
                <option value="">-- Pilih penghuni --</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    #{u.id} — {u.nama}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="booking_durasi"
                className="block text-sm font-medium text-[#1c1b18] mb-1"
              >
                Durasi (bulan)
              </label>
              <input
                id="booking_durasi"
                type="number"
                required
                min={1}
                max={24}
                value={durasi}
                onChange={(e) => setDurasi(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm tabular-nums focus:outline-none focus:border-[#9a3412]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="booking_room_id"
              className="block text-sm font-medium text-[#1c1b18] mb-1"
            >
              Kamar Tersedia ({availableRooms.length})
            </label>
            <select
              id="booking_room_id"
              required
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm focus:outline-none focus:border-[#9a3412]"
            >
              <option value="">-- Pilih kamar --</option>
              {availableRooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nomor_kamar} ({r.tipe}) — {formatRupiah(r.harga_bulanan)}/bln
                </option>
              ))}
            </select>
          </div>

          {selectedRoom && (
            <div className="p-3 rounded-lg bg-[#f7f5f0] border border-[#e5e1d8] flex items-center justify-between text-sm">
              <span className="text-[#6b665c]">Estimasi total sewa</span>
              <span className="font-semibold text-[#1c1b18] tabular-nums">
                {formatRupiah(estimatedTotal)}
              </span>
            </div>
          )}

          <button
            type="submit"
            disabled={bookingLoading || !roomId || !userId}
            className="w-full py-2.5 px-4 rounded-lg bg-[#9a3412] hover:bg-[#7c2d12] text-white text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
          >
            {bookingLoading ? "Memproses..." : "Buat Booking"}
          </button>
        </form>

        {bookingError && (
          <div className="mt-4 px-3.5 py-2.5 rounded-lg text-sm bg-red-50 text-red-800 border border-red-200">
            {bookingError}
          </div>
        )}

        {bookingResult && (
          <div className="mt-4 p-3.5 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 text-sm space-y-1">
            <p className="font-medium">Booking berhasil dibuat</p>
            <p className="tabular-nums">
              ID Booking: <strong>#{bookingResult.id}</strong> · Total:{" "}
              <strong>{formatRupiah(bookingResult.total_tagihan)}</strong>
            </p>
          </div>
        )}
      </section>

      {/* Form Pembayaran */}
      <section className="bg-white border border-[#e5e1d8] rounded-xl p-5">
        <h2 className="text-lg font-semibold text-[#1c1b18]">Proses Pembayaran</h2>
        <p className="text-sm text-[#6b665c] mt-0.5">
          Masukkan ID booking dan pilih metode pembayaran.
        </p>

        <form onSubmit={handlePayment} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="payment_booking_id"
              className="block text-sm font-medium text-[#1c1b18] mb-1"
            >
              ID Booking
            </label>
            <input
              id="payment_booking_id"
              type="number"
              required
              min={1}
              placeholder="Contoh: 1"
              value={paymentBookingId}
              onChange={(e) => setPaymentBookingId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-sm tabular-nums focus:outline-none focus:border-[#9a3412]"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-[#1c1b18] mb-1.5">
              Metode Pembayaran
            </span>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "transfer", label: "Transfer Bank" },
                { value: "ewallet", label: "E-Wallet" },
                { value: "cash", label: "Tunai" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMetode(opt.value)}
                  className={`py-2 px-3 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                    metode === opt.value
                      ? "bg-[#1c1b18] text-white border-[#1c1b18]"
                      : "bg-[#f7f5f0] text-[#1c1b18] border-[#e5e1d8] hover:bg-[#ebe6dc]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={paymentLoading || !paymentBookingId}
            className="w-full py-2.5 px-4 rounded-lg bg-[#1c1b18] hover:bg-black text-white text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
          >
            {paymentLoading ? "Memproses..." : "Bayar Sekarang"}
          </button>
        </form>

        {paymentError && (
          <div className="mt-4 px-3.5 py-2.5 rounded-lg text-sm bg-red-50 text-red-800 border border-red-200">
            {paymentError}
          </div>
        )}

        {paymentResult && (
          <div className="mt-4 p-3.5 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 text-sm space-y-1">
            <p className="font-medium">
              Pembayaran berhasil (#{paymentResult.payment_id})
            </p>
            {typeof paymentResult.detail === "object" ? (
              <p className="text-xs">
                Kode: <code className="font-mono">{paymentResult.detail.kode_transaksi}</code> ·{" "}
                {paymentResult.detail.metode} · Total:{" "}
                <strong>{formatRupiah(paymentResult.detail.total_dibayar)}</strong>
              </p>
            ) : (
              <p>{paymentResult.detail}</p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
