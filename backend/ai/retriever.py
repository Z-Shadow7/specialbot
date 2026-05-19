import os


class InformationRetriever:

    def __init__(self):

        self.information_path = (
            "memory/information"
        )

    def load_information_files(self):

        information_chunks = []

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

                        content = f.read()

                        if content.strip():

                            information_chunks.append(
                                content.strip()
                            )

                except Exception as e:

                    print(
                        f"[ERROR] Failed loading {file}: {e}"
                    )

        return information_chunks


information_retriever = InformationRetriever()