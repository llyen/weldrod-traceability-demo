# WeldRod — Traceability prętów spawalniczych

Demo aplikacji do **kontroli i traceability spawalniczych prętów/elektrod** zgodnej z **EN ISO 3834** i **EN 10204 (atest 3.1)**, zbudowane na **[Rayfin](https://github.com/microsoft/awesome-rayfin)** i gotowe do wdrożenia w **Microsoft Fabric**.

## Co to umie

- **Ewidencja partii (heat numbers)** — dostawcy, atest 3.1, skład chemiczny, własności mechaniczne, status (received / released / quarantined / depleted).
- **Pręty z numerem seryjnym** — każdy pręt ma unikalny serial (QR / DataMatrix), historię lokalizacji i statusu.
- **Skanowanie po serialu** — wpisz lub zeskanuj numer pręta → pełna historia inspekcji + atest partii.
- **Inspekcje** — typ (wizualna / wymiarowa / chemiczna / mechaniczna), wynik (pass / conditional / fail), wady (PORE, CRACK, COATING, BEND, LENGTH, DIAMETER, CORROSION).
- **Auto-status** — pręt po wyniku `fail` → `scrapped`, po `conditional` → `quarantined`.
- **Dashboard** — pass rate (30 dni), top kody wad, partie w kwarantannie.
- **Auth** — email/hasło lokalnie, **Microsoft Entra ID via Fabric SSO** w produkcji.

## Encje

| Encja        | Klucz biznesowy        | Relacje                 |
| ------------ | ---------------------- | ----------------------- |
| `Supplier`   | `name`                 | —                       |
| `Batch`      | `heatNumber`           | → Supplier              |
| `Rod`        | `serial`               | → Batch                 |
| `Inspection` | `inspectedAt + rod`    | → Rod                   |
| `Defect`     | wady inspekcji         | → Inspection            |
| `WeldUsage`  | użycie pręta przy spoinie | → Rod                |

## Quick start

### 1. Lokalne środowisko (Docker + email/hasło)

Wymagania: Node 20+, Docker Desktop.

```powershell
cd C:\repos\WeldRod_Demo
npm install
npm run dev:local        # postawi backend Rayfin w Dockerze + Vite na :5173
```

Otwórz <http://localhost:5173>, zarejestruj konto (email/hasło), kliknij **🌱 Wygeneruj dane demo** → masz 3 dostawców, 8 partii, 80 prętów, 35 inspekcji.

```powershell
npm run dev:local:stop   # stop kontenerów (zachowuje dane)
npm run dev:local:purge  # pełny reset
```

### 2. Wdrożenie do Microsoft Fabric

```powershell
npx rayfin login
npm run up                # rayfin up — buduje, wgrywa static app + aplikuje migracje
npx rayfin up status      # health-check endpointu
```

Pierwszy `rayfin up` poprosi o wybór **Fabric workspace**. URL hostingu zostaje dopisany do `allowedRedirectUris` w `rayfin.yml`. Po wdrożeniu logowanie odbywa się przez **Microsoft Entra ID**, a dane lecą do **MSSQL** zarządzanego w Fabric.

Każda kolejna zmiana (encja, UI, pole) → po prostu **`npm run up`**.

### 3. Schema-only deploy (po dodaniu pola w `rayfin/data/*.ts`)

```powershell
npx rayfin up db apply        # tylko migracje, bez build static app
npx rayfin up db apply --force # ⚠️ destrukcyjne (drop column / type change)
```

## Struktura

```
WeldRod_Demo/
├── rayfin/
│   ├── data/
│   │   ├── Supplier.ts       # @entity dostawca
│   │   ├── Batch.ts          # @entity partia (heat number)
│   │   ├── Rod.ts            # @entity pojedynczy pręt
│   │   ├── Inspection.ts     # @entity inspekcja
│   │   ├── Defect.ts         # @entity wada wykryta przy inspekcji
│   │   ├── WeldUsage.ts      # @entity użycie pręta
│   │   └── schema.ts         # eksport WeldRodAppSchema
│   ├── rayfin.yml            # config: mssql, Fabric SSO + password auth
│   └── tsconfig.json
├── src/
│   ├── services/
│   │   ├── bootstrap.ts      # wybór trybu auth (password vs Fabric)
│   │   ├── RayfinAuthService.ts
│   │   ├── rayfinClient.ts
│   │   └── weldRodService.ts # CRUD + statystyki + seed
│   ├── pages/
│   │   ├── HomePage.tsx      # tabs + dashboard
│   │   └── tabs/
│   │       ├── BatchesTab.tsx
│   │       ├── RodLookupTab.tsx
│   │       └── InspectionsTab.tsx
│   ├── components/AuthPage.tsx
│   └── hooks/AuthContext.tsx
└── package.json
```

## Rozszerzenia (na potem)

- **OCR atestów PDF** — wrzucasz PDF → automatyczna ekstrakcja składu chemicznego + walidacja zgodności z normą.
- **Predykcja jakości** — model na danych z procesu spawania (prąd, napięcie, prędkość) → prawdopodobieństwo wady.
- **Copilot nad bazą** — chat: „pokaż wszystkie partie SupplierB w kwarantannie z ostatniego miesiąca".
- **NDT integration** — webhook z urządzeń pomiarowych (RT, UT, PT) automatycznie tworzy `Inspection`.
- **Role: operator / qa / auditor** — RLS w Rayfin (`@role` z policy: `claims.role.eq('qa')`).

## Stack

- **Frontend**: React 19, Vite 7, Tailwind 4, React Router 7
- **Backend**: Rayfin (TypeScript decorators) → Microsoft Fabric Apps
- **Baza**: MSSQL (Fabric managed) lub PostgreSQL (lokalnie)
- **Auth**: Entra ID (Fabric SSO) / email-hasło (dev)
