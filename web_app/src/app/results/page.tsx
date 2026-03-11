"use client";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Music, MapPin, Calendar, CheckCircle2 } from "lucide-react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

/**
 * Computes a personalized match score (0–100) from the user's questionnaire answers.
 * Realistic variation in the 82–99 range to feel human and earned.
 */
function calculateMatchScore(answers: Record<string, any>): number {
    let score = 70; // base

    // Budget: luxury = max event coverage
    if (answers.budget_tier === "Luxury") score += 12;
    else if (answers.budget_tier === "Standard") score += 8;
    else if (answers.budget_tier === "Economy") score += 5;

    // Trip length: longer = more events we can tailor
    if (answers.departure_date && answers.arrival_date) {
        const arrival = new Date(`${answers.arrival_date}, 2025`);
        const departure = new Date(`${answers.departure_date}, 2025`);
        const nights = Math.max(0, (departure.getTime() - arrival.getTime()) / (1000 * 60 * 60 * 24));
        if (nights >= 5) score += 10;
        else if (nights >= 3) score += 7;
        else score += 4;
    }

    // Interests: more declared = better precision
    const interestCount = Array.isArray(answers.interests) ? answers.interests.length : 0;
    if (interestCount >= 4) score += 8;
    else if (interestCount >= 2) score += 5;
    else if (interestCount >= 1) score += 3;

    // Group type: solo / couple = very tailorable
    if (answers.group_type === "solo" || answers.group_type === "couple") score += 5;
    else if (answers.group_type === "friends") score += 3;
    else score += 2;

    // Origin city: knowing where they fly from improves logistics
    if (answers.origin_city && answers.origin_city.trim().length > 0) score += 4;

    return Math.min(99, score); // cap at 99 — never claim perfection
}

