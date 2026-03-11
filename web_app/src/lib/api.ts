export interface ChatSession {
  session_id: string;
  created_at: string;
}

export interface Profile {
  name?: string;
  hbcu_affiliation?: string;
  hbcu_school?: string;
  origin_city?: string;
  arrival_date?: string;
  departure_date?: string;
  budget_tier?: string;
  group_type?: string;
  interests?: string[];
  accommodation_preference?: string;
  events_attending?: string[];
  dietary_restrictions?: string[];
  special_requests?: string[];
}

export interface SessionState {
  session_id: string;
  stage: string;
  profile: Profile;
  events_selected: string[];
  conversation_history_length: number;
}

export interface EventConfig {
  event: any;
  sub_events: any[];
  [key: string]: any;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

/**
 * API Client for interacting with the FastAPI backend
 */
export const apiClient = {
  /**
   * Create a new chat session
   */
  async createSession(): Promise<ChatSession> {
    const response = await fetch(`${API_BASE_URL}/api/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    
    if (!response.ok) {
      throw new Error(`Failed to create session: ${response.statusText}`);
    }
    
    return response.json();
  },

  /**
   * Get current session state
   */
  async getSession(sessionId: string): Promise<SessionState> {
    const response = await fetch(`${API_BASE_URL}/api/session/${sessionId}`);
    
    if (!response.ok) {
      throw new Error(`Failed to get session: ${response.statusText}`);
    }
    
    return response.json();
  },

  /**
   * Get event configuration
   */
  async getConfig(): Promise<EventConfig> {
    const response = await fetch(`${API_BASE_URL}/api/config`);
    
    if (!response.ok) {
      throw new Error(`Failed to get config: ${response.statusText}`);
    }
    
    return response.json();
  },
  
  /**
   * Check if backend is alive
   */
  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/health`);
      return response.ok;
    } catch (error) {
      return false;
    }
  }
};
