import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GakuLink Backend API",
  description: "Backend API for GakuLink",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>
        {children}
      </body>
    </html>
  );
}
