import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// Next.js downloads the file at build time and serves it from this site.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = {
  title: "Futeio | Futebol com a sua turma",
  description: "Organize as avaliações da turma e forme quatro times equilibrados para a pelada.",
};

export const viewport: Viewport = { themeColor: "#0d5934" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={archivo.variable}>
      <body>{children}</body>
    </html>
  );
}
