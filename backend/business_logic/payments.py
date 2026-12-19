import uuid
from business_logic.interfaces import IPaymentMethod

class CashPayment(IPaymentMethod):
    def process_payment(self, amount: float) -> dict:
        return {
            "kode_transaksi": str(uuid.uuid4()),
            "metode": "Cash",
            "biaya_admin": 0.0,
            "total_dibayar": amount,
            "status": "lunas"
        }

class TransferPayment(IPaymentMethod):
    def process_payment(self, amount: float) -> dict:
        return {
            "kode_transaksi": str(uuid.uuid4()),
            "metode": "Transfer Bank",
            "biaya_admin": 2500.0,
            "total_dibayar": amount + 2500.0,
            "status": "lunas"
        }

# Perluasan baru tanpa mengubah kode service (Open/Closed Principle)
class DigitalWalletPayment(IPaymentMethod):
    def process_payment(self, amount: float) -> dict:
        return {
            "kode_transaksi": str(uuid.uuid4()),
            "metode": "E-Wallet (QRIS)",
            "biaya_admin": 1000.0,
            "total_dibayar": amount + 1000.0,
            "status": "lunas"
        }
