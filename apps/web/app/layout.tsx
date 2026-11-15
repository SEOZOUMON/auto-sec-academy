import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AutoSec Academy",
  description: "Apprendre la cybersécurité automobile et les systèmes embarqués.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
