"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Music, CheckCircle2, Loader2 } from "lucide-react";
import dynamic from "next/dynamic";

// Load the entire PDF button (PDFDownloadLink + ItineraryPdf) with ssr:false.
// This is the ONLY correct way to use @react-pdf/renderer in Next.js —
// the reconciler crashes during hydration if any part of it touches the server path.
const PdfDownloadButton = dynamic(() => import("@/components/PdfDownloadButton"), {
    ssr: false,
    loading: () => (
        <button disabled className="bg-gradient-to-r from-gold to-yellow-400 text-black px-10 py-5 rounded-2xl font-black text-xl inline-flex items-center gap-3 opacity-60 cursor-wait">
            <Loader2 className="w-6 h-6 animate-spin" />
            Preparing PDF...
        </button>
    ),
});

export default function SuccessPage() {
    const router = useRouter();

    const [revealed, setRevealed] = useState(false);
    const [hasItinerary, setHasItinerary] = useState(false);
    const [itinerary, setItinerary] = useState<Record<string, any> | null>(null);
    const [answers, setAnswers] = useState<Record<string, any> | null>(null);

    useEffect(() => {
        setTimeout(() => setRevealed(true), 300);

        // localStorage persists through Stripe's cross-domain redirect
        const savedId = localStorage.getItem("hbcu_session_id");
        const savedAnswers = localStorage.getItem("hbcu_answers");
        const savedItinerary = localStorage.getItem("hbcu_itinerary");

        if (savedId && savedAnswers) {
            setHasItinerary(true);
            // Repopulate sessionStorage so /results loads correctly if user navigates back
            sessionStorage.setItem("hbcu_session_id", savedId);
            sessionStorage.setItem("hbcu_answers", savedAnswers);
            try { setAnswers(JSON.parse(savedAnswers)); } catch {}
        }

        if (savedItinerary) {
            try { setItinerary(JSON.parse(savedItinerary)); } catch {}
        }

        // Mark as purchased so the results page won't send the paywall email again
        localStorage.setItem("hbcu_purchased", "true");

        // Send thank-you email — only once per purchase (guard with sessionStorage)
        if (savedAnswers && savedItinerary && !sessionStorage.getItem("hbcu_thankyou_sent")) {
            sessionStorage.setItem("hbcu_thankyou_sent", "true");
            try {
                const parsedAnswers = JSON.parse(savedAnswers);
                const parsedItinerary = JSON.parse(savedItinerary);
                if (parsedAnswers.email) {
                    fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/api/send-itinerary-email`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            email: parsedAnswers.email,
                            name: parsedAnswers.name || "Guest",
                            itinerary: parsedItinerary,
                            answers: parsedAnswers,
                            purchased: true,
                        }),
                    }).catch(() => {});
                }
            } catch {}
        }
    }, []);

    const handleBackToResults = () => router.push("/results");

    const userName = answers?.name || "your";
    const hasPdf = !!(itinerary && answers);

    return (
        <div className={`min-h-screen relative z-10 transition-opacity duration-700 bg-navy ${revealed ? "opacity-100" : "opacity-0"}`}>
            {/* NAV */}
            <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-5 glass border-b border-white/5">
                <a href="/" className="flex items-center gap-2 transition-transform hover:scale-105">
                    <Music className="w-6 h-6 text-gold" />
                    <span className="font-display font-bold text-xl text-gold hidden sm:block">HBCU Event Planner</span>
                </a>
                {hasItinerary && (
                    <button
                        onClick={handleBackToResults}
                        className="btn-secondary px-5 py-2.5 rounded-full text-sm font-semibold shadow-md hover:shadow-lg transition-all"
                    >
                        ← Back to Itinerary
                    </button>
                )}
            </nav>

            <div className="max-w-3xl mx-auto px-6 pt-40 pb-24 text-center">
                <div className="slide-up">
                    {/* Success icon */}
                    <div className="w-24 h-24 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-8 border border-green-500/30">
                        <CheckCircle2 className="w-12 h-12 text-green-400" />
                    </div>

                    <h1 className="font-display text-5xl md:text-6xl font-black mb-6 tracking-tight text-white">
                        Payment <span className="text-gold">Successful!</span>
                    </h1>

                    <p className="text-text-muted text-lg md:text-xl max-w-xl mx-auto mb-12">
                        Thank you for your purchase, {userName}! Your premium HBCU Week Chicago guide is ready to download.
                    </p>

                    {/* PDF Download Card */}
                    <div className="glass rounded-3xl border border-gold/30 p-10 shadow-[0_0_30px_rgba(245,200,66,0.15)] relative overflow-hidden mb-8">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-gold/5 rounded-full blur-3xl -mr-10 -mt-20 pointer-events-none" />

                        <div className="text-6xl mb-6">📄</div>
                        <h3 className="font-display font-bold text-3xl mb-3 text-white">Your Premium Itinerary</h3>
                        <p className="text-text-muted mb-8 text-lg">
                            {hasPdf
                                ? "2-page PDF with your day-by-day schedule, hotel picks, booking links, and travel tips."
                                : "Complete your questionnaire first to generate your personalized itinerary."}
                        </p>

                        {/* PdfDownloadButton is loaded entirely client-side — no SSR */}
                        {hasPdf ? (
                            <PdfDownloadButton answers={answers!} itinerary={itinerary!} />
                        ) : (
                            <button
                                disabled
                                className="bg-gradient-to-r from-gold to-yellow-400 text-black px-10 py-5 rounded-2xl font-black text-xl inline-flex items-center gap-3 opacity-40 cursor-not-allowed"
                            >
                                No itinerary found
                            </button>
                        )}
                    </div>

                    {/* Back link */}
                    {hasItinerary && (
                        <button
                            onClick={handleBackToResults}
                            className="text-text-muted hover:text-gold transition-colors text-sm font-medium underline underline-offset-4"
                        >
                            ← View your full itinerary again
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
