# HBCU Week Event Trip Planner - START HERE

Welcome! This is a complete, production-ready multi-agent AI system that helps attendees plan their trip to Black Baseball Media's HBCU Week in Chicago.

## In 60 Seconds

This system is a **conversational AI trip planner** that:
1. Asks warm, progressive questions to learn about you
2. Routes you through 5 specialized agents
3. Builds a personalized day-by-day itinerary
4. Exports your plan to a file

**All you need**: Python 3.8+, your Anthropic API key, and 3 minutes.

## Quick Start (3 steps)

```bash
# Step 1: Install dependencies
pip install -r requirements.txt

# Step 2: Set up API key
cp .env.example .env
# Edit .env and add: ANTHROPIC_API_KEY=sk-ant-YOUR-KEY-HERE

# Step 3: Run!
python main.py
```

That's it! The system launches with a welcome banner and starts the conversation.

## What You Get

✓ **Intelligent Profiling** - Progressive questioning, one at a time, never repeats  
✓ **5 Expert Agents** - Intake, Event Guide, Trip Planner, Concierge, Itinerary Builder  
✓ **Complete Trip Plan** - Day-by-day itinerary with meals, events, transportation  
✓ **Exportable Output** - Save your plan to a text file  
✓ **White-Label Ready** - Change the JSON config to use for any event  

## System Flow

```
START
  ↓
Intake Agent asks questions about you
  (name, HBCU, dates, budget, interests)
  ↓
Event Guide recommends HBCU Week events
  (Baseball, Softball, Financial Summit, etc.)
  ↓
Trip Planner handles flights, hotels, costs
  (Hotel recommendations, transportation, budgets)
  ↓
Concierge suggests restaurants and activities
  (Black-owned restaurants, Chicago neighborhoods)
  ↓
Itinerary Agent builds your day-by-day plan
  (Morning/Afternoon/Evening with all details)
  ↓
Done! Export your itinerary or ask follow-up questions
END
```

## Example Conversation

```
Welcome to the HBCU Week Trip Planner!

Concierge:
What's your name? I'd love to know who I'm helping plan this amazing week!

You: My name is Sarah

Concierge:
Great to meet you, Sarah! Are you an HBCU alum, current student, supporter,
or is this your first HBCU Week event?

You: I'm a Howard grad, class of 2015

Concierge:
Amazing! Howard has such an incredible legacy. When are you planning to arrive
in Chicago?

You: April 27th morning

[... continues through all 5 agents ...]

Your HBCU Week itinerary is ready, Sarah!
```

## Project Structure

```
hbcu_event_planner/
├── main.py                  ← Run this to start
├── config/
│   └── hbcu_week_2026.json  ← Edit this to white-label for different event
├── agents/
│   ├── base_agent.py        ← Foundation for all agents
│   ├── intake_agent.py      ← User profiling
│   ├── event_guide_agent.py ← Event recommendations
│   ├── trip_planner_agent.py← Logistics & budgeting
│   ├── concierge_agent.py   ← Dining & activities
│   ├── itinerary_agent.py   ← Itinerary building
│   └── orchestrator.py      ← Central routing
├── models/
│   └── user_profile.py      ← User data structure
├── requirements.txt         ← Python dependencies
├── .env.example             ← API key template
├── README.md                ← Full documentation
├── SETUP.md                 ← Detailed setup guide
├── ARCHITECTURE.md          ← Technical deep dive
├── INDEX.md                 ← File index
├── PROJECT_SUMMARY.txt      ← Complete overview
└── 00-START-HERE.md         ← This file
```

## Commands While Running

```
'quit'            → Exit the application
'save itinerary'  → Export your final plan to a text file
'profile'         → View what information has been captured
'status'          → See current stage and active agent
```

## Documentation

Read in this order:

1. **This file** (00-START-HERE.md) - You are here
2. **[SETUP.md](SETUP.md)** - Installation and quick reference
3. **[README.md](README.md)** - Full documentation and white-labeling guide
4. **[ARCHITECTURE.md](ARCHITECTURE.md)** - Technical design and extensibility
5. **[INDEX.md](INDEX.md)** - Complete file reference

## Key Files Explained

