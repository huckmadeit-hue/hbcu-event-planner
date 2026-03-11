"""
FastAPI backend for HBCU Week Event Planner.
Provides REST + SSE API for the multi-agent trip planning system.

SMS INTEGRATION (Future):
To add Twilio SMS support:
1. Add POST /sms/webhook that accepts Twilio's format
2. Extract session_id from phone number (use phone as session key)
3. Call the same orchestrator.process_user_message() used by /api/chat
4. Return TwiML response with the text
The entire agent system works unchanged — only the transport layer differs.
"""
import json
import os
import sys
from pathlib import Path
from typing import AsyncGenerator
from datetime import datetime

from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.responses import StreamingResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
import stripe
import resend

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))

from agents.orchestrator import Orchestrator, ConversationStage
from models.user_profile import UserProfile
from server.session import SessionManager

# Load environment variables
load_dotenv()

# Initialize FastAPI app
app = FastAPI(
    title="HBCU Week Trip Planner API",
    description="Multi-agent event trip planning system",
    version="1.0.0"
)

# Enable CORS for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Get API keys (validated at runtime, not import time)
api_key = os.getenv('ANTHROPIC_API_KEY', '')
stripe.api_key = os.getenv('STRIPE_SECRET_KEY', '')
resend.api_key = os.getenv('RESEND_API_KEY', '')
app_url = os.getenv('APP_URL', 'http://localhost:3000')  # Set to Vercel URL in production

# Load event configuration
def load_event_config() -> dict:
    config_path = Path(__file__).parent.parent / "config" / "hbcu_week_2026.json"
    with open(config_path, 'r') as f:
        return json.load(f)

event_config = load_event_config()

# Initialize session manager
session_manager = SessionManager(event_config, api_key)

# Serve static files
static_dir = Path(__file__).parent.parent / "static"
if static_dir.exists():
    app.mount("/static", StaticFiles(directory=str(static_dir)), name="static")


# === Pydantic Models ===

class ChatRequest(BaseModel):
    """Request body for chat endpoint."""
    session_id: str
    message: str


class SessionResponse(BaseModel):
    """Response for session creation."""
    session_id: str
    created_at: str


class SessionDetailResponse(BaseModel):
    """Response for session details endpoint."""
    session_id: str
    stage: str
    profile: dict
    events_selected: list
    conversation_history_length: int


class ConfigResponse(BaseModel):
    """Response for config endpoint."""
    event_name: str
    event_dates: str
    event_start_date: str  # ISO format, e.g. "2026-04-27"
    event_end_date: str    # ISO format, e.g. "2026-05-02"
    event_location: str
    organization: str
    tagline: str
    website: str
    contact_email: str
    hashtag: str
    sub_events: list


class HealthResponse(BaseModel):
    """Response for health check."""
    status: str
    timestamp: str


class PlanRequest(BaseModel):
    """Request body for /api/plan — questionnaire answers that seed the profile."""
    session_id: str
    answers: dict  # Maps to UserProfile fields


class CheckoutRequest(BaseModel):
    """Request body for Stripe Checkout."""
    session_id: str
    return_url: str


class EmailRequest(BaseModel):
    """Request body for sending an itinerary email via Resend."""
    email: str
    name: str
    itinerary: dict
    answers: dict
    purchased: bool = False  # True = thank-you email, False = paywall email


class PdfEmailRequest(BaseModel):
    """Request body for emailing the PDF as an attachment via Resend."""
    email: str
    name: str
    pdf_base64: str     # base64-encoded PDF blob from the frontend
    filename: str       # e.g. HBCU-Chicago-2026-Alex.pdf


# === Utility Functions ===

def get_agent_color(agent_name: str) -> str:
    """Get accent color for agent badge."""
    colors = {
        "Intake Agent": "#9B59B6",  # Purple
        "Event Guide": "#E67E22",    # Orange
        "Trip Planner": "#27AE60",   # Green
        "Concierge": "#E74C3C",      # Red
        "Itinerary Agent": "#3498DB", # Blue
        "Orchestrator": "#C9A84C",   # Gold
    }
    return colors.get(agent_name, "#3498DB")


