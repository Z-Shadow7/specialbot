import os
import time
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

client = Groq(
    api_key=os.getenv("GROQ_API_KEY")
)

MODELS = [
    "llama-3.3-70b-versatile",
    "openai/gpt-oss-120b",
    "llama-3.1-8b-instant"
]


class GroqModelManager:

    def __init__(self):
        self.current_model_index = 0

    def get_current_model(self):
        return MODELS[self.current_model_index]

    def switch_model(self):
        self.current_model_index = (
            self.current_model_index + 1
        ) % len(MODELS)

    def generate_response(
        self,
        messages,
        temperature=0.7,
        max_tokens=1024,
        retries=3
    ):

        attempts = 0

        while attempts < retries:

            model = self.get_current_model()

            try:

                print(f"[INFO] Using model: {model}")

                response = client.chat.completions.create(
                    model=model,
                    messages=messages,
                    temperature=temperature,
                    max_tokens=max_tokens
                )

                return {
                    "success": True,
                    "model": model,
                    "content": response.choices[0].message.content
                }

            except Exception as e:

                error_message = str(e).lower()

                print(f"[ERROR] {error_message}")

                if (
                    "rate limit" in error_message
                    or "429" in error_message
                    or "capacity" in error_message
                ):

                    print(
                        f"[INFO] Switching model..."
                    )

                    self.switch_model()

                    attempts += 1

                    time.sleep(1)

                else:

                    return {
                        "success": False,
                        "error": str(e)
                    }

        return {
            "success": False,
            "error": "All models failed."
        }

    def generate_response_stream(
        self,
        messages,
        temperature=0.7,
        max_tokens=1024,
        retries=3
    ):
        """Yields text tokens one by one for streaming, with model fallback."""

        attempts = 0

        while attempts < retries:

            model = self.get_current_model()

            try:

                print(f"[INFO] Streaming with model: {model}")

                stream = client.chat.completions.create(
                    model=model,
                    messages=messages,
                    temperature=temperature,
                    max_tokens=max_tokens,
                    stream=True,
                )

                for chunk in stream:
                    token = chunk.choices[0].delta.content
                    if token is not None:
                        yield token

                return  # stream completed successfully

            except Exception as e:

                error_message = str(e).lower()

                print(f"[ERROR] {error_message}")

                if (
                    "rate limit" in error_message
                    or "429" in error_message
                    or "capacity" in error_message
                ):

                    print("[INFO] Switching model...")

                    self.switch_model()

                    attempts += 1

                    time.sleep(1)

                else:

                    yield f"\n\n[Error: {str(e)}]"

                    return

        yield "\n\n[Error: All models failed.]"


groq_manager = GroqModelManager()