### config/hbcu_week_2026.json
This is the **single file you edit to white-label** for different events:
- Event details (name, dates, location)
- 6 events (Baseball Classic, Youth Showcase, etc.)
- 4 hotels (by budget tier)
- 5 Chicago neighborhoods
- 6 restaurants (emphasizes Black-owned)
- Transportation info (O'Hare, Midway, CTA, Uber)
- Budget guidelines (3 tiers)

**To adapt for a different event: just edit this JSON file. No Python changes needed.**

### agents/orchestrator.py
The brain of the system - routes between agents and manages flow:
- Maintains user profile
- Tracks conversation history
- Routes to appropriate agent
- Handles stage transitions

### agents/base_agent.py
Foundation class all agents inherit from:
- Communicates with Claude API
- Injects event config into prompts
- Handles API errors gracefully

### agents/intake_agent.py
Gathers attendee info through warm, progressive questions:
- Never repeats questions
- Uses Claude to extract info from conversational responses
- Celebrates HBCU affiliation

### agents/event_guide_agent.py
Knows everything about the 6 HBCU Week events:
- Makes personalized recommendations
- Explains event significance
- Helps with event selection

### agents/trip_planner_agent.py
Handles travel logistics:
- Hotel recommendations by budget
- Flight/transit options
- Cost estimation
- Chicago transportation tips

### agents/concierge_agent.py
Curates dining and Chicago experiences:
- Highlights Black-owned restaurants
- Neighborhood guides
- Cultural activities
- Budget-aware recommendations

### agents/itinerary_agent.py
Builds your day-by-day plan:
- Morning/Afternoon/Evening for each day
- Integrates events, meals, transportation
- Exportable formatted plan

## Typical Conversation Duration

- **Intake Stage**: 5-7 minutes (getting to know you)
- **Event Selection**: 2-3 minutes (recommending events)
- **Logistics**: 3-5 minutes (hotels, flights, costs)
- **Dining & Activities**: 2-3 minutes (restaurants, activities)
- **Itinerary Building**: 1-2 minutes (final plan generation)

**Total**: 15-25 minutes for complete trip plan

## Conversation Stages Explained

### Stage 1: INTAKE
The Intake Agent asks:
- Your name
- HBCU affiliation (alum/student/supporter/first-timer)
- Your HBCU school
- Where you're coming from
- When you're arriving/departing
- Your budget tier (budget/moderate/premium)
- Group type (solo/couple/family/group)
- Your interests (baseball, softball, business, networking, culture)
- Accommodation preference (hotel/airbnb/staying with family)

### Stage 2: EVENT SELECTION
The Event Guide recommends 6 events based on your interests:
- HBCU Baseball Classic at Wrigley Field (flagship event)
- Youth Baseball Showcase (free, community)
- Softball Alumni Game (community)
- Financial Summit (free, education/networking)
- Fan Fest (pregame, free with ticket)
- VIP Alumni Reception (premium)

### Stage 3: LOGISTICS
The Trip Planner covers:
- Flight/transit options from your city
- Hotel recommendations matching your budget
- Chicago transportation (CTA, Uber, parking)
- Complete trip cost breakdown

### Stage 4: DINING & ACTIVITIES
The Concierge suggests:
- Restaurants (emphasizes Black-owned businesses)
- Chicago neighborhoods to explore
- Cultural activities and historical sites
- Meal timing with your events

### Stage 5: ITINERARY
The Itinerary Agent builds:
- Day-by-day schedule from arrival to departure
- Morning/Afternoon/Evening activities
- Specific times and locations
- Transportation between activities
- Restaurant reservations
- Practical tips and notes

### Stage 6: COMPLETE
You can:
- Save your itinerary to a file
- Ask follow-up questions
- Get more details about anything

## The 7 Agents

| Agent | Job | Key Output |
|-------|-----|-----------|
| **Intake** | Profile you | Knows your preferences & constraints |
| **Event Guide** | Recommend events | List of events you want to attend |
| **Trip Planner** | Plan logistics | Hotels, flights, transportation, budget |
| **Concierge** | Suggest experiences | Restaurants, activities, neighborhoods |
| **Itinerary Builder** | Create day plan | Complete trip itinerary |
| **Orchestrator** | Route everything | Manages flow between agents |
| **Base Agent** | Handle API | Communicates with Claude API |

## Special Features

### Progressive Profiling
The Intake Agent never repeats questions. If you say "I'm staying with my sister" when first asked, it won't ask about accommodation again.

### Intelligent Routing
Free-form questions get routed to the best agent. Ask about restaurants? The Concierge handles it. Ask about event details? The Event Guide responds.

### Cultural Awareness
- System celebrates your HBCU and its history
- Emphasizes Black-owned restaurants and businesses
- Acknowledges HBCU culture and community
- Highlights networking for alumni

### Budget Flexibility
Recommendations adapt to your budget:
- **Budget**: Affordable hotels, free events, budget restaurants
- **Moderate**: Mid-range hotels, mix of events, varied dining
- **Premium**: Upscale hotels, VIP experiences, fine dining

### Group Dynamics
Different recommendations for:
- **Solo travelers**: Flexibility and independence
- **Couples**: Romantic activities and paired experiences
- **Families**: Family-friendly events and services
- **Groups**: Group hotels and coordinated activities

## Technology

- **Language**: Python 3.8+
- **AI Model**: Claude Sonnet 4.6 (fast, capable, affordable)
- **Dependencies**: anthropic, python-dotenv
- **Response Time**: 1-5 seconds per interaction
- **Code Quality**: Type-hinted, well-documented, production-ready

## White-Labeling Example

To adapt for "Jazz Fest New Orleans 2026":

1. Edit **config/hbcu_week_2026.json**:
   - Change event name to "New Orleans Jazz Fest 2026"
   - Change location to "New Orleans, LA"
   - Replace events with jazz fest events
   - Replace hotels with New Orleans recommendations
   - Replace restaurants with NOLA recommendations
   - Update neighborhoods to NOLA areas
   - Update transportation (fly into MSY airport)

2. **No Python code changes!** The system adapts automatically.

## Testing Scenarios

Try these to see different paths:

**Budget Attendee**:
- Say budget when asked about budget
- Watch system emphasize free events
- See affordable restaurants recommended

**HBCU Alum**:
- Share your HBCU affiliation
- Watch system celebrate your school
- See networking events highlighted

**Family Trip**:
- Select "family" for group type
- See family-friendly recommendations
- Youth showcase gets featured

**Busy Professional**:
- Say "moderate" or "premium" budget
- Financial Summit gets emphasized
- Upscale dining recommended

## Troubleshooting

### "ANTHROPIC_API_KEY not found"
→ Create `.env` file with your API key. See [SETUP.md](SETUP.md)

### "Agent not responding"
→ Check API key is valid. Try the `status` command to see progress.

### "Want to adapt for my event?"
→ Edit `config/hbcu_week_2026.json`. See [README.md](README.md) for detailed guide.

### "Itinerary not saving?"
→ Use `save itinerary` command. Check file permissions in directory.

## Next Steps

1. **Install** (1 minute):
   ```bash
   pip install -r requirements.txt
   cp .env.example .env
   # Edit .env with your API key
   ```

2. **Run** (1 minute):
   ```bash
   python main.py
   ```

3. **Plan** (15-25 minutes):
   - Answer agent questions naturally
   - Follow the conversation flow
   - Enjoy the experience!

4. **Save** (1 minute):
   - Type `save itinerary` when done
   - Use your exported plan to book travel

5. **Customize** (optional):
   - Edit `config/hbcu_week_2026.json` for your event
   - Rerun system for your new event

## Support

- **Quick Questions?** → Read [README.md](README.md)
- **Setup Issues?** → See [SETUP.md](SETUP.md)
- **Technical Details?** → Check [ARCHITECTURE.md](ARCHITECTURE.md)
- **File Reference?** → Use [INDEX.md](INDEX.md)

## Key Principles

✓ **Config-Driven** - Change JSON, not Python
✓ **One Question at a Time** - Never overwhelms
✓ **Warm & Welcoming** - Celebrates HBCU culture
✓ **Culturally Aware** - Emphasizes Black-owned businesses
✓ **Intelligent Routing** - Right agent for right task
✓ **State Smart** - Remembers what you've said
✓ **Easily Extended** - Add agents, add config fields

## Ready?

```bash
cd /sessions/festive-fervent-cerf/mnt/Downloads/hbcu_event_planner
python main.py
```

You're about to plan an amazing HBCU Week trip! 🎉

---

Made with ♥ for Black Baseball and HBCU Culture

**Questions?** Open any of the documentation files above. Start with [SETUP.md](SETUP.md) for installation help or [README.md](README.md) for complete documentation.
