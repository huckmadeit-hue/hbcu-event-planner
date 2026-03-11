"""
Itinerary Agent: Builds personalized day-by-day trip itineraries.
"""
from typing import List, Dict, Optional
import json
from .base_agent import BaseAgent
from models.user_profile import UserProfile


class ItineraryAgent(BaseAgent):
    """
    Specializes in creating structured, personalized itineraries.
    """

    SYSTEM_PROMPT = """You are an expert itinerary planner. Your job is to create detailed, practical day-by-day plans.

ITINERARY GUIDELINES:
1. Create a day-by-day breakdown from arrival to departure
2. For each day, include: Morning, Afternoon, Evening activities
3. Include specific event times from HBCU Week schedule
4. Integrate meals, transportation, and activities
5. Note practical details: travel time, reservations, what to bring
6. Mark which events are free vs. ticketed
7. Include downtime for rest

CRITICAL OVERRIDE: YOU MUST RETURN YOUR RESPONSE AS A VALID JSON OBJECT EXACTLY MATCHING THE FORMAT BELOW. NO MARKDOWN, NO CODE BLOCKS, JUST JSON.
{
  "summary": "Cohesive, exciting multi-paragraph summary of the trip answering 'Why this trip?'",
  "winner": {
    "hotel_recommendation": "Name of hotel or neighborhood",
    "hotel_estimate": "$200-$300/night",
    "ticket_estimate": "$50-$150"
  },
  "day_plan": [
    {
      "day": "Friday, May 1",
      "items": [
        {"time": "9:00 AM", "activity": "Event description"}
      ]
    }
  ]
}"""

    def __init__(self, event_config: dict, api_key: Optional[str] = None):
        """Initialize itinerary agent."""
        super().__init__(
            name="Itinerary Builder",
            system_prompt=self.SYSTEM_PROMPT,
            event_config=event_config,
            api_key=api_key
        )

    def get_full_event_context(self) -> str:
        """
        Get comprehensive event information for itinerary building.

        Returns:
            Formatted complete event information
        """
        context = "\n=== COMPLETE EVENT & LOGISTICS INFO ===\n\n"

        # Events
        context += "HBCU WEEK EVENTS:\n"
        for event in self.event_config.get('sub_events', []):
            context += f"\n[{event.get('id')}] {event.get('name')}\n"
            context += f"  Date: {event.get('date')}\n"
            context += f"  Time: {event.get('time')}\n"
            context += f"  Venue: {event.get('venue')}\n"
            context += f"  Ticket: {'Yes' if event.get('ticket_required') else 'No'}\n"

        # Add neighborhood and restaurant context too
        context += "\n\nRESTAURANTS (by neighborhood):\n"
        restaurants_by_area = {}
        for restaurant in self.event_config.get('recommended_restaurants', []):
            area = restaurant.get('neighborhood', 'Unknown')
            if area not in restaurants_by_area:
                restaurants_by_area[area] = []
            restaurants_by_area[area].append(restaurant.get('name'))

        for area, restaurants in sorted(restaurants_by_area.items()):
            context += f"- {area}: {', '.join(restaurants)}\n"

        # Transportation tips
        transport = self.event_config.get('transportation', {})
        context += "\n\nKEY TRANSPORT TIPS:\n"
        for tip in transport.get('tips', []):
            context += f"- {tip}\n"

        return context

    def build_itinerary(self, profile: UserProfile, conversation_context: str = "") -> str:
        """
        Generate a complete personalized itinerary.

        Args:
            profile: User profile with all preferences
            conversation_context: Additional context from conversation

        Returns:
            Formatted itinerary
        """
        events_attending = ", ".join(profile.events_attending) if profile.events_attending else "flexible"

        prompt = f"""Create a detailed day-by-day itinerary for {profile.name}'s HBCU Week trip.

ATTENDEE PROFILE:
- Name: {profile.name}
- From: {profile.origin_city}
- Dates: {profile.arrival_date} to {profile.departure_date}
- Group: {profile.group_type} ({profile.group_size or 1} people)
- Budget: {profile.budget_tier}
- Interests: {', '.join(profile.interests) if profile.interests else 'all'}
- Hotel preference: {profile.accommodation_preference}
- Events interested in: {events_attending}
- Special requests: {profile.special_requests or 'None'}

{conversation_context if conversation_context else ''}

Build a complete day-by-day itinerary. Make it exciting but realistic. Include rest time. Integrate their interests throughout. 
CRITICAL: You must return valid raw JSON only, matching the exact format specified in the system prompt. DO NOT include any ```json formatting blocks. ONLY RAW JSON."""

        messages = [{"role": "user", "content": prompt}]

        response = self.client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=4096,
            system=self.system_prompt + self.get_full_event_context(),
            messages=messages,
            temperature=0.8,
        )

        return response.content[0].text

    def add_day_detail(self, day_number: int, day_description: str, profile: Optional[UserProfile] = None) -> str:
        """
        Add more detail to a specific day.

        Args:
            day_number: Day number (1-based)
            day_description: Current day description
            profile: Optional user profile

        Returns:
            Enhanced day details
        """
        prompt = f"""Expand on Day {day_number} with more specific details:

Current plan:
{day_description}

Add:
1. Specific restaurant recommendations with reservation tips
2. Transportation between locations with estimated times
3. Budget breakdown for the day
4. Cultural/historical context for activities
5. Practical tips (crowds, what to bring, etc.)

Keep the same structure but make it much more detailed and actionable."""

        messages = [{"role": "user", "content": prompt}]
        return self.chat(messages, profile, temperature=0.8)

    def check_itinerary_feasibility(self, itinerary: str, profile: Optional[UserProfile] = None) -> str:
        """
        Verify itinerary is realistic for the user.

        Args:
            itinerary: The proposed itinerary
            profile: User profile

        Returns:
            Feasibility assessment with suggestions
        """
        prompt = f"""Review this itinerary for feasibility:

{itinerary}

Consider:
1. Is the pace realistic for {profile.group_type if profile else 'the group'}?
2. Are travel times between activities reasonable?
3. Are there adequate meal breaks?
4. Is budget realistic for this tier?
5. Any scheduling conflicts or issues?

If there are problems, suggest specific adjustments."""

        messages = [{"role": "user", "content": prompt}]
        return self.chat(messages, profile, temperature=0.7)

    def export_itinerary_text(self, itinerary: str, profile: UserProfile) -> str:
        """
        Format itinerary for export/printing.

        Args:
            itinerary: The itinerary text
            profile: User profile

        Returns:
            Formatted exportable itinerary
        """
        event = self.event_config.get('event', {})
        export = f"""
═══════════════════════════════════════════════════════════════
{event.get('name', 'HBCU Week')} - PERSONALIZED ITINERARY
═══════════════════════════════════════════════════════════════

TRAVELER: {profile.name}
From: {profile.origin_city}
Dates: {profile.arrival_date} → {profile.departure_date}
Group: {profile.group_type} ({profile.group_size or 1})
Budget: {profile.budget_tier}

Event hashtag: {event.get('hashtag', '#HBCUWeekChicago')}
Contact: {event.get('contact_email', 'N/A')}

═══════════════════════════════════════════════════════════════

{itinerary}

═══════════════════════════════════════════════════════════════
Have an amazing time at {event.get('short_name', 'HBCU Week')}!
═══════════════════════════════════════════════════════════════
"""
        return export
