import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";

export default function ChatNotificationWidget({ user, onUnreadChange }) {
  const router = useRouter();
  const [toastMsg, setToastMsg] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!user) return;

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8080";
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          event: "AUTH",
          username: user.username,
          nama: user.nama,
          role: user.role,
        })
      );
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.event === "NEW_MESSAGE" && data.message) {
          const msg = data.message;
          if (msg.senderUsername === user.username || msg.senderRole === "system") {
            return;
          }

          if (onUnreadChange) {
            onUnreadChange((prev) => prev + 1);
          }

          setToastMsg({
            roomId: data.roomId,
            senderNama: msg.senderNama,
            senderRole: msg.senderRole,
            text: msg.text,
            timestamp: msg.timestamp,
          });

          if (timerRef.current) clearTimeout(timerRef.current);
          timerRef.current = setTimeout(() => {
            setToastMsg(null);
          }, 30000);
        }
      } catch {
        // Abaikan pesan non-JSON
      }
    };

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      ws.close();
    };
  }, [user?.username, user?.role]);

  if (!toastMsg) return null;

  function handleOpenRoom() {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToastMsg(null);
    router.push(`/monitoring?room=${encodeURIComponent(toastMsg.roomId)}`);
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm w-full bg-white border border-[#9a3412]/40 rounded-2xl shadow-xl p-4">
      <div className="flex items-start justify-between gap-2">
        <div
          onClick={handleOpenRoom}
          className="flex-1 cursor-pointer space-y-1"
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-bold text-[#9a3412]">
              Pesan Baru · {toastMsg.senderNama} (
              {toastMsg.senderRole === "admin" ? "Pengelola" : "Penghuni"})
            </span>
          </div>
          <p className="text-sm text-[#1c1b18] line-clamp-2">{toastMsg.text}</p>
          <p className="text-[11px] text-[#6b665c]">
            Klik untuk membalas · Hilang otomatis dalam 30 detik
          </p>
        </div>

        <button
          type="button"
          onClick={() => setToastMsg(null)}
          className="text-xs text-[#6b665c] hover:text-[#1c1b18] px-1.5 py-0.5 cursor-pointer"
          aria-label="Tutup notifikasi"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
