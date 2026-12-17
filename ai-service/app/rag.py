import logging
import re
from pathlib import Path
import urllib.parse
from langchain_text_splitters import RecursiveCharacterTextSplitter
import psycopg
from .settings import settings

logger = logging.getLogger(__name__)

PDF_POLICY_PATH = Path(__file__).resolve().parent / "Return-Refund-&-Cancellation-Policy.pdf"
PDF_POLICY_TITLE = "Return, Refund & Cancellation Policy"

DEFAULT_POLICY_TITLE = "Return, Refund & Cancellation Policy"
DEFAULT_POLICY_CONTENT = (
    "ShopSmart Return, Refund & Cancellation Policy:\n\n"
)

LEGACY_POLICY_TITLES = [
    "ShopSmart Return and Refund Policy",
    "ShopSmart Return & Refund Policy",
]

def extract_pdf_text(pdf_path: Path) -> tuple[str, str]:
    if not pdf_path.is_file():
        return "", f"PDF file not found at: {pdf_path}"
    try:
        from pypdf import PdfReader
        reader = PdfReader(str(pdf_path))
        pages = [page.extract_text() or "" for page in reader.pages]
        text = "\n\n".join(t.strip() for t in pages if t.strip())
        if text:
            return text, f"pypdf ({len(reader.pages)} pages)"
    except ImportError:
        try:
            import PyPDF2
            reader = PyPDF2.PdfReader(str(pdf_path))
            pages = [page.extract_text() or "" for page in reader.pages]
            text = "\n\n".join(t.strip() for t in pages if t.strip())
            if text:
                return text, f"PyPDF2 ({len(reader.pages)} pages)"
        except Exception as exc:
            logger.warning("PyPDF2 extraction failed: %s", exc)
    except Exception as exc:
        logger.warning("pypdf extraction failed: %s", exc)
    return "", "Could not extract text from PDF. Ensure 'pypdf' is installed: run 'pip install pypdf'"

def ingest_policy_pdf(force: bool = False) -> dict:
    if not PDF_POLICY_PATH.is_file():
        return {"success": False, "error": f"PDF file not found at {PDF_POLICY_PATH}", "chunks_created": 0}

    with psycopg.connect(settings.database_url, autocommit=True) as conn:
        for legacy_title in LEGACY_POLICY_TITLES:
            conn.execute("DELETE FROM knowledge_chunks WHERE title = %s", (legacy_title,))
        if not force:
            existing = conn.execute(
                "SELECT 1 FROM knowledge_chunks WHERE title = %s LIMIT 1", (PDF_POLICY_TITLE,)
            ).fetchone()
            if existing:
                return {"success": True, "message": "Already ingested", "chunks_created": 0}
        else:
            conn.execute("DELETE FROM knowledge_chunks WHERE title = %s", (PDF_POLICY_TITLE,))

    text, engine_info = extract_pdf_text(PDF_POLICY_PATH)
    if not text.strip():
        logger.error("Could not extract text from %s: %s", PDF_POLICY_PATH, engine_info)
        return {"success": False, "error": engine_info, "chunks_created": 0}

    count = ingest_text(PDF_POLICY_TITLE, text)
    return {"success": True, "engine": engine_info, "characters": len(text), "chunks_created": count}

def _create_database_if_missing() -> None:
    parsed = urllib.parse.urlsplit(settings.database_url)
    db_name = parsed.path.lstrip("/")
    if not db_name:
        return
    maintenance_url = urllib.parse.urlunsplit(
        (parsed.scheme, parsed.netloc, "postgres", parsed.query, parsed.fragment)
    )
    try:
        with psycopg.connect(maintenance_url, autocommit=True) as conn:
            exists = conn.execute(
                "SELECT 1 FROM pg_database WHERE datname = %s", (db_name,)
            ).fetchone()
            if not exists:
                conn.execute(f'CREATE DATABASE "{db_name}"')
    except Exception:
        pass

