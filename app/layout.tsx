import type { Metadata, Viewport } from "next";
import "@fontsource/graduate/400.css";
import "@fontsource-variable/archivo/wght.css";
import "./globals.css";
import { Avisos } from "@/componentes/avisos";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: { default: "RETiro UM", template: "%s | RETiro UM" },
  description: "Retiro UM, em fevereiro. Acesso dos participantes.",
  openGraph: { title: "RETiro UM", locale: "pt_BR", type: "website", images: ["/arte/compartilhar.jpg"] },
};
export const viewport: Viewport = { themeColor: "#fbd46d" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body><Avisos>{children}</Avisos></body>
    </html>
  );
}
