import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Fantasy Puck",
  description: "Players, stats, lines, trades, and fantasy analysis across the NHL.",
};

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/players", label: "Players" },
  { href: "/teams", label: "Teams" },
  { href: "/trade-analyzer", label: "Trade Analyzer" },
  { href: "/trades", label: "Trades" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full bg-neutral-950 text-neutral-100">
        <aside className="hidden w-56 shrink-0 flex-col border-r border-neutral-800 bg-neutral-950 md:flex">
          <Link href="/" className="block border-b border-neutral-800 px-5 py-5">
            <span className="text-lg font-extrabold tracking-tight">
              FANTASY<span className="text-blue-500">PUCK</span>
            </span>
          </Link>
          <nav className="flex flex-col gap-1 px-3 py-4">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded border-l-2 border-transparent px-3 py-2 text-sm font-semibold uppercase tracking-wide text-neutral-400 hover:border-blue-500 hover:bg-neutral-900 hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>

        <div className="flex min-h-full min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between border-b border-neutral-800 px-4 py-3 md:hidden">
            <Link href="/" className="text-base font-extrabold tracking-tight">
              FANTASY<span className="text-blue-500">PUCK</span>
            </Link>
          </header>
          <nav className="flex gap-4 overflow-x-auto border-b border-neutral-800 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-neutral-400 md:hidden">
            {NAV_ITEMS.map((item) => (
              <Link key={item.href} href={item.href} className="shrink-0 hover:text-white">
                {item.label}
              </Link>
            ))}
          </nav>
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
        </div>
        <Analytics />
      </body>
    </html>
  );
}
