import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpenAwards — Free Self-Hosted Award Flight Search Engine",
  description:
    "Local, open-source award flight search engine inspired by Seats.aero and Roame.travel. Backed by SQLite with pluggable adapters, transfer calculator, and local alerts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased selection:bg-sky-500/30 selection:text-sky-100">
        {children}
      </body>
    </html>
  );
}
