from abc import ABC, abstractmethod
from schemas.dto import GradingSummary

class IAIEvaluator(ABC):
    @abstractmethod
    def evaluate(self, text: str) -> GradingSummary:
        """Kontrak method evaluasi yang tidak bergantung pada vendor AI tertentu."""
        pass

class MockAIEvaluator(IAIEvaluator):
    def __init__(self, failure_mode: str = "none"):
        self.failure_mode = failure_mode
        self.attempt_counter = 0

    def evaluate(self, text: str) -> GradingSummary:
        self.attempt_counter += 1

        # Simulasi kegagalan sementara (gagal di percobaan ke-1 & ke-2, berhasil di ke-3)
        if self.failure_mode == "transient" and self.attempt_counter < 3:
            raise ConnectionError("Timeout sementara saat menghubungi layanan AI Evaluator.")

        # Simulasi kegagalan permanen (selalu gagal hingga semua retry habis)
        if self.failure_mode == "permanent":
            raise ConnectionError("Layanan AI Evaluator tidak dapat dijangkau (503 Service Unavailable).")

        text_lower = text.lower()
        if any(kata in text_lower for kata in ["listrik", "korslet", "bocor parah", "air mati", "kebakaran"]):
            raw_result = {
                "grade": "A",
                "similarity_score": 0.95,
                "notes": "Urgensi Darurat: Fasilitas vital terganggu, teknisi wajib segera ditugaskan."
            }
        elif any(kata in text_lower for kata in ["ac", "kunci", "pintu", "wc mampet"]):
            raw_result = {
                "grade": "B",
                "similarity_score": 0.84,
                "notes": "Urgensi Tinggi: Gangguan kenyamanan utama, jadwalkan perbaikan hari ini."
            }
        elif any(kata in text_lower for kata in ["wifi", "lampu", "keran"]):
            raw_result = {
                "grade": "C",
                "similarity_score": 0.76,
                "notes": "Urgensi Sedang: Perbaikan terjadwal dalam 1x24 jam."
            }
        else:
            raw_result = {
                "grade": "D",
                "similarity_score": 0.65,
                "notes": "Urgensi Rendah: Keluhan umum atau saran pemeliharaan rutin."
            }

        # Validasi output menggunakan Pydantic sebelum dikembalikan
        return GradingSummary(**raw_result)
