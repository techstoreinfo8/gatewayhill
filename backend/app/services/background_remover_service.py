
from functools import lru_cache
from io import BytesIO

from PIL import Image
from rembg import new_session, remove


@lru_cache(maxsize=1)
def get_rembg_session():
    """Load the lightweight AI model only when first needed."""
    return new_session("u2netp", providers=["CPUExecutionProvider"])


def remove_image_background(image_bytes: bytes) -> bytes:
    """Remove an image background and return a transparent PNG."""

    with Image.open(BytesIO(image_bytes)) as image:
        image = image.convert("RGBA")

        # Limit dimensions to reduce CPU and memory usage.
        image.thumbnail((2000, 2000))

        input_buffer = BytesIO()
        image.save(input_buffer, format="PNG")

    output_bytes = remove(
        input_buffer.getvalue(),
        session=get_rembg_session(),
    )

    # Ensure the output is a valid transparent PNG.
    with Image.open(BytesIO(output_bytes)) as result:
        result = result.convert("RGBA")
        output_buffer = BytesIO()
        result.save(output_buffer, format="PNG")

    return output_buffer.getvalue()
