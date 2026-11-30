import json
import logging
import re
from pathlib import Path

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User, ConversationMessage
from app.services.analytics import PopularityTracker, log_query
from app.services.responder import format_help

logger = logging.getLogger(__name__)
router = APIRouter()

DATA_DIR = Path(__file__).resolve().parents[2] / "data"

with open(DATA_DIR / "gmu_resources.json", encoding="utf-8") as f:
    RESOURCES = json.load(f)

tracker = PopularityTracker(str(DATA_DIR / "analytics.json"))

HELP_COMMANDS = {"help", "?", "topics", "list"}
STATS_COMMANDS = {"stats", "analytics", "popular"}
GREETINGS = {"hi", "hello", "hey", "howdy"}
GOODBYES = {"bye", "goodbye", "thanks", "thank", "thx"}

GREETING_REPLY = "Hi there. I'm the GMU Resource Assistant. Ask me anything about campus resources."
GOODBYE_REPLY = "Goodbye, and good luck this semester."
FALLBACK_REPLY = "I'm having trouble connecting right now. Please try again."


class ChatRequest(BaseModel):
    message: str = Field(
        ...,
        min_length=1,
        max_length=300,
        json_schema_extra={"example": "where do I get my transcript"},
    )


class ChatResponse(BaseModel):
    response: str
    intent: str | None = None
    confidence: float = 0.0
    link: str | None = None
    rag_used: bool = False


def is_small_talk(words, vocab):
    # short messages only, so "hi, where's the registrar" still reaches RAG
    return len(words) <= 3 and bool(words & vocab)


def load_conversation(db: Session, user_id: int) -> list[dict]:
    rows = (
        db.query(ConversationMessage)
        .filter(ConversationMessage.user_id == user_id)
        .order_by(ConversationMessage.date_created.desc(), ConversationMessage.id.desc())
        .limit(10)
        .all()
    )
    return [{"role": row.role, "content": row.content} for row in reversed(rows)]


def save_conversation(db: Session, user_id: int, message: str, response: str):
    db.add_all([
        ConversationMessage(user_id=user_id, role="user", content=message),
        ConversationMessage(user_id=user_id, role="assistant", content=response),
    ])
    db.commit()


@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # deferred so the embedding model loads on the first question, not at server start
    from app.services.rag import is_rag_enabled, semantic_rag_response

    message = request.message.strip()
    history = load_conversation(db, user.id)
    from app.services.conversation import prepare_conversation_context
    history = prepare_conversation_context(user.id, history, message)
    lowered = message.lower()
    words = set(re.findall(r"[a-z']+", lowered))

    if lowered in HELP_COMMANDS:
        response = format_help(RESOURCES)
        save_conversation(db, user.id, message, response)
        return ChatResponse(response=response, intent="help", confidence=100.0)

    if lowered in STATS_COMMANDS:
        response = tracker.format_report()
        save_conversation(db, user.id, message, response)
        return ChatResponse(response=response, intent="stats", confidence=100.0)

    if is_small_talk(words, GREETINGS):
        save_conversation(db, user.id, message, GREETING_REPLY)
        return ChatResponse(response=GREETING_REPLY, intent="greeting", confidence=100.0)

    if is_small_talk(words, GOODBYES):
        save_conversation(db, user.id, message, GOODBYE_REPLY)
        return ChatResponse(response=GOODBYE_REPLY, intent="goodbye", confidence=100.0)

    if is_rag_enabled():
        try:
            result = await semantic_rag_response(message, RESOURCES, history=history)
        except Exception:
            logger.exception("RAG pipeline failed for user %s", user.id)
            result = {}

        if result.get("response"):
            intent = result.get("intent")
            confidence = result.get("confidence", 0.0)

            tracker.record_hit(intent or "general")
            log_query(message, intent, confidence)

            save_conversation(db, user.id, message, result["response"])
            return ChatResponse(
                response=result["response"],
                intent=intent,
                confidence=confidence,
                link=result.get("link"),
                rag_used=True,
            )

    log_query(message, None, 0.0)
    save_conversation(db, user.id, message, FALLBACK_REPLY)
    return ChatResponse(response=FALLBACK_REPLY)