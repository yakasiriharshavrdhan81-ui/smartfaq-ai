"""Real NLP preprocessing, TF-IDF vectorization, and cosine similarity matching engine."""

from __future__ import annotations

import re
import string
import time
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Attempt to load NLTK with graceful offline fallback
try:
    import nltk
    from nltk.corpus import stopwords as nltk_stopwords
    from nltk.stem import PorterStemmer, WordNetLemmatizer

    NLTK_AVAILABLE = True
except Exception:
    nltk = None  # type: ignore
    nltk_stopwords = None  # type: ignore
    PorterStemmer = None  # type: ignore
    WordNetLemmatizer = None  # type: ignore
    NLTK_AVAILABLE = False

# Comprehensive fallback stopwords for English + Spanish, French, German, Hindi (romanized + devanagari)
FALLBACK_STOPWORDS: Dict[str, set[str]] = {
    "en": {
        "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
        "am", "do", "does", "did", "have", "has", "had", "will", "would", "shall",
        "should", "can", "could", "may", "might", "must", "to", "of", "in", "for",
        "on", "with", "at", "by", "from", "as", "into", "through", "during", "before",
        "after", "above", "below", "between", "out", "off", "over", "under", "again",
        "further", "then", "once", "here", "there", "when", "where", "why", "how",
        "all", "any", "both", "each", "few", "more", "most", "other", "some", "such",
        "no", "nor", "not", "only", "own", "same", "so", "than", "too", "very", "s",
        "t", "just", "don", "now", "i", "me", "my", "myself", "we", "our", "ours",
        "you", "your", "yours", "he", "him", "his", "she", "her", "hers", "it", "its",
        "they", "them", "their", "this", "that", "these", "those", "and", "but", "if",
        "or", "because", "about", "what", "which", "who", "whom", "tell", "please",
    },
    "es": {
        "el", "la", "los", "las", "un", "una", "unos", "unas", "de", "del", "en",
        "y", "o", "que", "es", "son", "por", "para", "con", "su", "sus", "mi", "tu",
        "me", "te", "se", "al", "lo", "le", "les", "como", "cual", "donde", "cuando",
        "sobre", "este", "esta", "estos", "estas", "muy", "mas", "pero", "si", "no",
        "hay", "puedo", "puede", "pueden", "hola",
    },
    "fr": {
        "le", "la", "les", "un", "une", "des", "du", "de", "d", "l", "en", "et",
        "ou", "que", "qui", "est", "sont", "pour", "par", "avec", "sur", "dans",
        "ce", "cet", "cette", "ces", "mon", "ton", "son", "ma", "ta", "sa", "nous",
        "vous", "ils", "elles", "je", "tu", "il", "elle", "comment", "quoi", "quel",
        "quelle", "plus", "mais", "pas", "ne", "bonjour",
    },
    "de": {
        "der", "die", "das", "ein", "eine", "einen", "einem", "einer", "und", "oder",
        "ist", "sind", "war", "fuer", "fur", "mit", "auf", "in", "im", "von", "zu",
        "zum", "zur", "ich", "du", "er", "sie", "es", "wir", "ihr", "wie", "was",
        "wer", "wo", "wann", "nicht", "aber", "auch", "kann", "koennen", "mein",
        "dein", "ihr", "hallo",
    },
    "hi": {
        "kya", "hai", "hain", "ka", "ki", "ke", "ko", "me", "mein", "par", "se",
        "aur", "ya", "ye", "yeh", "wo", "woh", "kaise", "kahan", "kab", "kyun",
        "aap", "tum", "hum", "main", "mera", "meri", "mere", "kar", "sakta", "sakti",
        "क्या", "है", "हैं", "का", "की", "के", "को", "में", "पर", "से", "और", "या",
        "यह", "वह", "कैसे", "कहाँ", "कब", "क्यों", "आप", "मैं", "मेरा", "कर",
    },
}

# Common domain synonyms & acronyms expanded during NLP normalization for smarter matching
SYNONYM_EXPANSIONS: Dict[str, str] = {
    "ai": "artificial intelligence ai",
    "ml": "machine learning ml",
    "nlp": "natural language processing nlp",
    "dl": "deep learning dl",
    "faq": "frequently asked questions faq",
    "faqs": "frequently asked questions faq",
    "pwd": "password",
    "pw": "password",
    "pass": "password",
    "cost": "price pricing cost",
    "costs": "price pricing cost",
    "fee": "price pricing fee cost",
    "fees": "price pricing fee cost",
    "bill": "billing payment invoice",
    "refunds": "refund money back",
    "pay": "payment billing pay",
    "signin": "login sign in account",
    "signup": "register sign up create account",
    "24x7": "24/7 always available anytime",
    "247": "24/7 always available anytime",
    "bot": "chatbot assistant",
    "help": "support help contact",
    "err": "error issue bug",
    "fix": "troubleshoot fix resolve",
}

