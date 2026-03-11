"use client";
// This component is ONLY loaded with { ssr: false } — never runs server-side.
import { useState } from "react";
import { pdf } from "@react-pdf/renderer";
import { Download, Loader2, AlertCircle, Mail } from "lucide-react";
import { ItineraryPdf } from "@/components/ItineraryPdf";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface Props {
    answers: Record<string, any>;
    itinerary: Record<string, any>;
}

export default function PdfDownloadButton({ answers, itinerary }: Props) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [emailSent, setEmailSent] = useState(false);

    const handleDownload = async () => {
        setLoading(true);
        setError(null);
        try {
            // 1. Generate the PDF blob client-side
            const doc = <ItineraryPdf answers={answers} itinerary={itinerary} />;
            const blob = await pdf(doc).toBlob();

            if (!blob || blob.size === 0) {
                throw new Error("PDF was generated but is empty.");
            }

            // 2. Trigger browser download via programmatic anchor
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            const fileName = `HBCU-Chicago-2026-${(answers?.name || "itinerary").replace(/\s+/g, "-")}.pdf`;
            link.href = url;
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            setTimeout(() => {
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
            }, 100);

            // 3. Fire-and-forget: email the PDF as an attachment
            if (answers?.email) {
                const reader = new FileReader();
                reader.onloadend = () => {
                    // Convert to base64 (strip the data:application/pdf;base64, prefix)
                    const base64 = (reader.result as string).split(",")[1];
                    fetch(`${API_BASE}/api/send-pdf-email`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            email: answers.email,
                            name: answers.name || "Guest",
                            pdf_base64: base64,
                            filename: fileName,
                        }),
                    })
                        .then((r) => { if (r.ok) setEmailSent(true); })
                        .catch(() => {}); // silent — download already succeeded
                };
                reader.readAsDataURL(blob);
            }
        } catch (err: any) {
            console.error("PDF generation failed:", err);
            setError("Could not generate the PDF. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center gap-3">
            <button
                onClick={handleDownload}
                disabled={loading}
                className="bg-gradient-to-r from-gold to-yellow-400 text-black px-10 py-5 rounded-2xl font-black text-xl shadow-[0_4px_25px_rgba(245,200,66,0.4)] hover:scale-105 transition-transform inline-flex items-center gap-3 disabled:opacity-60 disabled:cursor-wait disabled:scale-100"
            >
                {loading ? (
                    <>
                        <Loader2 className="w-6 h-6 animate-spin" />
                        Generating PDF...
                    </>
                ) : (
                    <>
                        <Download className="w-6 h-6" />
                        Download PDF Guide
                    </>
                )}
            </button>

            {/* Confirmation that email was also sent */}
            {emailSent && !loading && (
                <div className="flex items-center gap-2 text-green-400 text-sm font-medium">
                    <Mail className="w-4 h-4 flex-shrink-0" />
                    PDF also sent to {answers?.email}
                </div>
            )}

            {error && (
                <div className="flex items-center gap-2 text-red-400 text-sm">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    {error}
                </div>
            )}
        </div>
    );
}
