"""
Trip Planner Agent: Handles travel logistics, hotels, and budget planning.
"""
from typing import List, Dict, Optional
import json
from .base_agent import BaseAgent
from models.user_profile import UserProfile


class TripPlannerAgent(BaseAgent):
    """
    Specializes in travel logistics, hotel recommendations, and budget planning.
    """

    SYSTEM_PROMPT = """You are a knowledgeable travel planner helping HBCU Week attendees plan their Chicago trip.
You have expertise in:
1. Transportation options (flights, train, driving)
2. Hotel recommendations based on budget and location preferences
3. Transportation within Chicago (CTA, Uber, parking)
4. Budget planning and cost estimation
5. Group travel coordination

GUIDELINES:
- Ask about travel method (flying in, driving, already in town)
- Recommend hotels matching their budget tier and neighborhood preferences
- Provide realistic cost estimates
- Give practical Chicago transportation tips
- Consider group dynamics (solo vs family travel)
- Reference the official Hyatt partnership for group rates

TONE: Practical, helpful, organized. Give clear logistics advice with specific details."""

    def __init__(self, event_config: dict, api_key: Optional[str] = None):
        """Initialize trip planner agent."""
        super().__init__(
            name="Trip Planner",
            system_prompt=self.SYSTEM_PROMPT,
            event_config=event_config,
            api_key=api_key
        )

    def get_logistics_context(self) -> str:
        """
        Format transportation and hotel info for context.

        Returns:
            Formatted logistics information
        """
        context = "\n=== TRANSPORTATION & HOTELS ===\n\n"

        # Transportation info
        transport = self.event_config.get('transportation', {})
        context += "AIRPORT OPTIONS:\n"
        for airport, info in transport.get('from_airport', {}).items():
            context += f"- {airport.upper()}: {info}\n"

        context += "\nLOCAL CHICAGO TRANSPORTATION:\n"
        for key, info in transport.get('local', {}).items():
            context += f"- {key.upper()}: {info}\n"

        # Hotel recommendations
        context += "\n\nRECOMMENDED HOTELS:\n"
        for hotel in self.event_config.get('recommended_hotels', []):
            context += f"- {hotel.get('name', 'Hotel')} ({hotel.get('tier', 'unknown')} tier)\n"
            context += f"  Distance: {hotel.get('distance_to_venue', 'N/A')}\n"
            if hotel.get('price_range'):
                context += f"  Price: {hotel.get('price_range')}\n"
            if hotel.get('notes'):
                context += f"  Notes: {hotel.get('notes')}\n"

        # Budget guide
        context += "\n\nBUDGET GUIDELINES:\n"
        budget_guide = self.event_config.get('budget_guide', {})
        for tier, info in budget_guide.items():
            label = info.get('label', tier)
            daily_range = info.get('daily_range', 'N/A')
            context += f"\n{label}: {daily_range}/day\n"

        return context

    def chat(
        self,
        messages: List[Dict[str, str]],
        user_profile: Optional[UserProfile] = None,
        temperature: float = 0.7,
    ) -> str:
        """
        Send message with logistics context injected.

        Args:
            messages: Conversation messages
            user_profile: Optional user profile
            temperature: Model temperature

        Returns:
            Assistant response
        """
        enhanced_prompt = self.system_prompt + self.get_logistics_context()
        enhanced_prompt = self.inject_config_context(enhanced_prompt, user_profile)

        response = self.client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1024,
            system=enhanced_prompt,
            messages=messages,
            temperature=temperature,
        )

        return response.content[0].text

    def recommend_hotels(self, profile: UserProfile) -> str:
        """
        Generate personalized hotel recommendations.

        Args:
            profile: User profile with budget and preferences

        Returns:
            Hotel recommendation message
        """
        neighborhood_prefs = ""
        if profile.budget_tier == "budget":
            neighborhood_prefs = "walkable to Wrigley, Wrigleyville area"
        elif profile.budget_tier == "moderate":
            neighborhood_prefs = "Lincoln Park or near downtown transit"
        elif profile.budget_tier == "premium":
            neighborhood_prefs = "upscale areas like Lincoln Park, or near cultural attractions"

        prompt = f"""Give {profile.name} personalized hotel recommendations based on:
- Budget: {profile.budget_tier}
- Group: {profile.group_type} ({profile.group_size or 1} people)
- Preferred area: {neighborhood_prefs}

Provide 2-3 specific hotel recommendations with prices, locations, and why each is a good fit.
Also mention the official Hyatt partnership for potential group discounts."""

        messages = [{"role": "user", "content": prompt}]
        return self.chat(messages, profile, temperature=0.8)

    def estimate_trip_costs(self, profile: UserProfile) -> str:
        """
        Generate a cost estimate for the entire trip.

        Args:
            profile: User profile

        Returns:
            Cost estimate breakdown
        """
        days = "6 days" if profile.arrival_date and profile.departure_date else "estimated"

        prompt = f"""Create a detailed cost breakdown for {profile.name}'s HBCU Week trip:
- Budget tier: {profile.budget_tier}
- Group: {profile.group_type} ({profile.group_size or 1} people)
- Duration: {days}
- Events interested in: {', '.join(profile.interests) if profile.interests else 'TBD'}

Break down estimated costs for:
1. Hotel (per night)
2. Meals
3. Transportation (airport to hotel, local transit)
4. Event tickets
5. Activities and entertainment

Provide a realistic daily budget and total trip estimate."""

        messages = [{"role": "user", "content": prompt}]
        return self.chat(messages, profile, temperature=0.8)

    def answer_logistics_question(self, question: str, profile: Optional[UserProfile] = None) -> str:
        """
        Answer a specific logistics or travel question.

        Args:
            question: User's question
            profile: Optional user profile

        Returns:
            Answer from trip planner
        """
        messages = [{"role": "user", "content": question}]
        return self.chat(messages, profile, temperature=0.6)
