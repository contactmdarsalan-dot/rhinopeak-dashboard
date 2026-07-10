"""
CRM — AI Skills
=================
"""


def find_contact(params: dict, user_context: dict) -> dict:
    """AI skill: Search for a contact by name, email, or phone."""
    workspace_id = user_context.get("workspace_id")
    query = params.get("name", "")
    if not query:
        return {"success": False, "message": "Search query required.", "data": []}
    try:
        from ..models import Contact
        result = Contact.find(workspace_id=workspace_id, search=query, limit=10)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": f"No contacts found for '{query}'.", "data": []}
        lines = [f"Found {len(items)} contact(s):"]
        for c in items:
            ctype = c.contact_type
            company = f" @ {c.company}" if c.company else ""
            lines.append(f"  \u2022 {c.name}{company} \u2014 {c.email or c.phone} [{ctype}]")
        return {"success": True, "message": "\n".join(lines), "data": [c.to_dict() for c in items]}
    except Exception as e:
        return {"success": False, "message": f"Search failed: {e}", "data": []}


def list_my_leads(params: dict, user_context: dict) -> dict:
    """AI skill: List all leads assigned to the current user."""
    workspace_id = user_context.get("workspace_id")
    user_id = user_context.get("user_id")
    if not user_id:
        return {"success": False, "message": "User ID not available.", "data": []}
    try:
        from ..models import Lead
        result = Lead.find(workspace_id=workspace_id, assigned_to=user_id, limit=50)
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": "No leads assigned to you.", "data": []}
        lines = [f"You have {len(items)} lead(s):"]
        for l in items:
            lines.append(f"  \u2022 {l.name} \u2014 {l.status} (score: {l.score})")
        return {"success": True, "message": "\n".join(lines), "data": [l.to_dict() for l in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}", "data": []}


def deals_closing_this_week(params: dict, user_context: dict) -> dict:
    """AI skill: Show deals closing this week."""
    workspace_id = user_context.get("workspace_id")
    if not workspace_id:
        return {"success": False, "message": "Workspace ID not available.", "data": []}
    try:
        from ..models import Deal
        result = Deal.find(workspace_id=workspace_id, limit=100)
        items = result.get("items", [])
        closing = [d for d in items if d.stage not in ("closed_won", "closed_lost")]
        if not closing:
            return {"success": True, "message": "No active deals closing.", "data": []}
        lines = [f"Active deals ({len(closing)}):"]
        for d in closing:
            close_date = d.expected_close_date[:10] if d.expected_close_date else "TBD"
            lines.append(
                f"  \u2022 {d.name} \u2014 {d.amount:,.0f} ({d.stage}, {d.probability}%) "
                f"due {close_date}"
            )
        total_weighted = sum(d.amount * (d.probability / 100) for d in closing)
        lines.append(f"\nTotal pipeline: {sum(d.amount for d in closing):,.0f}")
        lines.append(f"Weighted pipeline: {total_weighted:,.0f}")
        return {"success": True, "message": "\n".join(lines), "data": [d.to_dict() for d in closing]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}", "data": []}


def pending_activities(params: dict, user_context: dict) -> dict:
    """AI skill: Show pending activities for the current user."""
    workspace_id = user_context.get("workspace_id")
    user_id = user_context.get("user_id")
    if not user_id:
        return {"success": False, "message": "User ID not available.", "data": []}
    try:
        from ..models import Activity
        result = Activity.find(
            workspace_id=workspace_id, assigned_to=user_id,
            status="pending", limit=50,
        )
        items = result.get("items", [])
        if not items:
            return {"success": True, "message": "No pending activities.", "data": []}
        lines = [f"Pending activities ({len(items)}):"]
        for a in items:
            due = a.due_date[:10] if a.due_date else "No due date"
            lines.append(f"  \u2022 [{a.activity_type}] {a.subject} \u2014 due {due}")
        return {"success": True, "message": "\n".join(lines), "data": [a.to_dict() for a in items]}
    except Exception as e:
        return {"success": False, "message": f"Failed: {e}", "data": []}


skills = {
    "find_contact": {
        "handler": find_contact,
        "description": "Search for a contact by name, email, or phone",
    },
    "list_my_leads": {
        "handler": list_my_leads,
        "description": "Show all leads assigned to me",
    },
    "deals_closing_this_week": {
        "handler": deals_closing_this_week,
        "description": "Shows deals with close date this week",
    },
    "pending_activities": {
        "handler": pending_activities,
        "description": "List incomplete activities for today",
    },
}
