"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { generateWords, LANGUAGES, type Language } from "@/lib/words";
import Results, { type TestResult, type HistoryPoint } from "./Results";

type Status = "idle" | "running" | "finished";

const DURATIONS = [15, 30, 60, 120];
const BATCH = 250;

export default function TypingTest() {
  const [language, setLanguage] = useState<Language>("id");
  const [duration, setDuration] = useState(60);
  const [advanced, setAdvanced] = useState(false);

  const [words, setWords] = useState<string[]>(() => generateWords({ language: "id", count: BATCH }));
  const [typed, setTyped] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [timeLeft, setTimeLeft] = useState(60);
  const [liveWpm, setLiveWpm] = useState(0);
  const [keys, setKeys] = useState({ correct: 0, wrong: 0 });
  const [capsLock, setCapsLock] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);
  const [best, setBest] = useState<number | null>(null);
  const [focused, setFocused] = useState(true);

  const inputRef = useRef<HTMLInputElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);

  // nilai yang dibaca oleh timer (hindari closure basi)
  const startRef = useRef(0);
  const lastSecRef = useRef(0);
  const correctCharsRef = useRef(0);
  const keysRef = useRef({ correct: 0, wrong: 0 });
  const errorsSecRef = useRef(0);
  const historyRef = useRef<HistoryPoint[]>([]);
  const wordsRef = useRef(words);
  const typedRef = useRef<string[]>([]);

  const index = typed.length;
  const current = words[index] ?? "";
  const isError = input.length > 0 && !current.startsWith(input);

  const reset = useCallback(
    (opts?: { language?: Language; duration?: number; advanced?: boolean }) => {
      const lang = opts?.language ?? language;
      const dur = opts?.duration ?? duration;
      const adv = opts?.advanced ?? advanced;
      const fresh = generateWords({ language: lang, count: BATCH, advanced: adv });
      wordsRef.current = fresh;
      typedRef.current = [];
      correctCharsRef.current = 0;
      keysRef.current = { correct: 0, wrong: 0 };
      errorsSecRef.current = 0;
      historyRef.current = [];
      lastSecRef.current = 0;
      setWords(fresh);
      setTyped([]);
      setInput("");
      setStatus("idle");
      setTimeLeft(dur);
      setLiveWpm(0);
      setKeys({ correct: 0, wrong: 0 });
      setResult(null);
      requestAnimationFrame(() => inputRef.current?.focus());
    },
    [language, duration, advanced],
  );

  const finish = useCallback(() => {
    // lengkapi riwayat sampai detik terakhir
    const total = duration;
    const k = keysRef.current;
    const typedWords = typedRef.current;
    const ws = wordsRef.current;
    let correctWords = 0;
    const mistakes: { expected: string; typed: string }[] = [];
    typedWords.forEach((t, i) => {
      if (t === ws[i]) correctWords++;
      else mistakes.push({ expected: ws[i], typed: t });
    });
    const minutes = total / 60;
    const wpm = Math.round(correctCharsRef.current / 5 / minutes);
    const totalKeys = k.correct + k.wrong;
    const res: TestResult = {
      wpm,
      rawWpm: Math.round(totalKeys / 5 / minutes),
      cpm: Math.round(correctCharsRef.current / minutes),
      accuracy: totalKeys === 0 ? 0 : (k.correct / totalKeys) * 100,
      correctKeys: k.correct,
      wrongKeys: k.wrong,
      correctWords,
      wrongWords: typedWords.length - correctWords,
      duration: total,
      history: [...historyRef.current],
      mistakes,
    };
    setResult(res);
    setStatus("finished");
    setTimeLeft(0);
    setBest((b) => (b === null || wpm > b ? wpm : b));
    inputRef.current?.blur();
  }, [duration]);

  // timer
  useEffect(() => {
    if (status !== "running") return;
    const id = window.setInterval(() => {
      const elapsed = (Date.now() - startRef.current) / 1000;
      const sec = Math.min(Math.floor(elapsed), duration);
      while (lastSecRef.current < sec) {
        lastSecRef.current++;
        const s = lastSecRef.current;
        const k = keysRef.current;
        historyRef.current.push({
          second: s,
          wpm: Math.round(correctCharsRef.current / 5 / (s / 60)),
          raw: Math.round((k.correct + k.wrong) / 5 / (s / 60)),
          errors: errorsSecRef.current,
        });
        errorsSecRef.current = 0;
      }
      if (elapsed >= duration) {
        window.clearInterval(id);
        finish();
        return;
      }
      setTimeLeft(duration - sec);
      if (elapsed > 1) setLiveWpm(Math.round(correctCharsRef.current / 5 / (elapsed / 60)));
    }, 100);
    return () => window.clearInterval(id);
  }, [status, duration, finish]);

  // geser baris supaya kata aktif selalu berada di baris pertama
  useLayoutEffect(() => {
    const el = wordRefs.current[index];
    const inner = innerRef.current;
    if (!el || !inner) return;
    inner.style.transform = `translateY(-${el.offsetTop}px)`;
  }, [index, words]);

  // shortcut global: Esc untuk ulang, ketik di mana saja untuk fokus
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        reset();
        return;
      }
      if (
        status !== "finished" &&
        document.activeElement !== inputRef.current &&
        e.key.length === 1 &&
        !e.ctrlKey &&
        !e.metaKey &&
        !(document.activeElement instanceof HTMLButtonElement && e.key === " ")
      ) {
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reset, status]);

  const countKey = (ok: boolean) => {
    if (ok) keysRef.current.correct++;
    else {
      keysRef.current.wrong++;
      errorsSecRef.current++;
    }
  };

  const submitWord = (value: string) => {
    const target = wordsRef.current[typedRef.current.length];
    const ok = value === target;
    countKey(ok); // tombol spasi
    if (ok) correctCharsRef.current += target.length + 1;
    const nextTyped = [...typedRef.current, value];
    typedRef.current = nextTyped;
    setTyped(nextTyped);
    setInput("");
    setKeys({ ...keysRef.current });
    if (nextTyped.length > wordsRef.current.length - 60) {
      const more = generateWords({
        language,
        count: BATCH,
        advanced,
        previous: wordsRef.current[wordsRef.current.length - 1],
      });
      const all = [...wordsRef.current, ...more];
      wordsRef.current = all;
      setWords(all);
    }
  };

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (status === "finished") return;
    const value = e.target.value;

    if (status === "idle" && value.trim().length > 0) {
      startRef.current = Date.now();
      lastSecRef.current = 0;
      setStatus("running");
    }

    // hitung ketukan untuk karakter baru (bandingkan dengan kata target)
    const countChars = (text: string, from: number) => {
      const target = wordsRef.current[typedRef.current.length] ?? "";
      for (let p = from; p < text.length; p++) countKey(text[p] === target[p]);
    };

    if (value.includes(" ")) {
      // bisa berisi lebih dari satu kata (mis. input dari IME / keyboard HP)
      const parts = value.split(" ");
      const rest = parts.pop() ?? "";
      let first = true;
      for (const part of parts) {
        if (part.length > 0) {
          countChars(part, first ? Math.min(input.length, part.length) : 0);
          submitWord(part);
        }
        first = false;
      }
      countChars(rest, 0);
      setKeys({ ...keysRef.current });
      setInput(rest);
      return;
    }

    if (value.length > input.length) {
      countChars(value, input.length);
      setKeys({ ...keysRef.current });
    }
    setInput(value);
  };

  const changeSetting = (opts: { language?: Language; duration?: number; advanced?: boolean }) => {
    if (opts.language) setLanguage(opts.language);
    if (opts.duration) setDuration(opts.duration);
    if (opts.advanced !== undefined) setAdvanced(opts.advanced);
    reset(opts);
  };

  const totalKeys = keys.correct + keys.wrong;
  const liveAcc = totalKeys === 0 ? 100 : Math.round((keys.correct / totalKeys) * 100);
  const progress = status === "idle" ? 0 : ((duration - timeLeft) / duration) * 100;
  const mm = Math.floor(timeLeft / 60);
  const ss = String(timeLeft % 60).padStart(2, "0");

  return (
    <div className="w-full">
      {/* Pengaturan */}
      <div className="flex flex-wrap gap-x-10 gap-y-3 border-b border-rule pb-5">
        <Option
          label="bahasa"
          value={language}
          items={LANGUAGES.map((l) => ({ value: l.id, label: l.label.toLowerCase() }))}
          onChange={(v) => changeSetting({ language: v as Language })}
        />
        <Option
          label="durasi"
          value={String(duration)}
          items={DURATIONS.map((d) => ({ value: String(d), label: d < 60 ? `${d}d` : `${d / 60}m` }))}
          onChange={(v) => changeSetting({ duration: Number(v) })}
        />
        <Option
          label="mode"
          value={advanced ? "adv" : "basic"}
          items={[
            { value: "basic", label: "kata" },
            { value: "adv", label: "kapital & tanda baca" },
          ]}
          onChange={(v) => changeSetting({ advanced: v === "adv" })}
        />
      </div>

      {result ? (
        <Results result={result} best={best} language={language} onRestart={() => reset()} />
      ) : (
        <div className={status === "running" ? "is-typing" : ""}>
          {/* Waktu & statistik */}
          <div className="flex items-end justify-between pb-4 pt-8">
            <div className="flex items-end gap-4">
              <span
                className={`font-serif text-[4.25rem] leading-[0.8] sm:text-[5.5rem] tabular-nums tracking-tight transition-colors ${
                  status === "running" && timeLeft <= 5 ? "text-accent" : "text-ink"
                }`}
              >
                {mm}:{ss}
              </span>
              {status === "idle" && (
                <span className="mb-1 hidden max-w-[14rem] text-xs leading-relaxed text-muted sm:block">
                  waktu mulai berjalan saat kamu menekan tombol pertama.
                </span>
              )}
            </div>
            <dl className="flex gap-8 text-right">
              <LiveStat label="wpm" value={status === "idle" ? "—" : String(liveWpm)} />
              <LiveStat label="akurasi" value={status === "idle" ? "—" : `${liveAcc}%`} />
            </dl>
          </div>

          {/* Progres */}
          <div className="h-[3px] bg-rule">
            <div className="h-full bg-ink transition-[width] duration-200 ease-linear" style={{ width: `${progress}%` }} />
          </div>

          {/* Kata */}
          <div className="relative pt-3" onClick={() => inputRef.current?.focus()}>
            <div
              className="ruled relative overflow-hidden text-[1.35rem] leading-[3.25rem] sm:text-[1.6rem]"
              style={{ "--line": "3.25rem", height: "9.75rem" } as React.CSSProperties}
            >
              <div ref={innerRef} className="relative flex flex-wrap transition-transform duration-200 ease-out">
                {words.map((w, i) => {
                  const active = i === index;
                  let cls = "text-ink-2";
                  if (i < index) {
                    cls =
                      typed[i] === w
                        ? "text-faint"
                        : "text-accent underline decoration-accent/50 decoration-wavy decoration-1 underline-offset-[7px]";
                  } else if (active) {
                    cls = isError ? "text-accent" : "text-ink";
                  }
                  return (
                    <span
                      key={i}
                      ref={(el) => {
                        wordRefs.current[i] = el;
                      }}
                      className={`relative mr-[0.62em] ${cls}`}
                    >
                      {active ? <ActiveWord word={w} input={input} /> : w}
                      {active && <span className="absolute inset-x-0 bottom-[0.55rem] h-[2px] bg-ink/80" />}
                    </span>
                  );
                })}
              </div>
            </div>
            {!focused && (
              <div className="absolute inset-0 grid place-items-center bg-paper/85 text-sm text-ink-2">
                <span className="border-b border-ink pb-0.5">klik atau ketik apa saja untuk melanjutkan</span>
              </div>
            )}
          </div>

          {/* Input */}
          <div
            className={`mt-8 flex items-stretch border bg-paper transition-shadow ${
              isError ? "border-accent" : "border-ink"
            } focus-within:shadow-[5px_5px_0_var(--color-ink)]`}
          >
            <span
              className={`grid w-12 place-items-center border-r text-lg ${
                isError ? "border-accent text-accent" : "border-ink text-ink"
              }`}
              aria-hidden
            >
              ›
            </span>
            <div className="relative flex-1">
              <input
                ref={inputRef}
                value={input}
                onChange={onChange}
                onKeyDown={(e) => setCapsLock(e.getModifierState("CapsLock"))}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onPaste={(e) => e.preventDefault()}
                autoFocus
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-label="Ketik kata di sini"
                placeholder={status === "idle" ? "ketik di sini…" : ""}
                className={`h-full w-full bg-transparent px-4 py-4 text-xl outline-none placeholder:text-faint ${
                  isError ? "text-accent" : "text-ink"
                }`}
              />
              {capsLock && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 bg-accent px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-paper">
                  caps lock
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => reset()}
              title="Ulangi (Esc)"
              className={`flex items-center gap-2 border-l px-4 text-sm sm:px-5 transition-colors hover:bg-ink hover:text-paper ${
                isError ? "border-accent" : "border-ink"
              }`}
            >
              ulang <span className="hidden text-[10px] opacity-60 sm:inline">esc</span>
            </button>
          </div>

          <div className="mt-4 flex justify-between text-xs text-muted">
            <span>spasi untuk lanjut ke kata berikutnya</span>
            {best !== null && (
              <span>
                rekor sesi ini <span className="font-semibold text-ink">{best} wpm</span>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Option({
  label,
  value,
  items,
  onChange,
}: {
  label: string;
  value: string;
  items: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-baseline gap-4 text-sm">
      <span className="text-[10px] uppercase tracking-[0.18em] text-muted">{label}</span>
      <div className="flex gap-3.5">
        {items.map((it) => {
          const active = it.value === value;
          return (
            <button
              key={it.value}
              type="button"
              onClick={() => onChange(it.value)}
              aria-pressed={active}
              className={`transition-colors ${
                active
                  ? "text-ink underline decoration-accent decoration-2 underline-offset-[6px]"
                  : "text-muted hover:text-ink"
              }`}
            >
              {it.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LiveStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-[0.18em] text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function ActiveWord({ word, input }: { word: string; input: string }) {
  const extra = input.length > word.length ? input.slice(word.length) : "";
  return (
    <>
      {word.split("").map((c, i) => {
        let cls = "";
        if (i < input.length) cls = input[i] === c ? "text-ink" : "text-accent";
        else cls = "text-ink";
        return (
          <span key={i} className={`relative ${cls}`}>
            {i === input.length && <Caret />}
            {c}
          </span>
        );
      })}
      {extra && <span className="text-accent/70">{extra}</span>}
      {input.length >= word.length && <Caret end />}
    </>
  );
}

function Caret({ end = false }: { end?: boolean }) {
  return (
    <span
      className={`caret absolute top-[22%] h-[56%] w-[2px] bg-accent ${end ? "-right-[3px]" : "-left-[1px]"}`}
      aria-hidden
    />
  );
}
