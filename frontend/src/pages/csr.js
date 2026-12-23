import { useState, useEffect } from "react";
import Head from "next/head";
import Link from "next/link";
import { api, formatRupiah } from "@/lib/api";

export default function CSRPage() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadRooms() {
      try {
        const data = await api.getRooms();
        setRooms(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadRooms();
  }, []);

  return (
    <>
      <Head>
        <title>CSR Katalog Kamar — Sistem Manajemen Kos</title>
      </Head>

      <div className="min-h-screen bg-[#f7f5f0] p-6 sm:p-10">
        <div className="max-w-4xl mx-auto bg-white border border-[#e5e1d8] rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#e5e1d8]">
            <div>
              <span className="px-2.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium">
                Client-Side Rendering (CSR)
              </span>
              <h1 className="text-xl font-bold text-[#1c1b18] mt-1">
                Katalog Kamar Kos (Fetch di Browser)
              </h1>
            </div>
            <div className="flex gap-3 text-sm">
              <Link href="/ssr" className="text-[#9a3412] hover:underline font-medium">
                Bandingkan ke SSR →
              </Link>
              <Link href="/" className="text-[#6b665c] hover:underline">
                Kembali
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-[#6b665c]">
              Memuat daftar kamar dari API di browser (Loading state CSR)...
            </div>
          ) : error ? (
            <div className="mt-4 p-4 rounded-lg bg-red-50 text-red-800 text-sm">
              Gagal memuat data: {error}
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {rooms.map((r) => (
                <div
                  key={r.id}
                  className="p-4 rounded-xl border border-[#e5e1d8] bg-[#faf8f5]"
                >
                  <div className="flex justify-between items-center">
                    <h2 className="font-bold text-[#1c1b18]">
                      Kamar {r.nomor_kamar} ({r.tipe})
                    </h2>
                    <span className="text-xs px-2 py-0.5 rounded bg-white border border-[#e5e1d8] capitalize">
                      {r.status}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#9a3412] mt-1">
                    {formatRupiah(r.harga_bulanan)} / bulan
                  </p>
                  <p className="text-xs text-[#6b665c] mt-1">{r.deskripsi}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
