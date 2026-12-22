import { useState } from "react";
import { formatRupiah } from "@/lib/api";

const METHOD_COLORS = {
  "TRANSFER BANK": "#9a3412",
  "TUNAI (CASH)": "#047857",
  "E-WALLET": "#0369a1",
};

export default function RevenueChartPanel({ payments = [], rooms = [] }) {
  const [hoveredPeriod, setHoveredPeriod] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState("semua");

  const paidPayments = payments.filter((p) => p.status_bayar === "lunas");
  const unpaidPayments = payments.filter((p) => p.status_bayar !== "lunas");

  // Filter interaktif berdasarkan metode pembayaran
  const filteredPaid =
    selectedFilter === "semua"
      ? paidPayments
      : paidPayments.filter(
          (p) => (p.metode_bayar || "").toUpperCase() === selectedFilter
        );

  const totalPendapatan = paidPayments.reduce(
    (sum, p) => sum + Number(p.jumlah_bayar || 0),
    0
  );
  const totalPiutang = unpaidPayments.reduce(
    (sum, p) => sum + Number(p.jumlah_bayar || 0),
    0
  );
  const potensiBulanan = rooms
    .filter((r) => r.status === "terisi")
    .reduce((sum, r) => sum + Number(r.harga_bulanan || 0), 0);

  // Kelompokkan pendapatan per periode (otomatis normalisasi label tanpa tahun ke 2026)
  const groupedByPeriod = filteredPaid.reduce((acc, item) => {
    let key = (item.bulan_tagihan || "Lainnya").trim();
    if (/^Sewa Bulan [A-Za-z]+$/i.test(key)) {
      key = `${key} 2026`;
    }
    if (!acc[key]) {
      acc[key] = { total: 0, count: 0, items: [] };
    }
    acc[key].total += Number(item.jumlah_bayar || 0);
    acc[key].count += 1;
    acc[key].items.push(item);
    return acc;
  }, {});

  // Kelompokkan pendapatan berdasarkan metode pembayaran
  const groupedByMethod = paidPayments.reduce((acc, item) => {
    const method = (item.metode_bayar || "LAINNYA").toUpperCase();
    acc[method] = (acc[method] || 0) + Number(item.jumlah_bayar || 0);
    return acc;
  }, {});

  const chartEntries = Object.entries(groupedByPeriod);
  const maxVal = Math.max(...chartEntries.map(([, d]) => d.total), 1);

  const totalTagihanSemua = totalPendapatan + totalPiutang;
  const persenLunas =
    totalTagihanSemua > 0
      ? Math.round((totalPendapatan / totalTagihanSemua) * 100)
      : 0;

  // Hitung segmen SVG Donut Chart
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;
  const donutSegments = Object.entries(groupedByMethod).map(([method, val]) => {
    const fraction = totalPendapatan > 0 ? val / totalPendapatan : 0;
    const dashArray = `${fraction * circumference} ${circumference}`;
    const dashOffset = -cumulativeOffset;
    cumulativeOffset += fraction * circumference;
    return {
      method,
      val,
      percent: Math.round(fraction * 100),
      color: METHOD_COLORS[method] || "#57534e",
      dashArray,
      dashOffset,
    };
  });

  return (
    <section className="bg-white border border-[#e5e1d8] rounded-xl p-5 mb-6 shadow-xs">
      {/* Header & Filter Interaktif */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#e5e1d8]">
        <div>
          <h2 className="text-lg font-semibold text-[#1c1b18]">
            Ringkasan & Analisis Pendapatan Kos
          </h2>
          <p className="text-sm text-[#6b665c]">
            Arahkan kursor ke grafik untuk melihat detail transaksi atau klik metode bayar untuk memfilter.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
            Pelunasan: {persenLunas}%
          </span>
        </div>
      </div>

      {/* 3 Kartu Statistik Keuangan */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
        <div className="p-4 rounded-xl bg-[#faf8f5] border border-[#e5e1d8] transition hover:border-[#9a3412]/40">
          <p className="text-xs font-medium text-[#6b665c]">Total Pendapatan Lunas</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {formatRupiah(totalPendapatan)}
          </p>
          <p className="text-xs text-[#6b665c] mt-1">
            Dari {paidPayments.length} transaksi lunas
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#faf8f5] border border-[#e5e1d8] transition hover:border-red-300">
          <p className="text-xs font-medium text-[#6b665c]">Tagihan Belum Dibayar</p>
          <p className="text-2xl font-bold text-red-700 mt-1 tabular-nums">
            {formatRupiah(totalPiutang)}
          </p>
          <p className="text-xs text-[#6b665c] mt-1">
            Dari {unpaidPayments.length} tagihan menunggu
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#faf8f5] border border-[#e5e1d8] transition hover:border-[#9a3412]/40">
          <p className="text-xs font-medium text-[#6b665c]">Potensi Sewa Kamar Terisi</p>
          <p className="text-2xl font-bold text-[#9a3412] mt-1 tabular-nums">
            {formatRupiah(potensiBulanan)}
          </p>
          <p className="text-xs text-[#6b665c] mt-1">Estimasi pemasukan per bulan</p>
        </div>
      </div>

      {/* Area Grafik Interaktif */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 pt-5 border-t border-[#e5e1d8]">
        {/* Kolom Kiri: Interactive Vertical Column Chart */}
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#1c1b18]">
              Grafik Pendapatan per Periode Tagihan
            </h3>
            {selectedFilter !== "semua" && (
              <button
                type="button"
                onClick={() => setSelectedFilter("semua")}
                className="text-xs text-[#9a3412] hover:underline font-medium cursor-pointer"
              >
                Reset Filter ({selectedFilter})
              </button>
            )}
          </div>

          {chartEntries.length === 0 ? (
            <div className="h-52 rounded-xl border border-dashed border-[#e5e1d8] flex items-center justify-center text-sm text-[#6b665c]">
              Belum ada transaksi lunas pada kategori ini.
            </div>
          ) : (
            <div className="bg-[#faf8f5] border border-[#e5e1d8] rounded-xl p-5">
              {/* Chart Bars Container */}
              <div className="h-48 flex items-end justify-around gap-6 pt-8 pb-2 border-b border-[#e5e1d8]">
                {chartEntries.map(([periode, detail]) => {
                  const heightPercent = Math.max(
                    Math.round((detail.total / maxVal) * 100),
                    14
                  );
                  const isHovered = hoveredPeriod === periode;

                  return (
                    <div
                      key={periode}
                      onMouseEnter={() => setHoveredPeriod(periode)}
                      onMouseLeave={() => setHoveredPeriod(null)}
                      className="relative flex-1 max-w-[140px] h-full flex flex-col items-center justify-end group cursor-pointer"
                    >
                      {/* Floating Tooltip saat Hover */}
                      {isHovered && (
                        <div className="absolute -top-6 z-10 px-3 py-1.5 rounded-lg bg-[#1c1b18] text-white text-xs shadow-md whitespace-nowrap pointer-events-none">
                          <p className="font-semibold">{formatRupiah(detail.total)}</p>
                          <p className="text-[10px] text-stone-300">
                            {detail.count} pembayaran lunas
                          </p>
                        </div>
                      )}

                      {/* Label Nominal di Atas Batang */}
                      <span className="text-xs font-bold text-[#9a3412] mb-1.5 tabular-nums">
                        {formatRupiah(detail.total)}
                      </span>

                      {/* Batang Vertikal */}
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className={`w-full rounded-t-xl transition-all duration-300 ${
                          isHovered
                            ? "bg-[#7c2d12] shadow-md scale-[1.03]"
                            : "bg-gradient-to-t from-[#9a3412] to-[#c2410c]"
                        }`}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Label X-Axis (Nama Periode) */}
              <div className="flex items-start justify-around gap-6 pt-3">
                {chartEntries.map(([periode, detail]) => (
                  <div
                    key={periode}
                    className="flex-1 max-w-[140px] text-center"
                  >
                    <p className="text-xs font-semibold text-[#1c1b18] leading-snug">
                      {periode}
                    </p>
                    <p className="text-[11px] text-[#6b665c]">
                      ({detail.count} transaksi)
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Kolom Kanan: Interactive Donut Chart Metode Pembayaran */}
        <div className="lg:col-span-5 bg-[#faf8f5] border border-[#e5e1d8] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#1c1b18]">
              Proporsi Metode Pembayaran
            </h3>
            <p className="text-xs text-[#6b665c] mt-0.5">
              Klik metode di bawah untuk memfilter grafik batang.
            </p>
          </div>

          {donutSegments.length === 0 ? (
            <p className="py-12 text-center text-xs text-[#6b665c]">
              Belum ada data pembayaran masuk.
            </p>
          ) : (
            <div className="mt-4 flex flex-col items-center gap-4">
              {/* SVG Donut Chart */}
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg viewBox="0 0 130 130" className="w-full h-full -rotate-90">
                  <circle
                    cx="65"
                    cy="65"
                    r={radius}
                    fill="transparent"
                    stroke="#e5e1d8"
                    strokeWidth="16"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.method}
                      cx="65"
                      cy="65"
                      r={radius}
                      fill="transparent"
                      stroke={seg.color}
                      strokeWidth="16"
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                      className="transition-all duration-500 cursor-pointer hover:opacity-80"
                      onClick={() =>
                        setSelectedFilter(
                          selectedFilter === seg.method ? "semua" : seg.method
                        )
                      }
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                  <span className="text-[10px] text-[#6b665c]">Total Masuk</span>
                  <span className="text-xs font-bold text-[#1c1b18]">
                    {paidPayments.length} Trx
                  </span>
                </div>
              </div>

              {/* Legend Interaktif */}
              <div className="w-full space-y-2">
                {donutSegments.map((seg) => {
                  const isSelected = selectedFilter === seg.method;
                  return (
                    <button
                      key={seg.method}
                      type="button"
                      onClick={() =>
                        setSelectedFilter(isSelected ? "semua" : seg.method)
                      }
                      className={`w-full flex items-center justify-between text-xs px-3 py-2 rounded-lg border transition cursor-pointer ${
                        isSelected
                          ? "bg-white border-[#1c1b18] shadow-2xs"
                          : "bg-white/60 border-[#e5e1d8] hover:bg-white"
                      }`}
                    >
                      <span className="flex items-center gap-2 font-medium text-[#1c1b18]">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: seg.color }}
                        />
                        {seg.method} ({seg.percent}%)
                      </span>
                      <span className="font-semibold text-emerald-700 tabular-nums">
                        {formatRupiah(seg.val)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
