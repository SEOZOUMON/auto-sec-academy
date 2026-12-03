import type { Metadata } from "next";
import "./globals.css";
import Navbar from "../components/Navbar";
import { LearningSessionProvider } from "../lib/learningSession";

export const metadata: Metadata = {
  title: "AutoSec Academy",
  description: "Apprendre la cybersécurité automobile et les systèmes embarqués.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <LearningSessionProvider>
          <Navbar />
          {children}
        </LearningSessionProvider>
      </body>
    </html>
  );
}
