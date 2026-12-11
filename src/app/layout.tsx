import type { Metadata } from "next";
import "./globals.css";
import { PrototypeStoreProvider } from "@/context/prototype-store";
import { ToastViewport } from "@/components/toast-viewport";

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
    <html lang="id" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#08090C] text-[#F7F1E5] antialiased selection:bg-[#D8B66A]/30 selection:text-[#F7F1E5]">
        <PrototypeStoreProvider>
          {children}
          <ToastViewport />
        </PrototypeStoreProvider>
      </body>
    </html>
  );
}
