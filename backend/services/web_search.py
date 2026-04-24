from __future__ import annotations

import json
import logging
import os
from typing import Any

from dotenv import load_dotenv
from groq import Groq

load_dotenv()

logger = logging.getLogger(__name__)


class WebSearchError(Exception):
    pass


class WebSearchService:
    def __init__(self) -> None:
        self.groq_api_key = os.getenv("GROQ_API_KEY")
        self.groq_model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

    def search(self, query: str, num_results: int = 10) -> list[dict[str, Any]]:
        if not self.groq_api_key:
            raise WebSearchError("GROQ_API_KEY is not configured.")

        try:
            client = Groq(api_key=self.groq_api_key)

            search_prompt = f"""Search the web for: {query}

Please provide up to {num_results} relevant search results with:
1. Title
2. URL/Source
3. A brief snippet or description

Format your response as a JSON array with objects containing "title", "url", and "snippet" fields."""

            response = client.chat.completions.create(
                model=self.groq_model,
                messages=[{"role": "user", "content": search_prompt}],
            )

            response_text = response.choices[0].message.content or ""

            try:
                results = json.loads(response_text)
                if isinstance(results, list):
                    return results
            except json.JSONDecodeError:
                pass

            return [{
                "title": "Web Search Result",
                "url": "",
                "snippet": response_text[:500]
            }]

        except Exception as e:
            logger.error(f"Web search error: {e}")
            raise WebSearchError(f"Web search failed: {str(e)}")


_web_search_service: WebSearchService | None = None


def get_web_search_service() -> WebSearchService:
    global _web_search_service
    if _web_search_service is None:
        _web_search_service = WebSearchService()
    return _web_search_service