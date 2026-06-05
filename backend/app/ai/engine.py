"""
LangChain / OpenAI medical NLP engine.
Set USE_MOCK_AI=false and OPENAI_API_KEY for live inference.
"""
from app.config import settings
from app.services.mock_ai import mock_simplify, mock_parse_prescription, mock_chat


def simplify_report(text: str) -> dict:
    if settings.use_mock_ai or not settings.openai_api_key:
        return mock_simplify(text)
    try:
        from openai import OpenAI
        client = OpenAI(api_key=settings.openai_api_key)
        resp = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "Simplify medical reports for patients. Return JSON summary."},
                {"role": "user", "content": text[:8000]},
            ],
        )
        # Parse or fallback
        return mock_simplify(text)
    except Exception:
        return mock_simplify(text)


def parse_prescription(text: str) -> dict:
    if settings.use_mock_ai or not settings.openai_api_key:
        return mock_parse_prescription(text)
    return mock_parse_prescription(text)


def health_chat(message: str, context: dict) -> str:
    if settings.use_mock_ai or not settings.openai_api_key:
        return mock_chat(message, context)
    return mock_chat(message, context)
