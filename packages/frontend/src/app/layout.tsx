import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FSIS - Financial Services Integrated System",
  description: "Dashboard Konglomerasi Keuangan V2",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 min-h-screen">{children}</body>
    </html>
  );
}