async def stream_sse_response(
    session_id: str,
    message: str,
    orchestrator: Orchestrator
) -> AsyncGenerator[str, None]:
    """
    Stream agent response as SSE events.

    Yields:
        SSE formatted event strings
    """
    try:
        # Send initial event
        start_event = json.dumps({"type": "start", "timestamp": datetime.now().isoformat()})
        yield f"data: {start_event}\n\n"

        # Get agent info before processing
        old_stage = orchestrator.current_stage
        old_agent = orchestrator.current_agent

        # Process message (this returns full response)
        response = orchestrator.process_user_message(message)

        # Check for stage transition
        if orchestrator.current_stage != old_stage:
            stage_event = json.dumps({
                "type": "stage_change",
                "stage": orchestrator.current_stage.value,
                "stage_name": orchestrator.get_stage_name()
            })
            yield f"data: {stage_event}\n\n"

        # Stream response tokens (simulate streaming for better UX)
        # In a real system with streaming API, you'd use with client.messages.stream()
        for i in range(0, len(response), 20):
            chunk = response[i:i+20]
            token_event = json.dumps({
                "type": "token",
                "content": chunk
            })
            yield f"data: {token_event}\n\n"

        # Send agent info
        agent_event = json.dumps({
            "type": "agent_change",
            "agent": orchestrator.get_current_agent_name(),
            "agent_color": get_agent_color(orchestrator.get_current_agent_name()),
            "stage": orchestrator.current_stage.value
        })
        yield f"data: {agent_event}\n\n"

        # Send profile update
        profile_event = json.dumps({
            "type": "profile_update",
            "profile": orchestrator.user_profile.to_dict()
        })
        yield f"data: {profile_event}\n\n"

        # Send completion event
        done_event = json.dumps({
            "type": "done",
            "full_response": response
        })
        yield f"data: {done_event}\n\n"

    except Exception as e:
        error_event = json.dumps({
            "type": "error",
            "error": str(e)
        })
        yield f"data: {error_event}\n\n"


# === API Endpoints ===

