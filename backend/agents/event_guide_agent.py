"""
Event Guide Agent: Provides detailed information about events and recommendations.
"""
from typing import List, Dict, Optional
import json
from .base_agent import BaseAgent
from models.user_profile import UserProfile


class EventGuideAgent(BaseAgent):
    """
    Specializes in event details, recommendations, and ticketing information.
    """

    SYSTEM_PROMPT = """You are an enthusiastic event guide for HBCU Week. You have deep knowledge of all events and can:
1. Describe events in engaging, detailed ways
2. Make personalized recommendations based on interests
3. Answer questions about tickets, timing, what to expect
4. Highlight cultural significance and history
5. Help attendees build their event schedule

WHEN RECOMMENDING EVENTS:
- Match recommendations to stated interests (baseball, softball, business, networking, culture)
- Explain WHY each event matters to the attendee personally
- Give practical details (time, location, ticket info)
- Highlight free events for budget-conscious attendees
- Mention VIP options for those interested
- Note networking opportunities for business-minded attendees

TONE: Knowledgeable, passionate about HBCU culture and Black baseball history. Be conversational, not robotic."""

    def __init__(self, event_config: dict, api_key: Optional[str] = None):
        """Initialize event guide agent."""
        super().__init__(
            name="Event Guide",
            system_prompt=self.SYSTEM_PROMPT,
            event_config=event_config,
            api_key=api_key
        )

    def get_events_as_context(self) -> str:
        """
        Format all events for context injection.

        Returns:
            Formatted event information
        """
        events = self.event_config.get('sub_events', [])
        events_text = "\n=== AVAILABLE EVENTS ===\n\n"

        for event in events:
            events_text += f"EVENT: {event.get('name', 'Event')}\n"
            events_text += f"Date: {event.get('date', 'TBD')}\n"
            events_text += f"Time: {event.get('time', 'TBD')}\n"
            events_text += f"Venue: {event.get('venue', 'TBD')}\n"
            events_text += f"Description: {event.get('description', 'N/A')}\n"
            events_text += f"Ticket Required: {event.get('ticket_required', False)}\n"
            events_text += f"Tags: {', '.join(event.get('tags', []))}\n"
            events_text += "\n"

        return events_text

    def chat(
        self,
        messages: List[Dict[str, str]],
        user_profile: Optional[UserProfile] = None,
        temperature: float = 0.7,
    ) -> str:
        """
        Send message with event context injected.

        Args:
            messages: Conversation messages
            user_profile: Optional user profile
            temperature: Model temperature

        Returns:
            Assistant response
        """
        # Enhance system prompt with event details
        enhanced_prompt = self.system_prompt + "\n" + self.get_events_as_context()
        enhanced_prompt = self.inject_config_context(enhanced_prompt, user_profile)

        response = self.client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1024,
            system=enhanced_prompt,
            messages=messages,
            temperature=temperature,
        )

        return response.content[0].text

    def recommend_events(self, profile: UserProfile) -> str:
        """
        Generate personalized event recommendations.

        Args:
            profile: User profile with interests

        Returns:
            Recommendation message
        """
        interests = ", ".join(profile.interests) if profile.interests else "all events"

        prompt = f"""Based on this attendee's profile, give personalized event recommendations:

Name: {profile.name}
HBCU: {profile.hbcu_school or 'Not specified'}
Interests: {interests}
Budget: {profile.budget_tier}
Group: {profile.group_type} ({profile.group_size or 1})

Generate a warm, enthusiastic recommendation message that suggests 2-3 events that match their interests.
For each event, explain why it's a good fit for them specifically. Include practical details."""

        messages = [{"role": "user", "content": prompt}]
        return self.chat(messages, profile, temperature=0.8)

    def answer_event_question(
        self,
        question: str,
        user_profile: Optional[UserProfile] = None
    ) -> str:
        """
        Answer a specific question about events.

        Args:
            question: User's question about events
            user_profile: Optional user context

        Returns:
            Answer from event guide
        """
        messages = [{"role": "user", "content": question}]
        return self.chat(messages, user_profile, temperature=0.6)

    def extract_event_selections(self, user_message: str, profile: UserProfile) -> List[str]:
        """
        Extract which events user wants to attend.

        Args:
            user_message: User's message about events
            profile: User profile with available context

        Returns:
            List of selected event IDs
        """
        events = self.event_config.get('sub_events', [])
        event_names = [e.get('name') for e in events]
        event_ids = [e.get('id') for e in events]

        extraction_prompt = f"""Extract which events the user wants to attend from this message:

Available events: {json.dumps(event_names)}
Event IDs: {json.dumps(event_ids)}

User message: "{user_message}"

Return a JSON object with:
{{"selected_events": [list of event IDs]}}

Return ONLY valid JSON."""

        messages = [{"role": "user", "content": extraction_prompt}]
        response = self.client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=300,
            system="You are a JSON extraction expert. Return only valid JSON.",
            messages=messages,
            temperature=0.3,
        )

        result = self.parse_json_response(response.content[0].text)
        return result.get('selected_events', []) if result else []
