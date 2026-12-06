
import os
import json
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError


OLLAMA_URL = os.getenv(
    "OLLAMA_URL",
    "http://localhost:11434/api/generate",
)

OLLAMA_MODEL = os.getenv(
    "OLLAMA_MODEL",
    "qwen2.5:1.5b",
)

TASK_PROMPTS = {
    "content_ideas": (
        "Generate creative and practical social media content ideas. "
        "Include a short explanation for each idea."
    ),
    "video_script": (
        "Write an engaging video script with a strong opening hook, "
        "main content, and a clear closing call to action."
    ),
    "image_prompt": (
        "Create a detailed, professional AI image-generation prompt. "
        "Describe the subject, setting, composition, lighting, and style."
    ),
    "video_prompt": (
        "Create a detailed AI video-generation prompt. "
        "Describe the scene, subject movement, camera movement, "
        "lighting, atmosphere, and visual style."
    ),
    "captions_hashtags": (
        "Write engaging social media captions and relevant hashtags. "
        "Provide a few caption variations."
    ),
    "content_improvement": (
        "Analyze the supplied content and suggest practical improvements "
        "to its hook, structure, clarity, engagement, and call to action."
    ),
}


def generate_ai_content(
    task: str,
    user_input: str,
    platform: str = "general",
    tone: str = "professional",
) -> dict:

    if task not in TASK_PROMPTS:
        raise ValueError("Unsupported AI Assistant task.")

    if not user_input or not user_input.strip():
        raise ValueError("Please enter content or a topic.")

    system_instruction = TASK_PROMPTS[task]

    prompt = f"""
You are GatewayHill AI Studio's professional AI content assistant.

Task:
{system_instruction}

Target platform:
{platform}

Preferred tone:
{tone}

User request:
{user_input.strip()}

Instructions:
- Give useful, specific, and creative results.
- Use clear formatting.
- Avoid unnecessary explanations.
- Do not invent facts or statistics.
"""

    payload = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "stream": False,
        "options": {
            "num_predict": 350,
            "temperature": 0.7,
            "num_ctx": 2048,
        },
    }

    request = Request(
        OLLAMA_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    
    try:
        with urlopen(request, timeout=300) as response:
            result = json.loads(response.read().decode("utf-8"))

        generated_text = result.get("response", "").strip()

        if not generated_text:
            raise RuntimeError("The AI model returned an empty response.")

        return {
            "success": True,
            "task": task,
            "provider": "ollama",
            "model": OLLAMA_MODEL,
            "content": generated_text,
        }

    except HTTPError as exc:
        raise RuntimeError(
            f"Ollama returned HTTP error {exc.code}."
        ) from exc

    except URLError as exc:
        raise RuntimeError(
            "Unable to connect to Ollama. Please ensure Ollama is running."
        ) from exc

    except TimeoutError as exc:
        raise RuntimeError(
            "The AI request timed out. Please try again."
        ) from exc

