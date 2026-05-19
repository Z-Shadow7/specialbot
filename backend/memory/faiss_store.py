import os
import faiss
import pickle
import numpy as np


FAISS_PATH = "memory/faiss"

os.makedirs(FAISS_PATH, exist_ok=True)


class FaissMemory:

    def __init__(self):

        self.dimension = 384

        self.index_path = os.path.join(
            FAISS_PATH,
            "memory.index"
        )

        self.metadata_path = os.path.join(
            FAISS_PATH,
            "metadata.pkl"
        )

        self.index = self.load_or_create_index()

        self.metadata = self.load_metadata()

    def load_or_create_index(self):

        if os.path.exists(self.index_path):

            return faiss.read_index(
                self.index_path
            )

        index = faiss.IndexFlatL2(
            self.dimension
        )

        faiss.write_index(
            index,
            self.index_path
        )

        return index

    def load_metadata(self):

        if os.path.exists(self.metadata_path):

            with open(
                self.metadata_path,
                "rb"
            ) as f:

                return pickle.load(f)

        return []

    def save(self):

        faiss.write_index(
            self.index,
            self.index_path
        )

        with open(
            self.metadata_path,
            "wb"
        ) as f:

            pickle.dump(
                self.metadata,
                f
            )

    def add_memory(
        self,
        embedding,
        metadata
    ):

        vector = np.array(
            [embedding],
            dtype="float32"
        )

        self.index.add(vector)

        self.metadata.append(metadata)

        self.save()

    def search_memory(
        self,
        embedding,
        top_k=5
    ):

        if len(self.metadata) == 0:
            return []

        vector = np.array(
            [embedding],
            dtype="float32"
        )

        distances, indices = self.index.search(
            vector,
            top_k
        )

        results = []

        for idx in indices[0]:

            if idx < len(self.metadata):

                results.append(
                    self.metadata[idx]
                )

        return results
    def delete_memory(
    self,
    memory_id
    ):

        new_metadata = []

        vectors = []

        for i, memory in enumerate(self.metadata):

            if memory["id"] != memory_id:

                new_metadata.append(memory)

                vectors.append(
                    self.index.reconstruct(i)
                )

        self.index = faiss.IndexFlatL2(
            self.dimension
        )

        if vectors:

            self.index.add(
                np.array(
                    vectors,
                    dtype="float32"
                )
            )

        self.metadata = new_metadata

        self.save()


faiss_memory = FaissMemory()    