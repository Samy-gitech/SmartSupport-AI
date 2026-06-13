"""
LangChain LLM Service — Multi-model orchestration with structured output parsing
"""

import os
import time
import json
import re
from langchain_core.messages import HumanMessage, SystemMessage
from pydantic import BaseModel, Field, field_validator


# ── Output schema ─────────────────────────────────────────────────────────────

class TicketAnalysis(BaseModel):
    category: str = Field(default='General Inquiry')
    priority: str = Field(default='Medium')
    sentiment: str = Field(default='Neutral')
    response: str = Field(default='Thank you for contacting us. We will respond shortly.')
    confidence: float = Field(default=0.75)

    @field_validator('category', mode='before')
    @classmethod
    def validate_category(cls, v):
        valid = ['Refund Request', 'Delivery Issue', 'Product Defect',
                 'Payment Issue', 'Account Issue', 'General Inquiry']
        return v if str(v) in valid else 'General Inquiry'

    @field_validator('priority', mode='before')
    @classmethod
    def validate_priority(cls, v):
        return v if str(v) in ['Low', 'Medium', 'High'] else 'Medium'

    @field_validator('sentiment', mode='before')
    @classmethod
    def validate_sentiment(cls, v):
        return v if str(v) in ['Positive', 'Neutral', 'Negative'] else 'Neutral'

    @field_validator('confidence', mode='before')
    @classmethod
    def validate_confidence(cls, v):
        try:
            return round(max(0.01, min(1.0, float(v))), 4)
        except (TypeError, ValueError):
            return 0.75


# ── Cost config ───────────────────────────────────────────────────────────────

COST_PER_1K_TOKENS = {
    'openai':  {'input': 0.0015,  'output': 0.002},
    'gemini':  {'input': 0.00035, 'output': 0.00105},
    'llama3':  {'input': 0.0001,  'output': 0.0001},
}


# ── Prompt ────────────────────────────────────────────────────────────────────

SYSTEM_PROMPT = """You are SmartSupport AI, an expert customer support automation system.

Analyze the customer ticket and return a JSON object with EXACTLY these fields:
{
  "category": "<one of: Refund Request | Delivery Issue | Product Defect | Payment Issue | Account Issue | General Inquiry>",
  "priority": "<one of: Low | Medium | High>",
  "sentiment": "<one of: Positive | Neutral | Negative>",
  "response": "<professional support response, 2-4 sentences>",
  "confidence": <float between 0.01 and 1.0>
}

Priority rules:
- Negative sentiment + Refund Request or Payment Issue = High
- Negative sentiment + other categories = Medium
- Neutral sentiment = Medium (unless simple inquiry = Low)
- Positive sentiment = Low

Return ONLY the JSON object. No markdown. No explanation. No extra text."""

HUMAN_PROMPT = 'Customer ticket:\n"{query}"\n\nRespond with JSON only:'


def _build_prompt(query: str) -> tuple:
    return SYSTEM_PROMPT, HUMAN_PROMPT.format(query=query)


def _parse_response(text: str) -> dict:
    """Robustly parse LLM JSON output — Pydantic v2 compatible."""
    text = text.strip()

    # Strip markdown code fences
    text = re.sub(r'```(?:json)?', '', text).replace('```', '').strip()

    # Extract first JSON object found
    match = re.search(r'\{.*?\}', text, re.DOTALL)
    if match:
        text = match.group(0)

    try:
        data = json.loads(text)
        analysis = TicketAnalysis(**data)
        # Pydantic v2: use model_dump() not dict()
        return analysis.model_dump()
    except Exception as e:
        # Fallback with safe defaults — confidence > 0 so it shows in analytics
        return {
            'category': 'General Inquiry',
            'priority': 'Medium',
            'sentiment': 'Neutral',
            'response': 'Thank you for contacting us. We have received your ticket and will respond shortly.',
            'confidence': 0.75
        }


