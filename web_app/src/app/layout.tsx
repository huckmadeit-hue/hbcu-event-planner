import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "World Baseball Classic Agent Planner",
    description: "Let AI plan your perfect trip. Personalized itineraries, live pricing, and one-click PDF exports.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en">
            <body className="relative z-0 min-h-screen">{children}</body>
        </html>
    );
}
