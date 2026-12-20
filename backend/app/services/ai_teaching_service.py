import json
import time
from collections import deque
from typing import Any, Protocol

import httpx

from app.core.config import AISettings, get_ai_settings, get_cache_settings
from app.services.explanation_cache import (
    build_explanation_cache_key,
    get_explanation_cache,
    is_personalized_payload,
)


class AITeachingProvider(Protocol):
    name: str

    def generate_explanation(self, payload: dict[str, Any]) -> dict[str, str]:
        ...


class DeterministicFallbackProvider:
    name = "deterministic"

    _LABEL_MAP = {
        "y": "output Y",
        "sum": "Sum",
        "cout": "Carry-out",
        "carryOut": "Carry-out",
        "difference": "Difference",
        "bout": "Borrow-out",
        "borrow": "Borrow",
        "result": "Result",
        "flag": "status flag",
        "value": "output",
        "a": "A",
        "b": "B",
        "cin": "Carry-in",
        "bin": "Borrow-in",
        "s0": "S0",
        "s1": "S1",
        "d0": "D0",
        "d1": "D1",
        "d2": "D2",
        "d3": "D3",
        "operation": "mode",
        "selected": "selected channel",
        "underflow": "underflow",
        "twosComplement": "two's complement",
    }

    @classmethod
    def _format_human_outputs(cls, outputs: dict[str, Any]) -> str:
        parts: list[str] = []
        for k, v in (outputs or {}).items():
            if isinstance(v, dict):
                label = v.get("label") or "Probe"
                val = v.get("value")
                parts.append(f"{label} is {val}")
            elif k in ("flagLabel", "twosComplement", "underflow"):
                continue
            elif k in cls._LABEL_MAP:
                parts.append(f"{cls._LABEL_MAP[k]} is {v}")
        return ", ".join(parts)

    def generate_explanation(self, payload: dict[str, Any]) -> dict[str, str]:
        circuit_name = str(payload.get("circuitName") or "this circuit").strip()
        outputs = payload.get("outputs") or {}
        readable_outputs = self._format_human_outputs(outputs)
        question = str(payload.get("question") or "").strip()
        student_answer = str(payload.get("studentAnswer") or "").strip()

        parts: list[str] = [
            f"Live AI explanation is unavailable right now for {circuit_name}."
        ]
        if readable_outputs:
            parts.append(f"Verified simulation outputs: {readable_outputs}.")
        if question:
            parts.append(
                "I cannot answer that question in full offline, so try Step mode or the Truth Table to inspect how each stage behaves."
            )
        else:
            parts.append(
                "Use Step mode to walk through each stage, or open the Truth Table to verify every input combination."
            )
        if student_answer:
            parts.append(
                "I cannot grade free-form reasoning while offline—please compare your answer directly against the verified outputs above."
            )

        adaptive = payload.get("adaptiveContext") or {}
        repeated = adaptive.get("repeatedMistakes") or []
        if repeated:
            parts.append("Your recent history notes recurring errors on this topic, so double-check each stage carefully.")

        return {
            "explanation": " ".join(parts),
            "hint": "Use Step mode to trace the verified inputs and outputs one stage at a time.",
            "followUpQuestion": "Would you like to open Step mode or check the Truth Table for this state?",
        }


def _build_teaching_prompt(payload: dict[str, Any]) -> str:
    adaptive_line = (
        f"Adaptive Context (anonymized evidence): {json.dumps(payload['adaptiveContext'])}\n"
        if payload.get("adaptiveContext")
        else ""
    )
    question_line = (
        f"Student Question: {payload['question']}\n"
        if payload.get("question")
        else ""
    )
    answer_line = (
        f"Student Answer (evaluate honestly against Verified Outputs; never praise an incorrect answer): {payload['studentAnswer']}\n"
        if payload.get("studentAnswer")
        else ""
    )
    history = payload.get("history") or []
    history_line = (
        f"Recent Conversation History: {json.dumps(history[-6:])}\n"
        if history
        else ""
    )
    objective_line = (
        f"Learning Objective: {payload['learningObjective']}\n"
        if payload.get("learningObjective")
        else ""
    )
    sim_version_line = (
        f"Simulation Version: {payload['simulationVersion']}\n"
        if payload.get("simulationVersion")
        else ""
    )
    return (
        "You are an honest digital logic tutor. Start with the verified observed result, "
        "explain the digital logic step-by-step without recalculating or overriding any signal values, "
        "distinguish a single observed mistake from a recurring inferred misconception, and never praise incorrect answers. "
        "Keep explanations clear, concise, and suitable for both reading and spoken voice playback. "
        "Return JSON with keys: explanation, hint, followUpQuestion.\n"
        f"Circuit: {payload['circuitName']} ({payload['circuitId']})\n"
        f"Level: {payload.get('level', 'standard')}\n"
        f"{sim_version_line}"
        f"{objective_line}"
        f"Verified Inputs: {json.dumps(payload.get('inputs', {}))}\n"
        f"Verified Outputs: {json.dumps(payload.get('outputs', {}))}\n"
        f"Operation: {json.dumps(payload['operation'])}\n"
        f"{adaptive_line}"
        f"{history_line}"
        f"{question_line}"
        f"{answer_line}"
    )


class GeminiTeachingProvider:
    name = "gemini"

    def __init__(self, settings: AISettings) -> None:
        self.settings = settings

    def generate_explanation(self, payload: dict[str, Any]) -> dict[str, str]:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.settings.model}:generateContent"
        )
        prompt = _build_teaching_prompt(payload)
        with httpx.Client(timeout=self.settings.timeout_seconds) as client:
            resp = client.post(
                url,
                headers={"x-goog-api-key": self.settings.api_key},
                json={
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {"responseMimeType": "application/json"},
                },
            )
            resp.raise_for_status()
            data = resp.json()
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(text)
            return {
                "explanation": str(parsed["explanation"]),
                "hint": str(parsed["hint"]),
                "followUpQuestion": str(parsed["followUpQuestion"]),
            }


