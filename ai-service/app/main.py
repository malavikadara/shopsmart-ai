from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from .schemas import ChatRequest, ChatResponse, IngestRequest
from .rag import ingest_text, search_text, ensure_table
from .settings import settings
from .graph import support_graph
from .llm import answer_system

@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_table()
    yield

app = FastAPI(
    title="ShopSmart AI Service",
    version="1.0.0",
    description="RAG-powered customer support and agent workflow API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173", "http://127.0.0.1:5173",
        "http://localhost:3000", "http://127.0.0.1:3000",
        "http://localhost:8000", "http://127.0.0.1:8000",
        "http://localhost:8001", "http://127.0.0.1:8001",

    ],
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {"service": "ShopSmart AI", "docs": "/docs"}

@app.get("/health")
def health():
    key = settings.groq_api_key
    masked_key = f"{key[:6]}...{key[-4:]}" if len(key) > 10 else ("Configured" if key else "Missing")
    return {
        "status": "ok",
        "service": "ai-service",
        "groq_configured": bool(key),
        "groq_key_preview": masked_key,
        "groq_model": settings.groq_model,
    }

@app.post("/api/chat", response_model=ChatResponse)
def chat(payload: ChatRequest):
    try:
        result = support_graph.invoke({
            "question": payload.messages,
            "customer_token": payload.customer_token or "",
            "context": "",
            "order_info": "",
            "answer": ""
        })
        hits = search_text(payload.messages)
        answer_text, mode = result["answer"] if isinstance(result["answer"], tuple) else (result["answer"], "local-fallback")
        return ChatResponse(response=answer_text, mode=mode, sources=list(dict.fromkeys(h["title"] for h in hits)))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Chat workflow failed: {exc}")

@app.post("/api/knowledge/ingest")
def ingest(payload: IngestRequest): 
    try:
        count = ingest_text(payload.title, payload.content)
        return {"title": payload.title, "chunks_created": count}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

@app.post("/api/knowledge/sync-policy-pdf")
def sync_policy_pdf():
    from .rag import ingest_policy_pdf
    try:
        result = ingest_policy_pdf(force=True)
        if not result.get("success"):
            raise HTTPException(status_code=400, detail=result.get("error"))
        return result
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))