@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint."""
    return HealthResponse(
        status="ok",
        timestamp=datetime.now().isoformat()
    )


@app.get("/api/config", response_model=ConfigResponse)
async def get_config():
    """Get event configuration."""
    event = event_config.get('event', {})
    dates = event.get('dates', {})
    return ConfigResponse(
        event_name=event.get('name', 'HBCU Week'),
        event_dates=dates.get('display', 'TBD'),
        event_start_date=dates.get('start', '2026-04-27'),
        event_end_date=dates.get('end', '2026-05-02'),
        event_location=f"{event.get('city', 'Chicago')}, {event.get('state', 'IL')}",
        organization=event.get('organization', 'Black Baseball Media'),
        tagline=event.get('tagline', 'Where Baseball Meets Culture'),
        website=event.get('website', ''),
        contact_email=event.get('contact_email', ''),
        hashtag=event.get('hashtag', '#HBCUWeekChicago'),
        sub_events=[
            {
                'id': e.get('id'),
                'name': e.get('name'),
                'date': e.get('date'),
                'description': e.get('description'),
                'tags': e.get('tags', [])
            }
            for e in event_config.get('sub_events', [])
        ]
    )


@app.post("/api/session", response_model=SessionResponse)
async def create_session():
    """Create a new session."""
    session_id = session_manager.create_session()
    return SessionResponse(
        session_id=session_id,
        created_at=datetime.now().isoformat()
    )


@app.get("/api/session/{session_id}", response_model=SessionDetailResponse)
async def get_session(session_id: str):
    """Get session details."""
    session = session_manager.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found or expired")

    orchestrator = session['orchestrator']
    return SessionDetailResponse(
        session_id=session_id,
        stage=orchestrator.current_stage.value,
        profile=orchestrator.user_profile.to_dict(),
        events_selected=orchestrator.user_profile.events_attending,
        conversation_history_length=len(orchestrator.conversation_history)
    )


@app.delete("/api/session/{session_id}")
async def delete_session(session_id: str):
    """Delete a session."""
    if session_manager.delete_session(session_id):
        return {"status": "deleted"}
    raise HTTPException(status_code=404, detail="Session not found")


@app.post("/api/chat")
async def chat(request: ChatRequest):
    """
    Chat endpoint with SSE streaming.

    Returns:
        SSE stream of response tokens and events
    """
    # Get or validate session
    session = session_manager.get_session(request.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found or expired")

    orchestrator = session['orchestrator']

    # Return streaming response
    return StreamingResponse(
        stream_sse_response(request.session_id, request.message, orchestrator),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        }
    )


@app.post("/api/plan")
async def plan_trip(request: PlanRequest):
    """
    Accept completed questionnaire answers, seed the profile, and
    stream back a comprehensive trip recommendation.

    Returns:
        SSE stream of recommendation tokens
    """
    session = session_manager.get_session(request.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found or expired")

    orchestrator = session['orchestrator']

    # Seed profile from questionnaire answers and skip intake
    orchestrator.seed_profile_from_questionnaire(request.answers)

    async def stream_plan() -> AsyncGenerator[str, None]:
        try:
            start_event = json.dumps({"type": "start", "timestamp": datetime.now().isoformat()})
            yield f"data: {start_event}\n\n"

            # Generate the full recommendation
            recommendation = orchestrator.generate_recommendation_from_profile()

            # Stream tokens
            for i in range(0, len(recommendation), 20):
                chunk = recommendation[i:i+20]
                token_event = json.dumps({"type": "token", "content": chunk})
                yield f"data: {token_event}\n\n"

            # Send profile update
            profile_event = json.dumps({
                "type": "profile_update",
                "profile": orchestrator.user_profile.to_dict()
            })
            yield f"data: {profile_event}\n\n"

            # Done
            done_event = json.dumps({
                "type": "done",
                "full_response": recommendation
            })
            yield f"data: {done_event}\n\n"

        except Exception as e:
            error_event = json.dumps({"type": "error", "error": str(e)})
            yield f"data: {error_event}\n\n"

    return StreamingResponse(
        stream_plan(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        }
    )


@app.post("/api/create-checkout-session")
async def create_checkout_session(request: CheckoutRequest):
    """
    Create a Stripe Checkout Session for unlocking the PDF itinerary.
    """
    if not stripe.api_key:
        raise HTTPException(status_code=500, detail="Stripe API key is not configured.")

    # Build the success redirect URL from the return_url
    domain_url = request.return_url.split('/results')[0] if '/results' in request.return_url else request.return_url
    success_url = f"{domain_url}/success?session_id={request.session_id}"

    try:
        checkout_session = stripe.checkout.Session.create(
            payment_method_types=['card'],
            line_items=[{
                'price_data': {
                    'currency': 'usd',
                    'product_data': {
                        'name': 'HBCU Event Planner - PDF Trip Guide',
                        'description': 'Full premium PDF itinerary including customized event map and reservations guide.',
                    },
                    'unit_amount': 499, # $4.99
                },
                'quantity': 1,
            }],
            mode='payment',
            success_url=success_url,
            cancel_url=request.return_url,
            client_reference_id=request.session_id,
        )
        return {"url": checkout_session.url}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/send-itinerary-email")
async def send_itinerary_email(request: EmailRequest):
    """
    Send a personalized itinerary email via Resend.
    Called from the frontend when the AI finishes generating the itinerary.
    """
    if not resend.api_key:
        raise HTTPException(status_code=500, detail="Resend API key is not configured.")

    name = request.name or "Guest"
    itinerary = request.itinerary
    answers = request.answers

    summary = itinerary.get("summary", "")
    day_plan = itinerary.get("day_plan", [])
    winner = itinerary.get("winner", {})
    budget = answers.get("budget_tier", "")
    arrival = answers.get("arrival_date", "")
    departure = answers.get("departure_date", "")

    # ── Build day plan HTML rows ──────────────────────────────────────────────
    day_plan_html = ""
    for day_obj in day_plan[:3]:  # include up to 3 days in the email preview
        day_label = day_obj.get("day", "")
        items = day_obj.get("items", [])
        rows = "".join(
            f"""<tr>
                  <td style="padding:6px 12px;color:#f5c842;font-weight:700;
                             font-size:12px;width:80px;vertical-align:top;
                             white-space:nowrap">{item.get("time","")}</td>
                  <td style="padding:6px 12px;color:#d1d5db;font-size:13px;
                             line-height:1.5">{item.get("activity","")}</td>
                </tr>"""
            for item in items[:4]  # max 4 items per day
        )
        day_plan_html += f"""
        <div style="margin-bottom:20px">
          <div style="background:#1f2937;border-radius:6px;padding:8px 14px;
                      margin-bottom:6px">
            <span style="color:#f5c842;font-size:11px;font-weight:700;
                         letter-spacing:2px;text-transform:uppercase">{day_label}</span>
          </div>
          <table cellpadding="0" cellspacing="0" style="width:100%;
                  background:#1a2032;border-radius:6px">{rows}</table>
        </div>"""

    # ── Full HTML template ────────────────────────────────────────────────────
    html_body = f"""
    <!DOCTYPE html>
    <html lang="en">
    <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
    <body style="margin:0;padding:0;background:#0a0e1a;font-family:
                 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
      <div style="max-width:600px;margin:0 auto;padding:40px 20px">

        <!-- Header -->
        <div style="border-bottom:2px solid #f5c842;padding-bottom:24px;margin-bottom:32px">
          <p style="margin:0 0 6px;color:#f5c842;font-size:11px;letter-spacing:3px;
                    text-transform:uppercase;font-weight:700">⚾ HBCU Event Planner · Chicago 2026</p>
          <h1 style="margin:0;color:#ffffff;font-size:32px;font-weight:900;line-height:1.2">
            Your HBCU Week<br>Chicago Itinerary is Ready!
          </h1>
          <p style="margin:8px 0 0;color:#8b92a5;font-size:14px">
            Personalized for <strong style="color:#f5c842">{name}</strong>
            {f'· {arrival} – {departure}' if arrival else ''}</p>
        </div>

        <!-- Summary -->
        {"" if not summary else f'''
        <div style="background:#111827;border-left:3px solid #f5c842;border-radius:6px;
                    padding:18px;margin-bottom:28px">
          <p style="margin:0 0 8px;color:#f5c842;font-size:10px;letter-spacing:2px;
                    text-transform:uppercase;font-weight:700">📅 Your Blueprint</p>
          <p style="margin:0;color:#d1d5db;font-size:14px;line-height:1.7">{summary[:600]}{"..." if len(summary) > 600 else ""}</p>
        </div>'''}

        <!-- Day Plan -->
        {"" if not day_plan_html else f'''
        <h2 style="color:#ffffff;font-size:16px;font-weight:700;margin:0 0 16px;
                   border-bottom:1px solid #1f2937;padding-bottom:10px">
          🗓️ Your Day-by-Day Preview
        </h2>
        {day_plan_html}'''}

        <!-- Logistics Cards -->
        <h2 style="color:#ffffff;font-size:16px;font-weight:700;margin:28px 0 14px;
                    border-bottom:1px solid #1f2937;padding-bottom:10px">✈️ Travel Essentials</h2>
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:0 4px 0 0">
              <div style="background:#1a2032;border-radius:8px;padding:14px;text-align:center">
                <div style="color:#f5c842;font-size:15px;font-weight:900">$150–$300 RT</div>
                <div style="color:#6b7280;font-size:10px;text-transform:uppercase;
                            letter-spacing:1.5px;margin-top:4px">Flight Est.</div>
              </div>
            </td>
            <td style="padding:0 4px">
              <div style="background:#1a2032;border-radius:8px;padding:14px;text-align:center">
                <div style="color:#f5c842;font-size:15px;font-weight:900">
                  {winner.get("hotel_estimate","$200–$400/night")}</div>
                <div style="color:#6b7280;font-size:10px;text-transform:uppercase;
                            letter-spacing:1.5px;margin-top:4px">Hotel Est.</div>
              </div>
            </td>
            <td style="padding:0 0 0 4px">
              <div style="background:#1a2032;border-radius:8px;padding:14px;text-align:center">
                <div style="color:#f5c842;font-size:15px;font-weight:900">
                  {winner.get("ticket_estimate","$50–$150")}</div>
                <div style="color:#6b7280;font-size:10px;text-transform:uppercase;
                            letter-spacing:1.5px;margin-top:4px">Game Tickets</div>
              </div>
            </td>
          </tr>
        </table>

        <!-- Booking Links -->
        <h2 style="color:#ffffff;font-size:16px;font-weight:700;margin:28px 0 14px;
                   border-bottom:1px solid #1f2937;padding-bottom:10px">🔗 Book It Now</h2>
        <a href="https://www.google.com/flights" style="display:block;background:#1a2032;
           border-radius:8px;padding:14px 16px;margin-bottom:8px;text-decoration:none;
           color:#ffffff;font-size:13px;font-weight:700">
          ✈️ Find Flights →
          <span style="float:right;color:#f5c842">google.com/flights</span>
        </a>
        <a href="https://www.booking.com" style="display:block;background:#1a2032;
           border-radius:8px;padding:14px 16px;margin-bottom:8px;text-decoration:none;
           color:#ffffff;font-size:13px;font-weight:700">
          🏨 Browse Hotels →
          <span style="float:right;color:#f5c842">booking.com</span>
        </a>
        <a href="https://hbcubaseballclassic.org" style="display:block;
           background:#f5c842;border-radius:8px;padding:14px 16px;margin-bottom:8px;
           text-decoration:none;color:#0a0e1a;font-size:13px;font-weight:900">
          🎫 Buy Game Tickets — HBCU Baseball Classic at Wrigley Field →
        </a>

        <!-- PDF CTA or Thank-You block (conditional) -->
        {"" if request.purchased else f'''
        <div style="background:#111827;border:1px solid #f5c842;border-radius:12px;
                    padding:24px;margin-top:32px;text-align:center">
          <div style="font-size:32px;margin-bottom:12px">📄</div>
          <h3 style="color:#ffffff;font-size:18px;font-weight:900;margin:0 0 8px">
            Unlock Your Premium PDF Guide</h3>
          <p style="color:#8b92a5;font-size:13px;margin:0 0 20px">
            Day-by-day schedule, hotel picks, map, and packing checklist in one beautiful PDF.</p>
          <a href="{app_url}/results" style="display:inline-block;
             background:linear-gradient(135deg,#f5c842,#fbbf24);color:#0a0e1a;
             padding:14px 32px;border-radius:10px;font-weight:900;font-size:15px;
             text-decoration:none">🔒 Unlock PDF — $4.99</a>
        </div>'''}
        {"" if not request.purchased else f'''
        <div style="background:#111827;border:1px solid #22c55e;border-radius:12px;
                    padding:24px;margin-top:32px;text-align:center">
          <div style="font-size:36px;margin-bottom:12px">✅</div>
          <h3 style="color:#ffffff;font-size:18px;font-weight:900;margin:0 0 8px">
            Thank You for Your Purchase!</h3>
          <p style="color:#8b92a5;font-size:13px;margin:0 0 20px">
            Your PDF trip guide is ready. Click the download button on your success page,
            and we'll also email it to you as an attachment once you download.</p>
          <a href="{app_url}/success" style="display:inline-block;
             background:linear-gradient(135deg,#f5c842,#fbbf24);color:#0a0e1a;
             padding:14px 32px;border-radius:10px;font-weight:900;font-size:15px;
             text-decoration:none">📄 Download Your PDF Guide</a>
        </div>'''}

        <!-- Footer -->
        <div style="border-top:1px solid #1f2937;margin-top:40px;padding-top:20px;
                    text-align:center">
          <p style="color:#4b5563;font-size:11px;margin:0">
            HBCU Event Planner · Powered by AI · Chicago 2026<br>
            You received this because you planned a trip at hbcuweekchicago.com
          </p>
        </div>

      </div>
    </body>
    </html>
    """

    try:
        subject = (
            f"✅ {name}, thank you for your purchase — your PDF is ready!"
            if request.purchased
            else f"⚾ {name}, your HBCU Week Chicago itinerary is ready!"
        )
        params = {
            "from": "HBCU Event Planner <onboarding@resend.dev>",
            "to": [request.email],
            "subject": subject,
            "html": html_body,
        }
        email_response = resend.Emails.send(params)
        return {"success": True, "id": email_response.get("id")}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/send-pdf-email")
async def send_pdf_email(request: PdfEmailRequest):
    """
    Email the generated PDF itinerary as an attachment via Resend.
    The PDF blob is generated client-side and sent here as base64.
    """
    if not resend.api_key:
        raise HTTPException(status_code=500, detail="Resend API key is not configured.")

    name = request.name or "Guest"

    html_body = f"""
    <!DOCTYPE html>
    <html lang="en">
    <head><meta charset="UTF-8"></head>
    <body style="margin:0;padding:0;background:#0a0e1a;
                 font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
      <div style="max-width:600px;margin:0 auto;padding:40px 20px">

        <div style="border-bottom:2px solid #f5c842;padding-bottom:24px;margin-bottom:32px">
          <p style="margin:0 0 6px;color:#f5c842;font-size:11px;letter-spacing:3px;
                    text-transform:uppercase;font-weight:700">⚾ HBCU Event Planner · Chicago 2026</p>
          <h1 style="margin:0;color:#ffffff;font-size:30px;font-weight:900;line-height:1.2">
            Your PDF Guide is Attached!
          </h1>
          <p style="margin:8px 0 0;color:#8b92a5;font-size:14px">
            Hi <strong style="color:#f5c842">{name}</strong> — your premium HBCU Week Chicago
            itinerary PDF is attached to this email. Save it to your phone for offline access!</p>
        </div>

        <div style="background:#111827;border-left:3px solid #f5c842;border-radius:6px;
                    padding:18px;margin-bottom:28px">
          <p style="margin:0 0 8px;color:#f5c842;font-size:11px;letter-spacing:2px;
                    text-transform:uppercase;font-weight:700">📄 What's Inside</p>
          <ul style="margin:0;padding-left:20px;color:#d1d5db;font-size:14px;line-height:2">
            <li>Your personalized day-by-day schedule</li>
            <li>Hotel recommendations &amp; cost estimates</li>
            <li>Game tickets &amp; event booking links</li>
            <li>Flight estimates and transport tips</li>
          </ul>
        </div>

        <div style="background:#1a2032;border-radius:8px;padding:16px;
                    text-align:center;margin-bottom:28px">
          <p style="margin:0;color:#8b92a5;font-size:12px">
            🎫 Game Day: <strong style="color:#f5c842">May 2, 2026 · Wrigley Field, Chicago</strong>
          </p>
        </div>

        <div style="border-top:1px solid #1f2937;padding-top:20px;text-align:center">
          <p style="color:#4b5563;font-size:11px;margin:0">
            HBCU Event Planner · Powered by AI · Chicago 2026<br>
            Thank you for your purchase — enjoy the Classic!
          </p>
        </div>
      </div>
    </body>
    </html>
    """

    try:
        params = {
            "from": "HBCU Event Planner <onboarding@resend.dev>",
            "to": [request.email],
            "subject": f"⚾ {name}, your HBCU Week PDF Guide is attached!",
            "html": html_body,
            "attachments": [
                {
                    "filename": request.filename,
                    "content": request.pdf_base64,
                }
            ],
        }
        email_response = resend.Emails.send(params)
        return {"success": True, "id": email_response.get("id")}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/")

async def serve_index():
    """Serve the frontend."""
    index_path = Path(__file__).parent.parent / "static" / "index.html"
    if index_path.exists():
        return FileResponse(index_path, media_type="text/html")
    raise HTTPException(status_code=404, detail="Frontend not found")


# Error handler
@app.exception_handler(Exception)
async def general_exception_handler(request, exc):
    """Handle general exceptions."""
    return {
        "error": str(exc),
        "timestamp": datetime.now().isoformat()
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        log_level="info"
    )
