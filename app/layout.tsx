import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ganesha Tantra | Banco de Habilidades",
  description: "Intercambio de habilidades en una comunidad segura y accesible.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
