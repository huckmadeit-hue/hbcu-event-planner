# HBCU Week Event Trip Planner - Complete Index

## Quick Navigation

### Getting Started
- **[SETUP.md](SETUP.md)** - 3-step installation and first run guide
- **[README.md](README.md)** - Comprehensive system overview and documentation

### Technical Deep Dives
- **[ARCHITECTURE.md](ARCHITECTURE.md)** - System design, agent patterns, data flow
- **[PROJECT_SUMMARY.txt](PROJECT_SUMMARY.txt)** - Complete project overview and statistics

### Source Code Files

#### Configuration
- **[config/hbcu_week_2026.json](config/hbcu_week_2026.json)** - Event data (white-label this file)
- **[.env.example](.env.example)** - API key template

#### Core Application
- **[main.py](main.py)** - CLI entry point (150 lines)

#### Agent System (7 agents)
- **[agents/base_agent.py](agents/base_agent.py)** - Base class all agents inherit from (120 lines)
- **[agents/orchestrator.py](agents/orchestrator.py)** - Central routing manager (270 lines)
- **[agents/intake_agent.py](agents/intake_agent.py)** - User profiling through conversation (220 lines)
- **[agents/event_guide_agent.py](agents/event_guide_agent.py)** - Event recommendations (180 lines)
- **[agents/trip_planner_agent.py](agents/trip_planner_agent.py)** - Logistics & budgeting (160 lines)
- **[agents/concierge_agent.py](agents/concierge_agent.py)** - Dining & Chicago activities (150 lines)
- **[agents/itinerary_agent.py](agents/itinerary_agent.py)** - Day-by-day itinerary building (200 lines)

#### Data Models
- **[models/user_profile.py](models/user_profile.py)** - User profile dataclass (130 lines)

#### Package Initialization
- **[agents/__init__.py](agents/__init__.py)** - Import all agents

#### Dependencies
- **[requirements.txt](requirements.txt)** - Python package requirements

---

## Project Statistics

- **Total Files**: 17
- **Total Lines of Code**: 3,653
- **Python Files**: 10
- **Documentation Files**: 4
- **Core Agents**: 7
- **Configuration Files**: 1 (white-label)

## System Overview

This is a **multi-agent conversational AI system** that helps event attendees plan their trip through intelligent, progressive questioning.

### Architecture Pattern

```
User Message
    ↓
main.py (CLI)
    ↓
orchestrator.py (Routing)
    ↓
[5 Specialized Agents]
    ├─ intake_agent.py (Profile gathering)
    ├─ event_guide_agent.py (Event recommendations)
    ├─ trip_planner_agent.py (Logistics)
    ├─ concierge_agent.py (Dining & activities)
    └─ itinerary_agent.py (Final itinerary)
    ↓
Claude API (claude-sonnet-4-6)
    ↓
Response back to User
```

### Conversation Flow

```
START
  → INTAKE (IntakeAgent)
    → EVENT_SELECTION (EventGuideAgent)
      → LOGISTICS (TripPlannerAgent)
        → DINING_ACTIVITIES (ConciergeAgent)
          → ITINERARY (ItineraryAgent)
            → COMPLETE (Free-form Q&A)
              → END
```

## Key Features

✓ **Progressive Profiling** - Asks one question at a time, never repeats
✓ **Multi-Agent System** - Different agents specialize in different domains
✓ **Config-Driven** - White-label by changing JSON config only
✓ **State Management** - Intelligent tracking of gathered information
✓ **Warm Conversation** - Feels natural, celebrates HBCU culture
✓ **Exportable Plans** - Save personalized itineraries
✓ **Extensible Design** - Easy to add new agents or config fields

## Configuration

The entire system is configured through a single JSON file:

**[config/hbcu_week_2026.json](config/hbcu_week_2026.json)** contains:
- Event details (name, dates, location, contact)
- Sub-events (6 HBCU Week events)
- Hotel recommendations (4 options by tier)
- Chicago neighborhoods (5 areas)
- Restaurants (6 recommendations, Black-owned highlighted)
- Transportation info (airports, local transit)
- Budget guidelines (3 tiers)

To white-label for a different event: **only edit this file**.

## How to Use

### Installation
```bash
cd /sessions/festive-fervent-cerf/mnt/Downloads/hbcu_event_planner
pip install -r requirements.txt
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY
```

### Running
```bash
python main.py
```

### Commands
- `quit` - Exit application
- `save itinerary` - Export final plan
- `profile` - View your profile
- `status` - See current stage/agent

## Agent Responsibilities

### IntakeAgent ([agents/intake_agent.py](agents/intake_agent.py))
Gathers attendee information through warm, one-at-a-time questions:
- Name, HBCU affiliation, school
- Home location, travel dates
- Budget tier, group type, group size
- Interests (baseball, softball, business, networking, culture)
- Accommodation preference
- Special requests

**Key Feature**: Never repeats questions, uses Claude to intelligently extract info from conversational responses.

