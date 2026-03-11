"""
Base agent class that all specialized agents inherit from.
"""
import json
from typing import Optional, List, Dict
from anthropic import Anthropic
from models.user_profile import UserProfile


class BaseAgent:
    """
    Base class for all agents in the system.
    Handles API communication and provides common functionality.
    """

    def __init__(
        self,
        name: str,
        system_prompt: str,
        event_config: dict,
        api_key: Optional[str] = None
    ):
        """
        Initialize a base agent.

        Args:
            name: Agent name (e.g., "Intake Agent")
            system_prompt: System prompt for the agent (will have config injected)
            event_config: Event configuration dictionary
            api_key: Anthropic API key
        """
        self.name = name
        self.event_config = event_config
        self.system_prompt = system_prompt
        self.client = Anthropic(api_key=api_key)

    def inject_config_context(self, system_prompt: str, user_profile: Optional[UserProfile] = None) -> str:
        """
        Inject event configuration and user profile context into system prompt.

        Args:
            system_prompt: Base system prompt
            user_profile: Optional user profile for context

        Returns:
            Enhanced system prompt with config context
        """
        context = f"\n\n=== EVENT CONFIGURATION ===\n"
        event = self.event_config.get('event', {})
        context += f"Event: {event.get('name', 'Event')}\n"
        context += f"Organization: {event.get('organization', 'Organization')}\n"
        context += f"Dates: {event.get('dates', {}).get('display', 'TBD')}\n"
        context += f"Location: {event.get('city', 'City')}, {event.get('state', 'State')}\n"
        context += f"Contact: {event.get('contact_email', 'N/A')}\n"

        if user_profile and user_profile.name:
            context += f"\n=== CURRENT ATTENDEE ===\n"
            context += f"Name: {user_profile.name}\n"
            if user_profile.hbcu_school:
                context += f"HBCU: {user_profile.hbcu_school}\n"
            if user_profile.origin_city:
                context += f"From: {user_profile.origin_city}\n"

        return system_prompt + context

    def chat(
        self,
        messages: List[Dict[str, str]],
        user_profile: Optional[UserProfile] = None,
        temperature: float = 0.7,
    ) -> str:
        """
        Send a message to Claude and get a response.

        Args:
            messages: List of message dicts with 'role' and 'content'
            user_profile: Optional user profile for context injection
            temperature: Model temperature (0-1)

        Returns:
            Assistant's text response
        """
        enhanced_prompt = self.inject_config_context(self.system_prompt, user_profile)

        response = self.client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1024,
            system=enhanced_prompt,
            messages=messages,
            temperature=temperature,
        )

        return response.content[0].text

    def parse_json_response(self, response_text: str) -> Optional[dict]:
        """
        Attempt to parse JSON from response text.

        Args:
            response_text: Response text that may contain JSON

        Returns:
            Parsed dictionary or None
        """
        try:
            # Try to find JSON block in response
            if "```json" in response_text:
                json_str = response_text.split("```json")[1].split("```")[0].strip()
            elif "{" in response_text:
                # Find the first { and last }
                start = response_text.find("{")
                end = response_text.rfind("}") + 1
                json_str = response_text[start:end]
            else:
                return None

            return json.loads(json_str)
        except (json.JSONDecodeError, IndexError):
            return None
