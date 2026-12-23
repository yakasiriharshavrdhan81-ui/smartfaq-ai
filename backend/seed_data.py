"""Seed initial categories, rich multilingual FAQs, settings, admin, and demo analytics."""

from __future__ import annotations

import json
import sqlite3
from typing import Dict, List, Any

from auth import hash_password
from nlp_engine import normalize_question_key

CATEGORIES: List[Dict[str, str]] = [
    {
        "name": "General Questions",
        "slug": "general-questions",
        "description": "Overview, availability, and everyday questions about SmartFAQ AI.",
        "icon": "Sparkles",
        "color": "#4338CA",
    },
    {
        "name": "Education",
        "slug": "education",
        "description": "Learning resources, AI fundamentals, courses, and study guidance.",
        "icon": "GraduationCap",
        "color": "#7C3AED",
    },
    {
        "name": "Technology",
        "slug": "technology",
        "description": "Artificial Intelligence, Machine Learning, NLP, and how the engine works.",
        "icon": "Cpu",
        "color": "#06B6D4",
    },
    {
        "name": "Products & Services",
        "slug": "products-services",
        "description": "Plans, features, integrations, and enterprise capabilities.",
        "icon": "Layers",
        "color": "#8B5CF6",
    },
    {
        "name": "Account Support",
        "slug": "account-support",
        "description": "Sign up, login, passwords, profiles, and security controls.",
        "icon": "UserCheck",
        "color": "#2563EB",
    },
    {
        "name": "Payment & Billing",
        "slug": "payment-billing",
        "description": "Pricing, invoices, payment methods, renewals, and refunds.",
        "icon": "CreditCard",
        "color": "#0D9488",
    },
    {
        "name": "Technical Support",
        "slug": "technical-support",
        "description": "Troubleshooting, browser compatibility, API issues, and performance.",
        "icon": "Wrench",
        "color": "#D97706",
    },
    {
        "name": "Contact & Help",
        "slug": "contact-help",
        "description": "How to reach our support team, business inquiries, and feedback.",
        "icon": "Headphones",
        "color": "#EC4899",
    },
]

