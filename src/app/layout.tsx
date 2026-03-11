import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "HBCU Week - Event Orchestrator",
  description: "AI Planning Assistant for Chicago HBCU Baseball Week",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} min-h-screen bg-background text-foreground bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1B3A6B] via-[#0F1E36] to-[#0a1120]`}>
        {/* Navigation Bar */}
        <nav className="w-full bg-[#1A2F4E]/80 backdrop-blur-md border-b border-white/10 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-gradient-to-br from-[#C9A84C] to-yellow-600 flex items-center justify-center font-bold text-[#0F1E36] shadow-lg">
                H
              </div>
              <span className="font-bold text-lg tracking-tight hidden sm:block">
                HBCU Week <span className="text-[#C9A84C] font-normal">2026</span>
              </span>
            </div>
            
            <div className="flex items-center gap-4 text-sm font-medium">
              <a href="#" className="text-white/70 hover:text-white transition-colors">Events</a>
              <a href="#" className="text-white/70 hover:text-white transition-colors">Accommodation</a>
              <button className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg transition-all border border-white/10">
                My Itinerary
              </button>
            </div>
          </div>
        </nav>
        
        {/* Main Content Area */}
        <main className="w-full h-[calc(100vh-64px)] overflow-hidden">
          {children}
        </main>
      </body>
    </html>
  );
}
