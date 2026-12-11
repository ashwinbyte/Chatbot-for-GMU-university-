import logging
import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.auth import router as auth_router
from app.routes.chat import router as chat_router
from app.routes.stats import router as stats_router

load_dotenv()

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO"),
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)

# comma-separated, e.g. "https://gmu-chatbot.vercel.app,http://localhost:5173"
allowed_origins = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
]

app = FastAPI(
    title="GMU Resource Chatbot API",
    description="Answers questions about GMU campus resources using RAG.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth_router)
app.include_router(chat_router)
app.include_router(stats_router)


@app.get("/")
def health():
    # imported here so the server starts without loading the vector store
    from app.services.embeddings import is_vector_db_ready
    from app.services.rag import is_rag_enabled

    return {
        "status": "online",
        "rag_enabled": is_rag_enabled(),
        "vector_db": is_vector_db_ready(),
    }