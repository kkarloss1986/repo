# 📺 Návod: Jak nainstalovat KEK Cinema na Samsung Smart TV (Tizen OS)

Máš **2 možnosti** — buď úplně bez instalace v prohlížeči, nebo jako **pravou nativní aplikaci s ikonou v Samsung TV** (`.wgt`).

---

## Možnost A: Okamžitě bez instalace (30 sekund)
1. Na Samsung TV otevři vestavěný **Internetový prohlížeč (Samsung Internet)**.
2. Zadej adresu **`https://tv.kekcinema.workers.dev`**.
3. Přidej si stránku do **Záložek** (případně připni na domovskou obrazovku TV).
4. Ovládej normálně **Samsung dálkovým ovladačem** (šipky, OK, Zpět).

---

## Možnost B: Nativní Samsung Tizen aplikace (`KEK-Cinema-Samsung-Tizen.wgt`)
Výhody oproti prohlížeči: vlastní ikona **KEK Cinema** v menu TV, čistý fullscreen bez lišty prohlížeče, mapování tlačítek Samsung ovladače (`Zpět`, `Play/Pause`, `Stop`, `Přetáčení`, `CH+/CH-`), vypnutí spořiče během přehrávání a podpora nativního **Samsung AVPlay** HW přehrávače (zvládne i 4K HDR MKV a AC3/EAC3).

### Krok 1: Zapnutí Developer Mode na Samsung TV
1. Na Samsung TV stiskni tlačítko **Home (Domeček)** a otevři sekci **Apps (Aplikace)**.
2. Na dálkovém ovladači vyťukej čísla **`1 2 3 4 5`** (pokud máš jen malý chytrý ovladač bez čísel, stiskni tlačítko `123` a vyber `1 2 3 4 5`).
3. Otevře se okno **Developer Mode**:
   - Přepni **Developer Mode** na **ON**.
   - Do pole **Host PC IP** zadej lokální IP adresu svého počítače (na Windows ji zjistíš příkazem `ipconfig` → řádek *IPv4 Address*, např. `192.168.0.50`).
   - Klikni na **OK** a **restartuj Samsung TV** (podrž vypínací tlačítko na ovladači cca 5 sekund, dokud se neobjeví logo Samsung).
4. Zjisti IP adresu své Samsung TV (*Nastavení → Obecné → Síť → Stav sítě*, např. `192.168.0.85`).

### Krok 2: Nahrání `KEK-Cinema-Samsung-Tizen.wgt` z počítače (Windows / macOS)
1. Stáhni si balíček **`KEK-Cinema-Samsung-Tizen.wgt`** z nejnovějšího vydání na GitHubu (`https://github.com/kkarloss1986/repo/releases/latest`).
2. Nainstaluj bezplatný **Tizen Studio** (nebo jen jeho CLI nástroj `tizen` / `sdb` ze stránek `developer.tizen.org`) — při instalaci vyber balíček **TV Extensions**.
3. *(Jednorázově v Tizen Studio → Certificate Manager)* vytvoř bezplatný **Samsung Certificate** (přihlášení Samsung účtem — vyžaduje ho každá Samsung TV pro podepsání vlastní `.wgt` aplikace).
4. V příkazovém řádku (PowerShell / Terminál) se připoj k TV a nainstaluj aplikaci:
   ```powershell
   # 1. Připojení k Samsung TV (nahraď IP adresou své TV)
   sdb connect 192.168.0.85:26101

   # 2. Podepsání balíčku tvým Samsung certifikátem a instalace do TV
   tizen package -t wgt -s TVUJ_PROFIL -- .\tizen-tv
   tizen install -n KEK-Cinema-Samsung-Tizen.wgt -t TV_MODEL_NAME
   ```
   *(Alternativně v grafickém **Tizen Studio**: `File → Open Projects from File System` → vyber složku `tizen-tv` → pravým klikem na projekt → `Run As → Tizen Web Application` — podepíše a nainstaluje se na TV automaticky jedním klikem!)*

### Krok 3: Ovládání na Samsung dálkovém ovladači
- **Šipky + OK:** pohyb po celém KEK Cinema
- **Zpět (Return):** zavřít přehrávač / čtečku / návrat zpět (na hlavní obrazovce ukončí aplikaci)
- **Play / Pause / Stop / ⏪ / ⏩:** ovládání videa (±15 s)
- **CH+ / CH−:** přepínání kanálů Živé TV
- **Tlačítko `📺 Samsung HW (AVPlay)` v liště přehrávače:** přepne těžké 4K HDR MKV / AC3 streamy přímo do nativního hardwarového přehrávače Samsung TV!

---

## Tip pro ještě snazší instalaci bez Tizen Studia: **TizenBrew**
Pokud už máš na Samsung TV nainstalovaný populární bezplatný **TizenBrew** (nebo **TizenTube**), můžeš si v něm přidat přímo modul `https://tv.kekcinema.workers.dev` bez nutnosti podepisovat `.wgt`!
