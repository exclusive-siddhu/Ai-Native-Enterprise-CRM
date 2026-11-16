from typing import Dict, List, Set
from app.models.user import UserRole

# Whitelist of tools permitted per agent
AGENT_TOOL_PERMISSIONS: Dict[str, Set[str]] = {
    "crm_coordinator": {
        "lead_intelligence_tool",
        "customer_intelligence_tool",
        "sales_intelligence_tool",
        "knowledge_search_tool",
        "propose_followup",
        "propose_lead_status",
    },
    "lead_intelligence": {
        "get_leads",
        "get_lead_details",
        "get_lead_score",
    },
    "customer_intelligence": {
        "get_customer",
        "get_customer_timeline",
        "get_churn_risk",
    },
    "sales_intelligence": {
        "get_opportunities",
        "get_delayed_deals",
        "draft_followup_plan",
    },
    "knowledge_agent": {
        "search_customer_documents",
        "mcp_knowledge_lookup",
    },
}

# Role permissions for tools
ROLE_TOOL_RESTRICTIONS: Dict[UserRole, Set[str]] = {
    UserRole.ADMIN: set(),  # No restrictions
    UserRole.MANAGER: set(),  # No restrictions
    UserRole.SALES_REP: {
        # Sales reps cannot call sensitive admin operations
        "delete_record",
        "approve_proposal",
    }
}


def is_tool_allowed(agent_name: str, tool_name: str, user_role: UserRole) -> bool:
    """Validate whether an agent and calling user role are authorized to invoke a tool."""
    agent_tools = AGENT_TOOL_PERMISSIONS.get(agent_name, set())
    if tool_name not in agent_tools:
        return False

    restricted = ROLE_TOOL_RESTRICTIONS.get(user_role, set())
    if tool_name in restricted:
        return False

    return True
