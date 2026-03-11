# HBCU Week Event Trip Planner

A sophisticated multi-agent event trip planning system that helps attendees intelligently plan their trip to Chicago's HBCU Baseball Week 2026. The system uses conversational AI agents to gather preferences, recommend events, plan logistics, suggest dining experiences, and build personalized itineraries.

## Overview

This system implements a progressive profiling approach where attendees are asked intelligent, contextual questions one at a time. Instead of rigid forms, the conversation flows naturally across five specialized agents:

1. **Intake Agent** - Profiles the attendee with warm, engaging questions
2. **Event Guide** - Recommends HBCU Week events based on interests
3. **Trip Planner** - Handles travel, hotels, and budget planning
4. **Concierge** - Suggests dining and Chicago cultural experiences
5. **Itinerary Agent** - Builds a detailed day-by-day trip plan

## Quick Start

### 1. Install Dependencies

```bash
cd /sessions/festive-fervent-cerf/mnt/Downloads/hbcu_event_planner
pip install -r requirements.txt
```

### 2. Configure API Key

Create a `.env` file from the template:

```bash
cp .env.example .env
```

Then edit `.env` and add your Anthropic API key:

```
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

Alternatively, set the environment variable directly:

```bash
export ANTHROPIC_API_KEY=sk-ant-your-key-here
```

### 3. Run the Application

```bash
python main.py
```

The system will launch with a welcome banner and begin the conversation.

### Example Interaction

```
Welcome to the HBCU Week Trip Planner!

Concierge:
What's your name? I'd love to know who I'm helping plan this amazing week!

You: My name is Maria

Concierge:
Great to meet you, Maria! Are you an HBCU alum, current student, supporter, or is this your first HBCU Week event?

You: I'm a graduate of Howard University
[... conversation continues ...]
```

## Commands

While chatting, you can use these special commands:

- **`quit`** - Exit the application
- **`save itinerary`** - Export your final itinerary to a text file
- **`profile`** - View your current profile information
- **`status`** - See current conversation stage and active agent

## White-Labeling Guide

To adapt this system for a different event, you only need to edit the event configuration file. The entire system is designed to be event-agnostic.

### Step 1: Update Event Config

Edit `config/hbcu_week_2026.json` with your event details:

```json
{
  "event": {
    "name": "Your Event Name 2026",
    "short_name": "Event",
    "organization": "Your Organization",
    "tagline": "Your Tagline",
    "city": "City Name",
    "state": "ST",
    "primary_venue": "Main Venue Name",
    "dates": {
      "start": "2026-01-15",
      "end": "2026-01-20",
      "display": "January 15 – 20, 2026"
    },
    "website": "yourevent.com",
    "contact_email": "info@yourevent.com",
    "hashtag": "#YourEventHashtag",
    "social": {
      "instagram": "@youraccount",
      "twitter": "@youraccount"
    }
  },
  ...
}
```

### Step 2: Update Sub-Events

Add your actual events in the `sub_events` array:

```json
{
  "id": "event_id",
  "name": "Event Name",
  "date": "2026-01-15",
  "time": "9:00 AM",
  "venue": "Venue Name, Address",
  "description": "Detailed event description",
  "teams": ["Team A", "Team B"],  // if applicable
  "ticket_required": true,
  "price_range": "$50-$100",
  "tags": ["category1", "category2"]
}
```

### Step 3: Update Hotels

Update `recommended_hotels` array with local accommodations:

```json
{
  "name": "Hotel Name",
  "distance_to_venue": "Walking distance / 5 miles / etc",
  "price_range": "$100-$200/night",
  "tier": "budget|mid-range|upscale|official",
  "notes": "Special notes about hotel"
}
```

### Step 4: Update Neighborhoods

Update `chicago_neighborhoods` (or replace with your city's areas):

```json
{
  "name": "Neighborhood Name",
  "vibe": "Description of the area",
  "distance_to_venue": "Distance from main venue"
}
```

### Step 5: Update Restaurants

Update `recommended_restaurants` with local dining:

```json
{
  "name": "Restaurant Name",
  "neighborhood": "Area",
  "cuisine": "Cuisine Type",
  "notes": "Why recommend this place",
  "price": "$|$$|$$$"
}
```

### Step 6: Update Transportation

Update `transportation` section with local transit info:

```json
"transportation": {
  "from_airport": {
    "airport_code": "Transit option details",
    "other_airport": "Other transit details"
  },
  "local": {
    "transit": "Local public transit",
    "rideshare": "Rideshare availability",
    "parking": "Parking notes"
  },
  "tips": ["Tip 1", "Tip 2"]
}
```

### Step 7: Update Budget Guide

Customize budget tiers for your event:

```json
"budget_guide": {
  "budget": {
    "label": "Budget-Friendly",
    "daily_range": "$80-$120/day",
    "tips": ["Tip 1", "Tip 2"]
  },
  ...
}
```

### Files You DON'T Need to Change

- All Python files in `agents/` and `models/` - they're event-agnostic
- `main.py` - works with any config
- `requirements.txt` - same dependencies for all events

The system automatically adapts to your new event data!

## System Architecture

### Agents

#### Intake Agent
- Gathers attendee profile information progressively
- Asks one question at a time in natural conversation flow
- Never repeats questions already answered
- Detects when profile is complete and ready to move forward
- System prompt emphasizes warmth and cultural awareness

#### Event Guide Agent
- Has deep knowledge of all event details
- Recommends events based on user's interests
- Answers detailed questions about specific events
- Highlights cultural significance and networking opportunities
- Helps build event selection

#### Trip Planner Agent
- Handles flight/transportation logistics
- Recommends hotels based on budget and preferences
- Provides Chicago transit information
- Estimates total trip costs
- References official hotel partnerships

#### Concierge Agent
- Recommends restaurants (emphasizes Black-owned businesses)
- Suggests Chicago cultural experiences
- Provides neighborhood guides
- Integrates dining with event schedule
- Shares cultural history and significance

#### Itinerary Agent
- Creates detailed day-by-day plans
- Integrates events, meals, transportation
- Provides practical timing and logistics
- Builds in downtime and flexibility
- Exports formatted itineraries for printing

### Conversation Flow

```
START
  ↓
