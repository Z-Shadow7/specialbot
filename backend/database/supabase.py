import os
from dotenv import load_dotenv
from supabase import create_client, Client

load_dotenv()


class SupabaseManager:

    def __init__(self):

        self.url = os.getenv("SUPABASE_URL")
        self.key = os.getenv("SUPABASE_KEY")

        self.client: Client = create_client(
            self.url,
            self.key
        )

    def save_message(
        self,
        session_id,
        role,
        content
    ):

        data = {
            "session_id": session_id,
            "role": role,
            "content": content
        }

        response = self.client.table(
            "messages"
        ).insert(data).execute()

        return response

    def load_messages(
        self,
        session_id
    ):

        response = self.client.table(
            "messages"
        ).select("*").eq(
            "session_id",
            session_id
        ).execute()

        return response.data

    def save_memory(
        self,
        memory_data
    ):

        response = self.client.table(
            "memories"
        ).insert(memory_data).execute()

        return response

    def load_memories(self):

        response = self.client.table(
            "memories"
        ).select("*").execute()

        return response.data


supabase_manager = SupabaseManager()