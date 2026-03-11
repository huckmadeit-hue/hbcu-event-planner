#!/usr/bin/env python3
"""
Main entry point for the HBCU Week Event Planning System.
Multi-agent system that helps attendees plan their trip through intelligent conversation.
"""
import json
import os
import sys
from pathlib import Path
from dotenv import load_dotenv

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent))

from agents.orchestrator import Orchestrator, ConversationStage


def load_event_config(config_path: str = None) -> dict:
    """
    Load event configuration from JSON file.

    Args:
        config_path: Path to config file (defaults to config/hbcu_week_2026.json)

    Returns:
        Event configuration dictionary
    """
    if not config_path:
        config_path = Path(__file__).parent / "config" / "hbcu_week_2026.json"

    with open(config_path, 'r') as f:
        return json.load(f)


def print_welcome_banner(event_config: dict) -> None:
    """Print welcome banner with event details."""
    event = event_config.get('event', {})
    print("\n")
    print("=" * 70)
    print(event.get('name', 'Event').upper().center(70))
    print("=" * 70)
    print(f"\n{event.get('tagline', '').center(70)}\n")
    print(f"📍 Location: {event.get('city')}, {event.get('state')}")
    print(f"📅 Dates: {event.get('dates', {}).get('display', 'TBD')}")
    print(f"📧 Contact: {event.get('contact_email')}")
    print(f"🌐 Website: {event.get('website')}")
    print(f"#️⃣  {event.get('hashtag')}")
    print("\n" + "=" * 70 + "\n")


def print_stage_transition(agent_name: str, stage_name: str) -> None:
    """Print message when stage transitions."""
    print(f"\n✨ [{agent_name}] {stage_name}\n")


def format_response(response: str, agent_name: str) -> str:
    """Format agent response for display."""
    return f"\n{agent_name}:\n{response}\n"


def main():
    """Main CLI application loop."""
    # Load environment variables
    load_dotenv()

    # Get API key
    api_key = os.getenv('ANTHROPIC_API_KEY')
    if not api_key:
        print("Error: ANTHROPIC_API_KEY not found in environment variables.")
        print("Please set it in .env file or as an environment variable.")
        sys.exit(1)

    # Load config
    try:
        event_config = load_event_config()
    except FileNotFoundError:
        print("Error: config/hbcu_week_2026.json not found.")
        sys.exit(1)

    # Initialize orchestrator
    orchestrator = Orchestrator(event_config, api_key)

    # Print welcome
    print_welcome_banner(event_config)
    print("Welcome to the HBCU Week Trip Planner!")
    print("I'm here to help you plan an amazing week in Chicago.")
    print("Type 'quit' to exit, 'save itinerary' to export your plan.\n")

    # Get initial greeting
    initial_response = orchestrator.process_user_message(
        "Hello! I'm excited to plan my HBCU Week trip."
    )
    print(format_response(initial_response, "Concierge"))

    # Main conversation loop
    while True:
        try:
            user_input = input("You: ").strip()

            if not user_input:
                continue

            # Handle special commands
            if user_input.lower() == 'quit':
                print("\nThanks for planning with us! Have an amazing HBCU Week! 🎉")
                break

            if user_input.lower() == 'save itinerary':
                filepath = orchestrator.save_itinerary_to_file()
                print(f"\nItinerary saved to: {filepath}")
                continue

            if user_input.lower() == 'profile':
                print(f"\nCurrent Profile: {orchestrator.get_profile_summary()}")
                continue

            if user_input.lower() == 'status':
                print(f"\nCurrent Stage: {orchestrator.get_stage_name()}")
                print(f"Current Agent: {orchestrator.get_current_agent_name()}")
                continue

            # Check if we're transitioning between stages
            old_stage = orchestrator.current_stage
            old_agent = orchestrator.current_agent

            # Process message
            response = orchestrator.process_user_message(user_input)

            # Check for stage/agent transition
            if orchestrator.current_stage != old_stage:
                print_stage_transition(
                    orchestrator.get_current_agent_name(),
                    orchestrator.get_stage_name()
                )

            # Print response
            print(format_response(response, orchestrator.get_current_agent_name()))

            # Check if planning is complete
            if orchestrator.current_stage == ConversationStage.COMPLETE:
                print("\nYour itinerary is ready! You can continue chatting for more details,")
                print("or type 'save itinerary' to export your plan.\n")

        except KeyboardInterrupt:
            print("\n\nThanks for planning with us! Have an amazing HBCU Week! 🎉")
            break
        except Exception as e:
            print(f"\nError: {str(e)}")
            print("Please try again or contact support.\n")
            continue


if __name__ == "__main__":
    main()