class OpenAITeachingProvider:
    name = "openai"

    def __init__(self, settings: AISettings) -> None:
        self.settings = settings

    def generate_explanation(self, payload: dict[str, Any]) -> dict[str, str]:
        prompt = _build_teaching_prompt(payload)
        with httpx.Client(timeout=self.settings.timeout_seconds) as client:
            resp = client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {self.settings.api_key}"},
                json={
                    "model": self.settings.model,
                    "response_format": {"type": "json_object"},
                    "messages": [{"role": "user", "content": prompt}],
                },
            )
            resp.raise_for_status()
            data = resp.json()
            text = data["choices"][0]["message"]["content"]
            parsed = json.loads(text)
            return {
                "explanation": str(parsed["explanation"]),
                "hint": str(parsed["hint"]),
                "followUpQuestion": str(parsed["followUpQuestion"]),
            }


_REQUEST_TIMESTAMPS: deque[float] = deque()
_FALLBACK_PROVIDER = DeterministicFallbackProvider()


def _check_rate_limit(max_rpm: int) -> bool:
    now = time.monotonic()
    while _REQUEST_TIMESTAMPS and now - _REQUEST_TIMESTAMPS[0] > 60.0:
        _REQUEST_TIMESTAMPS.popleft()
    if len(_REQUEST_TIMESTAMPS) >= max_rpm:
        return False
    _REQUEST_TIMESTAMPS.append(now)
    return True


def explain_operation_with_ai(
    payload: dict[str, Any],
    settings: AISettings | None = None,
) -> dict[str, Any]:
    cfg = settings or get_ai_settings()

    if cfg.provider in ("none", "", "deterministic"):
        content = _FALLBACK_PROVIDER.generate_explanation(payload)
        return {
            **content,
            "source": "deterministic-fallback",
            "provider": "deterministic",
            "fallbackReason": "AI provider is not enabled; using deterministic template.",
        }

    if not cfg.api_key:
        content = _FALLBACK_PROVIDER.generate_explanation(payload)
        return {
            **content,
            "source": "deterministic-fallback",
            "provider": cfg.provider,
            "fallbackReason": "AI API key is not configured; using deterministic fallback.",
        }

    if not _check_rate_limit(cfg.max_requests_per_minute):
        content = _FALLBACK_PROVIDER.generate_explanation(payload)
        return {
            **content,
            "source": "deterministic-fallback",
            "provider": cfg.provider,
            "fallbackReason": "AI request rate limit reached; using deterministic fallback.",
        }

    provider: AITeachingProvider | None = None
    if cfg.provider == "gemini":
        provider = GeminiTeachingProvider(cfg)
    elif cfg.provider == "openai":
        provider = OpenAITeachingProvider(cfg)

    if provider is None:
        content = _FALLBACK_PROVIDER.generate_explanation(payload)
        return {
            **content,
            "source": "deterministic-fallback",
            "provider": cfg.provider,
            "fallbackReason": f"Unsupported AI provider '{cfg.provider}'; using deterministic fallback.",
        }

    cache_cfg = get_cache_settings()
    can_use_shared_cache = cache_cfg.enabled and not is_personalized_payload(payload)
    cache_key: str | None = None
    cache = None
    if can_use_shared_cache:
        cache_key = build_explanation_cache_key(
            payload,
            provider=provider.name,
            model=cfg.model,
            prompt_version=cache_cfg.prompt_version,
        )
        try:
            cache = get_explanation_cache(cache_cfg)
            cached = cache.get(cache_key)
            if cached:
                return {
                    **cached,
                    "source": "ai",
                    "provider": provider.name,
                    "fallbackReason": None,
                }
        except Exception:
            cache = None

    try:
        content = provider.generate_explanation(payload)
        valid_content = (
            isinstance(content, dict)
            and bool(str(content.get("explanation", "")).strip())
            and bool(str(content.get("hint", "")).strip())
            and bool(str(content.get("followUpQuestion", "")).strip())
        )
        if not valid_content:
            raise ValueError("Incomplete AI response.")
        if can_use_shared_cache and cache is not None and cache_key is not None:
            try:
                cache.set(
                    cache_key,
                    content,
                    ttl_seconds=cache_cfg.ttl_seconds,
                    max_entries=cache_cfg.max_entries,
                )
            except Exception:
                pass
        return {
            **content,
            "source": "ai",
            "provider": provider.name,
            "fallbackReason": None,
        }
    except httpx.HTTPStatusError as exc:
        status = exc.response.status_code if exc.response is not None else 0
        if status in (401, 403):
            reason = "AI authentication failed; using deterministic fallback."
        elif status == 429:
            reason = "AI provider quota or rate limit reached; using deterministic fallback."
        elif status >= 500:
            reason = "AI provider is temporarily unavailable; using deterministic fallback."
        else:
            reason = "AI provider request failed or timed out; using deterministic fallback."
        content = _FALLBACK_PROVIDER.generate_explanation(payload)
        return {
            **content,
            "source": "deterministic-fallback",
            "provider": provider.name,
            "fallbackReason": reason,
        }
    except Exception:
        content = _FALLBACK_PROVIDER.generate_explanation(payload)
        return {
            **content,
            "source": "deterministic-fallback",
            "provider": provider.name,
            "fallbackReason": "AI provider request failed or timed out; using deterministic fallback.",
        }
