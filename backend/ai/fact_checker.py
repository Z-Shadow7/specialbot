import json
from ai.groq_client import groq_manager


class MemoryClassifier:

    def __init__(self):

        with open(
            "memory/prompts/memory_decision_prompt.txt",
            "r",
            encoding="utf-8"
        ) as f:

            self.memory_prompt = f.read()

    def classify_memory(self, user_message):

        messages = [
            {
                "role": "system",
                "content": self.memory_prompt
            },
            {
                "role": "user",
                "content": user_message
            }
        ]

        response = groq_manager.generate_response(
            messages=messages,
            temperature=0.2,
            max_tokens=200
        )

        if not response["success"]:
            return {
                "store": False,
                "importance": 0,
                "category": "unknown",
                "summary": ""
            }

        content = response["content"]

        try:

            result = json.loads(content)

            return result

        except Exception:

            return {
                "store": False,
                "importance": 0,
                "category": "unknown",
                "summary": ""
            }


memory_classifier = MemoryClassifier()