import os

from memory.embeddings import embedding_model
from memory.faiss_store import faiss_memory


class InformationIngestor:

    def __init__(self):

        self.information_path = (
            "memory/information"
        )

    def ingest_information(self):

        for root, _, files in os.walk(
            self.information_path
        ):

            for file in files:

                if not file.endswith((
                    ".txt",
                    ".md"
                )):
                    continue

                file_path = os.path.join(
                    root,
                    file
                )

                try:

                    with open(
                        file_path,
                        "r",
                        encoding="utf-8"
                    ) as f:

                        content = f.read().strip()

                    if not content:
                        continue

                    chunks = self.chunk_text(content)

                    for chunk in chunks:

                        embedding = embedding_model.encode(
                            chunk
                        )

                        metadata = {
                            "text": chunk,
                            "source": file,
                            "type": "information"
                        }

                        faiss_memory.add_memory(
                            embedding,
                            metadata
                        )

                    print(
                        f"[INFO] Ingested: {file}"
                    )

                except Exception as e:

                    print(
                        f"[ERROR] {file}: {e}"
                    )

    def chunk_text(
        self,
        text,
        chunk_size=500
    ):

        words = text.split()

        chunks = []

        for i in range(
            0,
            len(words),
            chunk_size
        ):

            chunk = " ".join(
                words[i:i + chunk_size]
            )

            chunks.append(chunk)

        return chunks


information_ingestor = InformationIngestor()