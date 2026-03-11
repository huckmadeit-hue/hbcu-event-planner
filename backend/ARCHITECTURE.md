# System Architecture & Design

## Overview

This is a sophisticated multi-agent system built on Claude's API. It uses progressive profiling, intelligent routing, and conversational AI to help event attendees plan trips.

## Core Design Principles

### 1. Config-Driven Everything
- **Single source of truth**: `config/hbcu_week_2026.json`
- **No hardcoded event data** in Python files
- **White-label ready**: Swap JSON file for different event
- **Extensible**: Add new config fields without code changes

### 2. Progressive Profiling
- **One question at a time** - Never overwhelm with forms
- **Contextual flow** - Questions adapt based on answers
- **Never repeats** - Tracks what's been asked
- **Natural language** - Feels like conversation, not interrogation

### 3. Specialized Agents
- **Single responsibility** - Each agent has clear expertise
- **Modular design** - Easy to add/remove agents
- **Shared base** - All inherit from `BaseAgent`
- **Intelligent routing** - Orchestrator directs traffic

### 4. State Management
- **UserProfile dataclass** - Clean data structure
- **Conversation history** - Full context maintained
- **Stage tracking** - Know where in process we are
- **Agent transparency** - User sees who's talking

## Component Deep Dive

### BaseAgent (`agents/base_agent.py`)

The foundation for all agents.

**Key Methods:**
- `chat()` - Communicates with Claude API
- `inject_config_context()` - Adds event data to prompts
- `parse_json_response()` - Extracts structured data from responses

**Pattern:**
```python
class MyAgent(BaseAgent):
    SYSTEM_PROMPT = "..."

    def my_specialty(self):
        # Use self.chat() for API calls
        # Use self.event_config for event data
        # Use self.parse_json_response() for parsing
```

### IntakeAgent (`agents/intake_agent.py`)

Profiles users through conversational questioning.

**Key Methods:**
- `get_next_question()` - Determines what to ask based on profile
- `extract_profile_updates()` - Uses Claude to parse user responses
- `is_profile_complete()` - Checks if we have enough info
- `generate_confirmation()` - Summarizes gathered info

**Flow:**
1. User answers question
2. Claude extracts relevant information
3. Profile updated
4. Check if complete
5. If yes → next stage; if no → ask next question

**Smart Features:**
- Checks `profile.has_field()` to avoid repeating questions
- Uses Claude for intelligent extraction (handles typos, conversational language)
- Warm, celebratory tone references HBCU culture
- Uses attendee's name once known

### EventGuideAgent (`agents/event_guide_agent.py`)

Provides event expertise and recommendations.

**Key Methods:**
- `recommend_events()` - Personalizes based on interests
- `answer_event_question()` - Handles specific queries
- `extract_event_selections()` - Parses which events user wants
- `get_events_as_context()` - Formats all event data for Claude

**Features:**
- Injects all event details into system prompt
- Matches recommendations to user interests
- Highlights free vs. ticketed events
- Emphasizes cultural significance
- Suggests networking opportunities

### TripPlannerAgent (`agents/trip_planner_agent.py`)

Handles logistics and budgeting.

**Key Methods:**
- `recommend_hotels()` - Personalized by budget/preference
- `estimate_trip_costs()` - Complete cost breakdown
- `answer_logistics_question()` - Specific travel queries
- `get_logistics_context()` - Formats transportation/hotel data

