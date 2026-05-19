from ai.groq_client import groq_manager


class ChatSummarizer:

    def __init__(self):

        with open(
            "memory/prompts/summarization_prompt.txt",
            "r",
            encoding="utf-8"
        ) as f:

            self.summary_prompt = f.read()

    def summarize_chat(
        self,
        messages
    ):

        conversation = "\n".join([
            f"{msg['role']}: {msg['content']}"
            for msg in messages
        ])

        prompt_messages = [
            {
                "role": "system",
                "content": self.summary_prompt
            },
            {
                "role": "user",
                "content": conversation
            }
        ]

        response = groq_manager.generate_response(
            messages=prompt_messages,
            temperature=0.3,
            max_tokens=500
        )

        if not response["success"]:
            return None

        return response["content"]


chat_summarizer = ChatSummarizer()