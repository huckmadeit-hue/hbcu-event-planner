"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Music, Map, Calendar, DollarSign, Users } from "lucide-react";

const features = [
    { icon: <Users className="w-8 h-8"/>, title: "Personalized in minutes", desc: "5 smart questions that nail exactly what you want out of HBCU Week." },
    { icon: <DollarSign className="w-8 h-8"/>, title: "Curated experiences", desc: "Restaurants, nightlife, and events tailored to your budget." },
    { icon: <Map className="w-8 h-8"/>, title: "Day-by-day itineraries", desc: "Hyper-local recommendations from our Chicago Concierge AI." },
    { icon: <Calendar className="w-8 h-8"/>, title: "Seamless planning", desc: "From the tailgate to the classic, we've got you covered." },
];

const testimonials = [
    { name: "Marcus T.", trip: "Morehouse Alumni", quote: "Got our crew's entire HBCU Week planned—parties, food, tailgates—in under 4 minutes. Wild." },
    { name: "Sarah K.", trip: "Howard Alumni", quote: "It sold us on staying downtown over the South Loop and it was 100% the right call. The atmosphere was insane." },
    { name: "Priya M.", trip: "First time attendee", quote: "The itinerary generated was so flawless, I felt like a Chicago native the entire weekend." },
];

export default function Home() {
    const router = useRouter();

    return (
        <div className="relative z-10">
            {/* NAV */}
            <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-5 glass border-b border-white/5">
                <div className="flex items-center gap-2">
                    <Music className="w-6 h-6 text-gold" />
                    <span className="font-display font-bold text-xl text-gold">HBCU Event Planner</span>
                </div>
                <div className="hidden md:flex items-center gap-8 text-sm text-text-muted">
                    <a href="#how-it-works" className="hover:text-white transition-colors">How it works</a>
                    <a href="#features" className="hover:text-white transition-colors">Features</a>
                </div>
                <button
                    onClick={() => router.push("/plan")}
                    className="btn-primary px-5 py-2.5 rounded-full text-sm font-semibold"
                >
                    Plan My Trip →
                </button>
            </nav>

            {/* HERO */}
            <section className="min-h-screen flex flex-col items-center justify-center text-center px-6 pt-24 pb-16">
                <div className="slide-up">
                    <div className="inline-flex items-center gap-2 glass border border-white/10 rounded-full px-5 py-2 mb-8 text-sm text-text-muted">
                        <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
                        AI agents live & planning trips to Chicago now
                    </div>

                    <h1 className="font-display text-5xl md:text-7xl font-black leading-tight mb-6 max-w-4xl mx-auto">
                        Your perfect HBCU Week,<br />
                        <span className="gradient-text">planned by AI</span><br />
                        in 4 minutes.
                    </h1>

                    <p className="text-text-muted text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
                        Answer 5 questions. Our AI swarm researches events, books accommodations,
                        builds a day-by-day Chicago itinerary — all before you finish your coffee.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <button
                            onClick={() => router.push("/plan")}
                            className="btn-primary px-10 py-4 rounded-2xl text-lg font-bold"
                        >
                            Start Planning Free →
                        </button>
                        <a href="#how-it-works" className="btn-secondary px-10 py-4 rounded-2xl text-lg flex items-center justify-center">
                            See how it works
                        </a>
                    </div>

                </div>

                {/* Floating stat badges */}
                <div className="flex flex-wrap justify-center gap-4 mt-16 stagger fade-in">
                    {[
                        { v: "10k+", l: "Alumni connected" },
                        { v: "4 min", l: "Avg. planning time" },
                        { v: "100%", l: "Culture verified" },
                        { v: "50+", l: "Events analyzed" },
                    ].map((s) => (
                        <div key={s.l} className="glass rounded-2xl px-6 py-4 text-center slide-up flex-1 min-w-[140px] max-w-[200px]">
                            <div className="text-2xl font-black text-gold">{s.v}</div>
                            <div className="text-xs text-text-muted mt-1">{s.l}</div>
                        </div>
                    ))}
                </div>
            </section>

            {/* HOW IT WORKS */}
            <section id="how-it-works" className="py-24 px-6">
                <div className="max-w-5xl mx-auto">
                    <div className="text-center mb-16">
                        <span className="text-gold text-sm font-bold uppercase tracking-widest">The process</span>
                        <h2 className="font-display text-4xl font-bold mt-3">Provide some details. Get the ultimate HBCU itinerary.</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
                        {[
                            { n: "1", q: "Your Name?", icon: "👤" },
                            { n: "2", q: "Affiliation?", icon: "🎓" },
                            { n: "3", q: "Duration?", icon: "📅" },
                            { n: "4", q: "Budget?", icon: "💰" },
                            { n: "5", q: "Vibe?", icon: "🎉" },
                        ].map((step, i) => (
                            <div key={i} className="flex md:flex-col items-center gap-4 md:gap-2 text-center relative">
                                <div className="w-14 h-14 rounded-2xl glass border border-gold/20 flex items-center justify-center text-2xl flex-shrink-0 z-10">
                                    {step.icon}
                                </div>
                                <div>
                                    <div className="text-xs text-text-muted">Step {step.n}</div>
                                    <div className="font-semibold text-sm">{step.q}</div>
                                </div>
                                {i < 4 && (
                                    <div className="hidden md:block absolute top-7 left-1/2 w-full h-[1px] bg-gradient-to-r from-gold/40 to-transparent -z-10 translate-x-7">
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>

                    <div className="text-center mt-12">
                        <div className="text-3xl mb-3 animate-bounce">↓</div>
                        <div className="glass rounded-3xl p-8 max-w-lg mx-auto border border-gold/20 relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 via-gold to-purple-500"></div>
                            <div className="text-4xl mb-3">🤖✨</div>
                            <div className="font-bold text-lg text-gold mb-2">5 AI Agents get to work</div>
                            <p className="text-text-muted text-sm">Researching venues, picking events, and building your personalized Chicago itinerary — all in real time.</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* FEATURES */}
            <section id="features" className="py-24 px-6">
                <div className="max-w-5xl mx-auto">
                    <div className="text-center mb-16">
                        <span className="text-gold text-sm font-bold uppercase tracking-widest">Why Use Us</span>
                        <h2 className="font-display text-4xl font-bold mt-3">Everything you need, nothing you don&apos;t</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {features.map((f, i) => (
                            <div
                                key={i}
                                className="glass rounded-3xl p-8 border border-white/10 hover:border-gold/30 transition-all duration-300 hover:-translate-y-1"
                            >
                                <div className="text-gold mb-4 p-3 bg-gold-soft inline-block rounded-xl">{f.icon}</div>
                                <h3 className="font-bold text-xl mb-2">{f.title}</h3>
                                <p className="text-text-muted">{f.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* TESTIMONIALS */}
            <section className="py-24 px-6">
                <div className="max-w-5xl mx-auto">
                    <div className="text-center mb-16">
                        <span className="text-gold text-sm font-bold uppercase tracking-widest">Real trips</span>
                        <h2 className="font-display text-4xl font-bold mt-3">Alumni are obsessed</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {testimonials.map((t, i) => (
                            <div key={i} className="glass rounded-3xl p-7 border border-white/10 flex flex-col justify-between">
                                <div>
                                    <div className="text-gold text-4xl font-display mb-2">&ldquo;</div>
                                    <p className="text-sm text-text-muted leading-relaxed mb-6 italic">{t.quote}</p>
                                </div>
                                <div className="border-t border-white/10 pt-4">
                                    <div className="font-bold text-white">{t.name}</div>
                                    <div className="text-xs text-gold">{t.trip}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="py-24 px-6">
                <div className="max-w-2xl mx-auto text-center glass rounded-3xl p-16 border border-gold/20 relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-tr from-purple-900/20 to-transparent"></div>
                    <div className="relative z-10">
                        <div className="text-5xl mb-6">🥂</div>
                        <h2 className="font-display text-4xl font-bold mb-4">
                            Your HBCU weekend<br />starts in 4 minutes.
                        </h2>
                        <p className="text-text-muted mb-8">No account required. Just answer a few questions and let the AI do the rest.</p>
                        <button
                            onClick={() => router.push("/plan")}
                            className="btn-primary px-12 py-5 rounded-2xl text-xl font-bold shadow-lg shadow-gold/20"
                        >
                            Start Planning Free →
                        </button>
                    </div>
                </div>
            </section>

            {/* FOOTER */}
            <footer className="border-t border-white/5 py-8 px-6 text-center text-text-muted text-sm mt-12">
                <div className="flex items-center justify-center gap-2 mb-3">
                    <Music className="w-5 h-5 text-gold" />
                    <span className="font-display font-bold text-gold">HBCU Event Planner</span>
                </div>
                <p className="opacity-50">© 2026 Black Baseball Media. AI-powered event planning.</p>
            </footer>
        </div>
    );
}
