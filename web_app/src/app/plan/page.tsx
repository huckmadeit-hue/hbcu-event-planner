"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Music } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Fallback dates if the API is unreachable
const FALLBACK_DATES = { start: "2026-04-27", end: "2026-05-02" };

// Mapping directly to UserProfile schema in the FastAPI backend
const QUESTIONS: any[] = [
    {
        id: "name", // UserProfile.name
        step: 1,
        label: "Your Name",
        question: "Who are we planning this unforgettable weekend for?",
        emoji: "👋",
        isText: true,
        placeholder: "Enter your name...",
    },
    {
        id: "email",
        step: 2,
        label: "Your Email",
        question: "Where can we send your ultimate HBCU Week itinerary?",
        emoji: "✉️",
        isText: true,
        placeholder: "Enter your email...",
    },
    {
        id: "hbcu_affiliation", // UserProfile.hbcu_affiliation
        step: 3,
        label: "HBCU Affiliation",
        question: "Which school do you plan to go to or are an alumni from?",
        emoji: "🎓",
        options: [
            { id: "Alabama A&M University", emoji: "🐾", label: "Alabama A&M University", desc: "Playing in the Classic!" },
            { id: "Prairie View A&M University", emoji: "🐆", label: "Prairie View A&M", desc: "Playing in the Classic!" },
            { id: "other", emoji: "🌟", label: "Other HBCU / Supporter", desc: "Type your school below" },
        ],
    },
    {
        id: "group_type", // UserProfile.group_type
        step: 4,
        label: "Who's Coming?",
        question: "Who are you bringing to Chicago?",
        emoji: "👥",
        options: [
            { id: "solo", emoji: "🙋", label: "Solo", desc: "Just me, myself, and I" },
            { id: "couple", emoji: "💑", label: "Couple", desc: "Me and my partner" },
            { id: "friends", emoji: "🎉", label: "Friend Group", desc: "The whole crew is coming" },
            { id: "family", emoji: "👨‍👩‍👧‍👦", label: "Family", desc: "Kids in tow, family fun" },
        ],
    },
    {
        id: "interests", // UserProfile.interests
        step: 5,
        label: "Your Vibe",
        question: "What are you most excited about? (Pick all that apply)",
        emoji: "🔥",
        multi: true,
        options: [
            { id: "baseball", emoji: "⚾", label: "The Baseball Classic", desc: "The main event at Wrigley Field" },
            { id: "networking", emoji: "🤝", label: "Networking & Business", desc: "Connections that last a lifetime" },
            { id: "culture", emoji: "🎨", label: "Chicago Culture", desc: "Museums, art, history" },
            { id: "food", emoji: "🍽️", label: "Food & Dining", desc: "World-class restaurants and local eats" },
            { id: "nightlife", emoji: "🎵", label: "Nightlife & Music", desc: "The parties and concerts" },
            { id: "youth", emoji: "🌱", label: "Youth Events", desc: "Inspiring the next generation" },
        ],
    },
    {
        id: "arrival_date",
        step: 6,
        label: "Arrival Date",
        question: "When are you arriving in Chicago?",
        emoji: "📅",
        options: [
            { id: "April 27", emoji: "📆", label: "April 27 (Monday)", desc: "Kick off the full HBCU Week" },
            { id: "April 28", emoji: "📆", label: "April 28 (Tuesday)", desc: "Catch the Financial Summit" },
            { id: "April 29", emoji: "📆", label: "April 29 (Wednesday)", desc: "Youth Showcase day" },
            { id: "April 30", emoji: "📆", label: "April 30 (Thursday)", desc: "Extended weekend start" },
            { id: "May 1",    emoji: "📆", label: "May 1 (Friday)",     desc: "Weekend arrival, pre-game vibes" },
            { id: "May 2",   emoji: "📆", label: "May 2 (Saturday)",   desc: "Game day only" },
        ],
    },
    {
        id: "departure_date",
        step: 7,
        label: "Departure Date",
        question: "When are you heading home?",
        emoji: "🛫",
        options: [
            { id: "May 2",  emoji: "📆", label: "May 2 (Saturday)",  desc: "Right after the Classic" },
            { id: "May 3",  emoji: "📆", label: "May 3 (Sunday)",    desc: "Fly home Sunday morning" },
            { id: "May 4",  emoji: "📆", label: "May 4 (Monday)",    desc: "Extra day to explore Chicago" },
            { id: "May 5",  emoji: "📆", label: "May 5 (Tuesday)",   desc: "Leisurely long weekend" },
        ],
    },
    {
        id: "budget_tier", // UserProfile.budget_tier
        step: 8,
        label: "Budget",
        question: "What's the vibe for your wallet this trip?",
        emoji: "💸",
        options: [
            { id: "Economy", emoji: "🍕", label: "Ballin' on a budget", desc: "Accessible events, affordable eats." },
            { id: "Standard", emoji: "🥂", label: "Middle of the road", desc: "Comfortable, nice dinners, standard events." },
            { id: "Luxury", emoji: "💎", label: "Luxury", desc: "VIP sections, fine dining, upscale everything." },
        ],
    },
    {
        id: "accommodation_preference", // UserProfile.accommodation_preference
        step: 9,
        label: "Accommodation",
        question: "Where do you want your home base to be?",
        emoji: "🏨",
        options: [
            { id: "Downtown/Loop", emoji: "🏙️", label: "Downtown / The Loop", desc: "Heart of the city, premium hotels." },
            { id: "Near Action", emoji: "🏟️", label: "Near the Events", desc: "Walking distance to the classic." },
            { id: "Neighborhood", emoji: "🏡", label: "Local Neighborhood", desc: "Hyde Park, Bronzeville, local vibes." },
        ],
    },
    {
        id: "origin_city", // UserProfile.origin_city
        step: 10,
        label: "Flying From",
        question: "Where are you flying in from?",
        emoji: "✈️",
        isText: true,
        placeholder: "e.g. Atlanta, Houston, New York...",
    },
];

