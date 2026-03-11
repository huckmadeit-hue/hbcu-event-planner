import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

// ─── Styles (no custom font families — only react-pdf built-ins) ──────────────
const s = StyleSheet.create({
    page:         { backgroundColor: "#0f172a", padding: 36 },
    // Header
    badge:        { fontSize: 8, color: "#f5c842", letterSpacing: 2, marginBottom: 6 },
    h1:           { fontSize: 26, color: "#ffffff", fontWeight: "bold", lineHeight: 1.25 },
    sub:          { fontSize: 11, color: "#94a3b8", marginTop: 4, marginBottom: 20 },
    divider:      { borderBottom: "1pt solid #f5c842", marginBottom: 20 },
    // Section
    sectionLabel: { fontSize: 8, color: "#f5c842", letterSpacing: 2, marginBottom: 8, marginTop: 16, fontWeight: "bold" },
    // Summary box
    summaryBox:   { backgroundColor: "#1e293b", borderLeft: "3pt solid #f5c842", padding: 12, borderRadius: 4, marginBottom: 14 },
    summaryText:  { fontSize: 10, color: "#cbd5e1", lineHeight: 1.6 },
    // Cards row
    cardRow:      { flexDirection: "row", gap: 6, marginBottom: 12 },
    card:         { flex: 1, backgroundColor: "#1e293b", borderRadius: 4, padding: 10, alignItems: "center" },
    cardVal:      { fontSize: 12, color: "#f5c842", fontWeight: "bold", marginBottom: 2 },
    cardLbl:      { fontSize: 7, color: "#64748b", letterSpacing: 1 },
    // Day block
    dayHead:      { backgroundColor: "#1e293b", padding: "6 10", borderRadius: 4, marginTop: 12, marginBottom: 4 },
    dayLabel:     { fontSize: 9, color: "#f5c842", fontWeight: "bold", letterSpacing: 1.5 },
    // Activity row
    actRow:       { flexDirection: "row", backgroundColor: "#172033", borderRadius: 3, padding: "5 10", marginBottom: 3 },
    actTime:      { fontSize: 8, color: "#f5c842", fontWeight: "bold", width: 68, flexShrink: 0 },
    actText:      { fontSize: 9, color: "#cbd5e1", flex: 1, lineHeight: 1.4 },
    // Link rows
    linkRow:      { flexDirection: "row", backgroundColor: "#1e293b", borderRadius: 4, padding: "9 12", marginBottom: 5 },
    linkLabel:    { fontSize: 9, color: "#ffffff", flex: 1, fontWeight: "bold" },
    linkUrl:      { fontSize: 8, color: "#f5c842" },
    // Footer
    footer:       { position: "absolute", bottom: 20, left: 36, right: 36, flexDirection: "row", justifyContent: "space-between", borderTop: "0.5pt solid #1e293b", paddingTop: 8 },
    footerText:   { fontSize: 7, color: "#334155" },
});

interface Props {
    answers: Record<string, any>;
    itinerary: Record<string, any>;
}

