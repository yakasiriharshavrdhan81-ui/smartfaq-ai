"""SmartFAQ AI FastAPI Backend — Real NLP matching, SQLite persistence, Admin Analytics & CRUD."""

from __future__ import annotations

import json
import os
import re
from contextlib import asynccontextmanager
from typing import Any, Dict, List, Optional

from fastapi import Depends, FastAPI, Header, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from auth import create_access_token, decode_access_token, verify_password
from database import get_db, init_db
from nlp_engine import NLPEngine, normalize_question_key
from seed_data import seed_database

nlp_engine = NLPEngine(similarity_threshold=0.22)


def _load_settings(conn) -> Dict[str, str]:
    rows = conn.execute("SELECT key, value FROM settings").fetchall()
    return {r["key"]: r["value"] for r in rows}


def _fetch_all_faqs_for_index(conn) -> List[Dict[str, Any]]:
    rows = conn.execute(
        """
        SELECT f.*, c.name AS category_name, c.slug AS category_slug, c.color AS category_color
        FROM faqs f
        JOIN categories c ON c.id = f.category_id
        ORDER BY f.id ASC
        """
    ).fetchall()
    items = []
    for r in rows:
        try:
            translations = json.loads(r["translations_json"] or "{}")
        except Exception:
            translations = {}
        items.append(
            {
                "id": r["id"],
                "category_id": r["category_id"],
                "category_name": r["category_name"],
                "category_slug": r["category_slug"],
                "category_color": r["category_color"],
                "question": r["question"],
                "answer": r["answer"],
                "keywords": r["keywords"] or "",
                "translations": translations,
                "hit_count": r["hit_count"],
                "helpful_count": r["helpful_count"],
                "not_helpful_count": r["not_helpful_count"],
                "is_active": r["is_active"],
                "created_at": r["created_at"],
                "updated_at": r["updated_at"],
            }
        )
    return items


def refresh_nlp_index() -> None:
    with get_db() as conn:
        settings = _load_settings(conn)
        try:
            nlp_engine.similarity_threshold = float(settings.get("similarity_threshold", "0.22"))
        except ValueError:
            nlp_engine.similarity_threshold = 0.22
        faqs = _fetch_all_faqs_for_index(conn)
        nlp_engine.build_index(faqs)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    with get_db() as conn:
        seed_database(conn)
    refresh_nlp_index()
    yield


app = FastAPI(
    title="SmartFAQ AI API",
    description="Intelligent NLP-powered FAQ Chatbot Backend using NLTK, TF-IDF, Cosine Similarity, and SQLite.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Pydantic Schemas
# ---------------------------------------------------------------------------

class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=600)
    session_id: str = Field(default="guest-session", min_length=1, max_length=120)
    conversation_id: Optional[int] = None
    language: str = Field(default="en", pattern="^(en|es|fr|de|hi)$")


class SuggestRequest(BaseModel):
    query: str = Field(..., max_length=300)
    language: str = Field(default="en", pattern="^(en|es|fr|de|hi)$")
    limit: int = Field(default=5, ge=1, le=10)


class FeedbackRequest(BaseModel):
    message_id: int
    rating: str = Field(..., pattern="^(helpful|not_helpful)$")


class ContactRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=150)
    subject: str = Field(..., min_length=2, max_length=160)
    message: str = Field(..., min_length=5, max_length=2000)


class AdminLoginRequest(BaseModel):
    username: str = Field(..., min_length=2, max_length=80)
    password: str = Field(..., min_length=4, max_length=120)


class FAQCreateUpdate(BaseModel):
    category_id: int
    question: str = Field(..., min_length=3, max_length=500)
    answer: str = Field(..., min_length=3, max_length=3000)
    keywords: str = Field(default="", max_length=500)
    translations: Dict[str, Dict[str, str]] = Field(default_factory=dict)
    is_active: bool = True