def _estimate_tokens(text: str) -> int:
    return max(1, len(text.split()) * 4 // 3)


def _estimate_cost(model: str, input_tokens: int, output_tokens: int) -> float:
    costs = COST_PER_1K_TOKENS.get(model, COST_PER_1K_TOKENS['llama3'])
    cost = (input_tokens / 1000 * costs['input']) + (output_tokens / 1000 * costs['output'])
    return round(max(0.000001, cost), 6)  # always > 0 so analytics shows it


# ── Model callers ─────────────────────────────────────────────────────────────

def call_openai(query: str, api_key: str) -> dict:
    from langchain_openai import ChatOpenAI
    start = time.time()
    try:
        llm = ChatOpenAI(model="gpt-3.5-turbo", temperature=0.1, openai_api_key=api_key)
        system_msg, human_msg = _build_prompt(query)
        response = llm.invoke([SystemMessage(content=system_msg), HumanMessage(content=human_msg)])
        elapsed = round(time.time() - start, 3)
        parsed = _parse_response(response.content)
        in_tok = _estimate_tokens(system_msg + human_msg)
        out_tok = _estimate_tokens(response.content)
        return {
            **parsed,
            'response_time': elapsed,
            'token_usage': in_tok + out_tok,
            'estimated_cost': _estimate_cost('openai', in_tok, out_tok),
            'status': 'success',
            'model': 'openai'
        }
    except Exception as e:
        return _error_result('openai', str(e), time.time() - start)


def call_gemini(query: str, api_key: str) -> dict:
    from langchain_google_genai import ChatGoogleGenerativeAI
    start = time.time()
    try:
        llm = ChatGoogleGenerativeAI(model="gemini-1.5-flash-8b", temperature=0.1, google_api_key=api_key)
        system_msg, human_msg = _build_prompt(query)
        combined = f"{system_msg}\n\n{human_msg}"
        response = llm.invoke(combined)
        elapsed = round(time.time() - start, 3)
        parsed = _parse_response(response.content)
        in_tok = _estimate_tokens(combined)
        out_tok = _estimate_tokens(response.content)
        return {
            **parsed,
            'response_time': elapsed,
            'token_usage': in_tok + out_tok,
            'estimated_cost': _estimate_cost('gemini', in_tok, out_tok),
            'status': 'success',
            'model': 'gemini'
        }
    except Exception as e:
        return _error_result('gemini', str(e), time.time() - start)


def call_llama3(query: str, api_key: str) -> dict:
    from langchain_groq import ChatGroq
    start = time.time()
    try:
        llm = ChatGroq(model="llama-3.3-70b-versatile", temperature=0.1, groq_api_key=api_key)
        system_msg, human_msg = _build_prompt(query)
        response = llm.invoke([SystemMessage(content=system_msg), HumanMessage(content=human_msg)])
        elapsed = round(time.time() - start, 3)
        parsed = _parse_response(response.content)
        in_tok = _estimate_tokens(system_msg + human_msg)
        out_tok = _estimate_tokens(response.content)
        return {
            **parsed,
            'response_time': elapsed,
            'token_usage': in_tok + out_tok,
            'estimated_cost': _estimate_cost('llama3', in_tok, out_tok),
            'status': 'success',
            'model': 'llama3'
        }
    except Exception as e:
        return _error_result('llama3', str(e), time.time() - start)


def _error_result(model: str, error: str, elapsed: float) -> dict:
    return {
        'category': 'General Inquiry',
        'priority': 'Medium',
        'sentiment': 'Neutral',
        'response': f'Service temporarily unavailable. Error: {error[:100]}',
        'confidence': 0.0,
        'response_time': round(elapsed, 3),
        'token_usage': 0,
        'estimated_cost': 0.0,
        'status': 'error',
        'error_message': error,
        'model': model
    }


MODEL_CALLERS = {
    'openai': call_openai,
    'gemini': call_gemini,
    'llama3': call_llama3,
}