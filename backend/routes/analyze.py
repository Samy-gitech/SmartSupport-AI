"""
Analyze route — handles ticket submission and multi-LLM processing
Demo mode results bhi DB mein save hote hain
"""

from flask import Blueprint, request, jsonify
from concurrent.futures import ThreadPoolExecutor, as_completed
import os

from database import save_ticket, save_model_result, save_recommendation
from services.llm_service import MODEL_CALLERS
from services.recommendation import score_models

analyze_bp = Blueprint('analyze', __name__)


def _get_api_keys(data: dict) -> dict:
    return {
        'openai': data.get('openaiKey') or os.environ.get('OPENAI_API_KEY', ''),
        'gemini': data.get('geminiKey') or os.environ.get('GOOGLE_API_KEY', ''),
        'llama3': data.get('groqKey') or os.environ.get('GROQ_API_KEY', ''),
    }


def _determine_escalation(result: dict) -> str:
    if result.get('priority') == 'High':
        return 'Escalate to Human Agent'
    return 'Auto Resolved'


@analyze_bp.route('/analyze', methods=['POST'])
def analyze_ticket():
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No JSON body'}), 400

    query = (data.get('query') or '').strip()
    if not query:
        return jsonify({'error': 'query is required'}), 400

    primary_model = data.get('primaryModel', 'gemini').lower()
    if primary_model not in MODEL_CALLERS:
        primary_model = 'gemini'

    # Check if demo mode — frontend sends demoMode: true
    is_demo = data.get('demoMode', False)

    # Save ticket (har case mein — demo ya real)
    ticket_id = save_ticket(query, primary_model)

    results = {}

    if is_demo:
        # Demo mode: generate realistic fake results and SAVE to DB
        import random, time

        categories = ['Refund Request', 'Delivery Issue', 'Product Defect',
                      'Payment Issue', 'Account Issue', 'General Inquiry']
        sentiments = ['Negative', 'Neutral', 'Positive']
        priorities = ['Low', 'Medium', 'High']

        q = query.lower()
        category = (
            'Refund Request'  if any(w in q for w in ['refund', 'money back', 'return']) else
            'Delivery Issue'  if any(w in q for w in ['delivery', 'arrive', 'order', 'shipped', 'package']) else
            'Payment Issue'   if any(w in q for w in ['charged', 'payment', 'bill', 'invoice', 'twice']) else
            'Product Defect'  if any(w in q for w in ['broken', 'defect', 'damage', 'not working', 'poor quality']) else
            'Account Issue'   if any(w in q for w in ['account', 'login', 'password', 'hack', 'access']) else
            'General Inquiry'
        )
        sentiment = (
            'Negative' if any(w in q for w in ['not', "can't", 'broken', 'damaged', 'hacked', 'wrong',
                                                  'twice', 'poor', 'still', 'never', 'urgent']) else
            'Positive' if any(w in q for w in ['thank', 'happy', 'great', 'love', 'excellent']) else
            'Neutral'
        )
        priority = (
            'High'   if (sentiment == 'Negative' and category in ['Refund Request', 'Payment Issue', 'Account Issue']) else
            'Medium' if sentiment == 'Negative' else
            'Low'
        )

        responses_map = {
            'Refund Request':  'We sincerely apologize for the inconvenience. Your refund request has been received and will be processed within 3-5 business days. A confirmation email will be sent shortly.',
            'Delivery Issue':  'We apologize for the delay. Our logistics team has been notified and is actively investigating your shipment. You will receive an update within 24 hours.',
            'Payment Issue':   'We are sorry for the billing issue. Our finance team has been alerted and will resolve this within 1-2 business days. No additional charges will be applied.',
            'Product Defect':  'We apologize for the defective product. Please share photos of the damage and we will arrange an immediate replacement or full refund at no cost.',
            'Account Issue':   'We take account security very seriously. Our security team will help you regain access immediately. Please verify your identity via the registered email.',
            'General Inquiry': 'Thank you for reaching out to SmartSupport AI. We are happy to assist you. Our team will provide all necessary information and resolve your query promptly.',
        }
        response_text = responses_map.get(category, responses_map['General Inquiry'])

        model_configs = {
            'openai': {'conf': (0.88, 0.96), 'time': (1.5, 4.0), 'cost': (0.00070, 0.00120)},
            'gemini': {'conf': (0.85, 0.93), 'time': (0.8, 2.0), 'cost': (0.00020, 0.00045)},
            'llama3': {'conf': (0.80, 0.95), 'time': (0.3, 1.2), 'cost': (0.00005, 0.00015)},
        }

        for model in MODEL_CALLERS:
            cfg = model_configs[model]
            conf  = round(random.uniform(*cfg['conf']), 4)
            rtime = round(random.uniform(*cfg['time']), 3)
            cost  = round(random.uniform(*cfg['cost']), 6)
            tokens = random.randint(180, 420)

            result = {
                'model':          model,
                'category':       category,
                'priority':       priority,
                'sentiment':      sentiment,
                'response':       response_text,
                'confidence':     conf,
                'response_time':  rtime,
                'token_usage':    tokens,
                'estimated_cost': cost,
                'status':         'success',
                'escalation':     _determine_escalation({'priority': priority}),
            }
            results[model] = result
            save_model_result(ticket_id, model, result)   # ← DB mein save

    else:
        # Real API mode
        api_keys = _get_api_keys(data)

        def run_model(model_name: str) -> tuple:
            key = api_keys.get(model_name, '')
            if not key:
                return model_name, {
                    'category': 'General Inquiry', 'priority': 'Medium',
                    'sentiment': 'Neutral',
                    'response': f'API key for {model_name} not provided.',
                    'confidence': 0.0, 'response_time': 0.0,
                    'token_usage': 0, 'estimated_cost': 0.0,
                    'status': 'no_key', 'error_message': 'API key not provided',
                    'model': model_name
                }
            caller = MODEL_CALLERS[model_name]
            return model_name, caller(query, key)

        with ThreadPoolExecutor(max_workers=3) as executor:
            futures = {executor.submit(run_model, m): m for m in MODEL_CALLERS}
            for future in as_completed(futures):
                model_name, result = future.result()
                results[model_name] = result
                save_model_result(ticket_id, model_name, result)

    # Escalation
    for res in results.values():
        res['escalation'] = _determine_escalation(res)

    # Recommendation
    recommendation = score_models(results)
    save_recommendation(ticket_id, recommendation)

    primary_result = results.get(primary_model, {})

    return jsonify({
        'ticket_id':      ticket_id,
        'query':          query,
        'primary_model':  primary_model,
        'primary_result': {**primary_result, 'escalation': _determine_escalation(primary_result)},
        'all_results':    results,
        'recommendation': recommendation,
    })