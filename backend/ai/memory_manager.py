import os
import json
import uuid
from datetime import datetime

from ai.fact_checker import memory_classifier
from memory.embeddings import embedding_model
from memory.faiss_store import faiss_memory
from database.supabase import supabase_manager


class MemoryManager:

    def __init__(self):

        self.history_path = (
            "memory/chat_history/sessions"
        )

        os.makedirs(
            self.history_path,
            exist_ok=True
        )

    def save_chat_message(
        self,
        session_id,
        role,
        content
    ):

        session_file = os.path.join(
            self.history_path,
            f"{session_id}.json"
        )

        messages = []

        if os.path.exists(session_file):

            with open(
                session_file,
                "r",
                encoding="utf-8"
            ) as f:

                messages = json.load(f)

        messages.append({
            "role": role,
            "content": content,
            "timestamp": str(datetime.now())
        })

        with open(
            session_file,
            "w",
            encoding="utf-8"
        ) as f:

            json.dump(
                messages,
                f,
                indent=4,
                ensure_ascii=False
            )

    def load_chat_history(
        self,
        session_id
    ):

        session_file = os.path.join(
            self.history_path,
            f"{session_id}.json"
        )

        if not os.path.exists(session_file):
            return []

        with open(
            session_file,
            "r",
            encoding="utf-8"
        ) as f:

            return json.load(f)

    def process_memory(
    self,
    user_message
    ):

        result = memory_classifier.classify_memory(
            user_message
        )

        if not result["store"]:
            return result

        summary = result["summary"]

        query_embedding = embedding_model.encode(
            summary
        )

        existing_memories = faiss_memory.search_memory(
            query_embedding,
            top_k=3
        )

        for memory in existing_memories:

            similarity_text = memory["text"].lower()
            new_text = summary.lower()

            if similarity_text == new_text:

                print("[INFO] Duplicate memory skipped.")

                return result

            if (
                memory["category"] == result["category"]
                and result["importance"] >= memory.get(
                    "importance",
                    0
                )
            ):

                if len(new_text.split()) > len(
                    similarity_text.split()
                ):

                    print("[INFO] Updating memory.")

                    faiss_memory.delete_memory(
                        memory["id"]
                    )

                    break

        memory_id = str(uuid.uuid4())

        embedding = embedding_model.encode(
            summary
        )

        metadata = {
            "id": memory_id,
            "text": summary,
            "category": result["category"],
            "importance": result["importance"],
            "created_at": str(datetime.now())
        }

        faiss_memory.add_memory(
            embedding,
            metadata
        )

        supabase_manager.save_memory({
            "id": memory_id,
            "text": summary,
            "category": result["category"],
            "importance": result["importance"]
        })

        return result

    def retrieve_memories(
        self,
        query,
        top_k=2
    ):

        query_embedding = embedding_model.encode(
            query
        )

        memories = faiss_memory.search_memory(
            query_embedding,
            top_k=top_k
        )

        return memories


memory_manager = MemoryManager()