export default function ResultsPage() {
    const router = useRouter();
    const [answers, setAnswers] = useState<any>(null);
    const [revealed, setRevealed] = useState(false);
    const [tab, setTab] = useState<"blueprint" | "dayplan" | "logistics">("blueprint");
    
    // Streaming states
    const [isStreaming, setIsStreaming] = useState(true);
    const [streamedText, setStreamedText] = useState("");
    const [currentAgent, setCurrentAgent] = useState("Orchestrator");
    const [hasStartedStreaming, setHasStartedStreaming] = useState(false); // Only trigger once

    const containerRef = useRef<HTMLDivElement>(null);

    const [agentStatus, setAgentStatus] = useState("Initializing connection...");
    const [aiOutput, setAiOutput] = useState<any>(null);
    const [sessionId, setSessionId] = useState<string | null>(null);
    const [isCheckingOut, setIsCheckingOut] = useState(false);
    const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null); // pre-fetched Stripe URL
    const [matchScore, setMatchScore] = useState(0);
    const [displayScore, setDisplayScore] = useState(0);

    useEffect(() => {
        // Try sessionStorage first (fast path), then fall back to localStorage
        // (which survives cross-domain redirects like Stripe Checkout)
        const storedSessionId =
            sessionStorage.getItem("hbcu_session_id") ||
            localStorage.getItem("hbcu_session_id");
        const rawAnswers =
            sessionStorage.getItem("hbcu_answers") ||
            localStorage.getItem("hbcu_answers");
        
        if (!storedSessionId || !rawAnswers) { 
            router.push("/plan"); 
            return; 
        }

        // Ensure sessionStorage is also populated (for tab refreshes)
        if (!sessionStorage.getItem("hbcu_session_id")) {
            sessionStorage.setItem("hbcu_session_id", storedSessionId);
            sessionStorage.setItem("hbcu_answers", rawAnswers);
        }
        
        setSessionId(storedSessionId); // Set sessionId to state

        try {
            const parsed = JSON.parse(rawAnswers);
            setAnswers(parsed);

            // Compute match score from saved answers immediately
            const score = calculateMatchScore(parsed);
            setMatchScore(score);

            // Animate the score counting up from 0 once the page loads
            let current = 0;
            const step = Math.ceil(score / 30);
            const timer = setInterval(() => {
                current = Math.min(current + step, score);
                setDisplayScore(current);
                if (current >= score) clearInterval(timer);
            }, 30);

            // Start the background process exactly once
            if (!hasStartedStreaming) {
                setHasStartedStreaming(true);
                startAIOrchestration(storedSessionId, parsed);
            }
        } catch {
            router.push("/plan");
        }
        
        setTimeout(() => setRevealed(true), 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router, hasStartedStreaming]);

    const startAIOrchestration = async (sessionId: string, profileMap: any) => {
        setIsStreaming(true);
        setCurrentAgent("Orchestrator");

        try {
            const response = await fetch(`${API_BASE_URL}/api/plan`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    session_id: sessionId,
                    answers: profileMap,
                }),
            });

            if (!response.body) throw new Error('No readable body stream');
            
            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                
                const chunk = decoder.decode(value);
                const lines = chunk.split('\n');
                
                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        try {
                            const data = JSON.parse(line.slice(6));
                            
                            if (data.type === 'agent_change') {
                                setCurrentAgent(data.agent);
                                if (data.status) setAgentStatus(data.status);
                            } else if (data.type === 'done') {
                                setIsStreaming(false);
                                try {
                                    // Extract just the JSON part in case the LLM added markdown wrappers
                                    const match = data.full_response.match(/\{[\s\S]*\}/);
                                    const cleanJson = match ? match[0] : data.full_response;
                                    const jsonOutput = JSON.parse(cleanJson);
                                    setAiOutput(jsonOutput);
                                    // Persist for PDF generation on the /success page
                                    localStorage.setItem("hbcu_itinerary", JSON.stringify(jsonOutput));

                                    // Fire-and-forget: send branded email — ONLY if they haven't purchased yet.
                                    // Purchasers get a thank-you email from the success page instead.
                                    const savedAnswers = localStorage.getItem("hbcu_answers");
                                    const alreadyPurchased = localStorage.getItem("hbcu_purchased") === "true";
                                    if (savedAnswers && !alreadyPurchased) {
                                        try {
                                            const parsedAnswers = JSON.parse(savedAnswers);
                                            if (parsedAnswers.email) {
                                                fetch(`${API_BASE_URL}/api/send-itinerary-email`, {
                                                    method: "POST",
                                                    headers: { "Content-Type": "application/json" },
                                                    body: JSON.stringify({
                                                        email: parsedAnswers.email,
                                                        name: parsedAnswers.name || "Guest",
                                                        itinerary: jsonOutput,
                                                        answers: parsedAnswers,
                                                        purchased: false,
                                                    }),
                                                }).catch(() => { /* silent */ });
                                            }
                                        } catch {}
                                    }

                                } catch (e) {
                                    console.error("Failed to parse AI JSON:", e, data.full_response);
                                    setAiOutput({ 
                                        summary: "We generated your itinerary, but there was a formatting error.", 
                                        day_plan: [],
                                        winner: { hotel_recommendation: "TBD", hotel_estimate: "TBD", ticket_estimate: "TBD" }
                                    });
                                }
                            }
                        } catch (e) {
                            console.error('Error parsing SSE data:', e, line);
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Chat error:', error);
            setAgentStatus("An error occurred while generating your itinerary. Please try again.");
            setIsStreaming(false);
        }
    };

    const handleCheckout = async () => {
        if (!sessionId) return;
        setIsCheckingOut(true);

        // If we already pre-fetched the URL, redirect immediately — no wait
        if (checkoutUrl) {
            window.location.href = checkoutUrl;
            return;
        }

        // Fallback: fetch on demand
        try {
            const res = await fetch(`${API_BASE_URL}/api/create-checkout-session`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    session_id: sessionId,
                    return_url: window.location.href,
                }),
            });
            const data = await res.json();
            if (data.url) {
                window.location.href = data.url;
            } else {
                alert("Failed to create checkout session.");
                setIsCheckingOut(false);
            }
        } catch (error) {
            console.error(error);
            alert("An error occurred during checkout setup.");
            setIsCheckingOut(false);
        }
    };

    // Pre-fetch the Stripe checkout URL in the background as soon as we have a session.
    // This makes the Unlock PDF button click feel instant.
    useEffect(() => {
        if (!sessionId) return;
        fetch(`${API_BASE_URL}/api/create-checkout-session`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                session_id: sessionId,
                return_url: typeof window !== "undefined" ? window.location.href : "",
            }),
        })
            .then((r) => r.json())
            .then((data) => { if (data.url) setCheckoutUrl(data.url); })
            .catch(() => {}); // silent — button will fall back to on-demand fetch
    }, [sessionId]);

    if (!answers) return null;

    return (
        <div className={`min-h-screen relative z-10 transition-opacity duration-700 bg-navy ${revealed ? "opacity-100" : "opacity-0"}`}>
            {/* NAV */}
            <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-5 glass border-b border-white/5">
                <a href="/" className="flex items-center gap-2 transition-transform hover:scale-105">
                    <Music className="w-6 h-6 text-gold" />
                    <span className="font-display font-bold text-xl text-gold hidden sm:block">HBCU Event Planner</span>
                </a>
                <button onClick={() => router.push("/plan")} className="btn-secondary px-5 py-2.5 rounded-full text-sm font-semibold shadow-md hover:shadow-lg transition-all">
                    ↺ Start Over
                </button>
            </nav>

            <div className="max-w-4xl mx-auto px-6 pt-32 pb-24">

                {/* WINNER BANNER */}
                <div className="text-center mb-12 slide-up">
                    <div className="inline-flex items-center gap-2 glass border border-gold/30 rounded-full px-5 py-2 mb-5 text-sm text-gold font-semibold shadow-[0_0_15px_rgba(245,200,66,0.2)]">
                        {isStreaming ? (
                            <>
                                <span className="w-2.5 h-2.5 rounded-full bg-gold animate-ping"></span>
                                Agents are currently building your blueprint...
                            </>
                        ) : (
                            <>
                                <CheckCircle2 className="w-4 h-4 text-green-400" />
                                <span className="text-green-400">Your AI-generated blueprint is ready</span>
                            </>
                        )}
                    </div>
                    <h1 className="font-display text-5xl md:text-6xl font-black mb-4 tracking-tight">
                        See you in <span className="gradient-text">Chicago</span> 🏙️
                    </h1>
                    <p className="text-text-muted text-lg md:text-xl max-w-xl mx-auto">
                        The loudest crowd in all of HBCU Baseball
                    </p>
                </div>

                {/* WINNER CARD */}
                <div className="glass rounded-3xl border border-gold/20 overflow-hidden mb-8 slide-up shadow-2xl relative">
                    {/* Score header */}
                    <div className="bg-gradient-to-r from-yellow-500/20 to-purple-500/20 px-8 py-6 flex items-center justify-between border-b border-white/10">
                        <div className="flex items-center gap-4">
                            <span className="text-4xl text-white">⚾</span>
                            <div>
                                <div className="font-black text-2xl text-white">Chicago, IL</div>
                                <div className="text-gold text-sm font-bold uppercase tracking-widest mt-1">HBCU Baseball Classic</div>
                            </div>
                        </div>
                        <div className="text-center hidden sm:block">
                            <div className={`text-4xl font-black transition-colors duration-300 ${
                                matchScore >= 95 ? "text-gold" :
                                matchScore >= 88 ? "text-yellow-300" :
                                "text-orange-400"
                            }`}>{displayScore}</div>
                            <div className="text-xs text-text-muted uppercase tracking-widest font-bold mt-1">AI Match Score</div>
                        </div>
                    </div>

                    {/* Tabs */}
                    {!isStreaming && (
                        <div className="flex border-b border-white/10">
                            {([
                                { id: "blueprint", label: "📅 Custom Blueprint" },
                                { id: "dayplan", label: "🗓️ Day Plan" },
                                { id: "logistics", label: "✈️ Logistics" },
                            ] as const).map((t) => (
                                <button
                                    key={t.id}
                                    onClick={() => setTab(t.id)}
                                    className={`flex-1 py-4 text-sm font-bold uppercase tracking-widest transition-colors ${tab === t.id ? "text-gold border-b-2 border-gold bg-white/5" : "text-text-muted hover:text-white"
                                        }`}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="p-6 sm:p-10 relative bg-navy/50 min-h-[400px]">
                        {isStreaming ? (
                            <div className="flex flex-col items-center justify-center h-full min-h-[300px] slide-up">
                                <span className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mb-6"></span>
                                <h3 className="font-display text-2xl font-bold mb-2">{currentAgent}</h3>
                                <p className="text-gold text-lg animate-pulse text-center max-w-md">{agentStatus}</p>
                            </div>
                        ) : (
                            <>
                                {/* CUSTOM BLUEPRINT (AI-generated summary) */}
                                {tab === "blueprint" && aiOutput && (
                                    <div className="slide-up">
                                        <div className="mb-6 flex items-center justify-between gap-4 border-b border-white/10 pb-4">
                                            <div className="text-xs font-bold text-gold uppercase tracking-widest flex items-center gap-2">
                                                <Calendar className="w-4 h-4" />
                                                Why This Trip?
                                            </div>
                                        </div>
                                        <div className="font-sans text-white/90 leading-relaxed text-base sm:text-lg whitespace-pre-wrap">
                                            {aiOutput.summary}
                                        </div>
                                    </div>
                                )}

                                {/* DAY PLAN (TripMind style HTML elements) */}
                                {tab === "dayplan" && aiOutput?.day_plan && (
                                    <div className="slide-up space-y-8">
                                        {aiOutput.day_plan.map((day: any, dIdx: number) => (
                                            <div key={dIdx}>
                                                <h3 className="font-bold text-gold uppercase text-sm tracking-widest mb-4 border-b border-white/5 pb-2">{day.day}</h3>
                                                <div className="space-y-3">
                                                    {day.items?.map((item: any, i: number) => (
                                                        <div key={i} className="glass rounded-2xl p-4 flex gap-4 border border-white/10 items-start hover:border-gold/30 transition-colors">
                                                            <div className="text-gold text-sm font-mono font-bold w-24 flex-shrink-0 pt-0.5">{item.time}</div>
                                                            <div className="text-sm sm:text-base leading-relaxed text-white/90">{item.activity}</div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* LOGISTICS */}
                                {tab === "logistics" && (
                                    <div className="slide-up">
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                                            {[
                                                { label: "Flight Est.", value: "$150–$300 RT", icon: "✈️" },
                                                { label: "Hotel", value: aiOutput?.winner?.hotel_estimate || "$200–$400/night", icon: "🏨" },
                                                { label: "Game tickets", value: aiOutput?.winner?.ticket_estimate || "$50–$150", icon: "🎫" },
                                            ].map((item) => (
                                                <div key={item.label} className="glass rounded-2xl p-5 text-center border border-white/10">
                                                    <div className="text-3xl mb-2">{item.icon}</div>
                                                    <div className="font-black text-xl text-gold">{item.value}</div>
                                                    <div className="text-text-muted text-sm uppercase tracking-widest font-bold mt-1">{item.label}</div>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="space-y-3">
                                            <h3 className="font-bold text-gold uppercase text-xs tracking-widest mb-4">Book It Now</h3>
                                            {[
                                                { href: "https://www.google.com/flights", icon: "✈️", label: "Find Flights on Google Flights", sub: `Est. $200 round-trip`, gold: false },
                                                { href: "https://www.booking.com", icon: "🏨", label: aiOutput?.winner?.hotel_recommendation || "Browse Hotels on Booking.com", sub: `Chicago — best neighborhoods`, gold: false },
                                                { href: "https://hbcubaseballclassic.org", icon: "🎫", label: "Buy Game Tickets", sub: "Official HBCU Classic ticketing platform", gold: true },
                                            ].map((link) => (
                                                <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer"
                                                    className={`block glass rounded-2xl p-4 border transition-all hover:-translate-y-0.5 group ${link.gold ? "border-gold/20 hover:border-gold/50 bg-gold/5" : "border-white/10 hover:border-gold/30"}`}>
                                                    <div className="flex items-center gap-4">
                                                        <span className="text-3xl">{link.icon}</span>
                                                        <div>
                                                            <div className={`font-bold text-lg group-hover:text-gold transition-colors ${link.gold ? "text-gold" : "text-white"}`}>{link.label}</div>
                                                            <div className="text-text-muted text-sm">{link.sub}</div>
                                                        </div>
                                                        <span className={`ml-auto font-bold ${link.gold ? "text-gold" : "text-text-muted"}`}>↗</span>
                                                    </div>
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>

                {/* PDF EXPORT — wired to /checkout */}
                <div className="glass rounded-3xl border border-gold/20 p-8 mb-8">
                    <div className="flex flex-col md:flex-row items-center gap-6">
                        <div className="flex-1 text-center md:text-left">
                            <div className="text-5xl mb-3">📄</div>
                            <h3 className="font-display font-bold text-2xl mb-1">Get your full trip guide PDF</h3>
                            <p className="text-text-muted text-sm max-w-sm">Day-by-day itinerary, restaurant picks, hotel tips, and packing list — one shareable file.</p>
                        </div>
                        <div className="flex flex-col gap-3 text-center flex-shrink-0 mt-4 md:mt-0">
                            <button
                                onClick={handleCheckout}
                                disabled={isStreaming || isCheckingOut || !sessionId}
                                className="bg-gradient-to-r from-gold to-yellow-400 text-black px-8 py-4 rounded-xl font-black text-lg shadow-[0_4px_15px_rgba(245,200,66,0.3)] hover:scale-105 transition-transform disabled:opacity-50 disabled:hover:scale-100 flex items-center justify-center gap-2"
                            >
                                {isCheckingOut ? (
                                    <>
                                        <span className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin"></span>
                                        Securing Checkout...
                                    </>
                                ) : (
                                    "🔒 Unlock PDF — $4.99"
                                )}
                            </button>
                            <span className="text-text-muted text-xs font-semibold uppercase tracking-widest">No subscription · Instant download</span>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
