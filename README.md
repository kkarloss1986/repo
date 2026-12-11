# 🎬 KEK Cinema & 📺 CleanYourTV Launcher

Domácí multimediální centrum nové generace pro **Android TV / Google TV, Android mobily a tablety, Windows 10/11 (plnohodnotný instalátor i portable), Samsung Smart TV (Tizen OS), Meta Quest 3, Linux i další Smart TV / iOS / macOS přes Web TV** — v režimu **Standalone bez serveru** nebo s domácím **Synology NAS**.

[![KEK Cinema](https://img.shields.io/badge/KEK%20Cinema-v3.2.0%20(build%2041)-6366f1?style=for-the-badge)](https://github.com/kkarloss1986/repo/releases/tag/kek-cinema-v3.2.0)
[![Web TV](https://img.shields.io/badge/🌐%20Web%20TV%20(bez%20instalace)-tv.kekcinema.workers.dev-0ea5e9?style=for-the-badge)](https://tv.kekcinema.workers.dev)
[![CleanYourTV](https://img.shields.io/badge/CleanYourTV%20Launcher-v3.7%20(code%2016)-10b981?style=for-the-badge)](https://github.com/kkarloss1986/repo/releases/tag/cleanyourtv-v3.7)
[![OTA Manifest](https://img.shields.io/badge/OTA-updates.json-64748b?style=for-the-badge)](https://raw.githubusercontent.com/kkarloss1986/repo/main/updates.json)

---

## ✨ Co KEK Cinema umí

| Sekce | Hlavní funkce |
| :--- | :--- |
| **🎬 Filmy & Seriály** | Chytrý katalog (TOP 10, žánry, chronologické ságy, pokračování ve sledování), podpora **Webshare, HellSpy, NAS/Jellyfin i torrentů**, **Hluboký Luštič Webshare** (rozluští zkratky jako `LOTR`, `HP`, `GoT`, `CZDAB`, náhled obsahu ZIP bez stahování), nativní ExoPlayer / mpv přehrávač s 4K HDR a automatickými CZ titulky + AI živým překladem. |
| **📺 Živá TV & TV Program (EPG)** | Desítky legálních CZ/SK i tematických TV stanic zdarma (ČT1–ČT art HD, STVR Jednotka/Dvojka/:24/:Šport, Óčko, TV Noe, regionální a sportovní/hudební kanály) + vlastní M3U playlisty. Plný 2-panelový **TV Program (EPG)** plně ovladatelný TV ovladačem s automatickým skokem na *Právě běží*. |
| **📚 Virtuální knihkupectví & Čtečka e-knih** | Čtečka EPUB / FB2 / TXT / PDF s papírovými motivy a **AI Sazečem knihy** (opravuje rozlámané věty, rozdělená slova, slepená jména jako `RobertBryndza → Robert Bryndza` a čistě odděluje tiráž/ISBN do okna *Info o knize*). **AI Režisér předčítání** střídá mužský, ženský a dětský hlas (Antonín + Vlasta), čte v klidném audioknižním tempu s pauzami na pomlčkách a nikdy nečte symboly jako lomítko. Nechybí **AI Překladač cizojazyčných knih do češtiny** a režim **Pro děti** (slabikování, První čtení, hvězdičky a odznaky). |
| **🎧 Audioknihy & 🎵 Hudba / Rádia** | Český rozhlas (mujRozhlas), LibriVox, Internet Archive, domácí knihovna + přes 37 českých/slovenských rádií a globální vyhledávání stanic. |
| **👨‍👩‍👧 Rodinné profily & Dětský režim** | Samostatné profily se zálohou rozkoukaných filmů, rozečtených knih, záložek a oblíbených. Přísný **Dětský režim** s PINem rodičovské ochrany. |
| **🚀 Standalone i NAS režim** | Funguje **ihned bez vlastního serveru** (Standalone) na libovolné TV, mobilu nebo PC — a pokud je v síti Synology NAS, automaticky se k němu připojí pro plný výkon (Edge Neural hlasy, lokální knihovna, transkódování). |

---

## 📦 Kterou verzi stáhnout (podle OS a zařízení)

| Soubor ke stažení | Vhodné OS / zařízení | Velikost | Doporučení |
| :--- | :--- | :---: | :--- |
| [**`🌐 KEK Cinema Web TV`**](https://tv.kekcinema.workers.dev) | **Smart TV bez Androidu (Samsung Tizen, LG webOS, Hisense VIDAA), iPhone/iPad, macOS, Linux** | 0 MB (v prohlížeči) | ⭐ **Okamžité spuštění bez instalace a 100% bez NASu** (ovládání i TV ovladačem) |
| [**`KEK-Cinema-AndroidTV-armv7.apk`**](https://github.com/kkarloss1986/repo/releases/download/kek-cinema-v3.2.0/KEK-Cinema-AndroidTV-armv7.apk) | **Android TV / Google TV (32-bit ARM)**<br>Xiaomi TV Box S (1. a 2. gen), Chromecast s Google TV, většina TV Sony / Philips / TCL / Thomson, Amazon Fire TV | ~41 MB | ⭐ **Nejlepší volba pro většinu Android TV boxů a televizí** |
| [**`KEK-Cinema-Android-arm64.apk`**](https://github.com/kkarloss1986/repo/releases/download/kek-cinema-v3.2.0/KEK-Cinema-Android-arm64.apk) | **Android mobily, tablety, 64-bit Android TV & Meta Quest 3**<br>Samsung, Xiaomi, Pixel, tablety, Nvidia Shield TV Pro, Xiaomi TV Box S 3. gen, Meta Quest 3 | ~43 MB | ⭐ **Nejlepší volba pro moderní mobily, tablety, výkonné TV boxy a Meta Quest 3** |
| [**`KEK-Cinema-Android.apk`**](https://github.com/kkarloss1986/repo/releases/download/kek-cinema-v3.2.0/KEK-Cinema-Android.apk) | **Jakýkoli Android (univerzální balíček)**<br>Obsahuje `armeabi-v7a` + `arm64-v8a` + `x86_64` | ~114 MB | Použij, pokud si nejsi jistý architekturou zařízení |
| [**`KEK-Cinema-Setup.exe`**](https://github.com/kkarloss1986/repo/releases/download/kek-cinema-v3.2.0/KEK-Cinema-Setup.exe) | **Windows 10 / Windows 11 (64-bit)** | ~26 MB | ⭐ **Plnohodnotný český instalátor** (Start menu, ikona na ploše, čistá odinstalace) |
| [**`KEK-Cinema-Windows.zip`**](https://github.com/kkarloss1986/repo/releases/download/kek-cinema-v3.2.0/KEK-Cinema-Windows.zip) | **Windows 10 / Windows 11 (64-bit — Portable)** | ~34 MB | Přenosná verze bez instalace — stačí rozbalit a spustit `nas_cinema_app.exe` |
| [**`KEK-Cinema-Samsung-Tizen.wgt`**](https://github.com/kkarloss1986/repo/releases/download/kek-cinema-v3.2.0/KEK-Cinema-Samsung-Tizen.wgt) | **Samsung Smart TV (Tizen OS 4.0+)** | ~0,1 MB | ⭐ **Nativní Tizen aplikace** (AVPlay 4K HDR / MKV / AC3 + Samsung ovladač) — [návod k instalaci](https://github.com/kkarloss1986/repo/blob/main/tizen-tv/NAVOD_SAMSUNG_TV.md) |
| [**`KEK-Cinema-IMAX-Dark-8K.png`**](https://github.com/kkarloss1986/repo/releases/download/kek-cinema-v3.2.0/KEK-Cinema-IMAX-Dark-8K.png) / [**`Dim-8K.png`**](https://github.com/kkarloss1986/repo/releases/download/kek-cinema-v3.2.0/KEK-Cinema-IMAX-Dim-8K.png) | **Meta Quest 3 (VR kinosál)** | ~22–27 MB | Fotorealistické 8K 360° IMAX prostředí z Blenderu (Tmavý sál na filmy + Teplé přítmí) |
| [**`CleanYourTV-launcher.apk`**](https://github.com/kkarloss1986/repo/releases/download/cleanyourtv-v3.7/CleanYourTV-launcher.apk) | **Android TV / Google TV** | ~0,7 MB | Čistá domovská obrazovka bez reklam, spořič s hodinami a vlastní OTA aktualizace |

### 🌐 Přehled podpory operačních systémů

| Operační systém | Podpora | Jak používat |
| :--- | :---: | :--- |
| **Android TV / Google TV** | ✅ Nativní aplikace | Nainstaluj `KEK-Cinema-AndroidTV-armv7.apk` (nebo `arm64`) — plné D-pad ovládání dálkovým ovladačem |
| **Android (mobil / tablet)** | ✅ Nativní aplikace | Nainstaluj `KEK-Cinema-Android-arm64.apk` — přizpůsobené dotykové rozhraní |
| **Windows 10 / 11 (64-bit)** | ✅ Nativní instalátor | Spusť `KEK-Cinema-Setup.exe` (český průvodce, Start menu, plocha, odinstalace) — nebo portable `KEK-Cinema-Windows.zip` |
| **Samsung Smart TV (Tizen OS)** | ✅ Nativní `.wgt` + Web TV | Nainstaluj `KEK-Cinema-Samsung-Tizen.wgt` ([podrobný návod](https://github.com/kkarloss1986/repo/blob/main/tizen-tv/NAVOD_SAMSUNG_TV.md)) nebo otevři [**`https://tv.kekcinema.workers.dev`**](https://tv.kekcinema.workers.dev) |
| **Meta Quest 3 (Horizon OS)** | ✅ Nativní APK + 8K VR sály | Nainstaluj `KEK-Cinema-Android-arm64.apk` v Theater Mode + volitelně 8K 360° IMAX prostředí |
| **Linux (x64)** | 🌐 Web TV *(nativní `.deb`/`.tar.gz` v přípravě)* | Otevři [**`https://tv.kekcinema.workers.dev`**](https://tv.kekcinema.workers.dev) jako PWA v Chrome/Firefox *(nativní balíčky `.deb` pro Ubuntu/Debian/Mint a `.tar.gz` pro Arch/Fedora/SteamOS přibudou vzápětí)* |
| **Ostatní Smart TV**<br>*(LG webOS, Hisense VIDAA)* | 🌐 Veřejná Web TV | Otevři v prohlížeči TV adresu [**`https://tv.kekcinema.workers.dev`**](https://tv.kekcinema.workers.dev) — plné ovládání šipkami ovladače, Živá TV + EPG, Filmy, Knihy s AI Sazečem, Audioknihy i Rádia |
| **iPhone / iPad / macOS** | 🌐 Veřejná Web TV (PWA) | Otevři [**`https://tv.kekcinema.workers.dev`**](https://tv.kekcinema.workers.dev) v Safari / Chrome / Firefox (lze uložit na plochu jako aplikaci) |

---

## 🛠️ Jak nainstalovat

### Android TV / Google TV (Xiaomi TV Box S, Chromecast, TV)
1. V televizi nainstaluj z Google Play aplikaci **Downloader** (nebo zkopíruj APK na USB flashku).
2. Stáhni [`KEK-Cinema-AndroidTV-armv7.apk`](https://github.com/kkarloss1986/repo/releases/download/kek-cinema-v3.2.0/KEK-Cinema-AndroidTV-armv7.apk) (případně [`CleanYourTV-launcher.apk`](https://github.com/kkarloss1986/repo/releases/download/cleanyourtv-v3.7/CleanYourTV-launcher.apk)).
3. Při první instalaci povol v nastavení TV **Instalovat neznámé aplikace**.
4. Spusť aplikaci — všechny další aktualizace už si aplikace nabídne sama jedním kliknutím!

### Android mobil / tablet
1. Stáhni [`KEK-Cinema-Android-arm64.apk`](https://github.com/kkarloss1986/repo/releases/download/kek-cinema-v3.2.0/KEK-Cinema-Android-arm64.apk) přímo v prohlížeči telefonu.
2. Klepni na stažený soubor, povol instalaci z prohlížeče a potvrď **Instalovat**.

### Windows 10 / 11
1. Stáhni [`KEK-Cinema-Setup.exe`](https://github.com/kkarloss1986/repo/releases/download/kek-cinema-v3.2.0/KEK-Cinema-Setup.exe).
2. Spusť instalátor a projdi českým průvodcem (vytvoří zástupce ve Start menu i na ploše a přidá čistou odinstalaci do *Aplikace a funkce*).
3. *(Volitelně pro přenosné použití bez instalace zůstává k dispozici [`KEK-Cinema-Windows.zip`](https://github.com/kkarloss1986/repo/releases/download/kek-cinema-v3.2.0/KEK-Cinema-Windows.zip).)*

### Samsung Smart TV (Tizen OS)
- **Okamžitě bez instalace:** otevři v prohlížeči Samsung Internet adresu [**`https://tv.kekcinema.workers.dev`**](https://tv.kekcinema.workers.dev).
- **Nativní aplikace (`.wgt` s AVPlay 4K HDR / MKV / AC3):** stáhni [`KEK-Cinema-Samsung-Tizen.wgt`](https://github.com/kkarloss1986/repo/releases/download/kek-cinema-v3.2.0/KEK-Cinema-Samsung-Tizen.wgt) a postupuj krok za krokem podle [NAVOD_SAMSUNG_TV.md](https://github.com/kkarloss1986/repo/blob/main/tizen-tv/NAVOD_SAMSUNG_TV.md).

### Meta Quest 3 (VR kino)
1. Nainstaluj [`KEK-Cinema-Android-arm64.apk`](https://github.com/kkarloss1986/repo/releases/download/kek-cinema-v3.2.0/KEK-Cinema-Android-arm64.apk) (přes SideQuest nebo ADB) a spusť v Horizon OS **Theater Mode** (plátno si libovolně zvětši a zakřiv).
2. Volitelně si stáhni 8K 360° fotorealistické IMAX sály ([Tmavý IMAX](https://github.com/kkarloss1986/repo/releases/download/kek-cinema-v3.2.0/KEK-Cinema-IMAX-Dark-8K.png) / [Teplé přítmí](https://github.com/kkarloss1986/repo/releases/download/kek-cinema-v3.2.0/KEK-Cinema-IMAX-Dim-8K.png)) nebo použij 1-klik tlačítko **Externí VR/TV** v přehrávači pro 4XVR / Skybox / Moon VR.

### Linux / macOS / iOS / LG webOS
- Otevři [**`https://tv.kekcinema.workers.dev`**](https://tv.kekcinema.workers.dev) v prohlížeči (lze přidat na plochu jako samostatnou aplikaci / PWA).
- *(Nativní Linux x64 balíčky `KEK-Cinema-Linux-x64.deb` a `KEK-Cinema-Linux-x64.tar.gz` budou doplněny do tohoto vydání.)*

---

## 🔄 Automatické OTA aktualizace

Obě aplikace si samy hlídají nové verze z centrálního manifestu [`updates.json`](https://raw.githubusercontent.com/kkarloss1986/repo/main/updates.json) (a KEK Cinema navíc kontroluje i lokální Synology NAS) s ověřením integrity **SHA-256**:

- **KEK Cinema:** kontroluje aktualizace automaticky po spuštění (nebo ručně v `⚙️ Systém → Zkontrolovat aktualizaci`).
- **CleanYourTV Launcher:** kontroluje aktualizace automaticky každých 12 hodin (nebo ručně v `Nastavení launcheru → Zkontrolovat aktualizace`).

---

## 🆕 Novinky v KEK Cinema v3.2.0 (build 41)

- **Plnohodnotný Windows instalátor (`KEK-Cinema-Setup.exe`):** Český průvodce instalací (Inno Setup 6), zástupci ve Start menu a na ploše, čistá odinstalace v *Nastavení → Aplikace* a přímá podpora v OTA aktualizátoru.
- **Nativní Samsung Smart TV aplikace (`KEK-Cinema-Samsung-Tizen.wgt`):** Podpora Samsung AVPlay 4K HDR / MKV / AC3, mapování Samsung dálkového ovladače, ochrana proti spořiči a [český návod krok za krokem](https://github.com/kkarloss1986/repo/blob/main/tizen-tv/NAVOD_SAMSUNG_TV.md).
- **Lehká aplikace + 8K 360° IMAX prostředí pro Meta Quest 3:** Aplikace zpět na maximální rychlosti (~41 MB) + 2 fotorealistická 8K 360° prostředí kinosálu vyrenderovaná v Blenderu 5.3.
- **Čistší 5položkové levé menu & Hledání nahoře v Domů:** Sekce Hledat se přesunula přímo nahoru do Domů, takže levé menu má jen 5 přehledných položek sjednocených 1:1 s Web TV.
- **Automatická záchrana při chybě HTTP 416 / 403 / 410:** Při 416 na startu (poškozený konec/index MP4) automatický fallback z ExoPlayeru na `mpv HW`; při vypršení Webshare/Hellspy linku po pauze/spořiči tichá obnova čerstvého linku na přesnou sekundu.
- **Interní audio odposlech scény & plynulý 2s EQ:** Bez mikrofonu a bez zátěže CPU analyzuje interní PCM zvuk a nepostřehnutelně (2s crossfade) ladí zvuk i LG Soundbar — se zámkem metadat u filmů, one-shot zámkem u neznámých souborů a 90s hysterezí u Živé TV.
- **Přežití spořiče obrazovky & pauzy:** Přehrávač se při spořiči obrazovky, pauze ani uspání TV nevypíná — okamžitě uloží přesnou sekundu a po probuzení zůstane otevřený s fokusem přímo na **▶ Pokračovat**.
- **Vylepšené GUI sérií seriálů & hledání dílů:** Horizontální pás všech sérií s počtem epizod + tlačítko **🔍 Najít díl** (číslo dílu, kód `S02E05` i část názvu).
- **TV Program (EPG) plně na ovladač & chytřejší AI Sazeč / AI Režisér knih.**