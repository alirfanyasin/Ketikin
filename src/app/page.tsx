import ClientTypingTest from "@/components/ClientTypingTest";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";

export default function Home() {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[880px] flex-col px-5 sm:px-8">
      <header className="flex items-center justify-between border-b border-ink py-5">
        <Link href="/" className="font-serif text-[2rem] leading-none tracking-tight">
          ketik<span className="italic text-accent">in</span>
        </Link>
        <div className="flex items-center gap-5">
          <span className="hidden text-xs text-muted sm:inline">latihan mengetik — tanpa akun, tanpa data tersimpan</span>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 py-10 sm:py-14">
        <ClientTypingTest />
      </main>

      <footer className="flex flex-wrap justify-between gap-2 border-t border-rule py-5 text-[11px] text-muted">
        <span>wpm = (karakter kata benar + spasi) ÷ 5 ÷ menit</span>
        <span>esc — ulang · spasi — kata berikutnya</span>
      </footer>
    </div>
  );
}
