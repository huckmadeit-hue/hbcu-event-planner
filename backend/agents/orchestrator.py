"""
Orchestrator: Routes between agents and manages overall conversation flow.
"""
from typing import List, Dict, Optional, Tuple
from enum import Enum
from models.user_profile import UserProfile
from .base_agent import BaseAgent
from .intake_agent import IntakeAgent
from .event_guide_agent import EventGuideAgent
from .trip_planner_agent import TripPlannerAgent
from .concierge_agent import ConciergeAgent
from .itinerary_agent import ItineraryAgent


class ConversationStage(Enum):
    """Conversation flow stages."""
    INTAKE = "intake"
    EVENT_SELECTION = "event_selection"
    LOGISTICS = "logistics"
    DINING_ACTIVITIES = "dining_activities"
    ITINERARY = "itinerary"
    COMPLETE = "complete"
    FREEFORM = "freeform"


class Orchestrator:
    """
    Main orchestrator managing agent routing and conversation flow.
    """

    def __init__(self, event_config: dict, api_key: Optional[str] = None):
        """
        Initialize orchestrator with all agents.

        Args:
            event_config: Event configuration dictionary
            api_key: Anthropic API key
        """
        self.event_config = event_config
        self.api_key = api_key

        # Initialize all agents
        self.intake_agent = IntakeAgent(event_config, api_key)
        self.event_guide_agent = EventGuideAgent(event_config, api_key)
        self.trip_planner_agent = TripPlannerAgent(event_config, api_key)
        self.concierge_agent = ConciergeAgent(event_config, api_key)
        self.itinerary_agent = ItineraryAgent(event_config, api_key)

        # State tracking
        self.user_profile = UserProfile()
        self.conversation_history: List[Dict[str, str]] = []
        self.current_stage = ConversationStage.INTAKE
        self.current_agent = self.intake_agent
        self.agent_history: List[str] = []
        self.stage_complete_flags = {
            ConversationStage.INTAKE: False,
            ConversationStage.EVENT_SELECTION: False,
            ConversationStage.LOGISTICS: False,
            ConversationStage.DINING_ACTIVITIES: False,
            ConversationStage.ITINERARY: False,
        }

    def process_user_message(self, user_message: str) -> str:
        """
        Process a user message and route to appropriate agent.

        Args:
            user_message: User's message

        Returns:
            Agent response
        """
        # Add user message to history
        self.conversation_history.append({"role": "user", "content": user_message})

        # Update profile based on message
        if self.current_stage == ConversationStage.INTAKE:
            self.user_profile = self.intake_agent.extract_profile_updates(
                user_message,
                self.user_profile,
                self.conversation_history
            )

        # Determine if we should transition stages
        self._check_stage_transition()

        # Route to current agent
        response = self._get_agent_response()

        # Add response to history
        self.conversation_history.append({"role": "assistant", "content": response})

        return response

    def _check_stage_transition(self) -> None:
        """Check if we should transition to next stage."""
        if self.current_stage == ConversationStage.INTAKE:
            if self.intake_agent.is_profile_complete(self.user_profile):
                self.current_stage = ConversationStage.EVENT_SELECTION
                self.current_agent = self.event_guide_agent

        elif self.current_stage == ConversationStage.EVENT_SELECTION:
            # Check if user has selected events
            if len(self.user_profile.events_attending) > 0:
                self.current_stage = ConversationStage.LOGISTICS
                self.current_agent = self.trip_planner_agent

        elif self.current_stage == ConversationStage.LOGISTICS:
            # Check if logistics details gathered
            if self.user_profile.accommodation_preference:
                self.current_stage = ConversationStage.DINING_ACTIVITIES
                self.current_agent = self.concierge_agent

        elif self.current_stage == ConversationStage.DINING_ACTIVITIES:
            # After dining/activities discussion, move to itinerary
            if len(self.conversation_history) > 8:  # After sufficient discussion
                self.current_stage = ConversationStage.ITINERARY
                self.current_agent = self.itinerary_agent

        elif self.current_stage == ConversationStage.ITINERARY:
            # Itinerary built, ready for completion
            self.current_stage = ConversationStage.COMPLETE
            self.stage_complete_flags[ConversationStage.ITINERARY] = True

    def _get_agent_response(self) -> str:
        """
        Get response from current agent.

        Returns:
            Agent response text
        """
        if self.current_stage == ConversationStage.INTAKE:
            next_question = self.intake_agent.get_next_question(self.user_profile)

            if not next_question:
                # Profile complete, show confirmation
                return self.intake_agent.generate_confirmation(self.user_profile)
            else:
                # Ask next question
                return next_question

        elif self.current_stage == ConversationStage.EVENT_SELECTION:
            # Get recommendations based on interests
            if len(self.user_profile.events_attending) == 0:
                return self.event_guide_agent.recommend_events(self.user_profile)
            else:
                # Continue with event details
                return self.event_guide_agent.answer_event_question(
                    self.conversation_history[-2]["content"],
                    self.user_profile
                )

        elif self.current_stage == ConversationStage.LOGISTICS:
            return self.trip_planner_agent.answer_logistics_question(
                self.conversation_history[-2]["content"],
                self.user_profile
            )

        elif self.current_stage == ConversationStage.DINING_ACTIVITIES:
            return self.concierge_agent.answer_dining_question(
                self.conversation_history[-2]["content"],
                self.user_profile
            )

        elif self.current_stage == ConversationStage.ITINERARY:
            # Build the full itinerary
            itinerary = self.itinerary_agent.build_itinerary(self.user_profile)
            return itinerary

        elif self.current_stage == ConversationStage.COMPLETE:
            # Offer further assistance
            return self._generate_completion_message()

        return "How can I help you further with your HBCU Week planning?"

    def _generate_completion_message(self) -> str:
        """Generate completion message with next steps."""
        return f"""Your HBCU Week itinerary is ready, {self.user_profile.name}!

You're all set to have an amazing time in Chicago from {self.user_profile.arrival_date} to {self.user_profile.departure_date}.

Feel free to ask me:
- More details about any event
- Restaurant recommendations
- Transportation tips
- Chicago cultural highlights
- Anything else to make your trip perfect!

Type 'save itinerary' to export your plan, or just keep chatting!"""

    def handle_freeform_question(self, question: str) -> Tuple[str, str]:
        """
        Route a freeform question to the most appropriate agent.

        Args:
            question: User's question

        Returns:
            Tuple of (agent_name, response)
        """
        # Simple routing based on keywords
        question_lower = question.lower()

        if any(word in question_lower for word in ['event', 'game', 'baseball', 'softball']):
            agent = self.event_guide_agent
            agent_name = "Event Guide"
        elif any(word in question_lower for word in ['hotel', 'flight', 'transport', 'cost', 'budget']):
            agent = self.trip_planner_agent
            agent_name = "Trip Planner"
        elif any(word in question_lower for word in ['restaurant', 'food', 'eat', 'dining', 'chicago']):
            agent = self.concierge_agent
            agent_name = "Concierge"
        elif any(word in question_lower for word in ['itinerary', 'schedule', 'day', 'plan']):
            agent = self.itinerary_agent
            agent_name = "Itinerary Builder"
        else:
            agent = self.intake_agent
            agent_name = "Welcome Agent"

        response = agent.answer_event_question(question, self.user_profile) if hasattr(agent, 'answer_event_question') else \
                   agent.answer_logistics_question(question, self.user_profile) if hasattr(agent, 'answer_logistics_question') else \
                   agent.answer_dining_question(question, self.user_profile) if hasattr(agent, 'answer_dining_question') else \
                   agent.chat([{"role": "user", "content": question}], self.user_profile)

        return agent_name, response

    def get_stage_name(self) -> str:
        """Get human-readable stage name."""
        stage_names = {
            ConversationStage.INTAKE: "Getting to Know You",
            ConversationStage.EVENT_SELECTION: "Event Selection",
            ConversationStage.LOGISTICS: "Travel & Hotel Planning",
            ConversationStage.DINING_ACTIVITIES: "Dining & Activities",
            ConversationStage.ITINERARY: "Building Your Itinerary",
            ConversationStage.COMPLETE: "Planning Complete",
            ConversationStage.FREEFORM: "Free-form Q&A",
        }
        return stage_names.get(self.current_stage, str(self.current_stage))

    def get_current_agent_name(self) -> str:
        """Get current agent name."""
        return self.current_agent.name if self.current_agent else "Unknown"

    def save_itinerary_to_file(self, filename: Optional[str] = None) -> str:
        """
        Save the built itinerary to a file.

        Args:
            filename: Output filename (defaults to itinerary_[name].txt)

        Returns:
            Path to saved file
        """
        if not filename:
            name = self.user_profile.name.replace(" ", "_").lower() if self.user_profile.name else "itinerary"
            filename = f"/sessions/festive-fervent-cerf/mnt/Downloads/hbcu_event_planner/{name}_itinerary.txt"

        # Rebuild itinerary if not already in history
        itinerary = None
        for msg in reversed(self.conversation_history):
            if msg["role"] == "assistant" and "DAY" in msg["content"]:
                itinerary = msg["content"]
                break

        if not itinerary:
            itinerary = self.itinerary_agent.build_itinerary(self.user_profile)

        # Export formatted version
        export_text = self.itinerary_agent.export_itinerary_text(itinerary, self.user_profile)

        with open(filename, 'w') as f:
            f.write(export_text)

        return filename

    def seed_profile_from_questionnaire(self, answers: dict) -> None:
        """
        Seed the user profile from questionnaire answers and skip intake stage.

        Args:
            answers: Dict of questionnaire answers matching UserProfile fields
        """
        profile = self.user_profile

        # Map questionnaire fields to profile
        if answers.get('name'):
            profile.name = answers['name']
        if answers.get('email'):
            profile.email = answers['email']
        if answers.get('hbcu_affiliation'):
            profile.hbcu_affiliation = answers['hbcu_affiliation']
        if answers.get('hbcu_school'):
            profile.hbcu_school = answers['hbcu_school']
        if answers.get('origin_city'):
            profile.origin_city = answers['origin_city']
        if answers.get('arrival_date'):
            profile.arrival_date = answers['arrival_date']
        if answers.get('departure_date'):
            profile.departure_date = answers['departure_date']
        if answers.get('budget_tier'):
            profile.budget_tier = answers['budget_tier']
        if answers.get('group_type'):
            profile.group_type = answers['group_type']
        if answers.get('group_size'):
            profile.group_size = int(answers['group_size'])
        if answers.get('interests'):
            profile.interests = answers['interests'] if isinstance(answers['interests'], list) else [answers['interests']]
        if answers.get('accommodation_preference'):
            profile.accommodation_preference = answers['accommodation_preference']
        if answers.get('events_attending'):
            profile.events_attending = answers['events_attending'] if isinstance(answers['events_attending'], list) else [answers['events_attending']]
        if answers.get('special_requests'):
            profile.special_requests = answers['special_requests']

        profile.profile_complete = True

        # Skip intake — jump straight to logistics/planning stage
        self.current_stage = ConversationStage.LOGISTICS
        self.current_agent = self.trip_planner_agent

    def generate_recommendation_from_profile(self) -> str:
        """
        Generate a comprehensive trip recommendation from a pre-seeded profile.
        Produces one combined output covering events, logistics, dining, and itinerary.

        Returns:
            Full recommendation text
        """
        profile = self.user_profile

        # Build a rich context prompt
        events_list = "\n".join([
            f"- {e.get('name')} ({e.get('date')}): {e.get('description', '')}"
            for e in self.event_config.get('sub_events', [])
            if e.get('id') in (profile.events_attending or [])
        ])

        if not events_list:
            # If no specific events chosen, include all
            events_list = "\n".join([
                f"- {e.get('name')} ({e.get('date')}): {e.get('description', '')}"
                for e in self.event_config.get('sub_events', [])
            ])

        context_message = f"""I've completed the questionnaire! Here's my profile:

Name: {profile.name}
HBCU Connection: {profile.hbcu_affiliation} {f'({profile.hbcu_school})' if profile.hbcu_school else ''}
Traveling from: {profile.origin_city}
Dates: {profile.arrival_date} to {profile.departure_date}
Group: {profile.group_type}, {profile.group_size} people
Budget: {profile.budget_tier}
Interests: {', '.join(profile.interests) if profile.interests else 'General'}
Accommodation: {profile.accommodation_preference}
Events interested in:
{events_list}

Please give me a comprehensive HBCU Week trip recommendation covering:
1. Which events I should attend and why (based on my interests)
2. Where to stay (specific hotel recommendations for my budget)
3. How to get around Chicago
4. Top restaurant picks near the event venues
5. A day-by-day itinerary for my stay

Make it personal, specific, and exciting!"""

        # Add to conversation history
        self.conversation_history.append({"role": "user", "content": context_message})

        # Use itinerary agent to build the full recommendation
        response = self.itinerary_agent.build_itinerary(profile)

        # Transition to complete
        self.current_stage = ConversationStage.COMPLETE

        # Store in history
        self.conversation_history.append({"role": "assistant", "content": response})

        return response

    def get_profile_summary(self) -> str:
        """Get a summary of the current user profile."""
        return str(self.user_profile)
