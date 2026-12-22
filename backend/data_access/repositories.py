from typing import List, Optional
from sqlalchemy.orm import Session
from models.domain_models import Room, Booking, Payment
from business_logic.interfaces import IRoomRepository, IBookingRepository

class PostgresRoomRepository(IRoomRepository):
    def __init__(self, db: Session):
        self.db = db

    def get_all(self) -> List[Room]:
        return self.db.query(Room).order_by(Room.id.asc()).all()

    def get_by_id(self, room_id: int) -> Optional[Room]:
        return self.db.query(Room).filter(Room.id == room_id).first()

    def create(
        self,
        nomor_kamar: str,
        tipe: str,
        harga_bulanan: float,
        deskripsi: str = "Kamar mandi dalam, kasur, lemari, WiFi",
    ) -> Room:
        room = Room(
            nomor_kamar=nomor_kamar,
            tipe=tipe,
            harga_bulanan=harga_bulanan,
            deskripsi=deskripsi,
        )
        self.db.add(room)
        self.db.commit()
        self.db.refresh(room)
        return room

    def update_status(self, room: Room, status: str) -> Room:
        room.status = status
        self.db.commit()
        self.db.refresh(room)
        return room

    def delete(self, room: Room) -> None:
        self.db.delete(room)
        self.db.commit()

class PostgresBookingRepository(IBookingRepository):
    def __init__(self, db: Session):
        self.db = db

    def create_booking(self, user_id: int, room_id: int, durasi: int, total: float) -> Booking:
        booking = Booking(
            user_id=user_id,
            room_id=room_id,
            durasi_bulan=durasi,
            total_tagihan=total,
        )
        self.db.add(booking)
        self.db.commit()
        self.db.refresh(booking)
        return booking

    def get_by_id(self, booking_id: int) -> Optional[Booking]:
        return self.db.query(Booking).filter(Booking.id == booking_id).first()

    def save_payment(self, booking_id: int, kode_trx: str, jumlah: float, metode: str) -> Payment:
        payment = Payment(
            booking_id=booking_id,
            kode_transaksi=kode_trx,
            jumlah_bayar=jumlah,
            metode_bayar=metode,
            status_bayar="lunas",
        )
        self.db.add(payment)
        self.db.commit()
        self.db.refresh(payment)
        return payment
