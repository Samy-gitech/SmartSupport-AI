"""
AI Recommendation Engine
Scores models on quality, speed, cost, confidence and recommends the best one.
"""

from typing import Dict, Optional


WEIGHTS = {
    'confidence': 0.35,
    'speed':      0.25,
    'cost':       0.25,
    'quality':    0.15,
}

MODEL_DISPLAY = {
    'openai': 'OpenAI GPT-3.5',
    'gemini': 'Google Gemini',
    'llama3': 'Llama 3 (Groq)',
}


def score_models(results: Dict[str, dict]) -> dict:
    """
    Score each model and return recommendation.
    results: { 'openai': {...}, 'gemini': {...}, 'llama3': {...} }
    """
    active = {k: v for k, v in results.items() if v.get('status') == 'success'}

    if not active:
        return {
            'recommended_model': None,
            'reasoning': 'All models returned errors. Please check your API keys.',
            'scores': {},
            'raw_scores': {}
        }

    # Normalize metrics
    times = {k: v.get('response_time', 999) for k, v in active.items()}
    costs = {k: v.get('estimated_cost', 0) for k, v in active.items()}
    confs = {k: v.get('confidence', 0) for k, v in active.items()}

    min_time = min(times.values()) if times else 1
    max_time = max(times.values()) if times else 1
    min_cost = min(costs.values()) if costs else 0.000001
    max_cost = max(costs.values()) if costs else 0.000001

    scores = {}
    raw = {}

    for model, res in active.items():
        t = times[model]
        c = costs[model]
        conf = confs[model]

        # Speed score: lower time = higher score
        time_range = max_time - min_time
        speed_score = 1.0 if time_range == 0 else (max_time - t) / time_range

        # Cost score: lower cost = higher score
        cost_range = max_cost - min_cost
        cost_score = 1.0 if cost_range == 0 else (max_cost - c) / cost_range

        # Confidence score
        conf_score = conf

        # Quality score: based on response length (longer = more detailed)
        resp_len = len(res.get('response', ''))
        quality_score = min(1.0, resp_len / 300)

        total = (
            WEIGHTS['confidence'] * conf_score +
            WEIGHTS['speed'] * speed_score +
            WEIGHTS['cost'] * cost_score +
            WEIGHTS['quality'] * quality_score
        )

        scores[model] = round(total * 100, 1)
        raw[model] = {
            'confidence': round(conf_score * 100, 1),
            'speed': round(speed_score * 100, 1),
            'cost': round(cost_score * 100, 1),
            'quality': round(quality_score * 100, 1),
            'total': round(total * 100, 1)
        }

    best_model = max(scores, key=lambda k: scores[k])
    best_data = active[best_model]
    best_raw = raw[best_model]
    display_name = MODEL_DISPLAY.get(best_model, best_model)

    # Build reasoning
    strengths = []
    if best_raw['cost'] >= 80:
        strengths.append('lowest operational cost')
    if best_raw['speed'] >= 80:
        strengths.append('fastest response time')
    if best_raw['confidence'] >= 80:
        strengths.append('highest confidence score')
    if best_raw['quality'] >= 80:
        strengths.append('most detailed responses')

    if not strengths:
        strengths.append('best overall balance of speed, cost, and quality')

    strengths_str = ', '.join(strengths)
    reasoning = (
        f"**{display_name}** is recommended due to {strengths_str} "
        f"(overall score: {scores[best_model]}/100) while maintaining "
        f"high-quality customer support responses."
    )

    return {
        'recommended_model': best_model,
        'display_name': display_name,
        'reasoning': reasoning,
        'scores': scores,
        'raw_scores': raw
    }
