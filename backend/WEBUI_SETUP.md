# HBCU Week Trip Planner - Web UI & FastAPI Backend

A production-quality web interface and REST API for the multi-agent event trip planning system.

## Quick Start

### 1. Install Dependencies

```bash
pip install -r requirements.txt --break-system-packages
```

### 2. Set Environment Variables

Create a `.env` file in the project root:

```bash
ANTHROPIC_API_KEY=your_api_key_here
```

### 3. Start the Server

Using the provided start script:

```bash
./start.sh
```

Or directly with uvicorn:

```bash
uvicorn server.app:app --reload --host 0.0.0.0 --port 8000
```

### 4. Open in Browser

Navigate to: **http://localhost:8000**

The frontend will automatically create a session and begin the trip planning conversation.

---

## Architecture

### FastAPI Backend (`server/`)

**`app.py`** — Main FastAPI application with:
- REST endpoints for session management
- SSE (Server-Sent Events) streaming for real-time chat responses
- Static file serving for the frontend
- CORS middleware for development
- Error handling and health checks

**`session.py`** — Session management:
- In-memory session storage with automatic expiration (2 hours)
- Per-session Orchestrator instances
- UUID-based session IDs

### Frontend (`static/index.html`)

A single, self-contained HTML file using:
- Vanilla JavaScript (no build step required)
- CDN imports (Google Fonts for Inter typeface)
- CSS Grid/Flexbox for responsive layout
- SSE EventSource API for real-time streaming
- LocalStorage for client-side state

---

## API Endpoints

### Chat & Sessions

**POST /api/session**
- Creates a new session
- Returns: `{ session_id: string, created_at: ISO8601 timestamp }`

**POST /api/chat**
- Send a message and receive streaming response
- Request: `{ session_id: string, message: string }`
- Response: `text/event-stream` with SSE events

**GET /api/session/{session_id}**
- Get current session state
- Returns: `{ session_id, stage, profile, events_selected, conversation_history_length }`

**DELETE /api/session/{session_id}**
- Delete a session
- Returns: `{ status: "deleted" }`

### Configuration

**GET /api/config**
- Get event configuration (dates, events, locations)
- Returns: Full event config including sub_events list

**GET /health**
- Health check endpoint
- Returns: `{ status: "ok", timestamp: ISO8601 }`