FAQS: List[Dict[str, Any]] = [
    # --- Technology (includes required samples verbatim) ---
    {
        "category": "Technology",
        "question": "What is artificial intelligence?",
        "answer": "Artificial Intelligence is a technology that enables machines to perform tasks that normally require human intelligence.",
        "keywords": "ai artificial intelligence definition smart machines automation",
        "translations": {
            "es": {
                "question": "¿Qué es la inteligencia artificial?",
                "answer": "La Inteligencia Artificial es una tecnología que permite a las máquinas realizar tareas que normalmente requieren inteligencia humana.",
            },
            "fr": {
                "question": "Qu'est-ce que l'intelligence artificielle ?",
                "answer": "L'intelligence artificielle est une technologie qui permet aux machines d'accomplir des tâches nécessitant normalement l'intelligence humaine.",
            },
            "de": {
                "question": "Was ist künstliche Intelligenz?",
                "answer": "Künstliche Intelligenz ist eine Technologie, die es Maschinen ermöglicht, Aufgaben auszuführen, die normalerweise menschliche Intelligenz erfordern.",
            },
            "hi": {
                "question": "कृत्रिम बुद्धिमत्ता (AI) क्या है?",
                "answer": "कृत्रिम बुद्धिमत्ता (AI) एक ऐसी तकनीक है जो मशीनों को ऐसे कार्य करने में सक्षम बनाती है जिनके लिए सामान्यतः मानव बुद्धिमत्ता की आवश्यकता होती है।",
            },
        },
        "hit_count": 48,
        "helpful_count": 41,
        "not_helpful_count": 2,
    },
    {
        "category": "Technology",
        "question": "What is machine learning?",
        "answer": "Machine Learning is a branch of AI that enables computers to learn from data and improve their performance.",
        "keywords": "ml machine learning data models training algorithms ai",
        "translations": {
            "es": {
                "question": "¿Qué es el aprendizaje automático?",
                "answer": "El aprendizaje automático (Machine Learning) es una rama de la IA que permite a las computadoras aprender de los datos y mejorar su rendimiento.",
            },
            "fr": {
                "question": "Qu'est-ce que l'apprentissage automatique ?",
                "answer": "L'apprentissage automatique est une branche de l'IA qui permet aux ordinateurs d'apprendre à partir des données et d'améliorer leurs performances.",
            },
            "de": {
                "question": "Was ist maschinelles Lernen?",
                "answer": "Maschinelles Lernen ist ein Teilbereich der KI, der es Computern ermöglicht, aus Daten zu lernen und ihre Leistung zu verbessern.",
            },
            "hi": {
                "question": "मशीन लर्निंग क्या है?",
                "answer": "मशीन लर्निंग AI की एक शाखा है जो कंप्यूटर को डेटा से सीखने और अपने प्रदर्शन को बेहतर बनाने में सक्षम बनाती है।",
            },
        },
        "hit_count": 39,
        "helpful_count": 34,
        "not_helpful_count": 1,
    },
    {
        "category": "Technology",
        "question": "What is NLP?",
        "answer": "Natural Language Processing helps computers understand, process and respond to human language.",
        "keywords": "nlp natural language processing text analysis tokenization nltk spacy",
        "translations": {
            "es": {
                "question": "¿Qué es el PNL o NLP?",
                "answer": "El Procesamiento del Lenguaje Natural ayuda a las computadoras a comprender, procesar y responder al lenguaje humano.",
            },
            "fr": {
                "question": "Qu'est-ce que le TAL ou NLP ?",
                "answer": "Le traitement automatique du langage naturel aide les ordinateurs à comprendre, traiter et répondre au langage humain.",
            },
            "de": {
                "question": "Was ist NLP?",
                "answer": "Natural Language Processing hilft Computern, menschliche Sprache zu verstehen, zu verarbeiten und darauf zu antworten.",
            },
            "hi": {
                "question": "NLP क्या है?",
                "answer": "नेचुरल लैंग्वेज प्रोसेसिंग (NLP) कंप्यूटर को मानव भाषा को समझने, प्रोसेस करने और उत्तर देने में मदद करता है।",
            },
        },
        "hit_count": 44,
        "helpful_count": 38,
        "not_helpful_count": 2,
    },
    {
        "category": "Technology",
        "question": "How does TF-IDF and cosine similarity work?",
        "answer": "TF-IDF converts cleaned text into numerical importance vectors based on term frequency and inverse document frequency. Cosine similarity then measures the angle between your question vector and each stored FAQ vector to find the closest semantic match.",
        "keywords": "tfidf tf-idf cosine similarity vector matching algorithm score",
        "translations": {
            "es": {
                "question": "¿Cómo funciona TF-IDF y la similitud del coseno?",
                "answer": "TF-IDF convierte el texto limpio en vectores numéricos según la importancia de cada término, y la similitud del coseno mide la cercanía entre tu pregunta y cada FAQ almacenada.",
            },
        },
        "hit_count": 22,
        "helpful_count": 19,
        "not_helpful_count": 1,
    },
    {
        "category": "Technology",
        "question": "What is deep learning?",
        "answer": "Deep Learning is a specialized subset of machine learning that uses multi-layered artificial neural networks to learn complex patterns from large volumes of images, audio, or text.",
        "keywords": "deep learning neural networks layers dl ai",
        "translations": {},
        "hit_count": 15,
        "helpful_count": 12,
        "not_helpful_count": 0,
    },
    # --- General Questions (includes required sample verbatim) ---
    {
        "category": "General Questions",
        "question": "Is this chatbot available 24/7?",
        "answer": "Yes, the chatbot is designed to provide automated assistance at any time.",
        "keywords": "24/7 always available anytime hours open uptime night weekend",
        "translations": {
            "es": {
                "question": "¿Este chatbot está disponible 24/7?",
                "answer": "Sí, el chatbot está diseñado para brindar asistencia automatizada en cualquier momento.",
            },
            "fr": {
                "question": "Ce chatbot est-il disponible 24h/24 et 7j/7 ?",
                "answer": "Oui, le chatbot est conçu pour fournir une assistance automatisée à tout moment.",
            },
            "de": {
                "question": "Ist dieser Chatbot rund um die Uhr verfügbar?",
                "answer": "Ja, der Chatbot ist so konzipiert, dass er jederzeit automatisierte Unterstützung bietet.",
            },
            "hi": {
                "question": "क्या यह चैटबॉट 24/7 उपलब्ध है?",
                "answer": "हाँ, यह चैटबॉट किसी भी समय स्वचालित सहायता प्रदान करने के लिए डिज़ाइन किया गया है।",
            },
        },
        "hit_count": 33,
        "helpful_count": 29,
        "not_helpful_count": 1,
    },
    {
        "category": "General Questions",
        "question": "What is SmartFAQ AI?",
        "answer": "SmartFAQ AI is an intelligent question-and-answer assistant powered by NLP, TF-IDF vectorization, and cosine similarity. It understands natural user questions and delivers instant, accurate answers from a curated knowledge base.",
        "keywords": "smartfaq about platform assistant overview purpose",
        "translations": {
            "es": {
                "question": "¿Qué es SmartFAQ AI?",
                "answer": "SmartFAQ AI es un asistente inteligente de preguntas y respuestas impulsado por NLP, TF-IDF y similitud del coseno para dar respuestas instantáneas y precisas.",
            },
        },
        "hit_count": 28,
        "helpful_count": 25,
        "not_helpful_count": 0,
    },
    {
        "category": "General Questions",
        "question": "Which languages does the chatbot support?",
        "answer": "SmartFAQ AI supports English, Spanish, French, German, and Hindi. You can switch your preferred language from the top navigation bar or inside the chat interface at any time.",
        "keywords": "language multilingual translate spanish french german hindi english",
        "translations": {},
        "hit_count": 19,
        "helpful_count": 17,
        "not_helpful_count": 1,
    },
    {
        "category": "General Questions",
        "question": "Can I export or download my chat history?",
        "answer": "Yes! Inside the chatbot window, click the Export button to download your full conversation as either a clean TXT file or a professionally formatted PDF document.",
        "keywords": "export download chat history pdf txt save transcript",
        "translations": {},
        "hit_count": 17,
        "helpful_count": 15,
        "not_helpful_count": 0,
    },
    {
        "category": "General Questions",
        "question": "Does SmartFAQ AI have a dark mode?",
        "answer": "Yes! Click the moon or sun icon in the top navigation bar to switch smoothly between Light Lavender mode and Midnight Dark mode. Your preference is saved automatically.",
        "keywords": "dark mode light theme appearance toggle ui",
        "translations": {},
        "hit_count": 14,
        "helpful_count": 14,
        "not_helpful_count": 0,
    },
    # --- Contact & Help (includes required sample verbatim) ---
    {
        "category": "Contact & Help",
        "question": "How can I contact support?",
        "answer": "You can contact our support team through the Contact Us section.",
        "keywords": "contact support help team reach email phone customer service",
        "translations": {
            "es": {
                "question": "¿Cómo puedo contactar al soporte?",
                "answer": "Puedes contactar a nuestro equipo de soporte a través de la sección Contáctanos.",
            },
            "fr": {
                "question": "Comment puis-je contacter le support ?",
                "answer": "Vous pouvez contacter notre équipe d'assistance via la section Contactez-nous.",
            },
            "de": {
                "question": "Wie kann ich den Support kontaktieren?",
                "answer": "Sie können unser Support-Team über den Bereich Kontakt erreichen.",
            },
            "hi": {
                "question": "मैं सहायता टीम से कैसे संपर्क कर सकता हूँ?",
                "answer": "आप हमारे संपर्क (Contact Us) अनुभाग के माध्यम से हमारी सहायता टीम से संपर्क कर सकते हैं।",
            },
        },
        "hit_count": 36,
        "helpful_count": 30,
        "not_helpful_count": 2,
    },
    {
        "category": "Contact & Help",
        "question": "What are your support response times?",
        "answer": "The AI assistant answers instantly 24/7 in milliseconds. For human support inquiries submitted through the Contact Us form, our team responds within 4 business hours on weekdays.",
        "keywords": "response time hours sla reply wait human support",
        "translations": {},
        "hit_count": 12,
        "helpful_count": 10,
        "not_helpful_count": 0,
    },
    {
        "category": "Contact & Help",
        "question": "How do I give feedback on an answer?",
        "answer": "Every chatbot response includes thumbs-up (Helpful) and thumbs-down (Not Helpful) buttons below the answer. Your feedback goes straight into the Admin Dashboard to improve our knowledge base.",
        "keywords": "feedback rate helpful thumbs up down review quality",
        "translations": {},
        "hit_count": 11,
        "helpful_count": 9,
        "not_helpful_count": 0,
    },
    {
        "category": "Contact & Help",
        "question": "Where is SmartFAQ AI located?",
        "answer": "SmartFAQ AI operates as a cloud-first global platform with distributed support teams across North America, Europe, and Asia-Pacific.",
        "keywords": "location office address headquarters company where",
        "translations": {},
        "hit_count": 8,
        "helpful_count": 7,
        "not_helpful_count": 1,
    },
    # --- Education ---
    {
        "category": "Education",
        "question": "How can students use SmartFAQ AI for studying?",
        "answer": "Students can ask concept definitions, browse curated Education FAQs, listen to answers with Text-to-Speech, inspect the NLP pipeline trace step-by-step, and export study notes as PDF.",
        "keywords": "students study learning school college homework education",
        "translations": {},
        "hit_count": 21,
        "helpful_count": 18,
        "not_helpful_count": 1,
    },
    {
        "category": "Education",
        "question": "What is the difference between AI, ML, and Deep Learning?",
        "answer": "Artificial Intelligence is the broadest field of creating smart machines. Machine Learning is a subset of AI focused on learning from data. Deep Learning is a subset of Machine Learning that uses multi-layered neural networks.",
        "keywords": "difference compare ai ml deep learning hierarchy",
        "translations": {},
        "hit_count": 27,
        "helpful_count": 24,
        "not_helpful_count": 0,
    },
    {
        "category": "Education",
        "question": "What is text preprocessing in NLP?",
        "answer": "Text preprocessing cleans raw human text so algorithms can analyze it effectively. It typically includes lowercasing, removing punctuation, tokenization, stop-word removal, and stemming or lemmatization.",
        "keywords": "preprocessing cleaning tokenization stemming lemmatization stopwords nlp",
        "translations": {},
        "hit_count": 18,
        "helpful_count": 16,
        "not_helpful_count": 0,
    },
    {
        "category": "Education",
        "question": "Do you offer certificates or learning guides?",
        "answer": "Our Education category provides concise, beginner-friendly AI and NLP guides. Enterprise and academic plans also include custom curriculum FAQ packs for universities.",
        "keywords": "certificate course guide university curriculum training",
        "translations": {},
        "hit_count": 9,
        "helpful_count": 7,
        "not_helpful_count": 1,
    },
    # --- Products & Services ---
    {
        "category": "Products & Services",
        "question": "What features are included in SmartFAQ AI?",
        "answer": "SmartFAQ AI includes real-time NLP matching, voice input, text-to-speech, multilingual answers, smart suggestions, chat history, TXT/PDF export, dark mode, floating chat widget, and a full analytics Admin Dashboard.",
        "keywords": "features capabilities tools included services product",
        "translations": {},
        "hit_count": 25,
        "helpful_count": 22,
        "not_helpful_count": 0,
    },
    {
        "category": "Products & Services",
        "question": "Can I embed the chat widget on my website?",
        "answer": "Yes! SmartFAQ AI includes a responsive floating assistant widget that works seamlessly on mobile, tablet, and desktop layouts and connects directly to the REST API.",
        "keywords": "embed widget website integration floating chatbot popup",
        "translations": {},
        "hit_count": 16,
        "helpful_count": 14,
        "not_helpful_count": 0,
    },
    {
        "category": "Products & Services",
        "question": "How do admins add or update FAQs?",
        "answer": "Authorized admins can sign in to the Admin Dashboard, open the Manage FAQs tab, and add, edit, or delete questions and categories. The TF-IDF search index rebuilds automatically in real time.",
        "keywords": "admin add edit delete manage faq update database dashboard",
        "translations": {},
        "hit_count": 20,
        "helpful_count": 18,
        "not_helpful_count": 0,
    },
    {
        "category": "Products & Services",
        "question": "Does SmartFAQ AI provide a REST API?",
        "answer": "Yes! Our FastAPI backend exposes clean REST endpoints for chat matching, smart suggestions, FAQ browsing, feedback submission, chat history, and authenticated admin management.",
        "keywords": "api rest endpoints integration fastapi backend json swagger",
        "translations": {},
        "hit_count": 14,
        "helpful_count": 12,
        "not_helpful_count": 0,
    },
    # --- Account Support ---
    {
        "category": "Account Support",
        "question": "How do I reset my password?",
        "answer": "Click 'Forgot Password' on the login screen, enter your registered email address, and follow the secure verification link sent to your inbox. For admin accounts, contact your workspace super-admin.",
        "keywords": "reset password forgot login access recover account",
        "translations": {},
        "hit_count": 23,
        "helpful_count": 19,
        "not_helpful_count": 2,
    },
    {
        "category": "Account Support",
        "question": "Do I need an account to use the chatbot?",
        "answer": "No! Visitors can start chatting immediately without signing up. Your chat history is safely preserved for your session. Only the Admin Dashboard requires secure login credentials.",
        "keywords": "account signup register login required free guest",
        "translations": {},
        "hit_count": 19,
        "helpful_count": 17,
        "not_helpful_count": 0,
    },
    {
        "category": "Account Support",
        "question": "How is my conversation data protected?",
        "answer": "We validate all inputs, protect admin APIs with signed bearer tokens and salted PBKDF2 password hashes, and isolate user conversation histories by unique session identifiers.",
        "keywords": "security privacy data protection encryption safe gdpr",
        "translations": {},
        "hit_count": 15,
        "helpful_count": 14,
        "not_helpful_count": 0,
    },
    {
        "category": "Account Support",
        "question": "How can I delete my chat history?",
        "answer": "Open the chat history sidebar, hover over any saved conversation, and click the trash icon. You can also click 'Clear Conversation' inside the active chat window.",
        "keywords": "delete remove clear chat history conversations privacy",
        "translations": {},
        "hit_count": 11,
        "helpful_count": 10,
        "not_helpful_count": 0,
    },
    # --- Payment & Billing ---
    {
        "category": "Payment & Billing",
        "question": "What are your pricing plans?",
        "answer": "SmartFAQ AI offers a generous Free Starter plan for personal and academic projects, a Pro plan at $29/month for growing teams, and custom Enterprise pricing with dedicated SLA and PostgreSQL scaling.",
        "keywords": "pricing price cost plans free pro enterprise subscription",
        "translations": {},
        "hit_count": 31,
        "helpful_count": 25,
        "not_helpful_count": 2,
    },
    {
        "category": "Payment & Billing",
        "question": "Which payment methods do you accept?",
        "answer": "We accept all major credit and debit cards (Visa, Mastercard, American Express), UPI/net banking in supported regions, and annual bank transfers for Enterprise invoices.",
        "keywords": "payment methods card visa mastercard upi invoice billing",
        "translations": {},
        "hit_count": 13,
        "helpful_count": 11,
        "not_helpful_count": 0,
    },
    {
        "category": "Payment & Billing",
        "question": "What is your refund policy?",
        "answer": "We offer a 14-day no-questions-asked money-back guarantee on all paid subscriptions. Reach out through the Contact Us section with your invoice number to request a refund.",
        "keywords": "refund money back cancel subscription billing policy",
        "translations": {},
        "hit_count": 16,
        "helpful_count": 13,
        "not_helpful_count": 1,
    },
    {
        "category": "Payment & Billing",
        "question": "Can I upgrade or cancel my subscription anytime?",
        "answer": "Yes, you can upgrade, downgrade, or cancel your plan at any time with zero lock-in fees. Changes take effect immediately or at the end of your current billing cycle.",
        "keywords": "upgrade downgrade cancel plan switch billing subscription",
        "translations": {},
        "hit_count": 10,
        "helpful_count": 9,
        "not_helpful_count": 0,
    },
    # --- Technical Support ---
    {
        "category": "Technical Support",
        "question": "Why is voice input microphone not working?",
        "answer": "Voice input uses your browser's Web Speech API. Make sure you are using Chrome, Edge, or Safari, allow microphone permission when prompted, and verify you are on localhost or HTTPS.",
        "keywords": "voice microphone speech input mic not working error browser",
        "translations": {},
        "hit_count": 18,
        "helpful_count": 15,
        "not_helpful_count": 1,
    },
    {
        "category": "Technical Support",
        "question": "What if the chatbot does not understand my question?",
        "answer": "If the cosine similarity confidence falls below the configured threshold, SmartFAQ AI avoids guessing and asks you to rephrase. Admins can adjust the threshold in NLP Settings and turn unanswered queries into new FAQs.",
        "keywords": "unknown fallback threshold low confidence understand rephrase",
        "translations": {},
        "hit_count": 20,
        "helpful_count": 17,
        "not_helpful_count": 0,
    },
    {
        "category": "Technical Support",
        "question": "Which browsers are supported?",
        "answer": "SmartFAQ AI runs smoothly on all modern browsers including Google Chrome, Microsoft Edge, Mozilla Firefox, and Apple Safari across desktop, tablet, and mobile devices.",
        "keywords": "browser chrome edge firefox safari mobile compatibility supported",
        "translations": {},
        "hit_count": 9,
        "helpful_count": 8,
        "not_helpful_count": 0,
    },
    {
        "category": "Technical Support",
        "question": "How fast does SmartFAQ AI respond?",
        "answer": "Because our TF-IDF cosine similarity matrix is cached in memory, most user questions are preprocessed, matched, and answered in under 15 milliseconds.",
        "keywords": "speed latency fast performance milliseconds response time",
        "translations": {},
        "hit_count": 14,
        "helpful_count": 13,
        "not_helpful_count": 0,
    },
]

