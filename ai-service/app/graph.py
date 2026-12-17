import json
import logging
import re
import urllib.error
import urllib.request
from typing import TypedDict
from langgraph.graph import StateGraph, END
from .settings import settings

logger = logging.getLogger(__name__)

class SupportState(TypedDict):
    question: str
    customer_token: str
    context: str
    order_info: str
    answer: str

def fetch_order_details(question: str, token: str) -> str:
    q_lower = question.lower()
    
    # Detect specific order numbers (e.g., #2, order 2, order #2)
    order_id_matches = re.findall(r'(?:order\s*#?|#)\s*(\d+)', q_lower)
    
    # Detect general tracking/order status intent
    tracking_keywords = [
        "track", "tracking", "order status", "status of", "where is my", 
        "where's my", "package", "shipment", "delivery", "my order", 
        "my orders", "past order", "order history", "items i bought"
    ]
    is_tracking_intent = any(kw in q_lower for kw in tracking_keywords)

    # If the user is asking general policy questions without tracking intent, do not fetch orders
    if not is_tracking_intent and not order_id_matches:
        return ""

    if not token:
        return (
            "AUTHENTICATION_REQUIRED: The customer is not logged in. "
            "Inform them that to view and track their orders, they must sign in to their ShopSmart account."
        )

    # Try common Django REST endpoints: /api/orders/ and /orders/
    endpoints = [
        f"{settings.django_url.rstrip('/')}/api/orders/",
        f"{settings.django_url.rstrip('/')}/orders/",
    ]
    orders = None
    last_error = None

    for endpoint in endpoints:
        try:
            req = urllib.request.Request(
                endpoint,
                headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
            )
            with urllib.request.urlopen(req, timeout=5) as response:
                data = json.loads(response.read().decode())
                if isinstance(data, dict):
                    orders = data.get("results", [])
                elif isinstance(data, list):
                    orders = data
                break
        except urllib.error.HTTPError as http_err:
            last_error = f"HTTP {http_err.code} on {endpoint}"
            if http_err.code in (401, 403):
                return "AUTHENTICATION_EXPIRED: The customer's session or token is expired/invalid. Advise them to log out and log back in."
            if http_err.code != 404:
                break
        except Exception as exc:
            last_error = str(exc)

    if orders is None:
        logger.warning("Order retrieval failed: %s", last_error)
        return f"Unable to fetch live order details at this moment: {last_error}"

    if not orders:
        return "Customer has no placed orders in their account history."

    if order_id_matches:
        matched = [o for o in orders if str(o.get("id")) in order_id_matches]
        if matched:
            orders = matched
        else:
            available_ids = ", ".join(f"#{o.get('id')}" for o in orders if o.get("id")) or "none"
            return f"ORDER_NOT_FOUND: Order #{', #'.join(order_id_matches)} was not found in their account. Available orders: {available_ids}."

    lines = []
    for o in orders[:5]:
        items_desc = ", ".join(
            f"{i.get('product_name', 'Item')} x{i.get('quantity', 1)}"
            for i in o.get("items", [])
        )
        lines.append(
            f"- Order #{o.get('id')}: Status: {o.get('status')}, "
            f"Total: ${o.get('total_amount')}, Date: {o.get('created_at', '')[:10]}, "
            f"Items: [{items_desc}]"
        )
    return "\n".join(lines)

def retrieve_node(state: SupportState) -> dict:
    from .rag import search_text
    hits = search_text(state["question"])
    context = "\n\n".join(f"Source: {h['title']}\n{h['content']}" for h in hits)
    order_info = fetch_order_details(state["question"], state.get("customer_token", ""))
    return {"context": context, "order_info": order_info}

def response_node(state: SupportState) -> dict:
    from .llm import answer_system
    return {
        "answer": answer_system(
            state["question"],
            state.get("context", ""),
            state.get("order_info", "")
        )
    }

builder = StateGraph(SupportState)
builder.add_node("retrieve", retrieve_node)
builder.add_node("respond", response_node)
builder.set_entry_point("retrieve")
builder.add_edge("retrieve", "respond")
builder.add_edge("respond", END)
support_graph = builder.compile()