export function ItineraryPdf({ answers, itinerary }: Props) {
    const name       = String(answers?.name        || "Guest");
    const school     = String(answers?.hbcu_affiliation || "HBCU Nation");
    const arrival    = String(answers?.arrival_date   || "Apr 27");
    const departure  = String(answers?.departure_date || "May 2");
    const budget     = String(answers?.budget_tier    || "");
    const groupType  = String(answers?.group_type     || "solo");
    const origin     = String(answers?.origin_city    || "");

    const summary  = String(itinerary?.summary || "");
    const dayPlan  = Array.isArray(itinerary?.day_plan) ? itinerary.day_plan : [];
    const winner   = itinerary?.winner || {};
    const hotelEst = String(winner?.hotel_estimate  || "$200–$400/night");
    const ticketEst= String(winner?.ticket_estimate || "$50–$150");

    return (
        <Document title={`HBCU Week Chicago — ${name}'s Itinerary`}>

            {/* ── Page 1: Cover / Summary ── */}
            <Page size="A4" style={s.page}>
                <View style={s.divider}>
                    <Text style={s.badge}>HBCU EVENT PLANNER  ·  CHICAGO 2026</Text>
                    <Text style={s.h1}>Your HBCU Week{"\n"}Chicago Guide</Text>
                    <Text style={s.sub}>
                        {name} · {school}{origin ? `  ·  Flying from ${origin}` : ""}
                    </Text>
                </View>

                {/* Trip stats */}
                <View style={s.cardRow}>
                    <View style={s.card}><Text style={s.cardVal}>{arrival}</Text><Text style={s.cardLbl}>ARRIVAL</Text></View>
                    <View style={s.card}><Text style={s.cardVal}>{departure}</Text><Text style={s.cardLbl}>DEPARTURE</Text></View>
                    <View style={s.card}><Text style={s.cardVal}>{budget || "—"}</Text><Text style={s.cardLbl}>BUDGET</Text></View>
                    <View style={s.card}><Text style={s.cardVal}>{groupType}</Text><Text style={s.cardLbl}>GROUP</Text></View>
                </View>

                {/* Summary */}
                {summary ? (
                    <>
                        <Text style={s.sectionLabel}>YOUR BLUEPRINT</Text>
                        <View style={s.summaryBox}>
                            <Text style={s.summaryText}>{summary.slice(0, 700)}{summary.length > 700 ? "..." : ""}</Text>
                        </View>
                    </>
                ) : null}

                {/* Estimates */}
                <Text style={s.sectionLabel}>TRAVEL ESTIMATES</Text>
                <View style={s.cardRow}>
                    <View style={s.card}><Text style={s.cardVal}>$150–$300 RT</Text><Text style={s.cardLbl}>FLIGHT</Text></View>
                    <View style={s.card}><Text style={s.cardVal}>{hotelEst}</Text><Text style={s.cardLbl}>HOTEL/NIGHT</Text></View>
                    <View style={s.card}><Text style={s.cardVal}>{ticketEst}</Text><Text style={s.cardLbl}>GAME TICKETS</Text></View>
                </View>

                {/* Booking links */}
                <Text style={s.sectionLabel}>BOOK IT NOW</Text>
                <View style={s.linkRow}><Text style={s.linkLabel}>Find Flights</Text><Text style={s.linkUrl}>google.com/flights</Text></View>
                <View style={s.linkRow}><Text style={s.linkLabel}>Browse Hotels</Text><Text style={s.linkUrl}>booking.com</Text></View>
                <View style={s.linkRow}><Text style={s.linkLabel}>HBCU Baseball Classic Tickets</Text><Text style={s.linkUrl}>hbcubaseballclassic.org</Text></View>

                <View style={s.footer} fixed>
                    <Text style={s.footerText}>HBCU Event Planner · hbcuweekchicago.com</Text>
                    <Text style={s.footerText}>Chicago 2026</Text>
                </View>
            </Page>

            {/* ── Page 2: Day Plan ── */}
            {dayPlan.length > 0 && (
                <Page size="A4" style={s.page}>
                    <View style={s.divider}>
                        <Text style={s.badge}>HBCU EVENT PLANNER  ·  CHICAGO 2026</Text>
                        <Text style={s.h1}>Day-by-Day{"\n"}Itinerary</Text>
                        <Text style={s.sub}>{name}'s personalized schedule</Text>
                    </View>

                    {dayPlan.map((dayObj: any, di: number) => {
                        const items = Array.isArray(dayObj?.items) ? dayObj.items : [];
                        return (
                            <View key={String(di)}>
                                <View style={s.dayHead}>
                                    <Text style={s.dayLabel}>{String(dayObj?.day || `Day ${di + 1}`)}</Text>
                                </View>
                                {items.map((item: any, ii: number) => (
                                    <View key={String(ii)} style={s.actRow}>
                                        <Text style={s.actTime}>{String(item?.time || "")}</Text>
                                        <Text style={s.actText}>{String(item?.activity || "")}</Text>
                                    </View>
                                ))}
                            </View>
                        );
                    })}

                    <View style={s.footer} fixed>
                        <Text style={s.footerText}>HBCU Event Planner · hbcuweekchicago.com</Text>
                        <Text style={s.footerText}>Chicago 2026</Text>
                    </View>
                </Page>
            )}
        </Document>
    );
}
