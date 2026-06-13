"""
SmartSupport AI - Flask Backend
Multi-LLM Customer Support Automation & Evaluation Platform
"""

from flask import Flask
from flask_cors import CORS
from database import init_db
from routes.analyze import analyze_bp
from routes.analytics import analytics_bp
from routes.report import report_bp
import os

def create_app():
    app = Flask(__name__)
    CORS(app, origins=["http://localhost:5173", "http://localhost:3000", "*"])

    # Config
    app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'smartsupport-dev-key-2024')
    app.config['DATABASE_PATH'] = os.environ.get('DATABASE_PATH', 'smartsupport.db')
    app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB

    # Initialize database
    with app.app_context():
        init_db(app.config['DATABASE_PATH'])

    # Register blueprints
    app.register_blueprint(analyze_bp, url_prefix='/api')
    app.register_blueprint(analytics_bp, url_prefix='/api')
    app.register_blueprint(report_bp, url_prefix='/api')

    @app.route('/api/health')
    def health():
        return {'status': 'ok', 'service': 'SmartSupport AI', 'version': '1.0.0'}

    return app


if __name__ == '__main__':
    app = create_app()
    port = int(os.environ.get('PORT', 5000))
    debug = os.environ.get('FLASK_DEBUG', 'true').lower() == 'true'
    print(f"\n🚀 SmartSupport AI Backend running on http://localhost:{port}\n")
    app.run(host='0.0.0.0', port=port, debug=debug)
