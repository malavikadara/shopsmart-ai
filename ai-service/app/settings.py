import logging
import os
import urllib.parse
from pathlib import Path
from dotenv import load_dotenv
from pydantic import field_validator
from pydantic_settings import BaseSettings

logger = logging.getLogger(__name__)

APP_DIR = Path(__file__).resolve().parent
SERVICE_DIR = APP_DIR.parent
ROOT_DIR = SERVICE_DIR.parent

CANDIDATE_ENV_FILES = [
    ROOT_DIR / ".env",
    SERVICE_DIR / ".env",
    APP_DIR / ".env",
    Path.cwd() / ".env",
    Path.cwd() / "ai-service" / ".env",
]

for env_candidate in CANDIDATE_ENV_FILES:
    if env_candidate.is_file():
        load_dotenv(env_candidate, override=True)

def encode_db_url(url: str) -> str:
    if not url:
        return ""
    if url.count("@") > 1 and "://" in url:
        scheme, rest = url.split("://", 1)
        userinfo, hostinfo = rest.rsplit("@", 1)
        if ":" in userinfo:
            user, password = userinfo.split(":", 1)
            return f"{scheme}://{urllib.parse.quote_plus(user)}:{urllib.parse.quote_plus(password)}@{hostinfo}"
    return url

def build_default_database_url() -> str:
    db_url = os.getenv("DATABASE_URL", "")
    if db_url:
        return encode_db_url(db_url)

    # Build from individual env vars if DATABASE_URL is not provided
    db_user = os.getenv("DB_USER", "shopsmart_user")
    db_pass = os.getenv("DB_PASSWORD", "shopsmart@123")
    db_host = os.getenv("DB_HOST", "localhost")
    db_port = os.getenv("DB_PORT", "5432")
    db_name = os.getenv("DB_NAME", "shopsmart_db")

    encoded_user = urllib.parse.quote_plus(db_user)
    encoded_pass = f":{urllib.parse.quote_plus(db_pass)}" if db_pass else ""
    return f"postgresql://{encoded_user}{encoded_pass}@{db_host}:{db_port}/{db_name}"

class Settings(BaseSettings):
    database_url: str = build_default_database_url()

    @field_validator("database_url", mode="before")
    @classmethod
    def sanitize_database_url(cls, v: str) -> str:
        return encode_db_url(v or build_default_database_url())

    groq_api_key: str = (
        os.getenv("GROQ_API_KEY")
        or os.getenv("groq_api_key")
        or ""
    ).strip().strip('"').strip("'")

    groq_model: str = (
    os.getenv("GROQ_MODEL")
    or os.getenv("groq_model")
    or "openai/gpt-oss-20b"
).strip().strip('"').strip("'")

    django_url: str = os.getenv(
    "DJANGO_URL",
    "http://localhost:8000"
)

settings = Settings()