MULTILINGUAL_FALLBACKS: Dict[str, str] = {
    "en": "Sorry, I couldn't find a suitable answer. Could you please rephrase your question?",
    "es": "Lo siento, no pude encontrar una respuesta adecuada. ¿Podrías reformular tu pregunta?",
    "fr": "Désolé, je n'ai pas trouvé de réponse appropriée. Pourriez-vous reformuler votre question ?",
    "de": "Entschuldigung, ich konnte keine passende Antwort finden. Könnten Sie Ihre Frage bitte umformulieren?",
    "hi": "क्षमा करें, मुझे उपयुक्त उत्तर नहीं मिला। क्या आप कृपया अपना प्रश्न दोबारा पूछ सकते हैं?",
}

PUNCTUATION_TABLE = str.maketrans(string.punctuation + "¿¡।", " " * (len(string.punctuation) + 3))


def _simple_stem(word: str) -> str:
    """Lightweight deterministic fallback stemmer when NLTK is unavailable."""
    if len(word) <= 3:
        return word
    for suffix in ("ization", "ational", "fulness", "ousness", "iveness", "ement", "ment", "ness", "tion", "sion", "able", "ible", "ings", "ing", "ies", "ied", "ers", "est", "ful", "ous", "ive", "ize", "ise", "ed", "er", "ly", "es", "s"):
        if word.endswith(suffix) and len(word) - len(suffix) >= 3:
            if suffix in ("ies", "ied"):
                return word[: -len(suffix)] + "y"
            return word[: -len(suffix)]
    return word


def normalize_question_key(text: str) -> str:
    """Normalize a question string for duplicate detection."""
    cleaned = text.lower().translate(PUNCTUATION_TABLE)
    return re.sub(r"\s+", " ", cleaned).strip()


