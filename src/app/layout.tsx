import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";
import { PrototypeStoreProvider } from "@/context/prototype-store";
import { ToastViewport } from "@/components/toast-viewport";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Grand Gala Draw — Event Control",
  description: "Dual-screen luxury event lucky draw control panel and stage display.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${cormorant.variable} ${inter.variable} dark`}>
      <body className="min-h-screen bg-[#08090C] text-[#F7F1E5] antialiased selection:bg-[#D8B66A]/30 selection:text-[#F7F1E5]">
        <PrototypeStoreProvider>
          {children}
          <ToastViewport />
        </PrototypeStoreProvider>
      </body>
    </html>
  );
}
