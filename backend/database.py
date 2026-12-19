import json
import sqlite3
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from config import DATABASE_PATH


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DATABASE_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db() -> None:
    conn = get_connection()
    try:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                session_id TEXT PRIMARY KEY,
                candidate_name TEXT NOT NULL,
                role TEXT NOT NULL,
                experience_level TEXT NOT NULL,
                language TEXT NOT NULL,
                duration_minutes INTEGER NOT NULL,
                started_at TEXT NOT NULL,
                ended_at TEXT,
                elapsed_seconds INTEGER NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'active',
                question_count INTEGER NOT NULL DEFAULT 0,
                report_json TEXT
            );

            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL,
                sender TEXT NOT NULL CHECK(sender IN ('ai', 'user')),
                content TEXT NOT NULL,
                timestamp TEXT NOT NULL,
                FOREIGN KEY (session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_messages_session_id ON messages(session_id);
            CREATE INDEX IF NOT EXISTS idx_sessions_started_at ON sessions(started_at DESC);
            """
        )
        conn.commit()
    finally:
        conn.close()


def create_session(
    session_id: str,
    candidate_name: str,
    role: str,
    experience_level: str,
    language: str,
    duration_minutes: int,
    first_question: str,
) -> Dict[str, Any]:
    now = _utc_now_iso()
    conn = get_connection()
    try:
        conn.execute(
            """
            INSERT INTO sessions (
                session_id, candidate_name, role, experience_level,
                language, duration_minutes, started_at, status, question_count
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 1)
            """,
            (session_id, candidate_name, role, experience_level, language, duration_minutes, now),
        )
        conn.execute(
            """
            INSERT INTO messages (session_id, sender, content, timestamp)
            VALUES (?, 'ai', ?, ?)
            """,
            (session_id, first_question, now),
        )
        conn.commit()
        return {
            "session_id": session_id,
            "candidate_name": candidate_name,
            "role": role,
            "experience_level": experience_level,
            "language": language,
            "duration_minutes": duration_minutes,
            "started_at": now,
            "status": "active",
            "question_count": 1,
        }
    finally:
        conn.close()


def get_session(session_id: str) -> Optional[Dict[str, Any]]:
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM sessions WHERE session_id = ?", (session_id,)
        ).fetchone()
        if not row:
            return None
        data = dict(row)
        if data.get("report_json"):
            try:
                data["report"] = json.loads(data["report_json"])
            except json.JSONDecodeError:
                data["report"] = None
        else:
            data["report"] = None
        return data
    finally:
        conn.close()


def get_messages(session_id: str) -> List[Dict[str, Any]]:
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT id, sender, content, timestamp FROM messages WHERE session_id = ? ORDER BY id ASC",
            (session_id,),
        ).fetchall()
        return [dict(row) for row in rows]
    finally:
        conn.close()


def add_message(session_id: str, sender: str, content: str) -> Dict[str, Any]:
    now = _utc_now_iso()
    conn = get_connection()
    try:
        cursor = conn.execute(
            "INSERT INTO messages (session_id, sender, content, timestamp) VALUES (?, ?, ?, ?)",
            (session_id, sender, content, now),
        )
        conn.commit()
        return {"id": cursor.lastrowid, "sender": sender, "content": content, "timestamp": now}
    finally:
        conn.close()


def update_session_progress(session_id: str, question_count: int, elapsed_seconds: Optional[int] = None) -> None:
    conn = get_connection()
    try:
        if elapsed_seconds is not None:
            conn.execute(
                "UPDATE sessions SET question_count = ?, elapsed_seconds = ? WHERE session_id = ?",
                (question_count, elapsed_seconds, session_id),
            )
        else:
            conn.execute(
                "UPDATE sessions SET question_count = ? WHERE session_id = ?",
                (question_count, session_id),
            )
        conn.commit()
    finally:
        conn.close()


def complete_session(
    session_id: str,
    elapsed_seconds: int,
    report: Dict[str, Any],
) -> Dict[str, Any]:
    now = _utc_now_iso()
    conn = get_connection()
    try:
        conn.execute(
            """
            UPDATE sessions
            SET status = 'completed', ended_at = ?, elapsed_seconds = ?, report_json = ?
            WHERE session_id = ?
            """,
            (now, elapsed_seconds, json.dumps(report, ensure_ascii=False), session_id),
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM sessions WHERE session_id = ?", (session_id,)
        ).fetchone()
        data = dict(row)
        data["report"] = report
        return data
    finally:
        conn.close()


def delete_session(session_id: str) -> bool:
    conn = get_connection()
    try:
        cursor = conn.execute("DELETE FROM sessions WHERE session_id = ?", (session_id,))
        conn.commit()
        return cursor.rowcount > 0
    finally:
        conn.close()


def list_completed_sessions() -> List[Dict[str, Any]]:
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT * FROM sessions
            WHERE status = 'completed'
            ORDER BY COALESCE(ended_at, started_at) DESC
            """
        ).fetchall()
        results: List[Dict[str, Any]] = []
        for row in rows:
            item = dict(row)
            if item.get("report_json"):
                try:
                    item["report"] = json.loads(item["report_json"])
                except json.JSONDecodeError:
                    item["report"] = None
            else:
                item["report"] = None
            results.append(item)
        return results
    finally:
        conn.close()
