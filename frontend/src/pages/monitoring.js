import { useState, useEffect, useRef } from "react";
import Head from "next/head";
import Link from "next/link";

export default function MonitoringPage() {
  const [connected, setConnected] = useState(false);
  const [activeClients, setActiveClients] = useState(0);
  const [messages, setMessages] = useState([]);
  const [inputMsg, setInputMsg] = useState("");
  const wsRef = useRef(null);

  useEffect(() => {
    const ws = new WebSocket("ws://localhost:8080");
    wsRef.current = ws;

    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (typeof data.activeClients === "number") {
          setActiveClients(data.activeClients);
        }
        setMessages((prev) => [data, ...prev].slice(0, 30));
      } catch {
        // Abaikan pesan non-JSON
      }
    };

    return () => ws.close();
  }, []);

  function handleSend(e) {
    e.preventDefault();
    if (!inputMsg.trim() || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ sender: "Pengelola/Penghuni", text: inputMsg.trim() }));
    setInputMsg("");
  }

  return (
    <>
      <Head>
        <title>Live Monitoring WebSocket — Sistem Manajemen Kos</title>
      </Head>

      <div className="min-h-screen bg-[#f7f5f0] p-6 sm:p-10">
        <div className="max-w-4xl mx-auto bg-white border border-[#e5e1d8] rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#e5e1d8]">
            <div>
              <h1 className="text-xl font-bold text-[#1c1b18]">
                Live Monitoring & Notifikasi Real-Time (WebSocket)
              </h1>
              <p className="text-sm text-[#6b665c]">
                Pembaruan otomatis setiap 5 detik & sinkronisasi antar tab browser.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`px-3 py-1 rounded-full text-xs font-medium border ${
                  connected
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-red-50 text-red-800 border-red-200"
                }`}
              >
                ● {connected ? `Terhubung (${activeClients} Klien Aktif)` : "Terputus"}
              </span>
              <Link href="/" className="text-sm text-[#6b665c] hover:underline">
                Kembali
              </Link>
            </div>
          </div>

          <form onSubmit={handleSend} className="flex gap-2">
            <input
              type="text"
              placeholder="Kirim pengumuman / pesan real-time ke semua tab..."
              value={inputMsg}
              onChange={(e) => setInputMsg(e.target.value)}
              className="flex-1 px-3.5 py-2 rounded-lg border border-[#e5e1d8] text-sm"
            />
            <button
              type="submit"
              disabled={!connected}
              className="px-4 py-2 rounded-lg bg-[#9a3412] text-white text-sm font-medium disabled:opacity-50 cursor-pointer"
            >
              Kirim Broadcast
            </button>
          </form>

          <div className="space-y-2 max-h-96 overflow-y-auto">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className="p-3 rounded-lg bg-[#faf8f5] border border-[#e5e1d8] text-xs flex justify-between gap-4"
              >
                <div>
                  <span className="font-semibold text-[#9a3412]">[{m.type || "INFO"}] </span>
                  <span className="text-[#1c1b18]">{m.message || m.text}</span>
                </div>
                <span className="text-[#6b665c] shrink-0">{m.timestamp}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