def ensure_table():
    try:
        with psycopg.connect(settings.database_url, autocommit=True) as conn:
            try:
                conn.execute("CREATE EXTENSION IF NOT EXISTS vector")
            except Exception:
                pass
            conn.execute("""
                CREATE TABLE IF NOT EXISTS knowledge_chunks (
                    id BIGSERIAL PRIMARY KEY,
                    title TEXT NOT NULL,
                    content TEXT NOT NULL,
                    created_at TIMESTAMPTZ DEFAULT NOW()
                )
            """)
            for legacy_title in LEGACY_POLICY_TITLES:
                conn.execute("DELETE FROM knowledge_chunks WHERE title = %s", (legacy_title,))

            existing = conn.execute(
                "SELECT 1 FROM knowledge_chunks WHERE title = %s LIMIT 1", (PDF_POLICY_TITLE,)
            ).fetchone()
            if not existing:
                ingest_policy_pdf(force=True)
    except Exception as exc:
        if 'does not exist' in str(exc):
            _create_database_if_missing()
            try:
                with psycopg.connect(settings.database_url, autocommit=True) as conn:
                    try:
                        conn.execute("CREATE EXTENSION IF NOT EXISTS vector")
                    except Exception:
                        pass
                    conn.execute("""
                        CREATE TABLE IF NOT EXISTS knowledge_chunks (
                            id BIGSERIAL PRIMARY KEY,
                            title TEXT NOT NULL,
                            content TEXT NOT NULL,
                            created_at TIMESTAMPTZ DEFAULT NOW()
                        )
                    """)
                    for legacy_title in LEGACY_POLICY_TITLES:
                        conn.execute("DELETE FROM knowledge_chunks WHERE title = %s", (legacy_title,))
                    existing = conn.execute(
                        "SELECT 1 FROM knowledge_chunks WHERE title = %s LIMIT 1", (PDF_POLICY_TITLE,)
                    ).fetchone()
                    if not existing:
                        ingest_policy_pdf(force=True)
                return
            except Exception as retry_exc:
                exc = retry_exc
        logger.warning("Could not initialize database knowledge_chunks table: %s", exc)

def ingest_text(title:str,content:str):
    ensure_table()
    splitter=RecursiveCharacterTextSplitter(chunk_size=700,chunk_overlap=100)
    chunks=splitter.split_text(content)
    with psycopg.connect(settings.database_url, autocommit=True) as conn:
        conn.executemany(
             "INSERT INTO knowledge_chunks (title, content) VALUES (%s, %s)",
             [(title, chunk) for chunk in chunks]
        )
    return len(chunks)


    
def search_text(query: str, limit: int = 4) -> list[dict]:
    clean_query = re.sub(r'[^\w\s]', ' ', query.lower())
    stop_words = {
        "what", "is", "the", "a", "an", "and", "or", "in", "on", "at",
        "to", "for", "of", "with", "by", "how", "can", "do", "does", "i", "my", "this", "tell", "about", "me"
    }
    generic_terms = {"policy", "rules", "rule", "terms", "condition", "conditions", "shopsmart"}

    terms = [term for term in clean_query.split() if len(term) > 2 and term not in stop_words]
    if not terms:
        terms = [term for term in clean_query.split() if len(term) > 2]
    if not terms:
        return []

    expanded_terms = []
    for term in terms:
        expanded_terms.append(term)
        if term.startswith("cancel"):
            expanded_terms.extend(["cancel", "cancellation", "cancelled", "canceling"])
        elif term.startswith("return"):
            expanded_terms.extend(["return", "returned", "returns", "returning"])
        elif term.startswith("refund"):
            expanded_terms.extend(["refund", "refunded", "refunds", "refunding"])
        elif term.startswith("ship") or term.startswith("deliver"):
            expanded_terms.extend(["ship", "shipped", "shipping", "deliver", "delivered", "delivery"])
    expanded_terms = list(dict.fromkeys(expanded_terms))
    specific_terms = [t for t in expanded_terms if t not in generic_terms]

    ensure_table()
    try:
        with psycopg.connect(settings.database_url) as conn:
            rows = conn.execute(
                "SELECT title, content FROM knowledge_chunks ORDER BY created_at DESC LIMIT 200"
            ).fetchall()
    except Exception as exc:
        logger.warning("Database query failed in search_text: %s", exc)
        return []
    scored = []
    for title, content in rows:
        combined = f"{title} {content}".lower()
        title_lower = title.lower()

        specific_matches = sum(combined.count(t) for t in specific_terms)
        generic_matches = sum(combined.count(t) for t in expanded_terms if t in generic_terms)

        # If the user asked about a specific concept (e.g., cancellation), require matching that concept
        if specific_terms and specific_matches == 0:
            continue

        score = (specific_matches * 5) + generic_matches
        score += sum(title_lower.count(t) * 10 for t in specific_terms)
        if score > 0:
            scored.append((score, title, content))
    scored.sort(key=lambda x: x[0], reverse=True)
    return [{"title": title, "content": content} for _, title, content in scored[:limit]]