import logging
from .settings import settings
from langchain_groq import ChatGroq
from langchain_core.messages import SystemMessage, HumanMessage

logger = logging.getLogger(__name__)

def answer_system(question: str, context: str, order_info: str = ""):
    groq_error = None
    if settings.groq_api_key:
        try:
            model = ChatGroq(model=settings.groq_model, api_key=settings.groq_api_key, temperature=0.2)
            result = model.invoke([
                SystemMessage(content=(
                    "You are ShopSmart's customer support assistant. Use the supplied policy context "
                    "and customer order information when relevant.\n"
                    "- Answer questions about returns, refunds, shipping policies, and products accurately.\n"
                    "- If tracking an order, provide the exact status and items from the Customer Order Information.\n"
                    "- If Customer Order Information indicates authentication is required or expired, inform the customer to sign in to their account.\n"
                    "- If Customer Order Information indicates an order was not found, clearly state that the order was not found in their account and list their available order IDs if present.\n"
                    "- Do not invent order status, approve refunds, or claim an action was completed.\n"
                    "- If context is insufficient, politely clarify or ask for their order reference.\n\n"
                    f"Policy context:\n{context or 'No matching policy documents found.'}\n\n"
                    f"Customer order information:\n{order_info or 'No customer order details available.'}"
                )),
                HumanMessage(content=question),
            ])
            return str(result.content), "llm"
        except Exception as exc:
            groq_error = f"Groq invocation failed ({type(exc).__name__}: {exc})"
            logger.error(groq_error)
    else:
        groq_error = "GROQ_API_KEY is missing or empty in environment"

    # Local Fallback when LLM is offline or no GROQ_API_KEY is supplied
    parts = []
    if context:
        parts.append(f"ShopSmart Policy:\n{context}")
    if order_info:
        parts.append(f"Customer Order Information:\n{order_info}")

    error_tag = f"\n\n[Diagnosis: {groq_error}]" if groq_error else ""
    if parts:
        return (
            "\n\n".join(parts) + f"\n\n(Local retrieval response){error_tag}",
            "local-fallback",
        )

    return (
        "I can help with orders, returns, refunds and product questions. "
        f"For policy questions, check our Return Policy. For order status, please sign in and provide your order ID.{error_tag}",
        "local-fallback",
    )