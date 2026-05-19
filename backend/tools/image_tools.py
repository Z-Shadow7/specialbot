import os
import requests

from io import BytesIO
from uuid import uuid4
from PIL import Image


# =========================
# CONFIG
# =========================

BASE_DIR = "."

GENERATED_DIR = os.path.join(
    BASE_DIR,
    "generated"
)

UPLOADS_DIR = os.path.join(
    BASE_DIR,
    "uploads"
)

os.makedirs(GENERATED_DIR, exist_ok=True)
os.makedirs(UPLOADS_DIR, exist_ok=True)


# =========================
# HF TOKEN
# =========================

HF_TOKEN = os.getenv("HF_TOKEN")

headers = {
    "Authorization": f"Bearer {HF_TOKEN}"
}


# =========================
# MODELS
# =========================

MODEL = (
    "black-forest-labs/FLUX.1-schnell"
)


# =========================
# HELPERS
# =========================

def save_image(
    image: Image.Image,
    suffix=""
):

    filename = (
        f"{uuid4()}{suffix}.png"
    )

    save_path = os.path.join(
        GENERATED_DIR,
        filename
    )

    image.save(save_path)

    return save_path


def response_to_image(content):

    return Image.open(
        BytesIO(content)
    )


# =========================
# QUERY MODEL
# =========================

def query_model(payload):

    api_url = (
        "https://router.huggingface.co/hf-inference/models/"
        f"{MODEL}"
    )

    response = requests.post(
        api_url,
        headers=headers,
        json=payload,
        timeout=300
    )

    try:

        response.raise_for_status()

    except requests.exceptions.HTTPError:

        print(response.text)
        raise

    return response.content


# =========================
# TEXT TO IMAGE
# =========================

def generate_image(
    prompt: str
):

    payload = {
        "inputs": prompt
    }

    image_bytes = query_model(
        payload
    )

    image = response_to_image(
        image_bytes
    )

    return save_image(image)


# =========================
# IMAGE TO IMAGE
# =========================

def edit_image(
    prompt: str,
    image_path: str
):

    with open(image_path, "rb") as image_file:

        image_bytes = image_file.read()

    payload = {
        "inputs": (
            f"{prompt}, based on reference image"
        ),
        "image": image_bytes.hex()
    }

    result = query_model(
        payload
    )

    image = response_to_image(
        result
    )

    return save_image(
        image,
        "_edited"
    )