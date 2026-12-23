import { useState, useEffect, useRef } from "react";
import Head from "next/head";
import Link from "next/link";
import { api } from "@/lib/api";

const EMOJI_CATEGORIES = {
  "😊 Ekspresi": [
    "😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂", "🙂", "🙃", "😉", "😊", "😇",
    "🥰", "😍", "🤩", "😘", "😗", "😚", "😙", "🥲", "😋", "😛", "😜", "🤪", "😝",
    "🤑", "🤗", "🤭", "🤫", "🤔", "🤐", "🤨", "😐", "😑", "😶", "😏", "😒", "🙄",
    "😬", "🤥", "😌", "😔", "😪", "🤤", "😴", "😷", "🤒", "🤕", "🤢", "🤮", "🤧",
    "🥵", "🥶", "🥴", "😵", "🤯", "🤠", "🥳", "🥸", "😎", "🤓", "🧐", "😕", "😟",
    "🙁", "☹️", "😮", "😯", "😲", "😳", "🥺", "😦", "😧", "😨", "😰", "😥", "😢",
    "😭", "😱", "😖", "😣", "😞", "😓", "😩", "😫", "🥱", "😤", "😡", "😠", "🤬",
  ],
  "👍 Gestur": [
    "👋", "🤚", "🖐️", "✋", "🖖", "👌", "🤌", "🤏", "✌️", "🤞", "🤟", "🤘", "🤙",
    "👈", "👉", "👆", "🖕", "👇", "☝️", "👍", "👎", "✊", "👊", "🤛", "🤜", "👏",
    "🙌", "👐", "🤲", "🤝", "🙏", "✍️", "💪", "🦾", "👀", "👁️", "🧠", "🫀", "🗣️",
  ],
  "🍔 Makanan": [
    "🍏", "🍎", "🍐", "🍊", "🍋", "🍌", "🍉", "🍇", "🍓", "🫐", "🍈", "🍒", "🍑",
    "🥭", "🍍", "🥥", "🥝", "🍅", "🥑", "🥦", "🥬", "🥒", "🌶️", "🌽", "🥕", "🥔",
    "🍞", "🥐", "🥖", "🧀", "🥚", "🍳", "🥞", "🥓", "🥩", "🍗", "🍖", "🌭", "🍔",
    "🍟", "🍕", "🥪", "🌮", "🌯", "🥗", "🍜", "🍝", "🍛", "🍣", "🍱", "🍤", "🍙",
    "🍚", "🍘", "🥟", "🍢", "🍡", "🍧", "🍨", "🍦", "🥧", "🧁", "🍰", "🎂", "🍮",
    "🍭", "🍬", "🍫", "🍿", "🍩", "🍪", "🥛", "☕", "🍵", "🧃", "🥤", "🧋", "🍺",
  ],
  "🏠 Kos & Objek": [
    "🏠", "🏡", "🏢", "🛏️", "🛋️", "🪑", "🚪", "🪟", "🪞", "🛁", "🚿", "🚽", "🪠",
    "🧹", "🧺", "🧻", "🧼", "🧽", "🪣", "🔑", "🗝️", "🔒", "🔓", "💡", "🔦", "🕯️",
    "🔌", "🔋", "🪫", "💻", "🖥️", "🖨️", "📱", "☎️", "📺", "📻", "⏰", "⏱️", "📡",
    "💸", "💵", "💴", "💶", "💷", "💳", "🧾", "💰", "📦", "📫", "📝", "📅", "📌",
    "📎", "✂️", "🗑️", "🛠️", "🔧", "🔨", "🪛", "🪚", "🪜", "🧯", "🩺", "💊", "🩹",
  ],
  "🌿 Alam & Hewan": [
    "🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐮", "🐷",
    "🐸", "🐵", "🐔", "🐧", "🐦", "🐤", "🦆", "🦅", "🦉", "🦇", "🐺", "🐗", "🐴",
    "🐝", "🐛", "🦋", "🐌", "🐞", "🐜", "🦟", "🐢", "🐍", "🦎", "🐙", "🦑", "🦐",
    "🐠", "🐟", "🐬", "🐳", "🦈", "🐊", "🌸", "💮", "🌹", "🌺", "🌻", "🌼", "🌷",
    "🌱", "🪴", "🌲", "🌳", "🌴", "🌵", "🍀", "🍁", "🍂", "🍃", "☀️", "🌤️", "⛅",
    "🌧️", "⛈️", "🌩️", "❄️", "🌈", "🔥", "💧", "🌊",
  ],
  "❤️ Simbol": [
    "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔", "❣️", "💕", "💞",
    "💓", "💗", "💖", "💘", "💝", "💟", "☮️", "✝️", "☪️", "🕉️", "☸️", "✡️", "🔯",
    "♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓", "⚠️", "🚸",
    "⛔", "🚫", "🚳", "🚭", "🚯", "🚱", "🚷", "📵", "🔞", "☢️", "☣️", "✅", "☑️",
    "✔️", "❌", "❎", "➕", "➖", "➗", "✖️", "♾️", "💲", "💱", "™️", "©️", "®️",
    "💯", "💢", "💥", "💫", "💦", "💨", "🕳️", "💬", "💭", "💤", "🎉", "🎊", "🎈",
  ],
};

