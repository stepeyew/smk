import json
import time
from datetime import datetime
from pathlib import Path
from ai_evaluator.evaluator import IAIEvaluator
from schemas.dto import GradingSummary

class JSONStructuredLogger:
    def __init__(self, log_file: str = "../logs/structured_retry.json"):
        self.log_path = Path(__file__).resolve().parent.parent / log_file
        self.log_path.parent.mkdir(parents=True, exist_ok=True)
        if not self.log_path.exists():
            self.log_path.write_text("[]", encoding="utf-8")

    def log_event(
        self,
        service_name: str,
        attempt_number: int,
        status: str,
        error_info: str | None,
        fallback_activated: bool
    ):
        entry = {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "nama_layanan": service_name,
            "nomor_percobaan": attempt_number,
            "status_percobaan": status,
            "informasi_kesalahan": error_info,
            "status_aktivasi_fallback": fallback_activated
        }
        try:
            existing = json.loads(self.log_path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            existing = []
        existing.append(entry)
        self.log_path.write_text(json.dumps(existing, indent=2), encoding="utf-8")

class ResilientAIEvaluationService:
    def __init__(self, evaluator: IAIEvaluator, max_retries: int = 3, base_delay: float = 0.5):
        self.evaluator = evaluator
        self.max_retries = max_retries
        self.base_delay = base_delay
        self.logger = JSONStructuredLogger()

    def _fallback_evaluate(self, text: str) -> GradingSummary:
        """Layanan cadangan lokal ketika AI utama gagal total."""
        return GradingSummary(
            grade="B",
            similarity_score=0.50,
            notes="[FALLBACK SERVICE] Evaluasi cadangan lokal aktif: Keluhan dicatat untuk verifikasi manual admin kos."
        )

    def evaluate_with_resilience(self, text: str) -> tuple[GradingSummary, bool]:
        service_name = self.evaluator.__class__.__name__

        # Percobaan awal (attempt 1) + maksimal 3 kali retry (total maksimal 4 kali)
        for attempt in range(1, self.max_retries + 2):
            try:
                result = self.evaluator.evaluate(text)
                self.logger.log_event(
                    service_name=service_name,
                    attempt_number=attempt,
                    status="SUCCESS",
                    error_info=None,
                    fallback_activated=False
                )
                return result, False
            except ConnectionError as exc:
                is_last_attempt = attempt > self.max_retries
                self.logger.log_event(
                    service_name=service_name,
                    attempt_number=attempt,
                    status="FAILED",
                    error_info=str(exc),
                    fallback_activated=is_last_attempt
                )
                if not is_last_attempt:
                    # Exponential backoff: jeda bertambah bertahap (0.5s, 1.0s, 2.0s)
                    delay = self.base_delay * (2 ** (attempt - 1))
                    time.sleep(delay)

        # Jika seluruh retry habis, jalankan Fallback Service
        fallback_result = self._fallback_evaluate(text)
        return fallback_result, True
