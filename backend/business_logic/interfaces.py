from abc import ABC, abstractmethod
from typing import List, Optional
from models.domain_models import Room, Booking, Payment

class IRoomRepository(ABC):
    @abstractmethod
    def get_all(self) -> List[Room]: pass

    @abstractmethod
    def get_by_id(self, room_id: int) -> Optional[Room]: pass

    @abstractmethod
    def create(self, nomor_kamar: str, tipe: str, harga_bulanan: float) -> Room: pass

    @abstractmethod
    def update_status(self, room: Room, status: str) -> Room: pass

    @abstractmethod
    def delete(self, room: Room) -> None: pass

class IBookingRepository(ABC):
    @abstractmethod
    def create_booking(self, user_id: int, room_id: int, durasi: int, total: float) -> Booking: pass

    @abstractmethod
    def get_by_id(self, booking_id: int) -> Optional[Booking]: pass

    @abstractmethod
    def save_payment(self, booking_id: int, kode_trx: str, jumlah: float, metode: str) -> Payment: pass

# Interface untuk OCP & LSP
class IPaymentMethod(ABC):
    @abstractmethod
    def process_payment(self, amount: float) -> dict:
        """Kontrak jelas: menerima jumlah bayar, mengembalikan dict detail transaksi."""
        pass