DEFAULT_SETTINGS = {
    "similarity_threshold": "0.22",
    "fallback_message": "Sorry, I couldn't find a suitable answer. Could you please rephrase your question?",
    "welcome_message": "Hello! Welcome to SmartFAQ AI. I'm your intelligent assistant. Ask me anything, and I'll help you find the right answer.",
}


def seed_database(conn: sqlite3.Connection) -> None:
    """Populate initial data idempotently so restarting never duplicates rows."""
    # 1. Settings
    for key, value in DEFAULT_SETTINGS.items():
        conn.execute(
            "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
            (key, value),
        )

    # 2. Default Admin (admin / SmartFAQ@2026)
    existing_admin = conn.execute("SELECT id FROM admins WHERE username = ?", ("admin",)).fetchone()
    if not existing_admin:
        pw_hash, salt = hash_password("SmartFAQ@2026")
        conn.execute(
            "INSERT INTO admins (username, email, password_hash, salt, role) VALUES (?, ?, ?, ?, ?)",
            ("admin", "admin@smartfaq.ai", pw_hash, salt, "superadmin"),
        )

    # 3. Categories
    cat_map: Dict[str, int] = {}
    for cat in CATEGORIES:
        conn.execute(
            """
            INSERT OR IGNORE INTO categories (name, slug, description, icon, color)
            VALUES (?, ?, ?, ?, ?)
            """,
            (cat["name"], cat["slug"], cat["description"], cat["icon"], cat["color"]),
        )
        row = conn.execute("SELECT id FROM categories WHERE slug = ?", (cat["slug"],)).fetchone()
        cat_map[cat["name"]] = int(row["id"])

    # 4. FAQs
    faq_count_before = conn.execute("SELECT COUNT(*) AS cnt FROM faqs").fetchone()["cnt"]
    for faq in FAQS:
        norm = normalize_question_key(faq["question"])
        conn.execute(
            """
            INSERT OR IGNORE INTO faqs (
                category_id, question, normalized_question, answer, keywords,
                translations_json, hit_count, helpful_count, not_helpful_count, is_active
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
            """,
            (
                cat_map[faq["category"]],
                faq["question"],
                norm,
                faq["answer"],
                faq["keywords"],
                json.dumps(faq.get("translations", {}), ensure_ascii=False),
                faq.get("hit_count", 0),
                faq.get("helpful_count", 0),
                faq.get("not_helpful_count", 0),
            ),
        )

    # 5. Seed a few realistic demo conversations so Admin Dashboard charts look great immediately
    conv_count = conn.execute("SELECT COUNT(*) AS cnt FROM conversations").fetchone()["cnt"]
    if faq_count_before == 0 and conv_count == 0:
        demo_threads = [
            (
                "demo-session-1",
                "Understanding AI & NLP",
                "-6 days",
                [
                    ("What is artificial intelligence?", "Artificial Intelligence is a technology that enables machines to perform tasks that normally require human intelligence.", "Technology", 0.98, 1, 3.4, "helpful"),
                    ("What is NLP?", "Natural Language Processing helps computers understand, process and respond to human language.", "Technology", 0.96, 1, 2.8, "helpful"),
                ],
            ),
            (
                "demo-session-2",
                "Pricing & Support Inquiry",
                "-4 days",
                [
                    ("What are your pricing plans?", "SmartFAQ AI offers a generous Free Starter plan for personal and academic projects, a Pro plan at $29/month for growing teams, and custom Enterprise pricing with dedicated SLA and PostgreSQL scaling.", "Payment & Billing", 0.91, 1, 4.1, "helpful"),
                    ("How can I contact support?", "You can contact our support team through the Contact Us section.", "Contact & Help", 0.97, 1, 2.6, "helpful"),
                ],
            ),
            (
                "demo-session-3",
                "Voice & Availability Questions",
                "-3 days",
                [
                    ("Is this chatbot available 24/7?", "Yes, the chatbot is designed to provide automated assistance at any time.", "General Questions", 0.95, 1, 3.0, "helpful"),
                    ("Why is voice input microphone not working?", "Voice input uses your browser's Web Speech API. Make sure you are using Chrome, Edge, or Safari, allow microphone permission when prompted, and verify you are on localhost or HTTPS.", "Technical Support", 0.89, 1, 3.9, "helpful"),
                ],
            ),
            (
                "demo-session-4",
                "Unanswered Product Question",
                "-2 days",
                [
                    ("Do you integrate natively with Salesforce CRM?", "Sorry, I couldn't find a suitable answer. Could you please rephrase your question?", None, 0.14, 0, 3.2, "not_helpful"),
                ],
            ),
            (
                "demo-session-5",
                "Machine Learning Basics",
                "-1 days",
                [
                    ("What is machine learning?", "Machine Learning is a branch of AI that enables computers to learn from data and improve their performance.", "Technology", 0.99, 1, 2.5, "helpful"),
                    ("How does TF-IDF and cosine similarity work?", "TF-IDF converts cleaned text into numerical importance vectors based on term frequency and inverse document frequency. Cosine similarity then measures the angle between your question vector and each stored FAQ vector to find the closest semantic match.", "Technology", 0.93, 1, 3.7, "helpful"),
                ],
            ),
            (
                "demo-session-6",
                "Mobile App Availability",
                "0 days",
                [
                    ("Is there a native iOS and Android app?", "Sorry, I couldn't find a suitable answer. Could you please rephrase your question?", None, 0.11, 0, 2.9, None),
                ],
            ),
        ]
        for sess_id, title, day_offset, turns in demo_threads:
            cur = conn.execute(
                """
                INSERT INTO conversations (session_id, title, language, created_at, updated_at)
                VALUES (?, ?, 'en', datetime('now', ?), datetime('now', ?))
                """,
                (sess_id, title, day_offset, day_offset),
            )
            conv_id = int(cur.lastrowid)
            for user_q, bot_a, cat_name, conf, is_ans, ms, fb in turns:
                matched_id = None
                matched_q = None
                if is_ans:
                    row = conn.execute(
                        "SELECT id, question FROM faqs WHERE normalized_question = ?",
                        (normalize_question_key(user_q),),
                    ).fetchone()
                    if row:
                        matched_id = int(row["id"])
                        matched_q = row["question"]
                conn.execute(
                    """
                    INSERT INTO messages (conversation_id, role, content, is_answered, created_at)
                    VALUES (?, 'user', ?, ?, datetime('now', ?))
                    """,
                    (conv_id, user_q, is_ans, day_offset),
                )
                conn.execute(
                    """
                    INSERT INTO messages (
                        conversation_id, role, content, matched_faq_id, matched_question,
                        matched_category, confidence, is_answered, response_time_ms,
                        nlp_trace_json, feedback, created_at
                    ) VALUES (?, 'assistant', ?, ?, ?, ?, ?, ?, ?, '{}', ?, datetime('now', ?))
                    """,
                    (
                        conv_id,
                        bot_a,
                        matched_id,
                        matched_q,
                        cat_name,
                        conf,
                        is_ans,
                        ms,
                        fb,
                        day_offset,
                    ),
                )