### EventGuideAgent ([agents/event_guide_agent.py](agents/event_guide_agent.py))
Recommends and describes HBCU Week events:
- 6 events: Baseball Classic, Youth Showcase, Softball Alumni Game, Financial Summit, Fan Fest, VIP Reception
- Personalizes recommendations based on interests
- Explains cultural significance
- Handles ticketing questions
- Helps with event selection

### TripPlannerAgent ([agents/trip_planner_agent.py](agents/trip_planner_agent.py))
Handles travel logistics and budgeting:
- Flight/transit options (O'Hare, Midway, driving, train)
- Hotel recommendations by budget tier
- Chicago transportation info (CTA, Uber, parking)
- Total trip cost estimation
- Group travel considerations

### ConciergeAgent ([agents/concierge_agent.py](agents/concierge_agent.py))
Curates dining and Chicago experiences:
- 6 restaurant recommendations (emphasizes Black-owned)
- Neighborhood guides (Wrigleyville, Lincoln Park, Loop, Bronzeville, Hyde Park)
- Cultural activities and historical sites
- Meal timing with event schedule
- Budget-appropriate options

### ItineraryAgent ([agents/itinerary_agent.py](agents/itinerary_agent.py))
Builds personalized day-by-day itineraries:
- Morning/Afternoon/Evening for each day
- Integrates events, meals, transportation
- Practical timing and logistics notes
- Exportable formatted itinerary
- Feasibility checking

### Orchestrator ([agents/orchestrator.py](agents/orchestrator.py))
Central system that:
- Manages conversation flow
- Routes between agents
- Maintains user profile
- Tracks conversation history
- Handles stage transitions
- Processes user messages

### BaseAgent ([agents/base_agent.py](agents/base_agent.py))
Foundation for all agents:
- API communication with Claude
- Config context injection
- System prompt enhancement
- JSON response parsing
- Error handling

## Data Model

### UserProfile ([models/user_profile.py](models/user_profile.py))
Tracks attendee information:
- **Identity**: name, email
- **HBCU Connection**: affiliation (alum/student/supporter/first_timer), school
- **Travel Basics**: origin_city, arrival_date, departure_date
- **Preferences**: budget_tier (budget/moderate/premium), group_type, group_size
- **Event Planning**: interests (list), accommodation_preference, events_attending (list)
- **Metadata**: special_requests, profile_complete flag

## Technology Stack

- **Language**: Python 3.8+
- **API**: Anthropic Claude API (claude-sonnet-4-6)
- **Dependencies**: anthropic>=0.40.0, python-dotenv>=1.0.0
- **Patterns**: Inheritance, strategy pattern, state machine, dataclasses
- **Response Time**: 1-5 seconds per interaction

## Documentation

### Quick Reference
- **[SETUP.md](SETUP.md)** - Installation and quick start (3 steps)
- **[README.md](README.md)** - Full documentation with white-labeling guide

### Deep Technical
- **[ARCHITECTURE.md](ARCHITECTURE.md)** - Component details, design patterns, extensibility
- **[PROJECT_SUMMARY.txt](PROJECT_SUMMARY.txt)** - Project overview and statistics

### Code
- **[PROJECT_SUMMARY.txt](PROJECT_SUMMARY.txt)** - All source files indexed

## White-Labeling

To adapt for a different event, edit **[config/hbcu_week_2026.json](config/hbcu_week_2026.json)**:

1. Update event details (name, dates, city)
2. Replace sub_events with your events
3. Update hotels, restaurants, neighborhoods
4. Update transportation and budget info
5. **No Python code changes needed!**

## Testing

Try these scenarios:

- **Budget Attendee**: Select budget tier, watch system optimize
- **HBCU Alum**: Share your school, see it celebrated
- **Family Trip**: Select family group type, see family recommendations
- **Business Professional**: See networking events highlighted

## Support & Resources

### Documentation in Order of Reading
1. **[SETUP.md](SETUP.md)** - Start here (quick start)
2. **[README.md](README.md)** - Then read full docs
3. **[ARCHITECTURE.md](ARCHITECTURE.md)** - For technical details
4. **[PROJECT_SUMMARY.txt](PROJECT_SUMMARY.txt)** - For overview

### Code Reference
- Check agent system prompts for AI personality
- Review base_agent.py for API patterns
- Look at orchestrator.py for routing logic
- Examine user_profile.py for data structure

## Next Steps

1. **Install**: Run setup commands from [SETUP.md](SETUP.md)
2. **Run**: Execute `python main.py`
3. **Test**: Go through a complete conversation
4. **Customize**: Edit config for your event
5. **Deploy**: Set up as CLI tool or wrap with web interface

## Project Created With

- **Claude Sonnet 4.6** - AI backbone
- **Anthropic Claude API** - Model provider
- **Python 3.8+** - Implementation language
- **Claude Code** - Development environment

Made with care for HBCU culture and community.

---

**This index provides a complete map of all files and how they work together. Start with [SETUP.md](SETUP.md) to get running in 3 minutes!**
