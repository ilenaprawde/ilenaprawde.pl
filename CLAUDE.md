# Strona ilenaprawde.pl – zasady stałe dla inżyniera (Code)

## Praca w chmurze – gałęzie (od 29.11.2026, decyzja Pawła)
Pracujemy BEZPOŚREDNIO na `main` (commit + push), bez gałęzi i bez pull requestów, w obu repo. Pełne zasady pracy w chmurze (brak `C:\`, brak sekretów w sesji, workflow przez GitHub MCP, raporty w repo `fabryka`): `fabryka/CLAUDE.md` → „Praca w chmurze”.

## Zrzuty stron (od N177, 27.11.2026)
Nigdy nie używaj narzędzia podglądu (preview_start / serwer podglądu) – wymaga ręcznej zgody właściciela za każdym razem. Zrzuty rób w chmurze skryptem `node ../fabryka/silnik/zrzut.mjs --cel <adres|katalog> --szerokosc 1280|375 --plik x.jpg` (Playwright; N202), na Windowsie skryptem C:\IleNaprawde\narzedzia\zrzut.ps1 (Edge headless; parametry: -Cel ścieżka/adres, -Szerokosc 1280|375, -Plik). Zrzutów jak najmniej (oszczędzamy limit) – zwykle 1 na zadanie.

## Dokumentacja (od N186)
Dokumentacja projektu, decyzje i strategia są WYŁĄCZNIE w prywatnym repozytorium `ilenaprawde/fabryka` (katalog `docs/`) – tu (publiczne repo) nie umieszczamy dokumentów strategicznych, danych osobowych ani sekretów. Zmiana kodu strony → aktualizacja odpowiedniego dokumentu (docs/ARCHITEKTURA.md, docs/OBLICZENIA.md, docs/OPERACJE.md) w repo fabryka w tym samym zleceniu; decyzja właściciela → wiersz w docs/DECYZJE.md; po poleceniu N… → `python silnik/docs_indeks.py` w repo fabryka. Nazwisko administratora jest tylko w /prywatnosc/ i /regulamin/ (noindex). Przeliczenia oznaczamy jako przeliczenia (nie „cena z cennika”).

## „Policz” na stronie – dozwolone (N215b, 29.11.2026, decyzja właściciela)
Zakaz słowa „policz” (i odmian) dotyczy WYŁĄCZNIE lektora w filmach (fabryka: `silnik/zakazane_slowa.json`). Na stronie jest dozwolony – link „Policz →” na /ceny/ i w tygodniku zostaje, nie usuwaj go. Na /ceny/ tytuł tylko raz: baner „Ceny dziś”, karta „Co potaniało, co podrożało?”.

## SEO – stała zasada (N226, 30.11.2026)
Jedna strona = jedno pytanie tak, jak pyta człowiek w Google. Tytuł `st` ≤ 45 znaków (+ „ | Ile Naprawdę”), opis `sd` ≤ 155 znaków zaczyna się od odpowiedzi z kwotą. Tytuły/opisy pod frazy i lista 25 fraz są w `seo_frazy.js` (wygrywa z `st`/`sd` z `dane.js`; opis-funkcja = żywe liczby z kalkulatora). Po KAŻDEJ zmianie strony: `CI=true node zbuduj.js` → `node test_seo.js` (0 błędów) → `node test_szukaj.js` → `python3 test_prerender.py`. Zmieniony tytuł kalkulatora → usuń `img/og/<id>.png` przed budową. Pełne zasady: `fabryka/docs/OPERACJE.md` → „SEO: zasady”.

## Prostota kalkulatorów – stała zasada (N225, 30.11.2026)
Strona jest dla zwykłych ludzi: telefon, w pośpiechu. Każdy kalkulator: **2–4 pola na wierzchu** (reszta w `ZAAW` w `dane.js` = zwinięta sekcja „Ustawienia zaawansowane” na dole; pola zwinięte liczą się zawsze), **jedno pytanie w tytule**, pytanie pod tytułem ≤ 150 znaków, **wynik jednym zdaniem z kwotą najpóźniej po 4 słowach**, etykiety zwykłymi słowami z nazwanym przykładem (N171), bez żargonu (WLTP, SCOP, RRSO, mediana…; kWh i „brutto” tylko ze wskazówką, skąd wziąć liczbę). Ceny, które strona aktualizuje sama (prąd, paliwo), i założenia techniczne idą do `ZAAW`; pola, bez których wynik byłby zgadywaniem (np. spalanie LPG obok spalania benzyny), zostają na wierzchu. Kontrola: `node test_prostota.js` (uruchamia ją też `node zbuduj.js` i workflow `test_prerender`), z telefonem: `node test_prostota.js --ekran` (kwota wyniku ≤ 640 px przy 375 × 667). Zmiana etykiet / układu bez zmiany wzorów: `git show HEAD:dane.js > /tmp/przed.js && node test_wzory.js /tmp/przed.js` (0 różnic). Pełna lista: `fabryka/docs/OPERACJE.md` → „Lista kontrolna przed wdrożeniem kalkulatora”.
