from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse

from schemas.research import (
    ResearchRequest,
    QueryAnalysisRequest,
    QueryAnalysisResponse,
    ResearchResponse,
    ResearchStatusResponse,
    ChatRequest,
    ChatResponse,
    AgentRequest,
    AgentResponse,
    TranscriptionRequest,
    TranscriptionResponse,
)
from services.auth import AuthError, get_auth_service
from services.research import ResearchError, get_research_service
from services.query_analyzer import QueryAnalyzerError, get_query_analyzer_service
from services.transcription import TranscriptionError, get_transcription_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["research"])

_user_region = {}
_user_country = {}


def get_current_user(token: str = Depends(lambda: None)) -> str:
    if not token:
        return "anonymous"
    try:
        auth_service = get_auth_service()
        return auth_service.get_user_id(token)
    except AuthError:
        return "anonymous"


def detect_region(client_ip: str) -> tuple:
    try:
        import requests as req
        if client_ip and not client_ip.startswith('127.') and not client_ip.startswith('10.'):
            response = req.get(f"http://ip-api.com/json/{client_ip}", timeout=5)
            if response.status_code == 200:
                data = response.json()
                return data.get('regionName', ''), data.get('country', '')
    except:
        pass
    return '', ''


def set_user_region(user_id: str, region: str, country: str):
    _user_region[user_id] = region
    _user_country[user_id] = country


def get_user_region(user_id: str) -> tuple:
    return _user_region.get(user_id, ''), _user_country.get(user_id, '')


@router.post("/research/analyze", response_model=QueryAnalysisResponse)
async def analyze_query(request: QueryAnalysisRequest, request_info: Request, user_id: str = Depends(get_current_user)):
    if not request.business_idea or len(request.business_idea.strip()) < 3:
        raise HTTPException(status_code=400, detail="Business idea must be at least 3 characters")

    try:
        region, country = detect_region(request_info.client.host)
        if region and country:
            set_user_region(user_id, region, country)
            logger.info(f"Detected user region: {region}, {country} for user {user_id}")
            
            research_service = get_research_service()
            research_service.set_region(region, country)

        analyzer = get_query_analyzer_service()
        logger.info(f"Analyzing query for user {user_id}: {request.business_idea}")

        analysis = analyzer.analyze_query(request.business_idea)

        return QueryAnalysisResponse(**analysis)

    except QueryAnalyzerError as e:
        logger.error(f"Query analysis error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        logger.error(f"Unexpected analysis error: {e}")
        raise HTTPException(status_code=500, detail="Query analysis failed")


@router.post("/research/market-size", response_model=AgentResponse)
async def get_market_size(request: AgentRequest, request_info: Request, user_id: str = Depends(get_current_user)):
    try:
        region, country = detect_region(request_info.client.host)
        if region and country:
            set_user_region(user_id, region, country)
            research_service = get_research_service()
            research_service.set_region(region, country)
            logger.info(f"Researching for region: {region}, {country}")

        research_service = get_research_service()
        market_size = research_service.research_market_size(request.business_idea)
        return AgentResponse(data=market_size)
    except Exception as e:
        logger.error(f"Market size error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/research/requirements", response_model=AgentResponse)
async def get_requirements(request: AgentRequest, user_id: str = Depends(get_current_user)):
    try:
        region, country = get_user_region(user_id)
        if region:
            research_service = get_research_service()
            research_service.set_region(region, country)
            
        research_service = get_research_service()
        requirements = research_service.research_requirements(request.business_idea)
        return AgentResponse(data=requirements)
    except Exception as e:
        logger.error(f"Requirements error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/research/tam-data", response_model=AgentResponse)
async def get_tam_data(request: AgentRequest, user_id: str = Depends(get_current_user)):
    try:
        region, country = get_user_region(user_id)
        if region:
            research_service = get_research_service()
            research_service.set_region(region, country)
            
        research_service = get_research_service()
        tam_data = research_service.research_tam_data(request.business_idea)
        return AgentResponse(data=tam_data)
    except Exception as e:
        logger.error(f"TAM data error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/research/chat", response_model=ChatResponse)
async def chat_research(request: ChatRequest, user_id: str = Depends(get_current_user)):
    if not request.question or len(request.question.strip()) < 3:
        raise HTTPException(status_code=400, detail="Question must be at least 3 characters")

    try:
        research_service = get_research_service()
        answer, updated_data = research_service.chat_about_research(
            request.business_idea,
            request.question,
            request.current_data
        )
        return ChatResponse(answer=answer, updated_data=updated_data if updated_data else None)
    except Exception as e:
        logger.error(f"Chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/transcribe", response_model=TranscriptionResponse)
async def transcribe_audio(request: TranscriptionRequest, user_id: str = Depends(get_current_user)):
    try:
        transcription_service = get_transcription_service()
        text = transcription_service.transcribe(request.audio_data)
        return TranscriptionResponse(text=text)
    except TranscriptionError as e:
        logger.error(f"Transcription error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        logger.error(f"Unexpected transcription error: {e}")
        raise HTTPException(status_code=500, detail="Transcription failed")


@router.get("/research/status", response_model=ResearchStatusResponse)
async def get_research_status():
    return ResearchStatusResponse(
        status="ready",
        message="Research service is available"
    )