class NLPEngine:
    """TF-IDF + Cosine Similarity NLP question-matching engine with full step tracing."""

    def __init__(self, similarity_threshold: float = 0.22) -> None:
        self.similarity_threshold = similarity_threshold
        self._nltk_ready = False
        self._stemmer = None
        self._lemmatizer = None
        self._stopwords: Dict[str, set[str]] = {k: set(v) for k, v in FALLBACK_STOPWORDS.items()}
        self._init_nltk()

        self.faqs: List[Dict[str, Any]] = []
        self.word_vectorizer: Optional[TfidfVectorizer] = None
        self.char_vectorizer: Optional[TfidfVectorizer] = None
        self.word_matrix = None
        self.char_matrix = None
        self.lang_vectors: Dict[str, Tuple[TfidfVectorizer, Any, List[int]]] = {}
        self.last_indexed_at: Optional[float] = None

    def _init_nltk(self) -> None:
        """Initialize NLTK components instantaneously from local corpora without blocking startup."""
        if not NLTK_AVAILABLE or nltk is None:
            return
        try:
            # PorterStemmer requires zero downloaded corpora — always available offline
            if PorterStemmer is not None:
                self._stemmer = PorterStemmer()

            self._has_punkt = False
            self._has_wordnet = False
            self._has_stopwords = False

            for pkg_name, path in (
                ("punkt_tab", "tokenizers/punkt_tab"),
                ("punkt", "tokenizers/punkt"),
            ):
                try:
                    nltk.data.find(path)
                    self._has_punkt = True
                    break
                except LookupError:
                    continue

            try:
                nltk.data.find("corpora/wordnet")
                if WordNetLemmatizer is not None:
                    self._lemmatizer = WordNetLemmatizer()
                    self._has_wordnet = True
            except LookupError:
                pass

            try:
                nltk.data.find("corpora/stopwords")
                if nltk_stopwords is not None:
                    for code, name in (
                        ("en", "english"),
                        ("es", "spanish"),
                        ("fr", "french"),
                        ("de", "german"),
                    ):
                        try:
                            self._stopwords[code] = set(nltk_stopwords.words(name)) | FALLBACK_STOPWORDS[code]
                        except Exception:
                            pass
                    self._has_stopwords = True
            except LookupError:
                pass

            self._nltk_ready = bool(self._stemmer)
        except Exception:
            self._nltk_ready = False

    def get_engine_info(self) -> Dict[str, Any]:
        if self._nltk_ready and getattr(self, "_has_wordnet", False) and getattr(self, "_has_punkt", False):
            method = "NLTK WordNet Lemmatizer + Porter Stemmer + TF-IDF Cosine Similarity"
        elif self._nltk_ready:
            method = "NLTK Porter Stemmer + TF-IDF Cosine Similarity"
        else:
            method = "Regex Tokenizer + Rule Stemmer + TF-IDF Cosine Similarity"
        return {
            "nltk_ready": self._nltk_ready,
            "nltk_installed": NLTK_AVAILABLE,
            "nltk_corpora": {
                "punkt": getattr(self, "_has_punkt", False),
                "wordnet": getattr(self, "_has_wordnet", False),
                "stopwords": getattr(self, "_has_stopwords", False),
            },
            "method": method,
            "similarity_threshold": self.similarity_threshold,
            "indexed_faqs": len(self.faqs),
            "last_indexed_at": self.last_indexed_at,
        }

    def preprocess(self, text: str, lang: str = "en", expand_synonyms: bool = True) -> Dict[str, Any]:
        """Run the full 6-step NLP preprocessing workflow and return trace + processed text."""
        original = text.strip()
        # Step 2: Lowercase
        lowercased = original.lower()

        # Step 3: Remove punctuation & unnecessary special characters (preserve unicode letters for multilingual)
        # Keep 24/7 as a meaningful token before stripping punctuation
        preserved = lowercased.replace("24/7", "24x7")
        cleaned = preserved.translate(PUNCTUATION_TABLE)
        cleaned = re.sub(r"[^\w\s\u0900-\u097F]", " ", cleaned)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()

        # Step 4: Tokenize
        tokens: List[str] = []
        if self._nltk_ready and getattr(self, "_has_punkt", False) and nltk is not None and lang == "en":
            try:
                tokens = [t for t in nltk.word_tokenize(cleaned) if t.strip()]
            except Exception:
                tokens = [t for t in cleaned.split(" ") if t]
        else:
            tokens = [t for t in cleaned.split(" ") if t]

        # Step 5: Remove stop words (keep tokens if query would otherwise become empty)
        lang_sw = self._stopwords.get(lang, self._stopwords["en"])
        filtered = [t for t in tokens if t not in lang_sw]
        if not filtered:
            filtered = tokens[:]

        # Step 6: Lemmatization / Stemming
        processed_tokens: List[str] = []
        for tok in filtered:
            if lang == "en" and self._nltk_ready and self._stemmer:
                try:
                    lemma = self._lemmatizer.lemmatize(tok) if self._lemmatizer else tok
                    # Keep short acronyms intact for crisp matching
                    if len(lemma) <= 3:
                        processed_tokens.append(lemma)
                    else:
                        processed_tokens.append(self._stemmer.stem(lemma))
                except Exception:
                    processed_tokens.append(_simple_stem(tok))
            else:
                processed_tokens.append(_simple_stem(tok) if lang == "en" else tok)

        # Optional synonym enrichment for matching robustness
        final_tokens = list(processed_tokens)
        if expand_synonyms and lang == "en":
            for raw_tok in filtered:
                if raw_tok in SYNONYM_EXPANSIONS:
                    for extra in SYNONYM_EXPANSIONS[raw_tok].split():
                        base_extra = self._lemmatizer.lemmatize(extra) if self._lemmatizer else extra
                        stemmed_extra = (
                            self._stemmer.stem(base_extra)
                            if (self._nltk_ready and self._stemmer and len(extra) > 3)
                            else (_simple_stem(extra) if len(extra) > 3 else extra)
                        )
                        if stemmed_extra not in final_tokens:
                            final_tokens.append(stemmed_extra)

        processed_text = " ".join(final_tokens) if final_tokens else cleaned

        return {
            "original": original,
            "lowercased": lowercased,
            "cleaned": cleaned,
            "tokens": tokens,
            "tokens_no_stopwords": filtered,
            "stemmed_tokens": processed_tokens,
            "processed_text": processed_text,
            "language": lang,
        }

    def build_index(self, faqs: List[Dict[str, Any]]) -> None:
        """Vectorize all active FAQs using word + char TF-IDF matrices."""
        self.faqs = [f for f in faqs if f.get("is_active", 1)]
        if not self.faqs:
            self.word_vectorizer = None
            self.char_vectorizer = None
            self.word_matrix = None
            self.char_matrix = None
            self.lang_vectors = {}
            self.last_indexed_at = time.time()
            return

        corpus: List[str] = []
        raw_corpus: List[str] = []
        for faq in self.faqs:
            # Repeat question twice so question terms weigh more than keywords
            q_text = faq.get("question", "")
            kw_text = faq.get("keywords", "")
            combined = f"{q_text} {q_text} {kw_text}".strip()
            prep = self.preprocess(combined, lang="en", expand_synonyms=True)
            corpus.append(prep["processed_text"])
            raw_corpus.append(f"{q_text} {kw_text}".lower())

        self.word_vectorizer = TfidfVectorizer(ngram_range=(1, 2), min_df=1, sublinear_tf=True)
        self.word_matrix = self.word_vectorizer.fit_transform(corpus)

        self.char_vectorizer = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), min_df=1, sublinear_tf=True)
        self.char_matrix = self.char_vectorizer.fit_transform(raw_corpus)

        # Build multilingual indices from translations_json so non-English queries match directly
        self.lang_vectors = {}
        for lang_code in ("es", "fr", "de", "hi"):
            lang_docs: List[str] = []
            lang_indices: List[int] = []
            for idx, faq in enumerate(self.faqs):
                trans = faq.get("translations") or {}
                entry = trans.get(lang_code)
                if entry and entry.get("question"):
                    q_trans = entry["question"]
                    kw_trans = entry.get("keywords", faq.get("keywords", ""))
                    prep_t = self.preprocess(f"{q_trans} {q_trans} {kw_trans}", lang=lang_code, expand_synonyms=False)
                    lang_docs.append(prep_t["processed_text"])
                    lang_indices.append(idx)
            if lang_docs:
                vec = TfidfVectorizer(ngram_range=(1, 2), min_df=1, sublinear_tf=True)
                mat = vec.fit_transform(lang_docs)
                self.lang_vectors[lang_code] = (vec, mat, lang_indices)

        self.last_indexed_at = time.time()

    def _get_localized_faq(self, faq: Dict[str, Any], lang: str) -> Tuple[str, str]:
        """Return localized (question, answer) if available, otherwise English."""
        if lang != "en":
            trans = faq.get("translations") or {}
            entry = trans.get(lang)
            if entry and entry.get("question") and entry.get("answer"):
                return entry["question"], entry["answer"]
        return faq["question"], faq["answer"]

    def match(
        self,
        query: str,
        lang: str = "en",
        fallback_message: Optional[str] = None,
        top_k_suggestions: int = 3,
    ) -> Dict[str, Any]:
        """Match a user question against the indexed FAQs using TF-IDF + Cosine Similarity."""
        t0 = time.perf_counter()
        if not self.faqs or self.word_vectorizer is None or self.word_matrix is None:
            elapsed = round((time.perf_counter() - t0) * 1000, 2)
            return {
                "is_answered": False,
                "answer": fallback_message or MULTILINGUAL_FALLBACKS.get(lang, MULTILINGUAL_FALLBACKS["en"]),
                "confidence": 0.0,
                "matched_faq": None,
                "suggestions": [],
                "response_time_ms": elapsed,
                "nlp_trace": {
                    **self.preprocess(query, lang=lang),
                    "confidence": 0.0,
                    "threshold": self.similarity_threshold,
                    "method": "TF-IDF + Cosine Similarity",
                    "top_candidates": [],
                },
            }

        prep = self.preprocess(query, lang=lang, expand_synonyms=(lang == "en"))
        scores = np.zeros(len(self.faqs), dtype=float)

        # Primary score: English TF-IDF word + char hybrid
        q_word_vec = self.word_vectorizer.transform([prep["processed_text"]])
        word_scores = cosine_similarity(q_word_vec, self.word_matrix).flatten()

        q_char_vec = self.char_vectorizer.transform([prep["cleaned"]]) if self.char_vectorizer is not None else None
        char_scores = (
            cosine_similarity(q_char_vec, self.char_matrix).flatten()
            if (q_char_vec is not None and self.char_matrix is not None)
            else np.zeros_like(word_scores)
        )

        # Word similarity carries 78%, char n-gram carries 22% to handle minor typos cleanly
        scores = 0.78 * word_scores + 0.22 * char_scores

        # If non-English language has a dedicated index, compute native cosine similarity & take best
        if lang != "en" and lang in self.lang_vectors:
            vec, mat, indices = self.lang_vectors[lang]
            lang_q_vec = vec.transform([prep["processed_text"]])
            lang_scores = cosine_similarity(lang_q_vec, mat).flatten()
            for local_i, faq_idx in enumerate(indices):
                if lang_scores[local_i] > scores[faq_idx]:
                    scores[faq_idx] = lang_scores[local_i]

        ranked_indices = np.argsort(scores)[::-1]
        best_idx = int(ranked_indices[0])
        best_score = float(scores[best_idx])

        # Exact normalized match boost to 1.0
        norm_query = normalize_question_key(query)
        best_faq = self.faqs[best_idx]
        if normalize_question_key(best_faq["question"]) == norm_query:
            best_score = 1.0
        elif lang != "en":
            lq, _ = self._get_localized_faq(best_faq, lang)
            if normalize_question_key(lq) == norm_query:
                best_score = 1.0

        # Clamp and round
        best_score = round(min(max(best_score, 0.0), 1.0), 4)
        is_answered = best_score >= self.similarity_threshold

        # Build top candidates trace
        top_candidates = []
        for idx in ranked_indices[:4]:
            faq_item = self.faqs[int(idx)]
            q_loc, _ = self._get_localized_faq(faq_item, lang)
            top_candidates.append(
                {
                    "id": faq_item["id"],
                    "question": q_loc,
                    "category": faq_item.get("category_name", "General"),
                    "score": round(float(scores[int(idx)]), 4),
                }
            )

        # Build smart suggestions (related questions, excluding exact matched FAQ if answered)
        suggestions = []
        for idx in ranked_indices:
            if len(suggestions) >= top_k_suggestions:
                break
            idx_int = int(idx)
            if is_answered and idx_int == best_idx:
                continue
            cand_score = float(scores[idx_int])
            if cand_score < 0.05 and len(suggestions) >= 2:
                continue
            faq_item = self.faqs[idx_int]
            q_loc, _ = self._get_localized_faq(faq_item, lang)
            suggestions.append(
                {
                    "id": faq_item["id"],
                    "question": q_loc,
                    "category": faq_item.get("category_name", "General"),
                    "score": round(cand_score, 4),
                }
            )

        elapsed = round((time.perf_counter() - t0) * 1000, 2)

        if is_answered:
            q_loc, a_loc = self._get_localized_faq(best_faq, lang)
            answer_text = a_loc
            matched_payload = {
                "id": best_faq["id"],
                "question": q_loc,
                "answer": a_loc,
                "category_id": best_faq["category_id"],
                "category_name": best_faq.get("category_name", "General"),
            }
        else:
            default_fb = MULTILINGUAL_FALLBACKS.get(lang, MULTILINGUAL_FALLBACKS["en"])
            answer_text = (fallback_message if (lang == "en" and fallback_message) else default_fb)
            matched_payload = None

        return {
            "is_answered": is_answered,
            "answer": answer_text,
            "confidence": best_score,
            "matched_faq": matched_payload,
            "suggestions": suggestions,
            "response_time_ms": elapsed,
            "nlp_trace": {
                **prep,
                "confidence": best_score,
                "threshold": self.similarity_threshold,
                "is_answered": is_answered,
                "method": "NLTK + TF-IDF + Cosine Similarity" if self._nltk_ready else "TF-IDF + Cosine Similarity",
                "response_time_ms": elapsed,
                "top_candidates": top_candidates,
            },
        }

    def suggest(self, prefix: str, lang: str = "en", limit: int = 5) -> List[Dict[str, Any]]:
        """Return live smart suggestions while the user types."""
        q = prefix.strip()
        if not q or not self.faqs:
            return []

        norm_q = q.lower()
        scored: List[Tuple[float, Dict[str, Any]]] = []

        # Combine TF-IDF similarity with simple substring boost
        prep = self.preprocess(q, lang=lang, expand_synonyms=(lang == "en"))
        tfidf_scores = np.zeros(len(self.faqs))
        if self.word_vectorizer is not None and self.word_matrix is not None:
            q_vec = self.word_vectorizer.transform([prep["processed_text"]])
            tfidf_scores = cosine_similarity(q_vec, self.word_matrix).flatten()

        for i, faq in enumerate(self.faqs):
            q_loc, _ = self._get_localized_faq(faq, lang)
            s = float(tfidf_scores[i])
            if norm_q in q_loc.lower():
                s += 0.45
            if norm_q in faq.get("keywords", "").lower():
                s += 0.2
            if s > 0.08:
                scored.append((s, faq))

        scored.sort(key=lambda item: item[0], reverse=True)
        out = []
        for s, faq in scored[:limit]:
            q_loc, _ = self._get_localized_faq(faq, lang)
            out.append(
                {
                    "id": faq["id"],
                    "question": q_loc,
                    "category": faq.get("category_name", "General"),
                    "score": round(min(s, 1.0), 3),
                }
            )
        return out
