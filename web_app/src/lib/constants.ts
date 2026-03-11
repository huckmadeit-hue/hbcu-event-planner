export type AgentType = 'welcome' | 'event' | 'trip' | 'concierge' | 'itinerary' | 'orchestrator';

export const agentColors: Record<string, string> = {
  "Intake Agent": "#9B59B6", // Purple
  "Event Guide": "#E67E22",  // Orange
  "Trip Planner": "#27AE60", // Green
  "Concierge": "#E74C3C",    // Red
  "Itinerary Agent": "#3498DB", // Blue
  "Orchestrator": "#C9A84C", // Gold
};

export interface Message {
  id: string;
  role: 'user' | 'agent';
  content: string;
  agentName?: string;
}

export type Stage = 'intake' | 'event_selection' | 'logistics' | 'dining_activities' | 'itinerary' | 'complete';

export const stagemap: Record<Stage, string> = {
  "intake": "Getting to Know You",
  "event_selection": "Event Selection",
  "logistics": "Travel & Logistics",
  "dining_activities": "Dining & Experiences",
  "itinerary": "Finalizing Itinerary",
  "complete": "Trip Plan Complete"
};

export interface Profile {
  name?: string;
  email?: string;
  hbcu_affiliation?: string;
  hbcu_school?: string;
  budget_tier?: string;
  accommodation_preference?: string;
  arrival_date?: string;
  departure_date?: string;
  group_type?: string;
  group_size?: number;
  interests?: string[];
  origin_city?: string;
  dietary_restrictions?: string[];
}