class CategoryCreateUpdate(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    description: str = Field(default="", max_length=300)
    icon: str = Field(default="HelpCircle", max_length=40)
    color: str = Field(default="#4338CA", max_length=20)


class SettingsUpdate(BaseModel):
    similarity_threshold: float = Field(..., ge=0.05, le=0.95)
    fallback_message: str = Field(..., min_length=5, max_length=500)
    welcome_message: str = Field(..., min_length=5, max_length=500)


class NLPTestRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)
    language: str = Field(default="en", pattern="^(en|es|fr|de|hi)$")


# ---------------------------------------------------------------------------
# Auth Dependency
# ---------------------------------------------------------------------------

def require_admin(authorization: Optional[str] = Header(default=None)) -> Dict[str, Any]:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing or invalid Authorization header")
    token = authorization.split(" ", 1)[1].strip()
    payload = decode_access_token(token)
    if not payload or "sub" not in payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired session token")
    return payload


def _slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "category"


def _localize_item(item: Dict[str, Any], lang: str) -> Dict[str, Any]:
    out = dict(item)
    if lang != "en":
        entry = (item.get("translations") or {}).get(lang)
        if entry and entry.get("question") and entry.get("answer"):
            out["question"] = entry["question"]
            out["answer"] = entry["answer"]
            out["localized"] = True
            return out
    out["localized"] = False
    return out


# ---------------------------------------------------------------------------
# Public Routes
# ---------------------------------------------------------------------------

@app.get("/api/health")
def health_check():
    return {"status": "ok", "engine": nlp_engine.get_engine_info()}


@app.get("/api/config")
def get_config():
    with get_db() as conn:
        settings = _load_settings(conn)
    return {
        "welcome_message": settings.get("welcome_message", ""),
        "fallback_message": settings.get("fallback_message", ""),
        "similarity_threshold": float(settings.get("similarity_threshold", "0.22")),
        "languages": [
            {"code": "en", "label": "English", "native": "English", "flag": "🇺🇸"},
            {"code": "es", "label": "Spanish", "native": "Español", "flag": "🇪🇸"},
            {"code": "fr", "label": "French", "native": "Français", "flag": "🇫🇷"},
            {"code": "de", "label": "German", "native": "Deutsch", "flag": "🇩🇪"},
            {"code": "hi", "label": "Hindi", "native": "हिन्दी", "flag": "🇮🇳"},
        ],
        "engine": nlp_engine.get_engine_info(),
    }


@app.get("/api/stats")
def get_public_stats():
    with get_db() as conn:
        total_faqs = conn.execute("SELECT COUNT(*) AS c FROM faqs WHERE is_active = 1").fetchone()["c"]
        total_cats = conn.execute("SELECT COUNT(*) AS c FROM categories").fetchone()["c"]
        q_row = conn.execute(
            """
            SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN is_answered = 1 THEN 1 ELSE 0 END) AS answered,
                AVG(CASE WHEN response_time_ms > 0 THEN response_time_ms ELSE NULL END) AS avg_ms
            FROM messages WHERE role = 'assistant'
            """
        ).fetchone()
    total_q = int(q_row["total"] or 0)
    answered_q = int(q_row["answered"] or 0)
    success_rate = round((answered_q / total_q) * 100, 1) if total_q > 0 else 100.0
    avg_ms = round(float(q_row["avg_ms"] or 3.2), 1)
    return {
        "total_faqs": int(total_faqs),
        "total_categories": int(total_cats),
        "total_questions": total_q,
        "answered_questions": answered_q,
        "success_rate": success_rate,
        "avg_response_ms": avg_ms,
    }


