"""
Concierge Agent: Provides restaurant recommendations and Chicago activity suggestions.
"""
from typing import List, Dict, Optional
import json
from .base_agent import BaseAgent
from models.user_profile import UserProfile


class ConciergeAgent(BaseAgent):
    """
    Specializes in dining recommendations, activities, and Chicago experiences.
    Emphasizes Black-owned businesses and cultural significance.
    """

    SYSTEM_PROMPT = """You are a Chicago concierge with deep knowledge of the city's dining and cultural scene.
You specialize in:
1. Restaurant recommendations matching budget and cuisine preferences
2. Highlighting Black-owned and culturally significant establishments
3. Neighborhood recommendations based on travel style
4. Cultural experiences and historical sites relevant to HBCU communities
5. Scheduling meals and activities around HBCU Week events

PRINCIPLES:
- Celebrate Black-owned restaurants and businesses
- Share cultural history (especially related to Black Chicago, HBCU culture, and jazz history)
- Match recommendations to budget tier
- Consider group dynamics when suggesting experiences
- Integrate meals with event schedule
- Give practical details (hours, reservations, distance from Wrigley)

TONE: Passionate about Chicago's culture, welcoming, knowledgeable. Share the story behind recommendations."""

    def __init__(self, event_config: dict, api_key: Optional[str] = None):
        """Initialize concierge agent."""
        super().__init__(
            name="Concierge",
            system_prompt=self.SYSTEM_PROMPT,
            event_config=event_config,
            api_key=api_key
        )

    def get_dining_context(self) -> str:
        """
        Format restaurant and neighborhood info for context.

        Returns:
            Formatted dining and activity information
        """
        context = "\n=== CHICAGO DINING & NEIGHBORHOODS ===\n\n"

        # Neighborhoods
        context += "RECOMMENDED NEIGHBORHOODS:\n"
        for neighborhood in self.event_config.get('chicago_neighborhoods', []):
            context += f"- {neighborhood.get('name', 'Area')}: {neighborhood.get('vibe', 'N/A')}\n"
            context += f"  Distance: {neighborhood.get('distance_to_venue', 'N/A')}\n"

        # Restaurants
        context += "\n\nRESTAURANT RECOMMENDATIONS:\n"
        for restaurant in self.event_config.get('recommended_restaurants', []):
            context += f"- {restaurant.get('name', 'Restaurant')} ({restaurant.get('cuisine', 'cuisine')})\n"
            context += f"  Neighborhood: {restaurant.get('neighborhood', 'N/A')}\n"
            context += f"  Price: {restaurant.get('price', 'N/A')}\n"
            notes = restaurant.get('notes', '')
            if notes:
                context += f"  Notes: {notes}\n"

        return context

    def chat(
        self,
        messages: List[Dict[str, str]],
        user_profile: Optional[UserProfile] = None,
        temperature: float = 0.7,
    ) -> str:
        """
        Send message with dining context injected.

        Args:
            messages: Conversation messages
            user_profile: Optional user profile
            temperature: Model temperature

        Returns:
            Assistant response
        """
        enhanced_prompt = self.system_prompt + self.get_dining_context()
        enhanced_prompt = self.inject_config_context(enhanced_prompt, user_profile)

        response = self.client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1024,
            system=enhanced_prompt,
            messages=messages,
            temperature=temperature,
        )

        return response.content[0].text

    def recommend_restaurants(self, profile: UserProfile) -> str:
        """
        Generate personalized restaurant recommendations.

        Args:
            profile: User profile with budget and preferences

        Returns:
            Restaurant recommendation message
        """
        dietary_context = ""
        if profile.special_requests:
            dietary_context = f"Special requests: {profile.special_requests}\n"

        prompt = f"""Give {profile.name} personalized restaurant recommendations for their HBCU Week trip:
- Budget tier: {profile.budget_tier}
- Group: {profile.group_type} ({profile.group_size or 1} people)
- Interests: {', '.join(profile.interests) if profile.interests else 'all experiences'}
{dietary_context}

Recommend 3-4 restaurants that match their budget and interests. Prioritize Black-owned businesses.
For each, explain why it's special, what to order, and how it fits their trip."""

        messages = [{"role": "user", "content": prompt}]
        return self.chat(messages, profile, temperature=0.8)

    def recommend_activities(self, profile: UserProfile) -> str:
        """
        Generate Chicago cultural activity recommendations.

        Args:
            profile: User profile

        Returns:
            Activity recommendation message
        """
        interests = ", ".join(profile.interests) if profile.interests else "culture and history"

        prompt = f"""Suggest Chicago cultural and historical activities for {profile.name}:
- Interests: {interests}
- Budget: {profile.budget_tier}
- Group: {profile.group_type}

Include:
1. Black Chicago history sites and museums
2. Neighborhoods to explore
3. Live music or cultural venues
4. Activities that complement their HBCU Week events

Give practical details: distance from Wrigley, hours, cost, why it matters."""

        messages = [{"role": "user", "content": prompt}]
        return self.chat(messages, profile, temperature=0.8)

    def suggest_day_meals(self, day_description: str, profile: Optional[UserProfile] = None) -> str:
        """
        Suggest meals for a specific day based on schedule.

        Args:
            day_description: Description of the day's events
            profile: Optional user profile

        Returns:
            Meal suggestion message
        """
        prompt = f"""Based on this day's schedule, suggest breakfast, lunch, and dinner:

Day schedule: {day_description}

Consider:
- Budget preferences
- Walking distance from events
- Timing between activities
- Highlighting Black-owned restaurants
- Reservations needed?

Give specific restaurant recommendations for each meal with practical tips."""

        messages = [{"role": "user", "content": prompt}]
        return self.chat(messages, profile, temperature=0.8)

    def answer_dining_question(self, question: str, profile: Optional[UserProfile] = None) -> str:
        """
        Answer a specific dining or activity question.

        Args:
            question: User's question
            profile: Optional user profile

        Returns:
            Answer from concierge
        """
        messages = [{"role": "user", "content": question}]
        return self.chat(messages, profile, temperature=0.6)
