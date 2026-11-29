# Strona ilenaprawde.pl – zasady stałe dla inżyniera (Code)

## Praca w chmurze – gałęzie (od 29.11.2026, decyzja Pawła)
Pracujemy BEZPOŚREDNIO na `main` (commit + push), bez gałęzi i bez pull requestów, w obu repo. Pełne zasady pracy w chmurze (brak `C:\`, brak sekretów w sesji, workflow przez GitHub MCP, raporty w repo `fabryka`): `fabryka/CLAUDE.md` → „Praca w chmurze”.

## Zrzuty stron (od N177, 27.11.2026)
Nigdy nie używaj narzędzia podglądu (preview_start / serwer podglądu) – wymaga ręcznej zgody właściciela za każdym razem. Zrzuty rób w chmurze skryptem `node ../fabryka/silnik/zrzut.mjs --cel <adres|katalog> --szerokosc 1280|375 --plik x.jpg` (Playwright; N202), na Windowsie skryptem C:\IleNaprawde\narzedzia\zrzut.ps1 (Edge headless; parametry: -Cel ścieżka/adres, -Szerokosc 1280|375, -Plik). Zrzutów jak najmniej (oszczędzamy limit) – zwykle 1 na zadanie.

## Dokumentacja (od N186)
Dokumentacja projektu, decyzje i strategia są WYŁĄCZNIE w prywatnym repozytorium `ilenaprawde/fabryka` (katalog `docs/`) – tu (publiczne repo) nie umieszczamy dokumentów strategicznych, danych osobowych ani sekretów. Zmiana kodu strony → aktualizacja odpowiedniego dokumentu (docs/ARCHITEKTURA.md, docs/OBLICZENIA.md, docs/OPERACJE.md) w repo fabryka w tym samym zleceniu; decyzja właściciela → wiersz w docs/DECYZJE.md; po poleceniu N… → `python silnik/docs_indeks.py` w repo fabryka. Nazwisko administratora jest tylko w /prywatnosc/ i /regulamin/ (noindex). Przeliczenia oznaczamy jako przeliczenia (nie „cena z cennika”).

## „Policz” na stronie – dozwolone (N215b, 29.11.2026, decyzja właściciela)
Zakaz słowa „policz” (i odmian) dotyczy WYŁĄCZNIE lektora w filmach (fabryka: `silnik/zakazane_slowa.json`). Na stronie jest dozwolony – link „Policz →” na /ceny/ i w tygodniku zostaje, nie usuwaj go. Na /ceny/ tytuł tylko raz: baner „Ceny dziś”, karta „Co potaniało, co podrożało?”.
