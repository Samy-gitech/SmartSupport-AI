"""
Analytics route — dashboard metrics
"""

from flask import Blueprint, jsonify
from database import get_analytics

analytics_bp = Blueprint('analytics', __name__)


@analytics_bp.route('/analytics', methods=['GET'])
def get_analytics_data():
    try:
        data = get_analytics()
        return jsonify(data)
    except Exception as e:
        return jsonify({'error': str(e)}), 500