[INTAKE STAGE]
  Intake Agent gathers: name, HBCU affiliation, dates, budget, interests, etc.
  ↓
[EVENT SELECTION STAGE]
  Event Guide makes recommendations and helps select events
  ↓
[LOGISTICS STAGE]
  Trip Planner handles flights, hotels, transportation, costs
  ↓
[DINING & ACTIVITIES STAGE]
  Concierge recommends restaurants and Chicago experiences
  ↓
[ITINERARY STAGE]
  Itinerary Agent builds detailed day-by-day plan
  ↓
[COMPLETE STAGE]
  User can save itinerary or continue with free-form Q&A
  ↓
[FREE-FORM Q&A]
  Any agent can answer follow-up questions
  ↓
END (User exits)
```

## Extending the System

### Adding a New Agent

1. Create a new file in `agents/` (e.g., `agents/my_new_agent.py`)
2. Inherit from `BaseAgent`:

```python
from .base_agent import BaseAgent

class MyNewAgent(BaseAgent):
    SYSTEM_PROMPT = """Your detailed system prompt here..."""

    def __init__(self, event_config: dict, api_key: Optional[str] = None):
        super().__init__(
            name="My Agent",
            system_prompt=self.SYSTEM_PROMPT,
            event_config=event_config,
            api_key=api_key
        )

    def my_method(self) -> str:
        # Your logic here
        pass
```

3. Import and add to `Orchestrator.__init__()`:

```python
self.my_agent = MyNewAgent(event_config, api_key)
```

4. Add routing logic in `_check_stage_transition()` or `handle_freeform_question()`

### Adding Configuration Fields

1. Add to `config/hbcu_week_2026.json`:

```json
"my_new_field": {
  "data": "value"
}
```

2. Reference in agent system prompts:

```python
def get_context(self) -> str:
    my_data = self.event_config.get('my_new_field', {})
    # Use my_data
