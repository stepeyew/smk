import uuid
from business_logic.interfaces import IPaymentMethod

class CashPayment(IPaymentMethod):
    def process_payment(self, amount: float) -> dict:
        return {
            "kode_transaksi": str(uuid.uuid4()),
            "metode": "Tunai (Cash)",
            "tagihan_pokok": amount,
            "biaya_admin": 0.0,
            "total_dibayar": amount,
        }

class TransferPayment(IPaymentMethod):
    def process_payment(self, amount: float) -> dict:
        admin_fee = 2500.0  # Biaya layanan bank (tidak masuk ke pemilik kos)
        return {
            "kode_transaksi": str(uuid.uuid4()),
            "metode": "Transfer Bank",
            "tagihan_pokok": amount,
            "biaya_admin": admin_fee,
            "total_dibayar": amount + admin_fee,
        }

class DigitalWalletPayment(IPaymentMethod):
    def process_payment(self, amount: float) -> dict:
        admin_fee = 1000.0  # Biaya layanan e-wallet
        return {
            "kode_transaksi": str(uuid.uuid4()),
            "metode": "E-Wallet",
            "tagihan_pokok": amount,
            "biaya_admin": admin_fee,
            "total_dibayar": amount + admin_fee,
        }