**GET /**
- Serves the frontend HTML

---

## SSE Event Stream Format

When you POST to `/api/chat`, the response is a stream of SSE events:

```
data: {"type": "start", "timestamp": "..."}

data: {"type": "token", "content": "Hello "}

data: {"type": "token", "content": "there!"}

data: {"type": "agent_change", "agent": "Intake Agent", "agent_color": "#9B59B6", "stage": "intake"}

data: {"type": "profile_update", "profile": {...}}

data: {"type": "stage_change", "stage": "event_selection", "stage_name": "Event Selection"}

data: {"type": "done", "full_response": "...entire response..."}
```

Event types:
- **start** — Beginning of response stream
- **token** — Individual response token (for streaming display)
- **agent_change** — Current agent switched
- **profile_update** — User profile was updated
- **stage_change** — Conversation stage transitioned
- **done** — Stream complete, contains full response
- **error** — Error occurred during processing

---

## Frontend Features

### Design System

- **Primary Color**: `#1B3A6B` (BBM Dark Blue)
- **Accent Color**: `#C9A84C` (BBM Gold)
- **Background**: `#0F1E36` (Deep Navy)
- **Surface**: `#1A2F4E` (Card background)
- **Text**: `#F0F4F8` (Light gray)

### Chat Interface

- **Split-panel layout** (desktop) / Stacked (mobile)
- **Agent badges** with color-coded agents
- **Token-by-token streaming** for smooth text rendering
- **Typing animation** while waiting for response
- **Message bubbles** with smooth animations

### Sidebar

- **Trip Profile Card** — Shows profile fields as they're filled
- **Events Selected** — Live checkmarks as events are chosen
- **Itinerary Panel** — Beautiful day-by-day breakdown (appears on completion)
- **Save Itinerary** — Download as `.txt` file

### Stage Progress

- 6-stage pipeline: Intro → Events → Travel → Dining → Itinerary → Done
- Visual progress bar at top of chat panel
- Highlights current stage

### Responsive Design

- **Desktop (1024px+)** — Side-by-side layout
- **Tablet (768px-1023px)** — Stacked with horizontal sidebar
- **Mobile (<768px)** — Full-stack with bottom sheet sidebar

---

## Agent Color Scheme

Each agent has a distinct badge color in the chat:

| Agent | Color | Hex |
|-------|-------|-----|
| Intake Agent | Purple | #9B59B6 |
| Event Guide | Orange | #E67E22 |
| Trip Planner | Green | #27AE60 |
| Concierge | Red | #E74C3C |
| Itinerary Agent | Blue | #3498DB |
| Orchestrator | Gold | #C9A84C |

---

## SMS Integration (Future)

To add Twilio SMS support without rebuilding the agents:

1. **Add SMS webhook endpoint**:
   ```python
   @app.post("/sms/webhook")
   async def handle_sms(request: Request):
       # Extract Twilio payload
       form_data = await request.form()
       phone = form_data.get("From")
       message = form_data.get("Body")

       # Use phone number as session key
       session_id = normalize_phone(phone)
       session = session_manager.get_session(session_id)
       if not session:
           session_id = session_manager.create_session()

       # Process message with same orchestrator
       orchestrator = session_manager.get_orchestrator(session_id)
       response = orchestrator.process_user_message(message)

       # Return TwiML response
       return TwiMLResponse(str(response))
   ```

2. **The agent system works unchanged** — only the transport layer differs
3. Each phone number maps to a unique session
4. SMS messages flow through the same `process_user_message()` method

---

## Development

### File Structure

```
hbcu_event_planner/
├── server/
│   ├── __init__.py
│   ├── app.py          # FastAPI application
│   └── session.py      # Session management
├── static/
│   └── index.html      # Frontend (self-contained)
├── agents/             # (existing agent code - unchanged)
├── models/             # (existing models - unchanged)
├── config/
│   └── hbcu_week_2026.json
├── requirements.txt
└── start.sh           # Quick start script
```

### Adding New Features

1. **New API endpoint**: Add to `server/app.py`
2. **New chat feature**: Modify SSE event handling in `static/index.html`
3. **Agent changes**: Use existing agents, orchestrator handles routing
4. **Styling**: Update CSS in `<style>` block of `static/index.html`

### Debugging

- Check browser console for JavaScript errors
- Monitor FastAPI logs in terminal for API errors
- Use browser DevTools → Network tab to inspect SSE stream
- Set `log_level="debug"` in `uvicorn.run()` for verbose logs

---

## Production Deployment

### CORS Configuration

Currently, CORS is enabled for all origins (`allow_origins=["*"]`). For production:

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["yourdomain.com"],
    allow_credentials=True,
    allow_methods=["POST", "GET", "DELETE"],
    allow_headers=["Content-Type"],
)
```

### Environment Variables

Ensure these are set in production:
- `ANTHROPIC_API_KEY` — Your Claude API key
- `DEPLOYMENT_ENV` — Set to "production"

### Gunicorn/Production Server

Instead of uvicorn reload:

```bash
gunicorn server.app:app --workers 4 --worker-class uvicorn.workers.UvicornWorker --port 8000
```

### Session Expiration

Sessions expire after 2 hours of inactivity. Adjust in `server/session.py`:

```python
self.session_timeout = timedelta(hours=2)  # Change this
```

---

## Testing

### Manual Test Flow

1. Open http://localhost:8000
2. Click "Start Planning Your Trip →"
3. Enter responses to agent questions:
   - Name, HBCU school, dates, budget, interests
   - Select events
   - Enter accommodation preference
   - Answer dining questions
4. Watch profile update in real-time in sidebar
5. When itinerary appears, click "Save Itinerary"

### API Test

```bash
# Create session
curl -X POST http://localhost:8000/api/session

# Get config
curl http://localhost:8000/api/config

# Send message (with your session_id)
curl -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "session_id": "your-session-id",
    "message": "Hi, I want to plan my trip!"
  }'
```

---

## Troubleshooting

### "ANTHROPIC_API_KEY not found"
- Add `.env` file with `ANTHROPIC_API_KEY=sk-...`
- Or set environment variable: `export ANTHROPIC_API_KEY=sk-...`

### "Session not found or expired"
- Sessions expire after 2 hours
- Create a new session with `/api/session`
- Check session ID is being passed to `/api/chat`

### SSE stream not connecting
- Check browser DevTools → Network → Headers
- Verify `Content-Type: text/event-stream` in response
- Check for CORS errors in console

### Frontend not loading
- Ensure `static/index.html` exists
- Check FastAPI is serving static files: `app.mount("/static", ...)`
- Verify port 8000 is accessible

---

## License

Part of the HBCU Week Event Planner system by Black Baseball Media.

---

## Next Steps

- Deploy to cloud (Railway, Render, Heroku)
- Add SMS integration with Twilio
- Add authentication layer
- Implement persistent session storage (PostgreSQL)
- Add analytics/logging
- Create admin dashboard for event management
