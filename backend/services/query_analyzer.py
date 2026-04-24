from __future__ import annotations

import json
import logging
import os
from typing import Any

from dotenv import load_dotenv
from groq import Groq

load_dotenv()

logger = logging.getLogger(__name__)


class QueryAnalyzerError(Exception):
    pass


class QueryAnalyzerService:
    def __init__(self) -> None:
        self.groq_api_key = os.getenv("GROQ_API_KEY")
        self.groq_model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

    def _call_groq(self, system_prompt: str, user_prompt: str) -> str:
        if not self.groq_api_key:
            raise QueryAnalyzerError("GROQ_API_KEY is not configured.")

        try:
            client = Groq(api_key=self.groq_api_key)

            response = client.chat.completions.create(
                model=self.groq_model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                temperature=0.3,
                max_tokens=1000,
            )

            return response.choices[0].message.content or ""

        except Exception as e:
            logger.error(f"Groq API error: {e}")
            raise QueryAnalyzerError(f"Groq API call failed: {str(e)}")

    def analyze_query(self, business_idea: str) -> dict[str, Any]:
        system_prompt = """You are a business query analyzer. Your job is to understand what the user wants to build or research.
Analyze the query and provide clear insights. Always return valid JSON."""

        user_prompt = f"""Analyze this business idea/query: "{business_idea}"

Current Date: April 2026

Analyze and return JSON with these EXACT fields:
- "understood_business": What the business actually is (2-3 sentence description)
- "industry": The primary industry (e.g., Food Delivery, SaaS, E-commerce, Healthcare, etc.)
- "target_market": The target customer/market (e.g., busy professionals, small businesses, families, etc.)
- "business_type": The business model (e.g., B2C, B2B, Marketplace, etc.)
- "key_aspects": Array of 4-6 key aspects/features implied by the business
- "analysis": A brief analysis of what they're looking for

Return ONLY valid JSON, no additional text."""

        try:
            response = self._call_groq(system_prompt, user_prompt)
            
            try:
                data = json.loads(response)
                return data
            except json.JSONDecodeError:
                try:
                    start = response.find('{')
                    end = response.rfind('}') + 1
                    if start >= 0 and end > start:
                        data = json.loads(response[start:end])
                        return data
                except:
                    pass
                
                return {
                    "understood_business": business_idea,
                    "industry": "General",
                    "target_market": "General market",
                    "business_type": "To be determined",
                    "key_aspects": [],
                    "analysis": "Analyzing business idea..."
                }

        except Exception as e:
            logger.error(f"Query analysis error: {e}")
            return {
                "understood_business": business_idea,
                "industry": "General",
                "target_market": "General market",
                "business_type": "To be determined",
                "key_aspects": [],
                "analysis": "Analyzing business idea..."
            }


_query_analyzer_service: QueryAnalyzerService | None = None


def get_query_analyzer_service() -> QueryAnalyzerService:
    global _query_analyzer_service
    if _query_analyzer_service is None:
        _query_analyzer_service = QueryAnalyzerService()
    return _query_analyzer_service