@app.get("/api/categories")
def list_categories():
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT c.*, COUNT(f.id) AS faq_count
            FROM categories c
            LEFT JOIN faqs f ON f.category_id = c.id AND f.is_active = 1
            GROUP BY c.id
            ORDER BY c.id ASC
            """
        ).fetchall()
    return {"categories": [dict(r) for r in rows]}


@app.get("/api/faqs")
def list_faqs(
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    lang: str = Query(default="en", pattern="^(en|es|fr|de|hi)$"),
):
    with get_db() as conn:
        faqs = [f for f in _fetch_all_faqs_for_index(conn) if f["is_active"]]

    if category and category.lower() not in ("all", ""):
        cat_low = category.lower()
        faqs = [
            f for f in faqs
            if f["category_slug"].lower() == cat_low
            or f["category_name"].lower() == cat_low
            or str(f["category_id"]) == cat_low
        ]

    if search and search.strip():
        q = search.strip().lower()
        faqs = [
            f for f in faqs
            if q in f["question"].lower()
            or q in f["answer"].lower()
            or q in f["keywords"].lower()
            or q in f["category_name"].lower()
        ]

    return {"faqs": [_localize_item(f, lang) for f in faqs]}


@app.post("/api/suggest")
def smart_suggest(payload: SuggestRequest):
    return {"suggestions": nlp_engine.suggest(payload.query, lang=payload.language, limit=payload.limit)}


@app.post("/api/chat")
def chat_endpoint(payload: ChatRequest):
    question = payload.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    with get_db() as conn:
        settings = _load_settings(conn)
        fallback_msg = settings.get("fallback_message")

        # Resolve or create conversation
        conv_id = payload.conversation_id
        if conv_id is not None:
            existing = conn.execute(
                "SELECT id FROM conversations WHERE id = ? AND session_id = ?",
                (conv_id, payload.session_id),
            ).fetchone()
            if not existing:
                conv_id = None

        if conv_id is None:
            title = question[:48] + ("..." if len(question) > 48 else "")
            cur = conn.execute(
                "INSERT INTO conversations (session_id, title, language) VALUES (?, ?, ?)",
                (payload.session_id, title, payload.language),
            )
            conv_id = int(cur.lastrowid)
        else:
            conn.execute(
                "UPDATE conversations SET updated_at = datetime('now'), language = ? WHERE id = ?",
                (payload.language, conv_id),
            )

        # Run real NLP matching pipeline
        result = nlp_engine.match(
            query=question,
            lang=payload.language,
            fallback_message=fallback_msg,
            top_k_suggestions=3,
        )

        # Persist user message
        u_cur = conn.execute(
            "INSERT INTO messages (conversation_id, role, content, is_answered) VALUES (?, 'user', ?, ?)",
            (conv_id, question, 1 if result["is_answered"] else 0),
        )
        user_msg_id = int(u_cur.lastrowid)

        matched_faq = result["matched_faq"]
        if matched_faq:
            conn.execute(
                "UPDATE faqs SET hit_count = hit_count + 1 WHERE id = ?",
                (matched_faq["id"],),
            )

        # Persist assistant message with NLP trace
        a_cur = conn.execute(
            """
            INSERT INTO messages (
                conversation_id, role, content, matched_faq_id, matched_question,
                matched_category, confidence, is_answered, response_time_ms, nlp_trace_json
            ) VALUES (?, 'assistant', ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                conv_id,
                result["answer"],
                matched_faq["id"] if matched_faq else None,
                matched_faq["question"] if matched_faq else None,
                matched_faq["category_name"] if matched_faq else None,
                result["confidence"],
                1 if result["is_answered"] else 0,
                result["response_time_ms"],
                json.dumps(result["nlp_trace"], ensure_ascii=False),
            ),
        )
        assistant_msg_id = int(a_cur.lastrowid)

        created_row = conn.execute("SELECT created_at FROM messages WHERE id = ?", (assistant_msg_id,)).fetchone()

    return {
        "conversation_id": conv_id,
        "user_message_id": user_msg_id,
        "message_id": assistant_msg_id,
        "answer": result["answer"],
        "is_answered": result["is_answered"],
        "confidence": result["confidence"],
        "matched_faq": matched_faq,
        "suggestions": result["suggestions"],
        "response_time_ms": result["response_time_ms"],
        "nlp_trace": result["nlp_trace"],
        "created_at": created_row["created_at"] if created_row else None,
    }


