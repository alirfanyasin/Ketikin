"use client";

import { useEffect, useRef } from "react";
import type { Language } from "@/lib/words";

export type HistoryPoint = { second: number; wpm: number; raw: number; errors: number };

export type TestResult = {
  wpm: number;
  rawWpm: number;
  cpm: number;
  accuracy: number;
  correctKeys: number;
  wrongKeys: number;
  correctWords: number;
  wrongWords: number;
  duration: number;
  history: HistoryPoint[];
  mistakes: { expected: string; typed: string }[];
};

const fmt = (n: number, digits = 0) =>
  n.toLocaleString("id-ID", { minimumFractionDigits: digits, maximumFractionDigits: digits });

function verdict(wpm: number) {
  if (wpm >= 100) return "Di atas 100 — wilayah juru ketik kompetisi.";
  if (wpm >= 80) return "Setara juru ketik profesional.";
  if (wpm >= 60) return "Jauh di atas rata-rata.";
  if (wpm >= 40) return "Sekitar rata-rata orang dewasa.";
  if (wpm >= 20) return "Masih pemula. Fokus ke ketepatan dulu, kecepatan menyusul.";
  return "Pemanasan. Pelan saja, yang penting tepat.";
}

function durationLabel(s: number) {
  return s < 60 ? `${s} detik` : `${s / 60} menit`;
}

