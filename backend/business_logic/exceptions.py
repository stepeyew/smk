class DomainError(Exception):
    """Base exception untuk seluruh pelanggaran aturan bisnis."""
    pass

class RoomUnavailableError(DomainError):
    """Dilempar ketika kamar tidak tersedia atau sedang perbaikan."""
    pass

class InvalidBookingDurationError(DomainError):
    """Dilempar ketika durasi sewa melanggar aturan bisnis."""
    pass

class ResourceNotFoundError(DomainError):
    """Dilempar ketika data kamar/booking tidak ditemukan."""
    pass