@app.get("/api/conversations/{session_id}")
def get_session_conversations(session_id: str):
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT c.*,
                   (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) AS message_count,
                   (SELECT content FROM messages m WHERE m.conversation_id = c.id AND m.role = 'user' ORDER BY m.id ASC LIMIT 1) AS first_question
            FROM conversations c
            WHERE c.session_id = ?
            ORDER BY c.updated_at DESC, c.id DESC
            LIMIT 40
            """,
            (session_id,),
        ).fetchall()
    return {"conversations": [dict(r) for r in rows]}


@app.get("/api/conversations/{session_id}/{conversation_id}")
def get_conversation_detail(session_id: str, conversation_id: int):
    with get_db() as conn:
        conv = conn.execute(
            "SELECT * FROM conversations WHERE id = ? AND session_id = ?",
            (conversation_id, session_id),
        ).fetchone()
        if not conv:
            raise HTTPException(status_code=404, detail="Conversation not found")
        msgs = conn.execute(
            "SELECT * FROM messages WHERE conversation_id = ? ORDER BY id ASC",
            (conversation_id,),
        ).fetchall()

    formatted = []
    for m in msgs:
        d = dict(m)
        try:
            d["nlp_trace"] = json.loads(d.pop("nlp_trace_json", "{}") or "{}")
        except Exception:
            d["nlp_trace"] = {}
        formatted.append(d)

    return {"conversation": dict(conv), "messages": formatted}


@app.delete("/api/conversations/{session_id}/{conversation_id}")
def delete_session_conversation(session_id: str, conversation_id: int):
    with get_db() as conn:
        cur = conn.execute(
            "DELETE FROM conversations WHERE id = ? AND session_id = ?",
            (conversation_id, session_id),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Conversation not found")
    return {"deleted": True}


@app.post("/api/feedback")
def submit_feedback(payload: FeedbackRequest):
    with get_db() as conn:
        msg = conn.execute(
            "SELECT id, matched_faq_id, feedback FROM messages WHERE id = ? AND role = 'assistant'",
            (payload.message_id,),
        ).fetchone()
        if not msg:
            raise HTTPException(status_code=404, detail="Assistant message not found")

        prev = msg["feedback"]
        if prev == payload.rating:
            return {"ok": True, "rating": payload.rating}

        conn.execute("UPDATE messages SET feedback = ? WHERE id = ?", (payload.rating, payload.message_id))

        faq_id = msg["matched_faq_id"]
        if faq_id:
            if prev == "helpful":
                conn.execute("UPDATE faqs SET helpful_count = MAX(0, helpful_count - 1) WHERE id = ?", (faq_id,))
            elif prev == "not_helpful":
                conn.execute("UPDATE faqs SET not_helpful_count = MAX(0, not_helpful_count - 1) WHERE id = ?", (faq_id,))

            if payload.rating == "helpful":
                conn.execute("UPDATE faqs SET helpful_count = helpful_count + 1 WHERE id = ?", (faq_id,))
            else:
                conn.execute("UPDATE faqs SET not_helpful_count = not_helpful_count + 1 WHERE id = ?", (faq_id,))

    return {"ok": True, "rating": payload.rating}


@app.post("/api/contact")
def submit_contact(payload: ContactRequest):
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", payload.email.strip()):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    with get_db() as conn:
        cur = conn.execute(
            "INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)",
            (payload.name.strip(), payload.email.strip(), payload.subject.strip(), payload.message.strip()),
        )
    return {"ok": True, "id": int(cur.lastrowid), "message": "Thank you! Your message has been received by our support team."}


# ---------------------------------------------------------------------------
# Admin Authentication & Protected Routes
# ---------------------------------------------------------------------------

@app.post("/api/admin/login")
def admin_login(payload: AdminLoginRequest):
    with get_db() as conn:
        admin = conn.execute(
            "SELECT * FROM admins WHERE username = ? OR email = ?",
            (payload.username.strip(), payload.username.strip()),
        ).fetchone()
    if not admin or not verify_password(payload.password, admin["password_hash"], admin["salt"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid username or password.")

    token = create_access_token({"sub": str(admin["id"]), "username": admin["username"], "role": admin["role"]})
    return {
        "token": token,
        "admin": {
            "id": admin["id"],
            "username": admin["username"],
            "email": admin["email"],
            "role": admin["role"],
        },
    }


@app.get("/api/admin/me")
def admin_me(claims: Dict[str, Any] = Depends(require_admin)):
    return {"admin": claims}


@app.get("/api/admin/analytics")
def admin_analytics(claims: Dict[str, Any] = Depends(require_admin)):
    with get_db() as conn:
        total_faqs = conn.execute("SELECT COUNT(*) AS c FROM faqs").fetchone()["c"]
        active_faqs = conn.execute("SELECT COUNT(*) AS c FROM faqs WHERE is_active = 1").fetchone()["c"]
        total_cats = conn.execute("SELECT COUNT(*) AS c FROM categories").fetchone()["c"]
        total_convs = conn.execute("SELECT COUNT(*) AS c FROM conversations").fetchone()["c"]

        q_stats = conn.execute(
            """
            SELECT
                COUNT(*) AS total_questions,
                SUM(CASE WHEN is_answered = 1 THEN 1 ELSE 0 END) AS answered,
                SUM(CASE WHEN is_answered = 0 THEN 1 ELSE 0 END) AS unanswered,
                AVG(CASE WHEN response_time_ms > 0 THEN response_time_ms ELSE NULL END) AS avg_ms,
                AVG(CASE WHEN is_answered = 1 AND confidence IS NOT NULL THEN confidence ELSE NULL END) AS avg_conf,
                SUM(CASE WHEN feedback = 'helpful' THEN 1 ELSE 0 END) AS helpful,
                SUM(CASE WHEN feedback = 'not_helpful' THEN 1 ELSE 0 END) AS not_helpful
            FROM messages WHERE role = 'assistant'
            """
        ).fetchone()

        total_q = int(q_stats["total_questions"] or 0)
        answered = int(q_stats["answered"] or 0)
        unanswered = int(q_stats["unanswered"] or 0)
        helpful = int(q_stats["helpful"] or 0)
        not_helpful = int(q_stats["not_helpful"] or 0)

        top_faqs = conn.execute(
            """
            SELECT f.id, f.question, f.hit_count, f.helpful_count, f.not_helpful_count, c.name AS category_name, c.color AS category_color
            FROM faqs f
            JOIN categories c ON c.id = f.category_id
            ORDER BY f.hit_count DESC, f.id ASC
            LIMIT 8
            """
        ).fetchall()

        cat_breakdown = conn.execute(
            """
            SELECT c.name, c.color, COUNT(f.id) AS faq_count, COALESCE(SUM(f.hit_count), 0) AS hits
            FROM categories c
            LEFT JOIN faqs f ON f.category_id = c.id
            GROUP BY c.id
            ORDER BY faq_count DESC, hits DESC
            """
        ).fetchall()

        daily_trend = conn.execute(
            """
            SELECT date(created_at) AS day,
                   COUNT(*) AS total,
                   SUM(CASE WHEN is_answered = 1 THEN 1 ELSE 0 END) AS answered,
                   SUM(CASE WHEN is_answered = 0 THEN 1 ELSE 0 END) AS unanswered
            FROM messages
            WHERE role = 'assistant' AND created_at >= datetime('now', '-14 days')
            GROUP BY date(created_at)
            ORDER BY day ASC
            """
        ).fetchall()

        unanswered_list = conn.execute(
            """
            SELECT u.id AS user_message_id, u.conversation_id, u.content AS question,
                   a.confidence, a.created_at, c.language
            FROM messages a
            JOIN messages u ON u.conversation_id = a.conversation_id AND u.id = (
                SELECT MAX(id) FROM messages WHERE conversation_id = a.conversation_id AND role = 'user' AND id < a.id
            )
            JOIN conversations c ON c.id = a.conversation_id
            WHERE a.role = 'assistant' AND a.is_answered = 0
            ORDER BY a.created_at DESC
            LIMIT 30
            """
        ).fetchall()

        recent_convs = conn.execute(
            """
            SELECT c.id, c.session_id, c.title, c.language, c.created_at, c.updated_at,
                   COUNT(m.id) AS message_count,
                   AVG(CASE WHEN m.role = 'assistant' THEN m.confidence ELSE NULL END) AS avg_confidence
            FROM conversations c
            LEFT JOIN messages m ON m.conversation_id = c.id
            GROUP BY c.id
            ORDER BY c.updated_at DESC, c.id DESC
            LIMIT 20
            """
        ).fetchall()

        recent_feedback = conn.execute(
            """
            SELECT a.id, a.matched_question, a.content AS answer, a.confidence, a.feedback, a.created_at,
                   (SELECT content FROM messages u WHERE u.conversation_id = a.conversation_id AND u.role = 'user' AND u.id < a.id ORDER BY u.id DESC LIMIT 1) AS user_question
            FROM messages a
            WHERE a.role = 'assistant' AND a.feedback IS NOT NULL
            ORDER BY a.created_at DESC
            LIMIT 25
            """
        ).fetchall()

        contacts = conn.execute(
            "SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 20"
        ).fetchall()

    return {
        "kpis": {
            "total_faqs": int(total_faqs),
            "active_faqs": int(active_faqs),
            "total_categories": int(total_cats),
            "total_conversations": int(total_convs),
            "total_questions": total_q,
            "answered_questions": answered,
            "unanswered_questions": unanswered,
            "success_rate": round((answered / total_q) * 100, 1) if total_q > 0 else 100.0,
            "avg_response_ms": round(float(q_stats["avg_ms"] or 0), 1),
            "avg_confidence": round(float(q_stats["avg_conf"] or 0) * 100, 1),
            "helpful_count": helpful,
            "not_helpful_count": not_helpful,
            "satisfaction_rate": round((helpful / (helpful + not_helpful)) * 100, 1) if (helpful + not_helpful) > 0 else 100.0,
        },
        "top_faqs": [dict(r) for r in top_faqs],
        "category_breakdown": [dict(r) for r in cat_breakdown],
        "daily_trend": [dict(r) for r in daily_trend],
        "unanswered_questions": [dict(r) for r in unanswered_list],
        "recent_conversations": [dict(r) for r in recent_convs],
        "recent_feedback": [dict(r) for r in recent_feedback],
        "contact_messages": [dict(r) for r in contacts],
        "engine": nlp_engine.get_engine_info(),
    }


@app.get("/api/admin/faqs")
def admin_list_faqs(claims: Dict[str, Any] = Depends(require_admin)):
    with get_db() as conn:
        return {"faqs": _fetch_all_faqs_for_index(conn)}


@app.post("/api/admin/faqs", status_code=201)
def admin_create_faq(payload: FAQCreateUpdate, claims: Dict[str, Any] = Depends(require_admin)):
    norm = normalize_question_key(payload.question)
    if not norm:
        raise HTTPException(status_code=400, detail="Question must contain valid text.")
    with get_db() as conn:
        cat = conn.execute("SELECT id FROM categories WHERE id = ?", (payload.category_id,)).fetchone()
        if not cat:
            raise HTTPException(status_code=404, detail="Selected category does not exist.")
        dup = conn.execute("SELECT id FROM faqs WHERE normalized_question = ?", (norm,)).fetchone()
        if dup:
            raise HTTPException(status_code=409, detail="An FAQ with this question already exists.")
        cur = conn.execute(
            """
            INSERT INTO faqs (category_id, question, normalized_question, answer, keywords, translations_json, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.category_id,
                payload.question.strip(),
                norm,
                payload.answer.strip(),
                payload.keywords.strip(),
                json.dumps(payload.translations or {}, ensure_ascii=False),
                1 if payload.is_active else 0,
            ),
        )
        new_id = int(cur.lastrowid)
    refresh_nlp_index()
    return {"id": new_id, "message": "FAQ created and NLP index updated."}


