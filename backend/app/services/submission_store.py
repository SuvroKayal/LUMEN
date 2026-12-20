# SPDX-License-Identifier: Apache-2.0
from __future__ import annotations

import json
import os
import re
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from app.core.config import get_feedback_settings

_SAFE_KEY_RE = re.compile(r"[^a-z0-9-]+")


class SubmissionStoreError(RuntimeError):
    """Raised when submission storage is unavailable."""


class SubmissionImmutableError(RuntimeError):
    """Raised when attempting to modify an already-submitted snapshot."""


class SQLiteSubmissionStore:
    def __init__(self, db_path: str):
        self.db_path = db_path
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        parent = Path(self.db_path).parent
        parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(self.db_path, timeout=10.0)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self) -> None:
        try:
            with self._connect() as conn:
                conn.execute(
                    """
                    CREATE TABLE IF NOT EXISTS circuit_submissions (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        student_id TEXT NOT NULL,
                        circuit_key TEXT NOT NULL,
                        version INTEGER NOT NULL,
                        title TEXT NOT NULL,
                        explanation TEXT NOT NULL,
                        status TEXT NOT NULL,
                        snapshot_json TEXT NOT NULL,
                        validation_json TEXT NOT NULL,
                        created_at TEXT NOT NULL
                    )
                    """
                )
                conn.execute(
                    """
                    CREATE INDEX IF NOT EXISTS idx_submissions_student_created
                    ON circuit_submissions (student_id, created_at DESC)
                    """
                )
                conn.execute(
                    """
                    CREATE INDEX IF NOT EXISTS idx_submissions_student_key
                    ON circuit_submissions (student_id, circuit_key, version DESC)
                    """
                )
                conn.commit()
        except sqlite3.Error as exc:
            raise SubmissionStoreError("Unable to initialize submission storage.") from exc

    @staticmethod
    def _normalize_key(title: str, explicit_key: str | None) -> str:
        raw = (explicit_key or title).strip().lower()
        cleaned = _SAFE_KEY_RE.sub("-", raw).strip("-")
        return (cleaned or "custom-circuit")[:80]

    @staticmethod
    def _row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": int(row["id"]),
            "version": int(row["version"]),
            "circuitKey": row["circuit_key"],
            "title": row["title"],
            "explanation": row["explanation"],
            "status": row["status"],
            "snapshot": json.loads(row["snapshot_json"]),
            "validation": json.loads(row["validation_json"]),
            "createdAt": row["created_at"],
            "immutable": True,
            "reviewNotice": (
                "Submission recorded. No automatic approval is applied; review requires an authorized reviewer interface."
            ),
        }

    def create_submission(
        self,
        *,
        student_id: str,
        title: str,
        explanation: str,
        circuit_key: str | None,
        snapshot: dict[str, Any],
        validation: dict[str, Any],
    ) -> dict[str, Any]:
        key = self._normalize_key(title, circuit_key)
        created_at = datetime.now(timezone.utc).isoformat()
        try:
            with self._connect() as conn:
                cur = conn.execute(
                    """
                    SELECT COALESCE(MAX(version), 0) AS max_ver
                    FROM circuit_submissions
                    WHERE student_id = ? AND circuit_key = ?
                    """,
                    (student_id, key),
                )
                next_version = int(cur.fetchone()["max_ver"]) + 1
                insert = conn.execute(
                    """
                    INSERT INTO circuit_submissions (
                        student_id, circuit_key, version, title, explanation,
                        status, snapshot_json, validation_json, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        student_id,
                        key,
                        next_version,
                        title.strip(),
                        explanation.strip(),
                        "Submitted",
                        json.dumps(snapshot, sort_keys=True),
                        json.dumps(validation, sort_keys=True),
                        created_at,
                    ),
                )
                conn.commit()
                row = conn.execute(
                    "SELECT * FROM circuit_submissions WHERE id = ?",
                    (insert.lastrowid,),
                ).fetchone()
                return self._row_to_dict(row)
        except sqlite3.Error as exc:
            raise SubmissionStoreError("Unable to store circuit submission.") from exc

    def list_student_submissions(self, student_id: str) -> list[dict[str, Any]]:
        try:
            with self._connect() as conn:
                rows = conn.execute(
                    """
                    SELECT * FROM circuit_submissions
                    WHERE student_id = ?
                    ORDER BY created_at DESC, id DESC
                    """,
                    (student_id,),
                ).fetchall()
                return [self._row_to_dict(r) for r in rows]
        except sqlite3.Error as exc:
            raise SubmissionStoreError("Unable to retrieve circuit submissions.") from exc

    def get_student_submission(self, student_id: str, submission_id: int) -> dict[str, Any] | None:
        try:
            with self._connect() as conn:
                row = conn.execute(
                    """
                    SELECT * FROM circuit_submissions
                    WHERE id = ? AND student_id = ?
                    """,
                    (submission_id, student_id),
                ).fetchone()
                return self._row_to_dict(row) if row else None
        except sqlite3.Error as exc:
            raise SubmissionStoreError("Unable to retrieve circuit submission.") from exc

    def reject_modification(self, student_id: str, submission_id: int) -> None:
        existing = self.get_student_submission(student_id, submission_id)
        if existing is None:
            raise LookupError("Submission not found.")
        raise SubmissionImmutableError(
            "Submitted circuit snapshots are immutable. Create a new submission version instead."
        )


def get_submission_store() -> SQLiteSubmissionStore:
    db_path = os.getenv("LUMEN_SUBMISSIONS_DB_PATH", "").strip()
    if not db_path:
        # Reuse the same persistent backend data directory as feedback storage.
        feedback_db = Path(get_feedback_settings().sqlite_path)
        db_path = str(feedback_db.parent / "submissions.db")
    return SQLiteSubmissionStore(db_path)