export default function KosChatPage() {
  const [currentUser, setCurrentUser] = useState(null);
  const [allTenants, setAllTenants] = useState([]);
  const [connected, setConnected] = useState(false);
  const [activeClients, setActiveClients] = useState(0);
  const [liveStatus, setLiveStatus] = useState("Menunggu sinkronisasi server...");

  const [rooms, setRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [messagesByRoom, setMessagesByRoom] = useState({ general: [] });
  const [inputMsg, setInputMsg] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [activeEmojiCat, setActiveEmojiCat] = useState("😊 Ekspresi");


  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);

  const wsRef = useRef(null);
  const chatContainerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [unreadInRoom, setUnreadInRoom] = useState(0);

  function scrollToBottom(smooth = true) {
    messagesEndRef.current?.scrollIntoView({
      behavior: smooth ? "smooth" : "auto",
    });
    setShowScrollBottom(false);
    setUnreadInRoom(0);
  }

  function handleChatScroll() {
    const el = chatContainerRef.current;
    if (!el) return;
    // Cek apakah pengguna sedang membaca pesan lama di atas (> 120px dari dasar)
    const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    setShowScrollBottom(!isNearBottom);
    if (isNearBottom) {
      setUnreadInRoom(0);
    }
  }


  useEffect(() => {
    const saved = sessionStorage.getItem("smk_user");
    let userObj = { username: "tamu", nama: "Tamu Kos", role: "penghuni" };
    if (saved) {
      try {
        userObj = JSON.parse(saved);
      } catch {
        // Default
      }
    }
    setCurrentUser(userObj);
    const params = new URLSearchParams(window.location.search);
    const targetRoom = params.get("room");
    if (targetRoom) {
      setSelectedRoomId(targetRoom);
    }


    api.getUsers()
      .then((list) => {
        const active = (Array.isArray(list) ? list : []).filter(
          (u) => u.role === "penghuni" && u.status_akun !== "keluar"
        );
        setAllTenants(active);
      })
      .catch(() => {});

    const ws = new WebSocket(process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8080");
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      ws.send(
        JSON.stringify({
          event: "AUTH",
          username: userObj.username,
          nama: userObj.nama,
          role: userObj.role,
        })
      );
    };

    ws.onclose = () => setConnected(false);

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (typeof data.activeClients === "number") {
          setActiveClients(data.activeClients);
        }

        if (data.event === "INIT_STATE") {
          setRooms(data.rooms || []);
          setMessagesByRoom(data.history || { general: [] });
        } else if (data.event === "ROOM_LIST") {
          setRooms(data.rooms || []);
        } else if (data.event === "SELECT_ROOM") {
          setSelectedRoomId(data.roomId);
        } else if (data.event === "NEW_MESSAGE") {
          setMessagesByRoom((prev) => ({
            ...prev,
            [data.roomId]: [...(prev[data.roomId] || []), data.message],
          }));
        } else if (data.event === "MESSAGES_READ") {
        setMessagesByRoom((prev) => ({
            ...prev,
            [data.roomId]: data.messages || [],
        }));
        } else if (data.event === "SERVER_PUSH") {
          setLiveStatus(`${data.statusText} (${data.timestamp})`);
        }
      } catch {
        // Abaikan pesan non-JSON
      }
    };

    return () => ws.close();
  }, []);

  function openPrivateChat(tenantUsername, tenantNama) {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(
      JSON.stringify({
        event: "OPEN_PRIVATE_CHAT",
        tenantUsername,
        tenantNama,
      })
    );
  }

  function toggleMember(username) {
    setSelectedMembers((prev) =>
      prev.includes(username) ? prev.filter((u) => u !== username) : [...prev, username]
    );
  }

  function handleCreateGroup(e) {
    e.preventDefault();
    if (!newGroupName.trim() || !wsRef.current) return;

    wsRef.current.send(
      JSON.stringify({
        event: "CREATE_ROOM",
        name: newGroupName.trim(),
        members: selectedMembers,
      })
    );
    setNewGroupName("");
    setSelectedMembers([]);
    setShowCreateGroup(false);
  }

  function handleSendMessage(e) {
    e.preventDefault();
    if (!inputMsg.trim() || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

    wsRef.current.send(
      JSON.stringify({
        event: "SEND_MESSAGE",
        roomId: selectedRoomId,
        text: inputMsg.trim(),
      })
    );
    setInputMsg("");
    setShowEmojiPicker(false);
  }

  const activeRoom = rooms.find((r) => r.id === selectedRoomId) || null;
  const currentMessages = selectedRoomId ? messagesByRoom[selectedRoomId] || [] : [];
  const lastMessage = currentMessages[currentMessages.length - 1];


  // 2. Langsung gulir ke bawah saat berganti ruang obrolan
  useEffect(() => {
    scrollToBottom(false);
  }, [selectedRoomId]);

  // 3. Saat pesan baru masuk di room aktif: gulir otomatis jika posisi sudah di bawah
  useEffect(() => {
    const el = chatContainerRef.current;
    if (!el) return;
    const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 150;
    if (isNearBottom) {
      scrollToBottom(true);
    } else {
      setShowScrollBottom(true);
      setUnreadInRoom((prev) => prev + 1);
    }
  }, [currentMessages.length]);

  return (

    <>
      <Head>
        <title>Chat Pribadi & Grup Kos — Sistem Manajemen Kos</title>
      </Head>

      <div className="min-h-screen bg-[#f7f5f0] p-4 sm:p-8">
        <div className="max-w-6xl mx-auto space-y-4">
          {/* Header */}
          <div className="bg-white border border-[#e5e1d8] rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-bold text-[#1c1b18]">
                Chat Pribadi & Grup Kos (WebSocket Real-Time)
              </h1>
              <p className="text-xs text-[#6b665c]">
                Masuk sebagai:{" "}
                <strong className="text-[#1c1b18]">{currentUser?.nama}</strong> (
                {currentUser?.role === "admin" ? "Pemilik Kos" : "Penghuni Kos"}) ·{" "}
                <span className="text-[#9a3412] font-medium">{liveStatus}</span>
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
                ● {connected ? `${activeClients} Online` : "Terputus"}
              </span>
              <Link
                href="/"
                className="px-3 py-1.5 rounded-lg border border-[#e5e1d8] bg-[#f7f5f0] hover:bg-[#ebe6dc] text-xs font-medium text-[#1c1b18]"
              >
                ← Kembali ke Dashboard
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Sidebar Room & Chat Pribadi */}
            <aside className="lg:col-span-4 bg-white border border-[#e5e1d8] rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#1c1b18]">Ruang Obrolan & Grup</h2>
                <button
                  type="button"
                  onClick={() => setShowCreateGroup(!showCreateGroup)}
                  className="px-2.5 py-1 rounded-lg bg-[#9a3412] hover:bg-[#7c2d12] text-white text-xs font-medium cursor-pointer"
                >
                  {showCreateGroup ? "Tutup" : "+ Buat Grup"}
                </button>
              </div>

              {/* Akses Cepat Chat Pribadi */}
              {currentUser?.role === "penghuni" ? (
                <button
                  type="button"
                  onClick={() => openPrivateChat(currentUser.username, currentUser.nama)}
                  className="w-full py-2 px-3 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-semibold text-left flex items-center justify-between cursor-pointer"
                >
                  <span>💬 Chat Pribadi dengan Pemilik Kos</span>
                  <span>→</span>
                </button>
              ) : (
                allTenants.length > 0 && (
                  <div className="p-3 rounded-xl bg-[#faf8f5] border border-[#e5e1d8] space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#6b665c]">
                      Mulai Chat Pribadi dengan Penghuni:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {allTenants.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => openPrivateChat(t.username, t.nama)}
                          className="px-2.5 py-1 rounded-md bg-white hover:bg-emerald-50 border border-[#e5e1d8] text-xs text-[#1c1b18] cursor-pointer"
                        >
                          💬 {t.nama} ({t.nomor_kamar || "-"})
                        </button>
                      ))}
                    </div>
                  </div>
                )
              )}

              {/* Form Buat Grup */}
              {showCreateGroup && (
                <form
                  onSubmit={handleCreateGroup}
                  className="p-3.5 rounded-xl bg-[#faf8f5] border border-[#e5e1d8] space-y-3"
                >
                  <p className="text-xs font-semibold text-[#1c1b18]">
                    {currentUser?.role === "admin"
                      ? "Buat Grup Pengelola & Penghuni"
                      : "Buat Grup Khusus Penghuni (Tanpa Pengelola)"}
                  </p>
                  <input
                    type="text"
                    required
                    placeholder={
                      currentUser?.role === "admin"
                        ? "Contoh: Info Kebersihan Kos"
                        : "Contoh: Grup Lantai 1"
                    }
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#e5e1d8] bg-white text-xs"
                  />

                  <div className="space-y-1">
                    <p className="text-[11px] text-[#6b665c]">
                      Pilih anggota (kosongkan jika untuk semua penghuni):
                    </p>
                    <div className="max-h-28 overflow-y-auto space-y-1 bg-white p-2 rounded border border-[#e5e1d8]">
                      {allTenants
                        .filter((t) => t.username !== currentUser?.username)
                        .map((t) => (
                          <label
                            key={t.id}
                            className="flex items-center gap-2 text-xs text-[#1c1b18] cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={selectedMembers.includes(t.username)}
                              onChange={() => toggleMember(t.username)}
                            />
                            <span>
                              {t.nama} (Kamar {t.nomor_kamar || "-"})
                            </span>
                          </label>
                        ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2 rounded-lg bg-[#1c1b18] text-white text-xs font-medium cursor-pointer"
                  >
                    Simpan & Buat Grup
                  </button>
                </form>
              )}

              {/* Daftar Ruang Obrolan */}
              <div className="space-y-1.5">
                {rooms.map((room) => {
                  const isActive = room.id === selectedRoomId;
                  const badgeLabel =
                    room.type === "private_dm"
                      ? "Pribadi"
                      : room.type === "tenant_group"
                      ? "Khusus Penghuni"
                      : room.type === "admin_group"
                      ? "Grup Resmi"
                      : "Umum";

                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => {
                        setSelectedRoomId(room.id);
                        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
                          wsRef.current.send(
                            JSON.stringify({ event: "MARK_READ", roomId: room.id })
                          );
                        }
                      }}
                      className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                        isActive
                          ? "bg-amber-50/80 border-[#9a3412]"
                          : "bg-[#faf8f5] border-[#e5e1d8] hover:bg-[#f0ede6]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-[#1c1b18]">
                          {room.name}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white border border-[#e5e1d8] text-[10px] font-medium text-[#6b665c]">
                          {badgeLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#6b665c] mt-1">
                        Dibuat oleh: {room.createdBy}
                      </p>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Area Percakapan Aktif */}
            <section className="lg:col-span-8 bg-white border border-[#e5e1d8] rounded-xl flex flex-col h-[540px]">
              {!activeRoom ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-[#6b665c]">
                  <p className="text-base font-semibold text-[#1c1b18]">
                    Belum Ada Ruang Obrolan Dipilih
                  </p>
                  <p className="text-xs mt-1 max-w-sm">
                    Silakan klik salah satu ruang obrolan, grup, atau chat pribadi di sebelah kiri untuk membuka dan membaca pesan.
                  </p>
                </div>
              ) : (
                <>
                  {/* Header Room */}
                  <div className="px-5 py-3.5 border-b border-[#e5e1d8]">
                    <h2 className="font-bold text-base text-[#1c1b18]">
                      {activeRoom.name}
                    </h2>
                    <p className="text-xs text-[#6b665c]">
                      {activeRoom.type === "private_dm"
                        ? "Chat pribadi langsung antara Penghuni dan Pemilik Kos"
                        : activeRoom.type === "tenant_group"
                        ? "Grup internal sesama penghuni (Pengelola kos tidak dapat melihat grup ini)"
                        : "Ruang komunikasi aktif antara Pengelola dan Penghuni Kos"}
                    </p>
                  </div>

                  {/* Daftar Pesan + Tombol Turun ke Bawah */}
                  <div className="relative flex-1 flex flex-col overflow-hidden">
                    <div
                      ref={chatContainerRef}
                      onScroll={handleChatScroll}
                      className="flex-1 p-5 overflow-y-auto space-y-3 bg-[#faf8f5]"
                    >
                      {currentMessages.length === 0 ? (
                        <p className="py-16 text-center text-sm text-[#6b665c]">
                          Belum ada pesan di ruang obrolan ini. Mulai percakapan sekarang!
                        </p>
                      ) : (
                        currentMessages.map((msg) => {
                          const isMe = msg.senderUsername === currentUser?.username;
                          const isSystem = msg.senderRole === "system";

                          if (isSystem) {
                            return (
                              <div key={msg.id} className="text-center">
                                <span className="inline-block px-3 py-1 rounded-full bg-white border border-[#e5e1d8] text-[11px] text-[#6b665c]">
                                  {msg.text}
                                </span>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={msg.id}
                              className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                            >
                            <div className="flex items-center gap-1.5 text-[11px] text-[#6b665c] mb-1">
                                <span className="font-semibold text-[#1c1b18]">
                                {isMe ? "Anda" : msg.senderNama}
                                </span>
                                <span
                                className={`px-1.5 py-0.5 rounded text-[10px] ${
                                    msg.senderRole === "admin"
                                    ? "bg-amber-100 text-[#9a3412] font-medium"
                                    : "bg-sky-100 text-sky-800"
                                }`}
                                >
                                {msg.senderRole === "admin" ? "Pengelola" : "Penghuni"}
                                </span>
                                <span>· {msg.timestamp}</span>
                            </div>

                              <div
                                className={`max-w-md px-4 py-2.5 rounded-2xl text-sm ${
                                  isMe
                                    ? "bg-[#9a3412] text-white rounded-br-sm"
                                    : "bg-white border border-[#e5e1d8] text-[#1c1b18] rounded-bl-sm"
                                }`}
                              >
                                {msg.text}
                              </div>
                            </div>
                          );
                        })
                      )}
                      <div ref={messagesEndRef} />
                    </div>

                    {showScrollBottom && (
                      <button
                        type="button"
                        onClick={() => scrollToBottom(true)}
                        className="absolute bottom-3 right-4 z-10 inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-[#e5e1d8] shadow-md hover:bg-[#faf8f5] text-xs font-semibold text-[#1c1b18] cursor-pointer"
                      >
                        <span>↓</span>
                        {unreadInRoom > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full bg-emerald-600 text-white text-[10px]">
                            {unreadInRoom} pesan baru
                          </span>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Input Kirim Pesan + Emoji Picker Lengkap */}
                  <div className="relative border-t border-[#e5e1d8] bg-white rounded-b-xl">
                    {showEmojiPicker && (
                      <div className="absolute bottom-full left-3.5 mb-2 bg-white border border-[#e5e1d8] rounded-xl shadow-xl z-20 w-80 overflow-hidden">
                        <div className="flex items-center justify-between px-3 py-2 bg-[#faf8f5] border-b border-[#e5e1d8]">
                          <span className="text-xs font-semibold text-[#1c1b18]">
                            {activeEmojiCat}
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowEmojiPicker(false)}
                            className="text-xs text-[#6b665c] hover:text-[#1c1b18] px-1 cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>

                        <div className="flex items-center justify-around px-1.5 py-1.5 border-b border-[#e5e1d8] bg-white">
                          {Object.keys(EMOJI_CATEGORIES).map((cat) => {
                            const iconOnly = cat.split(" ")[0];
                            const isSelected = activeEmojiCat === cat;
                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setActiveEmojiCat(cat)}
                                title={cat}
                                className={`px-2 py-1 rounded-lg text-base transition cursor-pointer ${
                                  isSelected
                                    ? "bg-amber-100 border border-amber-300"
                                    : "hover:bg-[#f7f5f0]"
                                }`}
                              >
                                {iconOnly}
                              </button>
                            );
                          })}
                        </div>

                        <div className="p-2.5 grid grid-cols-8 gap-1 max-h-52 overflow-y-auto">
                          {(EMOJI_CATEGORIES[activeEmojiCat] || []).map((emoji, index) => (
                            <button
                              key={`${emoji}-${index}`}
                              type="button"
                              onClick={() => setInputMsg((prev) => prev + emoji)}
                              className="p-1 text-xl hover:bg-[#f7f5f0] rounded-lg transition cursor-pointer flex items-center justify-center"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <form
                      onSubmit={handleSendMessage}
                      className="p-3.5 flex items-center gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => setShowEmojiPicker((prev) => !prev)}
                        title="Sisipkan Emoticon"
                        className={`px-3 py-2.5 rounded-lg border text-base transition cursor-pointer ${
                          showEmojiPicker
                            ? "bg-amber-50 border-[#9a3412]"
                            : "bg-[#f7f5f0] border-[#e5e1d8] hover:bg-[#ebe6dc]"
                        }`}
                      >
                        😊
                      </button>

                      <input
                        type="text"
                        placeholder={`Ketik pesan ke ${activeRoom.name}...`}
                        value={inputMsg}
                        onChange={(e) => setInputMsg(e.target.value)}
                        className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#e5e1d8] text-sm focus:outline-none focus:border-[#9a3412]"
                      />

                      <button
                        type="submit"
                        disabled={!connected || !inputMsg.trim()}
                        className="px-5 py-2.5 rounded-lg bg-[#9a3412] hover:bg-[#7c2d12] text-white text-sm font-medium disabled:opacity-50 cursor-pointer"
                      >
                        Kirim
                      </button>
                    </form>
                  </div>
                </>
              )}
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