**Context Includes:**
- Airport options (O'Hare, Midway)
- Local Chicago transit (CTA, Uber, parking)
- Hotel recommendations by tier
- Complete budget guidelines

### ConciergeAgent (`agents/concierge_agent.py`)

Curates dining and cultural experiences.

**Key Methods:**
- `recommend_restaurants()` - Personalized dining options
- `recommend_activities()` - Chicago cultural highlights
- `suggest_day_meals()` - Meals for specific day
- `answer_dining_question()` - Food/activity queries

**Specialties:**
- Highlights Black-owned restaurants
- Shares cultural history
- Integrates with event schedule
- Budget-aware recommendations
- Neighborhood expertise

### ItineraryAgent (`agents/itinerary_agent.py`)

Builds complete personalized day-by-day plans.

**Key Methods:**
- `build_itinerary()` - Creates full trip plan
- `add_day_detail()` - Expands specific day
- `check_itinerary_feasibility()` - Reviews for realism
- `export_itinerary_text()` - Formats for printing

**Output Format:**
```
DAY 1: April 27 (Arrival)
- Morning: Flight arrives at O'Hare, take Blue Line to hotel
- Afternoon: Check in, rest, explore Wrigleyville
- Evening: Welcome dinner at [restaurant]
- NOTES: Book ride in advance, bring luggage...

DAY 2: April 28 (Financial Summit)
...
```

### Orchestrator (`agents/orchestrator.py`)

Central nervous system of entire system.

**Key Methods:**
- `process_user_message()` - Main entry point
- `_check_stage_transition()` - Routes between agents
- `_get_agent_response()` - Gets current agent's response
- `handle_freeform_question()` - Routes general questions
- `save_itinerary_to_file()` - Exports final plan

**State Management:**
```python
self.user_profile          # Current user data
self.conversation_history  # All messages
self.current_stage         # Where in process
self.current_agent         # Active agent
self.stage_complete_flags  # Track completion
```

**Stage Transitions:**
```
INTAKE
  ↓ (profile complete)
EVENT_SELECTION
  ↓ (events selected)
LOGISTICS
  ↓ (hotel selected)
DINING_ACTIVITIES
  ↓ (sufficient discussion)
ITINERARY
  ↓ (itinerary built)
COMPLETE
  → FREEFORM (any agent via intelligent routing)
```

## Data Flow

### User Message → Response Journey

```
User Input
    ↓
main.py receives input
    ↓
orchestrator.process_user_message(input)
    ↓
Update user_profile (if intake stage)
    ↓
_check_stage_transition()
    (Evaluate: do we move to next stage?)
    ↓
_get_agent_response()
    (Get response from current agent)
    ↓
agent.chat(messages, profile)
    ↓
Inject config context
Inject profile context
Send to Claude API
    ↓
Claude returns response
    ↓
Parse response (if needed)
Add to conversation_history
    ↓
Return to User
```

### Configuration Injection

Every agent call includes:

1. **Base System Prompt** - Agent's role definition
2. **Config Context** - Event details from JSON
3. **User Context** - Current user's profile
4. **Agent-Specific Context** - Events, hotels, restaurants, etc.
5. **Conversation History** - Full context for Claude

This is how the system adapts to different events without code changes.

## Conversation State Machine

```
[INTAKE STAGE]
  Input: User message
  Process:
    - Extract profile field
    - Check if complete
  Output: Next question OR confirmation
  Next: EVENT_SELECTION (if complete)

[EVENT_SELECTION STAGE]
  Input: Interest description or "no" to recommendations
  Process:
    - Recommend events based on interests
    - Extract selected event IDs
  Output: Event details and recommendations
  Next: LOGISTICS (if events selected)

[LOGISTICS STAGE]
  Input: Travel/accommodation questions
  Process:
    - Recommend hotels by budget
    - Estimate costs
    - Provide transit info
  Output: Detailed logistics plan
  Next: DINING_ACTIVITIES (if accommodation decided)

[DINING_ACTIVITIES STAGE]
  Input: Dining and activity interests
  Process:
    - Recommend restaurants
    - Suggest Chicago experiences
    - Connect to events
  Output: Meal and activity plans
  Next: ITINERARY (after sufficient discussion)

[ITINERARY STAGE]
  Input: User ready for final plan
  Process:
    - Gather all profile data
    - Build day-by-day schedule
    - Integrate all elements
  Output: Complete formatted itinerary
  Next: COMPLETE

[COMPLETE STAGE]
  Input: Any question
  Process:
    - Route to best agent
    - Answer general questions
  Output: Clarifications and details
  Exit: User types 'quit'
```

## UserProfile Data Model

```python
@dataclass
class UserProfile:
    # Identity
    name: Optional[str]
    email: Optional[str]

    # HBCU Connection
    hbcu_affiliation: Optional[str]  # alum/student/supporter/first_timer
    hbcu_school: Optional[str]

    # Travel Basics
    origin_city: Optional[str]
    arrival_date: Optional[str]
    departure_date: Optional[str]

    # Preferences
    budget_tier: Optional[str]  # budget/moderate/premium
    group_type: Optional[str]  # solo/couple/family/group
    group_size: Optional[int]

    # Event Planning
    interests: List[str]  # baseball, softball, business, networking, culture
    accommodation_preference: Optional[str]  # hotel/airbnb/staying_with_family
    events_attending: List[str]  # Event IDs

    # Metadata
    special_requests: Optional[str]
    profile_complete: bool
```

## Event Configuration Schema

```json
{
  "event": {
    "name": "string",
    "short_name": "string",
    "organization": "string",
    "tagline": "string",
    "city": "string",
    "state": "string",
    "primary_venue": "string",
    "dates": {
      "start": "YYYY-MM-DD",
      "end": "YYYY-MM-DD",
      "display": "string"
    },
    "website": "string",
    "contact_email": "string",
    "hashtag": "string",
    "social": {
      "instagram": "string",
      "twitter": "string"
    }
  },
  "sub_events": [
    {
      "id": "string",
      "name": "string",
      "date": "YYYY-MM-DD",
      "time": "string",
      "venue": "string",
      "description": "string",
      "teams": ["string"],
      "ticket_required": boolean,
      "price_range": "string",
      "tags": ["string"]
    }
  ],
  "recommended_hotels": [
    {
      "name": "string",
      "distance_to_venue": "string",
      "price_range": "string",
      "tier": "budget|mid-range|upscale|official",
      "notes": "string"
    }
  ],
  "chicago_neighborhoods": [
    {
      "name": "string",
      "vibe": "string",
      "distance_to_venue": "string"
    }
  ],
  "recommended_restaurants": [
    {
      "name": "string",
      "neighborhood": "string",
      "cuisine": "string",
      "notes": "string",
      "price": "$|$$|$$$"
    }
  ],
  "transportation": {
    "from_airport": {
      "airport_code": "string"
    },
    "local": {
      "transit": "string",
      "rideshare": "string",
      "parking": "string"
    },
    "tips": ["string"]
  },
  "budget_guide": {
    "budget|moderate|premium": {
      "label": "string",
      "daily_range": "string",
      "tips": ["string"]
    }
  }
}
```

## API Integration

### Claude API Usage

- **Model**: `claude-sonnet-4-6` (fast, capable, cost-effective)
- **Max Tokens**: 1024-2000 per call
- **Temperature**: 0.3-0.8 (varies by task)
  - 0.3: Extraction tasks (structured data)
  - 0.6: Q&A (balance accuracy/variety)
  - 0.7: General conversation (natural flow)
  - 0.8: Creative (recommendations)

### Request Pattern

```python
response = client.messages.create(
    model="claude-sonnet-4-6",
    max_tokens=1024,
    system=enhanced_system_prompt,  # Base + config + user context
    messages=conversation_history,  # Full context for Claude
    temperature=0.7,
)
```

## Error Handling

### API Errors
- Caught at `BaseAgent.chat()` level
- User-friendly error messages
- Graceful retry suggestions

### Data Validation
- Type hints throughout
- Dataclass validation
- Config schema validation

### Conversation Recovery
- Full history maintained
- Can resume from any point
- User can use `status` command

## Performance Characteristics

| Operation | Time | Notes |
|-----------|------|-------|
| Single API call | 1-2s | Network latency |
| Profile extraction | 1-2s | Lightweight parsing |
| Event recommendation | 1-2s | Standard response |
| Itinerary generation | 3-5s | Larger response |
| JSON parsing | <100ms | Local processing |
| Stage transition | <10ms | Local logic |

## Extensibility Patterns

### Adding New Agent

1. **Inherit from BaseAgent**
   ```python
   class NewAgent(BaseAgent):
       SYSTEM_PROMPT = "..."
       def specialty_method(self): ...
   ```

2. **Add to Orchestrator**
   ```python
   self.new_agent = NewAgent(event_config, api_key)
   ```

3. **Add routing logic**
   ```python
   if "keyword" in question:
       agent = self.new_agent
   ```

### Adding New Config Section

1. **Add to JSON**
   ```json
   "new_section": { "data": "value" }
   ```

2. **Reference in agent**
   ```python
   data = self.event_config.get('new_section', {})
   ```

3. **Inject in prompts**
   ```python
   context += f"NEW DATA: {data}\n"
   ```

### Adding New Profile Field

1. **Add to UserProfile**
   ```python
   new_field: Optional[str] = None
   ```

2. **Update extraction in IntakeAgent**
   ```python
   # In extract_profile_updates
   ```

3. **Add question in IntakeAgent**
   ```python
   'new_field': "Your question here?"
   ```

## Testing Strategy

### Unit Testing Opportunities
- `UserProfile.has_field()` logic
- `IntakeAgent.is_profile_complete()` logic
- JSON parsing in agents
- Config loading and validation

### Integration Testing
- Full conversation flow
- Stage transitions
- Agent responses
- Profile updates

### Manual Testing Scenarios
- Budget attendee path
- HBCU alum path
- Family travel path
- Solo traveler path

## Security & Privacy

### API Key Management
- Loaded from `.env` file
- Environment variable support
- Never hardcoded
- Protected from accidental commits

### User Data
- In-memory storage only
- Optional file export
- No external persistence by default
- User can clear/delete anytime

### API Communication
- HTTPS only (Anthropic enforces)
- Minimal PII in prompts
- No logging of full conversations
- User controls what's shared

## Deployment Considerations

### Standalone CLI
- Works as-is with `python main.py`
- Single binary distribution possible
- Minimal dependencies

### Web Wrapper
- Can wrap with Flask/FastAPI
- WebSocket support for real-time chat
- Session management needed
- User authentication layer

### Integration
- Importable as module
- `Orchestrator` class is main interface
- Clean API for external systems

---

This architecture is designed to be robust, extensible, and maintainable while keeping the user experience natural and delightful.
