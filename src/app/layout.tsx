import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KnotQR — Conditional Secrets & Human Connection Graph",
  description:
    "Zero-knowledge conditional QR capsules and instant degrees-of-connection graph. No signup required to scan.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${inter.variable}`}>
      <body className="min-h-screen bg-zinc-950 text-zinc-50 text-body font-sans antialiased selection:bg-knot-emerald/20 selection:text-knot-emerald">
        {children}
      </body>
    </html>
  );
}
