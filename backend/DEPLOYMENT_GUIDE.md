# Deployment & Testing Guide

## Installation & Setup

### 1. Install Dependencies

```bash
cd /sessions/festive-fervent-cerf/mnt/Downloads/hbcu_event_planner
pip install -r requirements.txt --break-system-packages
```

This installs:
- `fastapi>=0.104.0` — Web framework
- `uvicorn>=0.24.0` — ASGI server
- `anthropic>=0.40.0` — Claude API client
- `python-dotenv>=1.0.0` — Environment variable management

### 2. Configure Environment

Create `.env` file in project root:

```bash
echo "ANTHROPIC_API_KEY=sk-YOUR_KEY_HERE" > .env
```

Or set as environment variable:
```bash
export ANTHROPIC_API_KEY=sk-YOUR_KEY_HERE
```

### 3. Start the Server

**Quick start (with auto-reload):**
```bash
./start.sh
```

**Or manually:**
```bash
uvicorn server.app:app --reload --host 0.0.0.0 --port 8000
```

**Output should show:**
```
INFO:     Uvicorn running on http://0.0.0.0:8000
INFO:     Application startup complete
```

### 4. Open in Browser

Navigate to: **http://localhost:8000**

---

## Testing Workflows

### Test 1: Quick Chat Flow (5 min)

1. Open http://localhost:8000
2. Click "Start Planning Your Trip →"
3. Enter your name (e.g., "Marcus")
4. Enter your HBCU (e.g., "Howard University")
5. Select dates: "April 28, 2026" to "May 2, 2026"
6. Select budget: "Moderate"
7. Select group type: "Solo"
8. Select interests: Check "Baseball" and "Networking"
9. Watch the sidebar update in real-time
10. Proceed through each stage

### Test 2: Event Selection (3 min)

Once profile is complete:
1. Agent recommends events
2. Select 3-4 events from the list
3. Watch "Events Selected" sidebar update with checkmarks

### Test 3: Logistics & Itinerary (2 min)

Continue conversation:
1. Select accommodation: "Hotel"
2. Discuss dining preferences
3. Watch itinerary build in sidebar
4. Click "Save Itinerary" button
5. Verify `.txt` file downloads

### Test 4: API Endpoints

```bash
# Test health check
curl http://localhost:8000/health

# Test config endpoint
curl http://localhost:8000/api/config | jq

# Test session creation
SESSION_ID=$(curl -s -X POST http://localhost:8000/api/session | jq -r '.session_id')
echo "Created session: $SESSION_ID"

# Test sending a message (replace with actual session_id)
curl -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d "{
    \"session_id\": \"$SESSION_ID\",
    \"message\": \"Hi, I want to plan my trip!\"
  }"

# Test session details
curl http://localhost:8000/api/session/$SESSION_ID | jq
```

### Test 5: Responsive Design

1. Open DevTools (F12)
2. Toggle device toolbar (Ctrl+Shift+M)
3. Test breakpoints:
   - **Desktop (1024px)** — Side-by-side layout
   - **Tablet (768px)** — Stacked with horizontal sidebar
   - **Mobile (375px)** — Full-stack layout

---

## Frontend Features Checklist

- [ ] Welcome screen shows event name and dates
- [ ] Event badges display (6 events shown)
- [ ] "Start Planning" button submits first message
- [ ] Agent messages stream in token-by-token
- [ ] Agent badges appear with colors
- [ ] Typing animation shows while waiting
- [ ] Stage progress bar updates through stages
- [ ] Profile sidebar shows name, HBCU, dates, budget, interests
- [ ] Events sidebar shows checkmarks for selected events
- [ ] Profile fields highlight when updated
- [ ] Send button disabled while typing
- [ ] Enter key sends message, Shift+Enter creates newline
- [ ] Auto-scroll to latest message
- [ ] Error toast appears on API failure
- [ ] Itinerary panel appears when stage reaches COMPLETE
- [ ] Save Itinerary button downloads .txt file

---

## Backend Features Checklist

- [ ] FastAPI server starts without errors
- [ ] CORS headers allow frontend requests
- [ ] POST /api/session creates new sessions
- [ ] GET /api/config returns event configuration
- [ ] POST /api/chat accepts messages and streams SSE
- [ ] SSE events include: start, token, agent_change, profile_update, stage_change, done
- [ ] GET /api/session/{session_id} returns current state
- [ ] DELETE /api/session/{session_id} removes session
- [ ] GET /health returns status: ok
- [ ] GET / serves index.html
- [ ] Sessions expire after 2 hours inactivity
- [ ] Orchestrator state persists across messages
- [ ] Profile updates sync from orchestrator to frontend

