from __future__ import annotations

import logging
import os

from dotenv import load_dotenv
from groq import Groq

from services.web_search import get_web_search_service

load_dotenv()

logger = logging.getLogger(__name__)


class ResearchError(Exception):
    pass


class ResearchService:
    def __init__(self) -> None:
        self.groq_api_key = os.getenv("GROQ_API_KEY")
        self.groq_model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
        self.web_search = get_web_search_service()
        self.detected_region = None
        self.detected_country = None

    def set_region(self, region: str, country: str):
        self.detected_region = region
        self.detected_country = country
        logger.info(f"Detected region: {region}, country: {country}")

    def _call_groq(self, system_prompt: str, user_prompt: str) -> str:
        if not self.groq_api_key:
            raise ResearchError("GROQ_API_KEY is not configured.")

        try:
            client = Groq(api_key=self.groq_api_key)

            response = client.chat.completions.create(
                model=self.groq_model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                temperature=0.7,
                max_tokens=4000,
            )

            return response.choices[0].message.content or ""

        except Exception as e:
            logger.error(f"Groq API error: {e}")
            raise ResearchError(f"Groq API call failed: {str(e)}")

    def _extract_json(self, text: str) -> dict:
        import json
        try:
            data = json.loads(text)
            if isinstance(data, dict):
                return data
        except json.JSONDecodeError:
            pass
        
        try:
            start = text.find('{')
            end = text.rfind('}') + 1
            if start >= 0 and end > start:
                data = json.loads(text[start:end])
                if isinstance(data, dict):
                    return data
        except json.JSONDecodeError:
            pass
        
        return {}

    def research_market_size(self, business_idea: str) -> dict:
        region_context = ""
        if self.detected_region and self.detected_country:
            region_context = f"\nTarget Market Region: {self.detected_region}, {self.detected_country}"

        try:
            search_query = f"market size {business_idea} 2025 2026 industry analysis"
            search_results = self.web_search.search(search_query, num_results=10)

            search_context = "\n".join([
                f"- {r.get('title', '')}: {r.get('snippet', '')}"
                for r in search_results[:5]
            ]) if search_results else "No search results available."
        except Exception as e:
            logger.warning(f"Web search failed: {e}")
            search_context = "Using general knowledge."

        system_prompt = """You are a business analyst specializing in market research. 
Provide detailed, data-driven market analysis with USD values and percentages. Always return valid JSON."""
        
        user_prompt = f"""Research the market size for: {business_idea}
{region_context}

Current Date: April 2026

Search results:
{search_context}

Provide market size analysis in JSON with EXACT fields. Include USD currency and percentages:
- "industry_overview": 2-3 sentence industry description
- "market_size_global": Global market size in USD (e.g., "$50 billion")
- "market_size_us": US market size in USD
- "growth_rate": Growth rate as percentage (e.g., "15% CAGR")
- "key_players": Array of 5-8 plain strings, each like "CompanyName (XX% market share)" e.g. ["Uber Eats (30%)", "DoorDash (25%)"]
- "market_trends": Array of 5 plain strings describing current trends
- "competitors": Array of plain strings, each like "CompanyName (XX% share)" for {self.detected_region or 'global'} market
- "regional_players": Array of plain strings naming key players in {self.detected_region or 'your target region'}
- "sources": Array of sources

Return ONLY valid JSON, no additional text."""

        response = self._call_groq(system_prompt, user_prompt)
        logger.info(f"Market size response: {response[:300]}")

        return self._extract_json(response) or {
            "industry_overview": f"Industry analysis for {business_idea}",
            "market_size_global": "Research in progress",
            "market_size_us": "Research in progress",
            "growth_rate": "Research in progress",
            "key_players": [],
            "market_trends": [],
            "competitors": [],
            "sources": ["Research pending"]
        }

    def research_requirements(self, business_idea: str) -> dict:
        region_context = ""
        if self.detected_region:
            region_context = f"\nTarget Market Region: {self.detected_region}"

        try:
            search_query = f"how to start {business_idea} business requirements startup costs"
            search_results = self.web_search.search(search_query, num_results=10)

            search_context = "\n".join([
                f"- {r.get('title', '')}: {r.get('snippet', '')}"
                for r in search_results[:5]
            ]) if search_results else "No search results available."
        except Exception as e:
            logger.warning(f"Web search failed: {e}")
            search_context = "Using general knowledge."

        system_prompt = """You are a business consultant specializing in startup requirements.
Provide detailed cost analysis in USD and requirement analysis."""
        
        user_prompt = f"""Research requirements for: {business_idea}
{region_context}

Current Date: April 2026

Search results:
{search_context}

Provide requirements in JSON with EXACT fields in USD:
- "initial_investment": Estimated initial investment in USD (e.g., "$50,000 - $100,000")
- "monthly_operating_costs": Monthly operating costs in USD (e.g., "$5,000/month")
- "required_licenses": Array of plain strings naming each required license or permit
- "required_equipment": Array of plain strings, each like "Equipment name ($cost estimate)" e.g. ["Commercial kitchen ($10,000-$30,000)"]
- "required_team": Array of plain strings, each like "Role ($salary range)" e.g. ["Backend Developer ($60,000-$90,000/year)"]
- "technology_stack": Array of plain strings naming each tool or technology
- "legal_requirements": Array of plain strings describing each legal consideration
- "timeline_to_launch": Timeline as a string including the unit, e.g. "6-12 months" or "3 months"
- "step_by_step": Array of 5-7 launch steps
- "challenges": Array of potential challenges
- "sources": Array of sources

Return ONLY valid JSON."""

        response = self._call_groq(system_prompt, user_prompt)
        logger.info(f"Requirements response: {response[:300]}")

        return self._extract_json(response) or {
            "initial_investment": "Research in progress",
            "monthly_operating_costs": "Research in progress",
            "required_licenses": [],
            "required_equipment": [],
            "required_team": [],
            "technology_stack": [],
            "legal_requirements": [],
            "timeline_to_launch": "Research in progress",
            "step_by_step": [],
            "challenges": [],
            "sources": ["Research pending"]
        }

    def research_tam_data(self, business_idea: str) -> dict:
        region_context = ""
        if self.detected_region:
            region_context = f"\nTarget Market Region: {self.detected_region}"

        try:
            search_query = f"TAM SAM SOM {business_idea} market analysis 2025"
            search_results = self.web_search.search(search_query, num_results=10)

            search_context = "\n".join([
                f"- {r.get('title', '')}: {r.get('snippet', '')}"
                for r in search_results[:5]
            ]) if search_results else "No search results available."
        except Exception as e:
            logger.warning(f"Web search failed: {e}")
            search_context = "Using general knowledge."

        system_prompt = """You are a financial analyst specializing in market sizing.
Provide detailed TAM/SAM/SOM analysis with USD values."""
        
        user_prompt = f"""Research TAM for: {business_idea}
{region_context}

Current Date: April 2026

Search results:
{search_context}

Provide TAM analysis in JSON with EXACT fields in USD:
- "tam_value": Total Addressable Market in USD (e.g., "$100 billion")
- "tam_description": What TAM represents
- "sam_value": Serviceable Available Market in USD
- "sam_description": What SAM represents
- "som_value": Serviceable Obtainable Market in USD (your realistic target)
- "som_description": What SOM represents with market share estimate
- "market_share_potential": Percentage market share achievable (e.g., "5-10%")
- "revenue_potential": First year revenue potential in USD
- "pricing_model": Pricing model with range (e.g., "$9.99/month per user")
- "sources": Array of sources

Return ONLY valid JSON."""

        response = self._call_groq(system_prompt, user_prompt)
        logger.info(f"TAM response: {response[:300]}")

        return self._extract_json(response) or {
            "tam_value": "Research in progress",
            "tam_description": "Total market demand",
            "sam_value": "Research in progress",
            "sam_description": "Addressable market",
            "som_value": "Research in progress",
            "som_description": "Obtainable market",
            "market_share_potential": "Research in progress",
            "revenue_potential": "Research in progress",
            "pricing_model": "Research in progress",
            "sources": ["Research pending"]
        }

    def chat_about_research(self, business_idea: str, question: str, current_data: dict) -> tuple:
        system_prompt = """You are a helpful business analyst. Answer questions clearly in plain text only. No JSON."""
        
        user_prompt = f"""Business: {business_idea}

Research data:
- Market: {current_data.get('market_size', {})}
- Requirements: {current_data.get('requirements', {})}
- TAM: {current_data.get('tam_data', {})}

Question: {question}

Provide a clear answer in plain text only. No code blocks or JSON."""

        response = self._call_groq(system_prompt, user_prompt)
        return response, {}

    def generate_full_report(self, business_idea: str) -> dict:
        logger.info(f"Starting research for: {business_idea}")

        market_size = self.research_market_size(business_idea)
        logger.info("Market research completed")

        requirements = self.research_requirements(business_idea)
        logger.info("Requirements completed")

        tam_data = self.research_tam_data(business_idea)
        logger.info("TAM completed")

        return {
            "business_idea": business_idea,
            "market_size": market_size,
            "requirements": requirements,
            "tam_data": tam_data
        }


_research_service: ResearchService | None = None


def get_research_service() -> ResearchService:
    global _research_service
    if _research_service is None:
        _research_service = ResearchService()
    return _research_service