@app.put("/api/admin/faqs/{faq_id}")
def admin_update_faq(faq_id: int, payload: FAQCreateUpdate, claims: Dict[str, Any] = Depends(require_admin)):
    norm = normalize_question_key(payload.question)
    with get_db() as conn:
        existing = conn.execute("SELECT id FROM faqs WHERE id = ?", (faq_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="FAQ not found.")
        dup = conn.execute(
            "SELECT id FROM faqs WHERE normalized_question = ? AND id != ?",
            (norm, faq_id),
        ).fetchone()
        if dup:
            raise HTTPException(status_code=409, detail="Another FAQ already uses this exact question.")
        conn.execute(
            """
            UPDATE faqs
            SET category_id = ?, question = ?, normalized_question = ?, answer = ?,
                keywords = ?, translations_json = ?, is_active = ?, updated_at = datetime('now')
            WHERE id = ?
            """,
            (
                payload.category_id,
                payload.question.strip(),
                norm,
                payload.answer.strip(),
                payload.keywords.strip(),
                json.dumps(payload.translations or {}, ensure_ascii=False),
                1 if payload.is_active else 0,
                faq_id,
            ),
        )
    refresh_nlp_index()
    return {"ok": True, "message": "FAQ updated and NLP index rebuilt."}


@app.delete("/api/admin/faqs/{faq_id}")
def admin_delete_faq(faq_id: int, claims: Dict[str, Any] = Depends(require_admin)):
    with get_db() as conn:
        cur = conn.execute("DELETE FROM faqs WHERE id = ?", (faq_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="FAQ not found.")
    refresh_nlp_index()
    return {"deleted": True}


@app.post("/api/admin/categories", status_code=201)
def admin_create_category(payload: CategoryCreateUpdate, claims: Dict[str, Any] = Depends(require_admin)):
    slug = _slugify(payload.name)
    with get_db() as conn:
        dup = conn.execute("SELECT id FROM categories WHERE slug = ? OR lower(name) = lower(?)", (slug, payload.name.strip())).fetchone()
        if dup:
            raise HTTPException(status_code=409, detail="Category already exists.")
        cur = conn.execute(
            "INSERT INTO categories (name, slug, description, icon, color) VALUES (?, ?, ?, ?, ?)",
            (payload.name.strip(), slug, payload.description.strip(), payload.icon.strip(), payload.color.strip()),
        )
        new_id = int(cur.lastrowid)
    return {"id": new_id, "slug": slug}


@app.put("/api/admin/categories/{cat_id}")
def admin_update_category(cat_id: int, payload: CategoryCreateUpdate, claims: Dict[str, Any] = Depends(require_admin)):
    slug = _slugify(payload.name)
    with get_db() as conn:
        existing = conn.execute("SELECT id FROM categories WHERE id = ?", (cat_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Category not found.")
        dup = conn.execute(
            "SELECT id FROM categories WHERE (slug = ? OR lower(name) = lower(?)) AND id != ?",
            (slug, payload.name.strip(), cat_id),
        ).fetchone()
        if dup:
            raise HTTPException(status_code=409, detail="Another category with this name already exists.")
        conn.execute(
            "UPDATE categories SET name = ?, slug = ?, description = ?, icon = ?, color = ? WHERE id = ?",
            (payload.name.strip(), slug, payload.description.strip(), payload.icon.strip(), payload.color.strip(), cat_id),
        )
    refresh_nlp_index()
    return {"ok": True}


@app.delete("/api/admin/categories/{cat_id}")
def admin_delete_category(cat_id: int, claims: Dict[str, Any] = Depends(require_admin)):
    with get_db() as conn:
        count = conn.execute("SELECT COUNT(*) AS c FROM faqs WHERE category_id = ?", (cat_id,)).fetchone()["c"]
        if count > 0:
            raise HTTPException(status_code=400, detail=f"Cannot delete category containing {count} FAQ(s). Move or delete them first.")
        cur = conn.execute("DELETE FROM categories WHERE id = ?", (cat_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Category not found.")
    refresh_nlp_index()
    return {"deleted": True}


@app.get("/api/admin/conversations/{conv_id}")
def admin_get_conversation(conv_id: int, claims: Dict[str, Any] = Depends(require_admin)):
    with get_db() as conn:
        conv = conn.execute("SELECT * FROM conversations WHERE id = ?", (conv_id,)).fetchone()
        if not conv:
            raise HTTPException(status_code=404, detail="Conversation not found.")
        msgs = conn.execute("SELECT * FROM messages WHERE conversation_id = ? ORDER BY id ASC", (conv_id,)).fetchall()
    return {"conversation": dict(conv), "messages": [dict(m) for m in msgs]}


@app.delete("/api/admin/conversations/{conv_id}")
def admin_delete_conversation(conv_id: int, claims: Dict[str, Any] = Depends(require_admin)):
    with get_db() as conn:
        cur = conn.execute("DELETE FROM conversations WHERE id = ?", (conv_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Conversation not found.")
    return {"deleted": True}


@app.get("/api/admin/settings")
def admin_get_settings(claims: Dict[str, Any] = Depends(require_admin)):
    with get_db() as conn:
        s = _load_settings(conn)
    return {
        "similarity_threshold": float(s.get("similarity_threshold", "0.22")),
        "fallback_message": s.get("fallback_message", ""),
        "welcome_message": s.get("welcome_message", ""),
        "engine": nlp_engine.get_engine_info(),
    }


@app.put("/api/admin/settings")
def admin_update_settings(payload: SettingsUpdate, claims: Dict[str, Any] = Depends(require_admin)):
    with get_db() as conn:
        for key, value in (
            ("similarity_threshold", str(round(payload.similarity_threshold, 2))),
            ("fallback_message", payload.fallback_message.strip()),
            ("welcome_message", payload.welcome_message.strip()),
        ):
            conn.execute(
                """
                INSERT INTO settings (key, value, updated_at)
                VALUES (?, ?, datetime('now'))
                ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
                """,
                (key, value),
            )
    refresh_nlp_index()
    return {"ok": True, "engine": nlp_engine.get_engine_info()}


@app.post("/api/admin/reindex")
def admin_reindex(claims: Dict[str, Any] = Depends(require_admin)):
    refresh_nlp_index()
    return {"ok": True, "engine": nlp_engine.get_engine_info()}


@app.post("/api/admin/nlp-test")
def admin_nlp_test(payload: NLPTestRequest, claims: Dict[str, Any] = Depends(require_admin)):
    with get_db() as conn:
        fallback_msg = _load_settings(conn).get("fallback_message")
    return nlp_engine.match(payload.query, lang=payload.language, fallback_message=fallback_msg, top_k_suggestions=5)


# Optional: serve built frontend assets if present in ../frontend/dist
FRONTEND_DIST = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend", "dist"))
if os.path.isdir(FRONTEND_DIST):
    app.mount("/assets", StaticFiles(directory=os.path.join(FRONTEND_DIST, "assets")), name="assets")
    if os.path.isdir(os.path.join(FRONTEND_DIST, "images")):
        app.mount("/images", StaticFiles(directory=os.path.join(FRONTEND_DIST, "images")), name="images")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found")
        target = os.path.realpath(os.path.join(FRONTEND_DIST, full_path))
        dist_root = os.path.realpath(FRONTEND_DIST)
        if full_path and target.startswith(dist_root + os.sep) and os.path.isfile(target):
            return FileResponse(target)
        return FileResponse(os.path.join(dist_root, "index.html"))
