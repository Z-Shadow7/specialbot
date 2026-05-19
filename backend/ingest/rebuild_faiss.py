import os
import faiss
import pickle
import numpy as np

from memory.ingest.ingest_information import (
    information_ingestor
)


FAISS_PATH = "memory/faiss"


class FaissRebuilder:

    def __init__(self):

        self.index_path = os.path.join(
            FAISS_PATH,
            "memory.index"
        )

        self.metadata_path = os.path.join(
            FAISS_PATH,
            "metadata.pkl"
        )

    def rebuild(self):

        if os.path.exists(self.index_path):
            os.remove(self.index_path)

        if os.path.exists(self.metadata_path):
            os.remove(self.metadata_path)

        dimension = 384

        index = faiss.IndexFlatL2(dimension)

        faiss.write_index(
            index,
            self.index_path
        )

        with open(
            self.metadata_path,
            "wb"
        ) as f:

            pickle.dump([], f)

        print(
            "[INFO] Empty FAISS index created."
        )

        information_ingestor.ingest_information()

        print(
            "[INFO] FAISS rebuild complete."
        )


if __name__ == "__main__":

    rebuilder = FaissRebuilder()

    rebuilder.rebuild()