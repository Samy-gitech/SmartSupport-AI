"""
Database module — SQLite initialization and helpers
"""

import sqlite3
import json
from contextlib import contextmanager

_db_path = 'smartsupport.db'


def init_db(db_path: str = 'smartsupport.db'):
    global _db_path
    _db_path = db_path
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    cursor.executescript("""
        CREATE TABLE IF NOT EXISTS tickets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            query TEXT NOT NULL,
            primary_model TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS model_results (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ticket_id INTEGER NOT NULL,
            model_name TEXT NOT NULL,
            category TEXT,
            priority TEXT,
            sentiment TEXT,
            confidence REAL,
            response TEXT,
            response_time REAL,
            token_usage INTEGER,
            estimated_cost REAL,
            status TEXT DEFAULT 'pending',
            error_message TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (ticket_id) REFERENCES tickets(id)
        );
        CREATE TABLE IF NOT EXISTS recommendations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ticket_id INTEGER NOT NULL,
            recommended_model TEXT,
            reasoning TEXT,
            scores TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (ticket_id) REFERENCES tickets(id)
        );
        CREATE INDEX IF NOT EXISTS idx_model_results_ticket ON model_results(ticket_id);
        CREATE INDEX IF NOT EXISTS idx_tickets_created ON tickets(created_at);
    """)
    conn.commit()
    conn.close()
    print(f"✅ Database initialized: {db_path}")


@contextmanager
def get_db():
    conn = sqlite3.connect(_db_path)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()


def save_ticket(query: str, primary_model: str) -> int:
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO tickets (query, primary_model) VALUES (?, ?)",
            (query, primary_model)
        )
        conn.commit()
        return cursor.lastrowid


def save_model_result(ticket_id: int, model_name: str, result: dict):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO model_results
            (ticket_id, model_name, category, priority, sentiment, confidence,
             response, response_time, token_usage, estimated_cost, status, error_message)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            ticket_id,
            model_name,
            result.get('category'),
            result.get('priority'),
            result.get('sentiment'),
            result.get('confidence', 0),
            result.get('response'),
            result.get('response_time', 0),
            result.get('token_usage', 0),
            result.get('estimated_cost', 0),
            result.get('status', 'success'),
            result.get('error_message')
        ))
        conn.commit()


def save_recommendation(ticket_id: int, recommendation: dict):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO recommendations (ticket_id, recommended_model, reasoning, scores)
            VALUES (?, ?, ?, ?)
        """, (
            ticket_id,
            recommendation.get('recommended_model'),
            recommendation.get('reasoning'),
            json.dumps(recommendation.get('scores', {}))
        ))
        conn.commit()


def get_analytics():
    with get_db() as conn:
        cursor = conn.cursor()

        # Total tickets
        cursor.execute("SELECT COUNT(*) as total FROM tickets")
        total = cursor.fetchone()['total']

        # Category distribution — primary model only
        cursor.execute("""
            SELECT mr.category, COUNT(*) as count
            FROM model_results mr
            INNER JOIN tickets t ON t.id = mr.ticket_id
            WHERE mr.model_name = t.primary_model
              AND mr.category IS NOT NULL
            GROUP BY mr.category
            ORDER BY count DESC
        """)
        categories = [dict(r) for r in cursor.fetchall()]

        # Sentiment distribution — primary model only
        cursor.execute("""
            SELECT mr.sentiment, COUNT(*) as count
            FROM model_results mr
            INNER JOIN tickets t ON t.id = mr.ticket_id
            WHERE mr.model_name = t.primary_model
              AND mr.sentiment IS NOT NULL
            GROUP BY mr.sentiment
            ORDER BY count DESC
        """)
        sentiments = [dict(r) for r in cursor.fetchall()]

        # Model performance — plain AVG, no CASE WHEN filtering
        cursor.execute("""
            SELECT
                model_name,
                ROUND(AVG(response_time), 3)    AS avg_response_time,
                ROUND(AVG(confidence), 4)        AS avg_confidence,
                ROUND(AVG(estimated_cost), 6)    AS avg_cost,
                COUNT(*)                         AS total_runs
            FROM model_results
            WHERE category IS NOT NULL
            GROUP BY model_name
            ORDER BY model_name
        """)
        model_perf = [dict(r) for r in cursor.fetchall()]

        # Recent tickets
        cursor.execute("""
            SELECT t.id, t.query, t.primary_model, t.created_at,
                   mr.category, mr.priority, mr.sentiment
            FROM tickets t
            LEFT JOIN model_results mr
                ON mr.ticket_id = t.id AND mr.model_name = t.primary_model
            ORDER BY t.created_at DESC
            LIMIT 10
        """)
        recent = [dict(r) for r in cursor.fetchall()]

        return {
            'total_tickets': total,
            'category_distribution': categories,
            'sentiment_distribution': sentiments,
            'model_performance': model_perf,
            'recent_tickets': recent
        }