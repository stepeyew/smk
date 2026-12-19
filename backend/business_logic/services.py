from business_logic.interfaces import IRoomRepository, IBookingRepository, IPaymentMethod
from business_logic.exceptions import (
    RoomUnavailableError,
    InvalidBookingDurationError,
    ResourceNotFoundError
)

class KosManagementService:
    def __init__(self, room_repo: IRoomRepository, booking_repo: IBookingRepository):
        self.room_repo = room_repo
        self.booking_repo = booking_repo

    def book_room(self, user_id: int, room_id: int, durasi_bulan: int):
        # Aturan Bisnis 1: Durasi sewa kos VIP minimal 3 bulan, Reguler minimal 1 bulan
        room = self.room_repo.get_by_id(room_id)
        if not room:
            raise ResourceNotFoundError(f"Kamar dengan ID {room_id} tidak ditemukan.")

        # Aturan Bisnis 2: Kamar hanya bisa dipesan jika berstatus 'tersedia'
        if room.status != "tersedia":
            raise RoomUnavailableError(f"Kamar {room.nomor_kamar} sedang {room.status} dan tidak dapat dipesan.")

        if room.tipe.upper() == "VIP" and durasi_bulan < 3:
            raise InvalidBookingDurationError("Kamar tipe VIP wajib disewa minimal 3 bulan.")

        total_tagihan = room.harga_bulanan * durasi_bulan
        booking = self.booking_repo.create_booking(user_id, room_id, durasi_bulan, total_tagihan)
        self.room_repo.update_status(room, "terisi")
        return booking

    # Polymorphism & LSP: Menerima IPaymentMethod apapun tanpa isinstance()
    def pay_booking(self, booking_id: int, payment_processor: IPaymentMethod):
        booking = self.booking_repo.get_by_id(booking_id)
        if not booking:
            raise ResourceNotFoundError(f"Data booking ID {booking_id} tidak ditemukan.")

        trx_result = payment_processor.process_payment(booking.total_tagihan)
        payment = self.booking_repo.save_payment(
            booking_id=booking.id,
            kode_trx=trx_result["kode_transaksi"],
            jumlah=trx_result["total_dibayar"],
            metode=trx_result["metode"]
        )
        return payment, trx_result
