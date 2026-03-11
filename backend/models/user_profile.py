"""
User profile data class for tracking attendee information.
"""
from dataclasses import dataclass, field
from typing import List, Optional
from datetime import datetime


@dataclass
class UserProfile:
    """
    Represents an attendee's profile and preferences.

    Attributes:
        name: User's full name
        email: User's email address
        hbcu_affiliation: Relationship to HBCU (alum/student/supporter/first_timer)
        hbcu_school: Name of HBCU (if applicable)
        origin_city: Home city/location
        arrival_date: Arrival date (YYYY-MM-DD format or datetime)
        departure_date: Departure date (YYYY-MM-DD format or datetime)
        budget_tier: Budget level (budget/moderate/premium)
        group_type: Travel party type (solo/couple/family/group)
        group_size: Number of people in group
        interests: List of interests (baseball, softball, business, networking, culture, all)
        accommodation_preference: Where staying (hotel/airbnb/staying_with_family)
        events_attending: List of event IDs planning to attend
        special_requests: Any special requests or notes
        profile_complete: Whether profile is complete
    """

    name: Optional[str] = None
    email: Optional[str] = None
    hbcu_affiliation: Optional[str] = None  # alum, student, supporter, first_timer
    hbcu_school: Optional[str] = None
    origin_city: Optional[str] = None
    arrival_date: Optional[str] = None
    departure_date: Optional[str] = None
    budget_tier: Optional[str] = None  # budget, moderate, premium
    group_type: Optional[str] = None  # solo, couple, family, group
    group_size: Optional[int] = None
    interests: List[str] = field(default_factory=list)
    accommodation_preference: Optional[str] = None  # hotel, airbnb, staying_with_family
    events_attending: List[str] = field(default_factory=list)
    special_requests: Optional[str] = None
    profile_complete: bool = False

    def to_dict(self) -> dict:
        """Convert profile to dictionary."""
        return {
            'name': self.name,
            'email': self.email,
            'hbcu_affiliation': self.hbcu_affiliation,
            'hbcu_school': self.hbcu_school,
            'origin_city': self.origin_city,
            'arrival_date': self.arrival_date,
            'departure_date': self.departure_date,
            'budget_tier': self.budget_tier,
            'group_type': self.group_type,
            'group_size': self.group_size,
            'interests': self.interests,
            'accommodation_preference': self.accommodation_preference,
            'events_attending': self.events_attending,
            'special_requests': self.special_requests,
            'profile_complete': self.profile_complete,
        }

    def has_field(self, field_name: str) -> bool:
        """Check if a field has been populated."""
        value = getattr(self, field_name, None)
        return value is not None and (
            not isinstance(value, (list, int)) or
            (isinstance(value, list) and len(value) > 0) or
            (isinstance(value, int) and value > 0)
        )

    def __str__(self) -> str:
        """Readable string representation."""
        parts = []
        if self.name:
            parts.append(f"Name: {self.name}")
        if self.hbcu_school:
            parts.append(f"HBCU: {self.hbcu_school}")
        if self.arrival_date:
            parts.append(f"Arriving: {self.arrival_date}")
        if self.departure_date:
            parts.append(f"Departing: {self.departure_date}")
        if self.budget_tier:
            parts.append(f"Budget: {self.budget_tier}")
        if self.group_type:
            parts.append(f"Traveling: {self.group_type}")
        if self.interests:
            parts.append(f"Interests: {', '.join(self.interests)}")

        return " | ".join(parts) if parts else "Empty profile"