```

### Adding User Profile Fields

1. Add to `models/user_profile.py` as a dataclass field:

```python
my_preference: Optional[str] = None
```

2. Update `intake_agent.py` extraction logic and questions
3. Intake Agent automatically tracks the new field

## Configuration Reference

### Event Object

| Field | Type | Description |
|-------|------|-------------|
| `name` | string | Full event name (used in banners) |
| `short_name` | string | Abbreviated name |
| `organization` | string | Organizing institution/company |
| `tagline` | string | Event tagline/motto |
| `city` | string | Event location city |
| `state` | string | Event location state |
| `primary_venue` | string | Main event venue |
| `dates.start` | string | Start date (YYYY-MM-DD) |
| `dates.end` | string | End date (YYYY-MM-DD) |
| `dates.display` | string | Human-readable date range |
| `website` | string | Event website URL |
| `contact_email` | string | Contact email |
| `hashtag` | string | Social media hashtag |
| `social` | object | Instagram, Twitter handles |

### Sub-Events Object

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique event identifier |
| `name` | string | Event name |
| `date` | string | Event date (YYYY-MM-DD) |
| `time` | string | Event time |
| `venue` | string | Venue name and address |
| `description` | string | Detailed description |
| `teams` | array | Teams/organizations (if applicable) |
| `ticket_required` | boolean | Whether tickets needed |
| `price_range` | string | Price information |
| `tags` | array | Category tags |

### Hotel Object

| Field | Type | Description |
|-------|------|-------------|
| `name` | string | Hotel name |
| `distance_to_venue` | string | Distance description |
| `price_range` | string | Nightly rate range |
| `tier` | string | budget/mid-range/upscale/official |
| `notes` | string | Special information |

### Restaurant Object

| Field | Type | Description |
|-------|------|-------------|
| `name` | string | Restaurant name |
| `neighborhood` | string | Chicago neighborhood |
| `cuisine` | string | Cuisine type |
| `notes` | string | Why recommend |
| `price` | string | $/$$/$$$  |

## Troubleshooting

### API Key Error
- Ensure `.env` file exists with valid `ANTHROPIC_API_KEY`
- Check that key is active and has available credits
- Run `echo $ANTHROPIC_API_KEY` to verify environment variable

### Config Not Loading
- Verify `config/hbcu_week_2026.json` exists
- Check JSON syntax is valid (use json validator)
- Ensure file path is correct

### Stage Transition Issues
- Type `profile` to see what information has been captured
- Type `status` to see current stage
- Respond to agent questions clearly with specific information

### Missing Module Errors
- Run `pip install -r requirements.txt` again
- Ensure you're in the correct directory
- Check Python version (3.8+)

## Example Use Cases

### Use Case 1: First-Time HBCU Attendee
- Starts with name and affiliation
- Gets warm introduction to HBCU culture
- Guided through event selection with context
- Help with basics: flights, hotels, transit
- Restaurant recommendations emphasize accessibility

### Use Case 2: Alumni Group Travel
- Group size impacts hotel and logistics recommendations
- Networking events highlighted
- VIP reception options presented
- Group dinner reservations suggested

### Use Case 3: Budget-Conscious Attendee
- Budget-tier recommendations throughout
- Free events (Financial Summit, Youth Showcase) emphasized
- Affordable restaurant options featured
- CTA transit over rideshare
- Airbnb recommendations over hotels

### Use Case 4: Family Visit
- Considerations for children integrated
- Family-friendly activities suggested
- Group accommodation options
- Youth showcase prioritized
- Family dining recommendations

## API & Model Information

- **Model**: Claude Sonnet 4.6 (`claude-sonnet-4-6`)
- **API**: Anthropic REST API
- **Max Tokens per Request**: 1024-2000 depending on agent
- **Temperature**: 0.6-0.8 (varies by agent for balance of creativity and consistency)

## Privacy & Data

- All conversation history stored in memory during session
- Optional itinerary export to local file only
- No data sent to servers beyond Anthropic API
- User can view profile with `profile` command
- No cookies or tracking

## Support

For issues or questions:
1. Check this README
2. Review agent system prompts in code
3. Check event configuration syntax
4. Consult Anthropic API documentation

## License

This system is provided as-is for HBCU Week 2026. Adapt freely for other events.

## Future Enhancements

Potential improvements:
- Multi-language support
- Persistent user profiles (database)
- Integration with actual ticket systems
- Real-time event updates
- Mobile-friendly interface
- Email confirmation of itineraries
- Calendar export (iCal format)
- Group coordination features
- Accessibility improvements
- Rate limiting and analytics

---

**Made with ♥ for Black Baseball and HBCU Culture**
