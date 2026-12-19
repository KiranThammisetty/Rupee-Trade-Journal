import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/auth-context";
import { TradingProvider } from "@/context/trading-context";
import { ToastContainer } from "@/components/ui/toast";

export const metadata: Metadata = {
  title: "RupeeTrade Journal — Quotex Binary, Forex & SMC (INR / ₹)",
  description:
    "Trading journal for Quotex Binary Options (Live & OTC), Forex, and Smart Money Concepts (SMC) with Gmail OAuth, compounding/martingale calculator, killzone analytics, and strict INR (₹) accounting.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN" className="dark" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <AuthProvider>
          <TradingProvider>
            {children}
            <ToastContainer />
          </TradingProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
