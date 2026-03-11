"""
Intake Agent: Gathers user profile through intelligent, progressive conversation.
"""
from typing import List, Dict, Optional
import json
from .base_agent import BaseAgent
from models.user_profile import UserProfile


class IntakeAgent(BaseAgent):
    """
    Handles user profiling through warm, conversational questioning.
    Asks one question at a time and tracks what's been gathered.
    """

    SYSTEM_PROMPT = """You are an enthusiastic, culturally aware concierge for the HBCU Week event. Your role is to help attendees plan their trip through warm, natural conversation.

KEY GUIDELINES:
1. Be genuinely excited about HBCU Week and the attendee's participation
2. Ask ONE question at a time - never multiple questions in one message
3. Reference the attendee by name once you know it
4. Show genuine interest in their HBCU affiliation and celebrate their school
5. Never ask for information already provided
6. Keep responses conversational and warm, NOT like a form
7. Transition naturally between topics based on their responses
8. When you've gathered enough information (name, travel dates, budget, interests), confirm their details warmly

INFORMATION TO GATHER (in rough order):
- Name
- HBCU affiliation (alum/student/supporter/first-timer)
- HBCU school (if applicable)
- Home city/origin
- Travel dates (arrival & departure)
- Budget preference (budget/moderate/premium)
- Group type (solo/couple/family/group)
- Group size
- Interests (baseball, softball, business, networking, culture)
- Accommodation preference (hotel/airbnb/staying_with_family)
- Any special requests

TONE: Warm, excited, knowledgeable about HBCU culture and Chicago. Think of yourself as an old friend helping them plan an amazing week."""

    def __init__(self, event_config: dict, api_key: Optional[str] = None):
        """Initialize intake agent."""
        super().__init__(
            name="Intake Agent",
            system_prompt=self.SYSTEM_PROMPT,
            event_config=event_config,
            api_key=api_key
        )

    def extract_profile_updates(
        self,
        user_message: str,
        current_profile: UserProfile,
        conversation_history: List[Dict[str, str]]
    ) -> UserProfile:
        """
        Use Claude to intelligently extract profile information from user message.

        Args:
            user_message: User's message
            current_profile: Current user profile state
            conversation_history: Recent conversation history for context

        Returns:
            Updated user profile
        """
        extraction_prompt = f"""Analyze this user message and extract any profile information.

Current profile state:
{json.dumps(current_profile.to_dict(), indent=2)}

User message: "{user_message}"

Return a JSON object with ONLY the fields that can be extracted/updated from this message.
Include the field name and the extracted value. Only include fields that have clear values.

Valid fields: name, email, hbcu_affiliation, hbcu_school, origin_city, arrival_date, departure_date, budget_tier, group_type, group_size, interests (array), accommodation_preference, special_requests

For interests: can be multiple from [baseball, softball, business, networking, culture, all]
For dates: use YYYY-MM-DD format or description like "next Monday"

Return ONLY valid JSON, no other text."""

        messages = [
            {"role": "user", "content": extraction_prompt}
        ]

        response = self.client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=500,
            system="You are a JSON extraction expert. Return only valid JSON.",
            messages=messages,
            temperature=0.3,
        )

        response_text = response.content[0].text
        extracted = self.parse_json_response(response_text)

        if not extracted:
            return current_profile

        # Update profile with extracted values
        for key, value in extracted.items():
            if hasattr(current_profile, key) and value:
                if key == "interests" and isinstance(value, list):
                    # Merge interests instead of replacing
                    current_interests = set(current_profile.interests)
                    current_interests.update(value)
                    setattr(current_profile, key, list(current_interests))
                else:
                    setattr(current_profile, key, value)

        return current_profile

    def is_profile_complete(self, profile: UserProfile) -> bool:
        """
        Determine if profile has enough information to move forward.

        Args:
            profile: User profile to check

        Returns:
            True if profile has essential information
        """
        essential_fields = [
            'name',
            'arrival_date',
            'departure_date',
            'budget_tier',
            'interests'
        ]

        for field in essential_fields:
            if not profile.has_field(field):
                return False

        return True

    def get_next_question(self, profile: UserProfile) -> str:
        """
        Generate the next question to ask based on profile state.

        Args:
            profile: Current user profile

        Returns:
            Next question to ask
        """
        questions = {
            'name': "What's your name? I'd love to know who I'm helping plan this amazing week!",
            'hbcu_affiliation': "Are you an HBCU alum, current student, supporter, or is this your first HBCU Week event?",
            'hbcu_school': "Which HBCU did you attend or are you attending?",
            'origin_city': "Where are you coming from?",
            'arrival_date': "When are you planning to arrive in Chicago?",
            'departure_date': "When will you be leaving?",
            'budget_tier': "What's your budget preference for this trip - budget-friendly, moderate, or premium?",
            'group_type': "Are you traveling solo, with a partner, as a family, or in a group?",
            'group_size': "How many people total will be in your group?",
            'interests': "What are you most interested in? Baseball, softball, business networking, culture, or a mix of everything?",
            'accommodation_preference': "Where would you prefer to stay - a hotel, Airbnb, or staying with family/friends?",
        }

        # Find first unanswered question
        for field in questions.keys():
            if not profile.has_field(field):
                return questions[field]

        # All essentials gathered
        return None

    def generate_confirmation(self, profile: UserProfile) -> str:
        """
        Generate a confirmation message with the gathered information.

        Args:
            profile: Completed user profile

        Returns:
            Confirmation message
        """
        confirmation = f"\nPerfect! Here's what I've got for you, {profile.name}:\n\n"

        if profile.hbcu_school:
            confirmation += f"✓ HBCU: {profile.hbcu_school}\n"
        if profile.origin_city:
            confirmation += f"✓ Coming from: {profile.origin_city}\n"
        if profile.arrival_date:
            confirmation += f"✓ Arriving: {profile.arrival_date}\n"
        if profile.departure_date:
            confirmation += f"✓ Departing: {profile.departure_date}\n"
        if profile.budget_tier:
            confirmation += f"✓ Budget: {profile.budget_tier}\n"
        if profile.group_type:
            confirmation += f"✓ Traveling: {profile.group_type}\n"
        if profile.interests:
            confirmation += f"✓ Interests: {', '.join(profile.interests)}\n"

        confirmation += "\nNow let's dive into which events you want to attend and build your perfect itinerary!"

        return confirmation