---

## Performance Testing

### Load Testing with Apache Bench

```bash
# Test the health endpoint (simple, no processing)
ab -n 100 -c 10 http://localhost:8000/health

# Test config endpoint
ab -n 50 -c 5 http://localhost:8000/api/config
```

### Streaming Performance

```bash
# Time a single chat request
time curl -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"session_id":"test","message":"Hi!"}' \
  -N  # Disable buffering to see streaming
```

Expected: <500ms for initial token, continuous streaming

---

## Debugging Guide

### Check Server Logs

Look for:
- `INFO: Application startup complete` — Server ready
- `INFO: GET /` — Frontend loaded
- `INFO: POST /api/chat` — Chat request received
- `ERROR:` — Any errors during processing

### Browser Console

Open DevTools (F12) → Console tab:
- `Uncaught Error` — JavaScript syntax errors
- `Failed to fetch` — Network/CORS errors
- `JSON.parse error` — Malformed SSE event

### Check SSE Stream

Open DevTools → Network tab:
1. Send a message
2. Find the `/api/chat` request
3. Click on it → Response tab
4. Verify data events are present:
   ```
   data: {"type":"token","content":"Hello"}

   data: {"type":"done",...}
   ```

### Common Issues

**"Session not found"**
- Verify `session_id` is correct
- Check session hasn't expired (>2 hours)

**"ANTHROPIC_API_KEY not found"**
- Create `.env` file
- Verify key is correct

**SSE not streaming**
- Check `Content-Type: text/event-stream`
- Verify no middleware is interfering
- Check for proxy issues (nginx, load balancer)

**Profile not updating**
- Check profile_update event in SSE stream
- Verify orchestrator.user_profile is being updated
- Check sidebar JavaScript is handling events

---

## Production Checklist

Before deploying to production:

- [ ] Set `allow_origins` to specific domain (not "*")
- [ ] Use a production ASGI server (gunicorn + uvicorn workers)
- [ ] Set `session_timeout` appropriately (suggest 24 hours)
- [ ] Enable HTTPS/SSL
- [ ] Set up proper logging to file/service
- [ ] Configure environment variables via secrets manager
- [ ] Test with real Claude API (not just local testing)
- [ ] Set up monitoring/alerting for API errors
- [ ] Implement rate limiting for chat endpoint
- [ ] Add authentication if needed
- [ ] Cache event configuration
- [ ] Set up database for persistent session storage (optional)

---

## File Structure Verification

Ensure all files are created:

```bash
cd /sessions/festive-fervent-cerf/mnt/Downloads/hbcu_event_planner

# Server files
ls -la server/
# Should show: __init__.py, app.py, session.py

# Frontend
ls -la static/
# Should show: index.html

# Config
ls -la config/
# Should show: hbcu_week_2026.json

# Requirements
cat requirements.txt
# Should show dependencies

# Start script
ls -la start.sh
# Should be executable
```

---

## Extending the System

### Add New SSE Event Type

1. Add event to `stream_sse_response()` in `server/app.py`:
   ```python
   custom_event = json.dumps({"type": "custom", "data": "..."})
   yield f"data: {custom_event}\n\n"
   ```

2. Handle in frontend `streamResponse()`:
   ```javascript
   } else if (event.type === 'custom') {
       // Handle custom event
   }
   ```

### Add New API Endpoint

```python
@app.post("/api/custom")
async def custom_endpoint(request: YourModel):
    # Your logic
    return {"result": "..."}
```

### Change Session Timeout

In `server/session.py`:
```python
self.session_timeout = timedelta(hours=4)  # Change from 2 to 4
```

---

## Support

For issues or questions:
1. Check the logs for errors
2. Verify environment variables are set
3. Test with curl/Postman to isolate frontend vs backend
4. Check browser DevTools for JavaScript errors
5. Ensure all dependencies are installed: `pip list | grep -E "fastapi|uvicorn|anthropic"`

---

## Next Steps

After deployment:
1. Set up monitoring (error tracking, performance)
2. Implement analytics (session duration, completion rate)
3. Add SMS integration with Twilio
4. Add persistent database for sessions
5. Create admin dashboard for event management
6. Set up CI/CD pipeline for automated deployment
