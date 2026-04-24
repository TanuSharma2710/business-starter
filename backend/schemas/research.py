from __future__ import annotations

from typing import Any
from pydantic import BaseModel


class ResearchRequest(BaseModel):
    business_idea: str


class QueryAnalysisRequest(BaseModel):
    business_idea: str


class QueryAnalysisResponse(BaseModel):
    understood_business: str
    industry: str
    target_market: str
    business_type: str
    key_aspects: list[str]
    analysis: str


class ResearchResponse(BaseModel):
    business_idea: str
    market_size: dict[str, Any]
    requirements: dict[str, Any]
    tam_data: dict[str, Any]


class ResearchStatusResponse(BaseModel):
    status: str
    message: str


class ChatRequest(BaseModel):
    business_idea: str
    question: str
    current_data: dict[str, Any]


class ChatResponse(BaseModel):
    answer: str
    updated_data: dict[str, Any] | None = None


class AgentRequest(BaseModel):
    business_idea: str


class AgentResponse(BaseModel):
    data: dict[str, Any]


class TranscriptionRequest(BaseModel):
    audio_data: str


class TranscriptionResponse(BaseModel):
    text: str