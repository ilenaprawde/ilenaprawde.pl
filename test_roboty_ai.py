#!/usr/bin/env python3
"""Ile Naprawdę – N333: czy roboty wyszukiwarek i asystentów AI dostają stronę i wynik z kwotą BEZ JavaScriptu.

Pobiera stronę główną, 2 kalkulatory, /ceny/ i /indeks/ (oraz robots.txt i llms.txt) z nagłówkiem User-Agent każdego robota:
Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User (+ zwykła przeglądarka).
Sprawdza: kod HTTP, czy treść jest w HTML (bez JS): na kalkulatorze zdanie wyniku z kwotą („… zł”) w bloku wyniku, na /ceny/ ceny w zł,
na głównej H1; nagłówki serwera (kto serwuje stronę: GitHub Pages / Fastly / Cloudflare) i czy odpowiedź nie jest stroną blokady
(captcha, „Just a moment”, 403/429/503). Uwaga: to test z adresu IP GitHub Actions – udaje tylko nagłówek UA; serwer, który weryfikuje
roboty po IP (Cloudflare „Verified bots”), mógłby potraktować prawdziwe roboty inaczej – dlatego wypisujemy też nagłówki serwera.

Użycie: python3 test_roboty_ai.py [--json wynik.json]     (workflow `roboty_ai`, tylko ręcznie; kod 1 = któryś robot nie dostał treści)
"""
import json, re, sys, time, urllib.error, urllib.request

ORIGIN = "https://ilenaprawde.pl"
STRONY = ["/", "/kalkulatory/czajnik/", "/kalkulatory/tankowanie/", "/ceny/", "/indeks/", "/robots.txt", "/llms.txt"]
UA = {
    "przeglądarka": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
    "Googlebot": "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Bingbot": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/131.0 Safari/537.36",
    "OAI-SearchBot": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot",
    "ChatGPT-User": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot",
    "Claude-SearchBot": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-SearchBot/1.0; +https://www.anthropic.com)",
    "Claude-User": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-User/1.0; +Claude-User@anthropic.com)",
    "PerplexityBot": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)",
    "Perplexity-User": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)",
}
BLOKADA = re.compile(r"Just a moment|cf-chl|captcha|Attention Required|Access denied|verify you are human", re.I)
SERWER = ("server", "via", "x-served-by", "x-github-request-id", "cf-ray", "x-cache", "age", "cache-control")


def tresc(adres, html):
    """Co robot widzi BEZ JavaScriptu: zdanie wyniku z kwotą (kalkulator), ceny w zł (/ceny/), H1."""
    t = lambda s: re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s)).strip()
    if adres.startswith("/kalkulatory/"):
        m = re.search(r'<div class="wynik" id="wynik"[^>]*>([\s\S]*?)<div class="sum', html)
        z = t(m.group(1)) if m else ""
        return bool(re.search(r"\d[\d\s ]*(,\d+)?\s*zł", z)), z[:140]
    if adres.startswith("/ceny/"):
        n = len(re.findall(r"\d+,\d{2}\s*zł", t(html)))
        return n >= 3, f"{n} kwot w zł w HTML (podsumowanie zmian tygodnia)"
    if adres.endswith(".txt"):
        return len(html) > 30, html.strip().splitlines()[0][:100] if html.strip() else ""
    h1 = re.search(r"<h1[^>]*>([\s\S]*?)</h1>", html)
    return bool(h1), t(h1.group(1))[:100] if h1 else "brak H1"


def pobierz(adres, ua):
    req = urllib.request.Request(ORIGIN + adres, headers={"User-Agent": ua, "Accept": "text/html,text/plain,*/*", "Accept-Language": "pl-PL,pl;q=0.9"})
    t0 = time.time()
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            body = r.read().decode("utf-8", "replace")
            return r.status, {k: v for k, v in r.headers.items() if k.lower() in SERWER}, body, round(time.time() - t0, 2)
    except urllib.error.HTTPError as e:
        return e.code, {k: v for k, v in (e.headers or {}).items() if k.lower() in SERWER}, e.read().decode("utf-8", "replace")[:2000], round(time.time() - t0, 2)
    except Exception as e:  # noqa: BLE001
        return 0, {}, str(e), round(time.time() - t0, 2)


def main():
    wynik, zle = [], 0
    for nazwa, ua in UA.items():
        for adres in STRONY:
            st, nag, body, sek = pobierz(adres, ua)
            ok, co = tresc(adres, body) if st == 200 else (False, body[:100])
            blok = bool(BLOKADA.search(body[:5000])) and st != 200 or (st == 200 and bool(re.search(r"Just a moment|cf-chl", body[:3000])))
            w = {"robot": nazwa, "adres": adres, "http": st, "tresc_bez_js": ok and not blok, "co_widzi": co, "bajty": len(body), "sek": sek, "blokada": blok, "serwer": nag}
            wynik.append(w)
            if not w["tresc_bez_js"]:
                zle += 1
            print(f"{'OK ' if w['tresc_bez_js'] else 'ZŁE'} {nazwa:17s} {adres:28s} HTTP {st} {len(body):>7} B {sek:>5}s  {co[:90]}")
            time.sleep(0.3)
    serw = {json.dumps(w["serwer"].get("server") or w["serwer"].get("Server")) for w in wynik}
    print("\nSerwer (nagłówek Server):", ", ".join(sorted(serw)))
    print("Przykładowe nagłówki:", json.dumps(wynik[1]["serwer"], ensure_ascii=False))
    print(f"\nRazem: {len(wynik)} pobrań, bez treści albo zablokowanych: {zle}")
    if "--json" in sys.argv:
        json.dump({"data": time.strftime("%Y-%m-%d %H:%M UTC", time.gmtime()), "wyniki": wynik}, open(sys.argv[sys.argv.index("--json") + 1], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return 1 if zle else 0


if __name__ == "__main__":
    sys.exit(main())
