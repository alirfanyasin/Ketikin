"use client";

import dynamic from "next/dynamic";

// Kata diacak dengan Math.random, jadi render hanya di sisi klien agar tidak terjadi hydration mismatch.
const TypingTest = dynamic(() => import("./TypingTest"), {
  ssr: false,
  loading: () => <div className="h-[420px]" aria-busy="true" />,
});

export default function ClientTypingTest() {
  return <TypingTest />;
}
