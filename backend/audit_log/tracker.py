from abc import ABC, abstractmethod
from collections import namedtuple, Counter, defaultdict
from sqlalchemy.orm import Session
from models.domain_models import AuditLogModel

# Immutable Data Structure
LogEntry = namedtuple("LogEntry", ["ip_address", "endpoint", "status_code"])

class ILogTracker(ABC):
    @abstractmethod
    def record_log(self, entry: LogEntry) -> None:
        pass

    @abstractmethod
    def get_frequency_by_status(self) -> dict:
        pass

class MemoryLogTracker(ILogTracker):
    def __init__(self):
        self.status_counter = Counter({200: 0, 404: 0, 500: 0})
        self.endpoints_by_status = defaultdict(list)
        self.unique_ips = set()
        self.history = []

    def record_log(self, entry: LogEntry, db: Session = None) -> None:
        self.status_counter[entry.status_code] += 1
        self.endpoints_by_status[entry.status_code].append(entry.endpoint)
        self.unique_ips.add(entry.ip_address)
        self.history.append(entry._asdict())

        # Simpan permanen ke PostgreSQL jika sesi DB tersedia
        if db is not None:
            db_log = AuditLogModel(
                ip_address=entry.ip_address,
                endpoint=entry.endpoint,
                status_code=entry.status_code
            )
            db.add(db_log)
            db.commit()

    def get_frequency_by_status(self) -> dict:
        return dict(self.status_counter)

    def get_summary(self) -> dict:
        return {
            "total_requests": len(self.history),
            "frequency_by_status": self.get_frequency_by_status(),
            "endpoints_by_status": dict(self.endpoints_by_status),
            "unique_ip_count": len(self.unique_ips),
            "history": self.history[-20:]  # 20 riwayat terakhir
        }

# Singleton instance untuk aplikasi
global_log_tracker = MemoryLogTracker()
