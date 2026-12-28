#!/usr/bin/env python3
"""Check that Mira (mira.js) finds the right answer to typical customer questions.

Usage:  python3 tools/build_pages.py && python3 tools/test_mira.py
Needs:  pip install playwright && playwright install chromium
"""
import functools
import http.server
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
# language: [(question, accepted topic ids)]. "-" = should not claim to know;
# "?..." = offering the right question to choose from is enough.
CASES = {
    "en": [
        ("What is Axion Regulus?", "what"), ("how much does it cost", "plans"), ("hw much is the pricng", "plans"),
        ("Do you have a free trial?", "trial"), ("is a credit card required for the trial", "trial"),
        ("can I use it for my shampoo labels", "gcos content industries"), ("does it support arabic", "languages"),
        ("is my data safe with you", "security"), ("who is the founder", "founder company"), ("how accurate is it", "guarantee"),
        ("does it replace my lawyer", "legal"), ("can i say boosts immunity", "gimm"), ("my cream cures eczema, can I write that", "?gcure gcos gcheck"),
        ("why not just use chatgpt", "why"), ("can you integrate with our system", "enterprise"), ("do you cover saudi arabia", "frameworks markets"),
        ("what happens if I run out of scans", "extra"), ("how do i pay", "pay"), ("I want to talk to a human", "contact"),
        ("i forgot my password", "login"), ("can I become a reseller", "partners"), ("is VAT included", "vat"),
        ("what fines can I get for a wrong claim", "gpenalty"), ("can I upload my own policies", "own"), ("where are you located", "company"),
        ("what do I get after a check", "output"), ("book a demo", "evaluate"), ("can it check instagram posts", "content"),
        ("does it work for pharmaceutical companies", "industries"), ("how often are the rules updated", "changes"),
        ("does it guarantee compliance", "guarantee"), ("clinically proven claim", "gderm"), ("is natural allowed on labels", "gnat"),
        ("what is the weather in dubai", "-"), ("tell me a joke", "-"), ("who won the football match", "-"), ("best pizza recipe", "-"),
        ("write me a python script", "-"), ("asdfgh", "-"), ("can i get a refund", "refund"), ("how do I cancel my subscription", "cancel"), ("do you use cookies", "privacy"),
        ("who owns the content we upload", "content2"), ("who is responsible if it misses an error", "liability guarantee"), ("where can I read the terms and conditions", "law"),
        ("is this chat recorded", "privacy"), ("what is the capital of france", "-"), ("can you help me with my visa", "-"),
        ("how many employees do you have", "-"), ("do you store my files in the uae", "-"), ("do you have iso 27001", "-"),
        ("whats the price for 50 users", "plans"), ("do you check nutrition facts panels", "?content gnutri output"),
        ("tell me about your company", "company"), ("sugar free claim", "gnutri"), ("anti aging cream claims", "gcos"), ("difference between nutrition and health claim", "gnutri"),
    ],
    "ar": [("كم السعر", "plans"), ("كم التكلفة", "plans"), ("هل تتوفر تجربة مجانية", "trial"), ("كيف تحمون بيانات العملاء", "security"), ("ما هي الأسواق المشمولة", "markets"), ("pricing", "plans")],
    "de": [("Was kostet das? Preise", "plans"), ("Gibt es eine kostenlose Testphase", "trial"), ("Wie werden Kundendaten geschützt", "security")],
    "fr": [("Quels sont les tarifs ?", "plans"), ("essai gratuit", "trial"), ("Est-ce un avis juridique ?", "legal")],
    "es": [("precios", "plans"), ("cuánto cuesta", "plans"), ("¿hay prueba gratuita?", "trial")],
    "ru": [("цены", "plans"), ("сколько это стоит", "plans"), ("есть ли бесплатный пробный период", "trial")],
    "it": [("prezzi", "plans"), ("prova gratuita", "trial")],
    "pt": [("preços", "plans"), ("avaliação gratuita", "trial")],
    "zh": [("价格", "plans"), ("多少钱", "plans"), ("有免费试用吗", "trial"), ("如何付款", "pay")],
    "ja": [("料金", "plans"), ("無料トライアルはありますか", "trial")],
    "hi": [("मूल्य", "plans"), ("मुफ़्त ट्रायल", "trial")],
    "ko": [("요금", "plans"), ("무료 체험이 있나요", "trial")],
}


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def main():
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}"
    failed = total = 0
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
        for lang, cases in CASES.items():
            page.goto(f"{base}/{'' if lang == 'en' else lang + '/'}", wait_until="domcontentloaded")
            for question, want in cases:
                r = page.evaluate("q => { const r = __miraFind(q); return {hits: (r.hits || []).map(e => e.id), maybe: (r.maybe || []).map(e => e.id)}; }", question)
                ok = not r["hits"] if want == "-" else bool(set(want.lstrip("?").split()) & set((r["hits"][:1] or r["maybe"]) if want[0] == "?" else r["hits"][:1]))
                total += 1
                if not ok:
                    failed += 1
                    print(f"FAIL [{lang}] {question!r}: wanted {want}, got {r}")
        browser.close()
    print(f"{total - failed}/{total} questions answered correctly")
    sys.exit(bool(failed))


if __name__ == "__main__":
    main()
