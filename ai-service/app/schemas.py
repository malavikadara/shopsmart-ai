from pydantic import BaseModel, Field, model_validator
from typing import Any, Literal


class ChatRequest(BaseModel):
    messages: str = Field(min_length=1, max_length=4000)
    customer_token: str | None = None

    @model_validator(mode="before")
    @classmethod
    def normalize_input(cls, data: Any) -> Any:
        if isinstance(data, dict):
            # Support 'message', 'question', or 'prompt' if 'messages' is not supplied
            raw = data.get("messages") or data.get("message") or data.get("question") or data.get("prompt")
            if isinstance(raw, list):
                # Extract content if frontend passed OpenAI-style [{"role": "user", "content": "..."}]
                last_msg = raw[-1] if raw else ""
                data["messages"] = last_msg.get("content", "") if isinstance(last_msg, dict) else str(last_msg)
            elif raw is not None:
                data["messages"] = str(raw)
        return data

class ChatResponse(BaseModel):
    response:str
    mode:Literal["llm","local-fallback"]
    sources:list[str]=[]

class IngestRequest(BaseModel):
    title:str
    content:str=Field(min_length=20)
