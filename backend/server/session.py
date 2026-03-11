"""
Session management for the HBCU Week Trip Planner.
Maintains in-memory sessions with automatic expiration.
"""
import uuid
from typing import Dict, Optional
from datetime import datetime, timedelta
import sys
from pathlib import Path

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))

from agents.orchestrator import Orchestrator


class SessionManager:
    """Manages user sessions with automatic expiration."""

    def __init__(self, event_config: dict, api_key: Optional[str] = None):
        self.event_config = event_config
        self.api_key = api_key
        self.sessions: Dict[str, dict] = {}
        self.session_timeout = timedelta(hours=2)

    def create_session(self) -> str:
        """
        Create a new session and return session ID.

        Returns:
            Session ID (UUID string)
        """
        session_id = str(uuid.uuid4())
        self.sessions[session_id] = {
            'orchestrator': Orchestrator(self.event_config, self.api_key),
            'created_at': datetime.now(),
            'last_activity': datetime.now(),
        }
        return session_id

    def get_session(self, session_id: str) -> Optional[dict]:
        """
        Get a session by ID, checking for expiration.

        Args:
            session_id: Session ID

        Returns:
            Session dict or None if expired/not found
        """
        if session_id not in self.sessions:
            return None

        session = self.sessions[session_id]

        # Check if expired
        if datetime.now() - session['last_activity'] > self.session_timeout:
            del self.sessions[session_id]
            return None

        # Update last activity
        session['last_activity'] = datetime.now()
        return session

    def delete_session(self, session_id: str) -> bool:
        """
        Delete a session.

        Args:
            session_id: Session ID

        Returns:
            True if deleted, False if not found
        """
        if session_id in self.sessions:
            del self.sessions[session_id]
            return True
        return False

    def get_orchestrator(self, session_id: str) -> Optional[Orchestrator]:
        """
        Get the orchestrator for a session.

        Args:
            session_id: Session ID

        Returns:
            Orchestrator instance or None
        """
        session = self.get_session(session_id)
        if session:
            return session['orchestrator']
        return None
