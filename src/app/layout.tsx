import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LiveMatch AI PRO",
  description: "Canlı maç AI analiz ve alarm merkezi",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
