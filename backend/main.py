from pathlib import Path
from uuid import uuid4

from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from ai.groq_client import groq_manager
from ai.memory_manager import memory_manager
from ai.retriever import information_retriever
from database.supabase import supabase_manager
from tools.image_tools import generate_image, edit_image


BASE_DIR = Path(__file__).resolve().parent
GENERATED_DIR = BASE_DIR / "generated"
UPLOADS_DIR = BASE_DIR / "uploads"

GENERATED_DIR.mkdir(parents=True, exist_ok=True)
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.mount(
    "/generated",
    StaticFiles(directory=str(GENERATED_DIR)),
    name="generated"
)

class ChatRequest(BaseModel):
    message: str
    session_id: str | None = None


class TitleRequest(BaseModel):
    message: str


def detect_emotion(message: str) -> str:
    """
    Lightweight fallback emotion detector.
    The previous implementation referenced a missing helper, so keep this
    simple and deterministic until a richer model-backed version is restored.
    """

    text = message.lower()

    if any(word in text for word in ("angry", "mad", "frustrated", "annoyed", "upset")):
        return "frustrated"
    if any(word in text for word in ("sad", "down", "depressed", "lonely", "hurt")):
        return "sad"
    if any(word in text for word in ("excited", "happy", "great", "awesome", "love")):
        return "positive"
    if any(word in text for word in ("confused", "unclear", "unsure", "help", "stuck")):
        return "confused"

    return "neutral"


def build_messages(session_id: str, user_message: str):
    information_context = information_retriever.load_information_files()
    chat_history = memory_manager.load_chat_history(session_id)

    safe_history = [
        {
            "role": message.get("role", "user"),
            "content": message.get("content", ""),
        }
        for message in chat_history
        if message.get("role") and message.get("content")
    ]

    emotion = detect_emotion(user_message)

    messages = [{
        "role": "system",
        "content": f"""
        You are a helpful AI assistant.

        User emotion: {emotion}

        Context:
        {information_context}

        Memories:
        {memory_manager.retrieve_memories(user_message, top_k=2)}
        """.strip()
    }]

    messages.extend(safe_history)
    messages.append({
        "role": "user",
        "content": user_message
    })

    return messages


@app.get("/")
def home():
    return {
        "status": "running"
    }


@app.post("/chat")
def chat(request: ChatRequest):

    session_id = request.session_id or str(uuid4())
    user_message = request.message

    memory_manager.save_chat_message(
        session_id=session_id,
        role="user",
        content=user_message
    )

    supabase_manager.save_message(
        session_id=session_id,
        role="user",
        content=user_message
    )

    memory_manager.process_memory(
        user_message
    )

    messages = build_messages(session_id, user_message)

    response = groq_manager.generate_response(
        messages=messages
    )

    assistant_message = response.get(
        "content",
        "Error generating response."
    )

    memory_manager.save_chat_message(
        session_id=session_id,
        role="assistant",
        content=assistant_message
    )

    supabase_manager.save_message(
        session_id=session_id,
        role="assistant",
        content=assistant_message
    )

    return {
        "session_id": session_id,
        "response": assistant_message,
        "model": response.get("model")
    }


@app.post("/chat/stream")
def chat_stream(request: ChatRequest):

    session_id = request.session_id or str(uuid4())
    user_message = request.message

    memory_manager.save_chat_message(
        session_id=session_id,
        role="user",
        content=user_message
    )

    supabase_manager.save_message(
        session_id=session_id,
        role="user",
        content=user_message
    )

    memory_manager.process_memory(user_message)

    messages = build_messages(session_id, user_message)

    def generate():
        full_response = ""

        stream = groq_manager.generate_response_stream(
            messages=messages
        )

        for token in stream:
            full_response += token
            yield f"data: {token}\n\n"

        yield "data: [DONE]\n\n"

        # Save complete response after streaming finishes
        memory_manager.save_chat_message(
            session_id=session_id,
            role="assistant",
            content=full_response
        )

        supabase_manager.save_message(
            session_id=session_id,
            role="assistant",
            content=full_response
        )

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        }
    )


@app.post("/title")
def generate_title(request: TitleRequest):

    messages = [
        {
            "role": "system",
            "content": (
                "You generate short, descriptive chat titles. "
                "Given the user's first message, reply with ONLY a title — "
                "3 to 5 words, title case, no punctuation, no quotes. "
                "Examples: Fix Python Import Error, Plan Trip to Tokyo, "
                "Explain Transformer Architecture, Write Cover Letter."
            )
        },
        {
            "role": "user",
            "content": request.message
        }
    ]

    response = groq_manager.generate_response(
        messages=messages
    )

    title = response.get("content", "New Chat").strip().strip('"').strip("'")

    return {
        "title": title
    }

class ImageRequest(BaseModel):
    prompt: str


@app.post("/generate-image")
async def text_to_image(data: ImageRequest):

    image_path = generate_image(data.prompt)

    filename = Path(image_path).name

    return {
        "image": f"http://127.0.0.1:8000/generated/{filename}"
    }


@app.post("/edit-image")
async def image_to_image(
    prompt: str = Form(...),
    file: UploadFile = File(...)
):

    upload_path = UPLOADS_DIR / file.filename

    with open(upload_path, "wb") as buffer:
        buffer.write(await file.read())

    image_path = edit_image(
        prompt,
        str(upload_path)
    )

    filename = Path(image_path).name

    return {
        "image": f"http://127.0.0.1:8000/generated/{filename}"
    }