export default function PlanPage() {
    const router = useRouter();
    const [current, setCurrent] = useState(0);
    const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
    const [selected, setSelected] = useState<string[]>([]);
    const [textInput, setTextInput] = useState("");
    const [otherInput, setOtherInput] = useState("");
    const [isThinking, setIsThinking] = useState(false);
    const [eventDates, setEventDates] = useState(FALLBACK_DATES);

    // Fetch real event dates from backend config once on mount
    useEffect(() => {
        fetch(`${API_BASE}/api/config`)
            .then((r) => r.json())
            .then((cfg) => {
                if (cfg.event_start_date && cfg.event_end_date) {
                    setEventDates({ start: cfg.event_start_date, end: cfg.event_end_date });
                }
            })
            .catch(() => { /* use fallback silently */ });
    }, []);

    const q = QUESTIONS[current];
    const progress = ((current) / QUESTIONS.length) * 100;

    const handleSelect = (optionId: string) => {
        if (q.multi) {
            setSelected((prev) =>
                prev.includes(optionId) ? prev.filter((x) => x !== optionId) : [...prev, optionId]
            );
        } else {
            setSelected([optionId]);
        }
    };

    const handleNext = async () => {
        let value: any = q.isText ? textInput : q.multi ? selected : selected[0];
        if (!q.isText && selected.includes("other")) {
            if (q.multi) {
                value = selected.map(s => s === "other" ? otherInput : s);
            } else {
                value = otherInput;
            }
        }

        const newAnswers: Record<string, any> = { ...answers, [q.id]: value };
        setAnswers(newAnswers);

        if (current < QUESTIONS.length - 1) {
            setSelected([]);
            setTextInput("");
            setOtherInput("");
            setCurrent((prev) => prev + 1);
        } else {
            // Last question — create session and run the AI
            setIsThinking(true);
            try {
                // Use arrival/departure directly from the user's selection
                const arrivalDate   = newAnswers['arrival_date']   as string || "April 30";
                const departureDate = newAnswers['departure_date'] as string || "May 2";

                // 1. First create a session using the API client
                const sessionData = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/api/session`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                }).then(res => res.json());
                
                const sessionId = sessionData.session_id;

                // 2. We store the answers temporarily so the results page can stream it!
                const formattedAnswers = {
                    name: newAnswers['name'],
                    email: newAnswers['email'],
                    hbcu_affiliation: newAnswers['hbcu_affiliation'],
                    arrival_date: arrivalDate,
                    departure_date: departureDate,
                    budget_tier: newAnswers['budget_tier'],
                    accommodation_preference: newAnswers['accommodation_preference'],
                    // New fields
                    group_type: newAnswers['group_type'] || 'solo',
                    group_size: newAnswers['group_type'] === 'solo' ? 1 :
                                newAnswers['group_type'] === 'couple' ? 2 : 4,
                    interests: Array.isArray(newAnswers['interests'])
                        ? newAnswers['interests']
                        : newAnswers['interests'] ? [newAnswers['interests']] : [],
                    origin_city: newAnswers['origin_city'] || '',
                };

                sessionStorage.setItem("hbcu_session_id", sessionId);
                sessionStorage.setItem("hbcu_answers", JSON.stringify(formattedAnswers));
                // Also persist to localStorage so data survives Stripe's cross-domain redirect
                localStorage.setItem("hbcu_session_id", sessionId);
                localStorage.setItem("hbcu_answers", JSON.stringify(formattedAnswers));
                
                // Immediately transition to results page to watch the generation
                router.push("/results");

            } catch (err) {
                console.error("Error creating session", err);
                setIsThinking(false);
            }
        }
    };

    const canProceed = q.isText 
        ? textInput.trim().length >= 2 
        : selected.includes("other") ? otherInput.trim().length >= 2 : selected.length > 0;

    if (isThinking) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-navy">
                <div className="text-center slide-up">
                    <div className="flex items-center justify-center gap-3 mb-10">
                        {["🕵️", "🧭", "✈️", "🎫", "🎨"].map((e, i) => (
                            <div
                                key={i}
                                className="w-14 h-14 glass rounded-2xl flex items-center justify-center text-2xl thinking-dot bg-white/5 border border-white/10 shadow-lg"
                                style={{ animationDelay: `${i * 0.15}s` }}
                            >
                                {e}
                            </div>
                        ))}
                    </div>
                    <h2 className="font-display text-3xl font-bold mb-4">
                        Your AI team is <span className="text-gold">hard at work</span>
                    </h2>
                    <p className="text-text-muted mb-8 text-lg">5 specialist agents are assembling your perfect weekend...</p>
                    <div className="space-y-3 text-sm text-left max-w-sm mx-auto">
                        {[
                            "🕵️ Intake Agent — profiling your preferences",
                            "🧭 Itinerary Agent — organizing your weekend",
                            "✈️ Logistics — finding the best hotels in Chicago",
                            "🎫 Concierge — curating the best dining and nightlife",
                            "🏃 Event Guide — selecting premier HBCU events...",
                        ].map((line, i) => (
                            <div
                                key={i}
                                className="flex items-center gap-3 glass rounded-xl px-5 py-3 border border-white/10"
                                style={{ animationDelay: `${i * 0.3}s` }}
                            >
                                <span className="text-white/80">{line}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col items-center justify-center px-6 py-16 relative z-10 bg-navy">
            {/* BACK TO HOME */}
            <a href="/" className="absolute top-6 left-6 text-text-muted hover:text-white text-sm transition-colors flex items-center gap-2 font-medium">
                <span className="text-lg">←</span> Home
            </a>

            {/* PROGRESS */}
            <div className="w-full max-w-xl mb-12">
                <div className="flex justify-between text-xs text-text-muted mb-3 uppercase tracking-wider font-bold">
                    <span className="text-gold">{q.label}</span>
                    <span>Step {q.step} of {QUESTIONS.length}</span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div
                        className="h-full progress-bar rounded-full bg-gradient-to-r from-gold to-purple-500 transition-all duration-500 ease-out"
                        style={{ width: `${progress}%` }}
                    />
                </div>
            </div>

            {/* QUESTION CARD */}
            <div className="w-full max-w-xl slide-up" key={current}>
                <div className="text-center mb-10">
                    <div className="text-6xl mb-6 bg-glass inline-block rounded-full p-6 border border-white/5 shadow-2xl">{q.emoji}</div>
                    <h2 className="font-display text-3xl md:text-4xl font-bold leading-tight text-white mb-2">{q.question}</h2>
                    {q.multi && (
                        <p className="text-gold text-sm mt-3 font-medium">Select all that apply</p>
                    )}
                </div>

                {q.isText ? (
                    <div className="mb-8">
                        <input
                            type="text"
                            value={textInput}
                            onChange={(e) => setTextInput(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && canProceed && handleNext()}
                            placeholder={q.placeholder}
                            className="w-full glass rounded-2xl px-6 py-6 text-xl font-semibold outline-none border border-white/10 focus:border-gold/50 transition-colors bg-white/5 placeholder-text-muted/40 text-white text-center shadow-inner"
                            autoFocus
                        />
                    </div>
                ) : (
                    <div className="space-y-4 mb-10">
                        {q.options?.map((opt: any) => (
                            <div key={opt.id} className="relative">
                                <button
                                    onClick={() => handleSelect(opt.id)}
                                    className={`option-card w-full rounded-2xl p-6 text-left flex items-center gap-6 group hover:skew-x-1 ${selected.includes(opt.id) ? "selected" : ""}`}
                                >
                                    <span className="text-4xl flex-shrink-0 bg-white/5 p-3 rounded-xl border border-white/10 group-hover:border-gold/30 transition-colors">{opt.emoji}</span>
                                    <div>
                                        <div className="font-bold text-lg text-white mb-1 group-hover:text-gold transition-colors">{opt.label}</div>
                                        <div className="text-text-muted text-sm">{opt.desc}</div>
                                    </div>
                                    {selected.includes(opt.id) && (
                                        <span className="ml-auto text-gold text-2xl flex-shrink-0 animate-pulse">✓</span>
                                    )}
                                </button>
                                {opt.id === "other" && selected.includes("other") && (
                                    <div className="mt-4 slide-up">
                                        <input
                                            type="text"
                                            value={otherInput}
                                            onChange={(e) => setOtherInput(e.target.value)}
                                            onKeyDown={(e) => e.key === "Enter" && canProceed && handleNext()}
                                            placeholder="Type your school..."
                                            className="w-full glass rounded-2xl px-6 py-4 text-lg font-semibold outline-none border border-gold/40 focus:border-gold transition-colors bg-white/5 placeholder-text-muted/40 text-white shadow-inner"
                                            autoFocus
                                        />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                <button
                    onClick={handleNext}
                    disabled={!canProceed}
                    className={`w-full py-5 rounded-2xl font-bold text-xl transition-all uppercase tracking-wide shadow-xl ${canProceed
                        ? "btn-primary"
                        : "glass opacity-40 cursor-not-allowed text-text-muted"
                        }`}
                >
                    {current === QUESTIONS.length - 1 ? "Generate Itinerary ✨" : "Next Step →"}
                </button>
            </div>
        </div>
    );
}