export default function Results({
  result,
  best,
  onRestart,
}: {
  result: TestResult;
  best: number | null;
  language: Language;
  onRestart: () => void;
}) {
  const isBest = best !== null && result.wpm >= best && result.wpm > 0;
  const againRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    againRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <section className="rise pt-10">
      <div className="grid gap-10 md:grid-cols-[auto_1fr] md:gap-14">
        {/* Skor */}
        <div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-muted">hasil · {durationLabel(result.duration)}</div>
          <div className="mt-3 flex items-start gap-3">
            <span className="font-serif text-[9rem] leading-[0.78] tracking-tighter tabular-nums">{result.wpm}</span>
            <span className="mt-1 text-sm leading-tight text-ink-2">
              kata
              <br />
              per menit
            </span>
          </div>
          {isBest && (
            <div className="mt-5 inline-block -rotate-2 border-2 border-accent px-2 py-0.5 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              rekor sesi
            </div>
          )}
          <p className="mt-5 max-w-[18rem] font-serif text-xl italic leading-snug text-ink-2">{verdict(result.wpm)}</p>
        </div>

        {/* Rincian */}
        <dl className="self-end text-sm">
          <Row label="akurasi" value={`${fmt(result.accuracy, 1)}%`} />
          <Row
            label="ketukan"
            value={
              <>
                {fmt(result.correctKeys)} <span className="text-muted">/</span>{" "}
                <span className="text-accent">{fmt(result.wrongKeys)}</span>
              </>
            }
          />
          <Row
            label="kata"
            value={
              <>
                {fmt(result.correctWords)} benar <span className="text-muted">/</span>{" "}
                <span className="text-accent">{fmt(result.wrongWords)} salah</span>
              </>
            }
          />
          <Row label="karakter per menit" value={fmt(result.cpm)} />
          <Row label="raw wpm" value={fmt(result.rawWpm)} />
        </dl>
      </div>

      {/* Grafik */}
      <div className="mt-12">
        <div className="mb-3 flex items-baseline justify-between border-b border-ink pb-2">
          <span className="text-[10px] uppercase tracking-[0.18em] text-muted">kecepatan per detik</span>
          <span className="flex gap-5 text-[11px] text-ink-2">
            <span className="flex items-center gap-2">
              <span className="inline-block h-[2px] w-4 bg-ink" />
              wpm
            </span>
            <span className="flex items-center gap-2">
              <span className="inline-block w-4 border-t border-dashed border-muted" />
              raw
            </span>
            <span className="flex items-center gap-2">
              <span className="text-accent">×</span>
              salah
            </span>
          </span>
        </div>
        <Chart history={result.history} />
      </div>

      {/* Kesalahan */}
      {result.mistakes.length > 0 && (
        <details className="group mt-10 border-t border-rule pt-4">
          <summary className="flex cursor-pointer list-none items-baseline justify-between text-sm text-ink-2 hover:text-ink">
            <span>
              kata yang salah <span className="text-muted">({result.mistakes.length})</span>
            </span>
            <span className="text-xs text-muted group-open:hidden">tampilkan</span>
            <span className="hidden text-xs text-muted group-open:inline">sembunyikan</span>
          </summary>
          <ul className="mt-4 grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:grid-cols-3">
            {result.mistakes.map((m, i) => (
              <li key={i} className="flex items-baseline gap-2">
                <span>{m.expected}</span>
                <span className="text-faint">←</span>
                <span className="text-accent line-through decoration-accent/40">{m.typed}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="mt-12 flex items-center gap-5">
        <button
          type="button"
          ref={againRef}
          onClick={onRestart}
          className="border border-ink bg-ink px-7 py-3.5 text-sm text-paper transition-[transform,box-shadow] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_var(--color-accent)] active:translate-x-0 active:translate-y-0 active:shadow-none"
        >
          coba lagi
        </button>
        <span className="text-xs text-muted">atau tekan esc</span>
      </div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-3 border-b border-rule py-2.5">
      <dt className="text-ink-2">{label}</dt>
      <span className="flex-1 translate-y-[-3px] border-b border-dotted border-faint" aria-hidden />
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function Chart({ history }: { history: HistoryPoint[] }) {
  const W = 800;
  const H = 220;
  const pad = { l: 36, r: 8, t: 12, b: 26 };
  if (history.length < 2) {
    return <div className="grid h-[180px] place-items-center text-sm text-muted">data belum cukup</div>;
  }
  const maxVal = Math.max(20, ...history.map((h) => Math.max(h.wpm, h.raw)));
  const yMax = Math.ceil(maxVal / 20) * 20;
  const n = history.length;
  const x = (s: number) => pad.l + ((s - 1) / (n - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v / yMax) * (H - pad.t - pad.b);
  const line = (key: "wpm" | "raw") =>
    history.map((h) => `${x(h.second).toFixed(1)},${y(h[key]).toFixed(1)}`).join(" ");
  const ticks = [0, yMax / 2, yMax];
  const xStep = n > 60 ? 20 : n > 30 ? 10 : 5;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full overflow-visible" role="img" aria-label="Grafik WPM per detik">
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={pad.l}
            x2={W - pad.r}
            y1={y(t)}
            y2={y(t)}
            stroke="var(--color-rule)"
            strokeDasharray={t === 0 ? undefined : "2 4"}
          />
          <text x={pad.l - 10} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--color-muted)">
            {Math.round(t)}
          </text>
        </g>
      ))}
      {history
        .filter((h) => h.second % xStep === 0 || h.second === 1)
        .map((h) => (
          <text key={h.second} x={x(h.second)} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--color-muted)">
            {h.second}
          </text>
        ))}
      <polyline points={line("raw")} fill="none" stroke="var(--color-muted)" strokeWidth="1.25" strokeDasharray="4 4" />
      <polyline points={line("wpm")} fill="none" stroke="var(--color-ink)" strokeWidth="2" strokeLinejoin="round" />
      {history
        .filter((h) => h.errors > 0)
        .map((h) => {
          const cx = x(h.second);
          const cy = y(h.raw);
          const r = 3.5;
          return (
            <g key={h.second} stroke="var(--color-accent)" strokeWidth="1.75" strokeLinecap="round">
              <title>{`detik ${h.second}: ${h.errors} salah`}</title>
              <line x1={cx - r} y1={cy - r} x2={cx + r} y2={cy + r} />
              <line x1={cx - r} y1={cy + r} x2={cx + r} y2={cy - r} />
            </g>
          );
        })}
    </svg>
  );
}
