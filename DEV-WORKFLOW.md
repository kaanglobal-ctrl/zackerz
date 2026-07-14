# ZACKERZ — Fast Edit Loop

So machst du kleine Änderungen wieder schnell — ohne jeden Edit als Prod-Deploy.

## 1) Einmalig einrichten

```bash
cd zackerz
cp .env.example .env          # Supabase-Keys eintragen
npm install                   # nur beim ersten Mal / nach pull nötig
```

## 2) Lokal entwickeln mit Hot-Reload

```bash
npm run dev
```

- Startet Express + Vite zusammen auf http://localhost:5000
- **HMR ist aktiv**: änderst du z. B. `client/src/components/navbar.tsx`,
  siehst du die Änderung sofort im Browser — ohne Reload, ohne Build.
- API-Routen (`server/routes.ts`) reloaden automatisch (tsx watch-Modus via Vite middleware).
- Änderungen an `shared/schema.ts` oder `.env` brauchen einen Server-Neustart.

> Das ist der entscheidende Punkt: du entwickelst gegen deine lokale Supabase-DB
> (gleiche Keys wie prod, oder ein separates Test-Projekt), siehst Änderungen
> in Sekundenbruchteilen — prod bleibt völlig unangetastet.

## 3) Staging auf `zackerz-test`

Wenn lokal gut aussieht, auf Staging pushen — nicht direkt auf prod.

```bash
# Preview-Deploy (nicht prod) — kurzlebige URL zum Testen:
vercel --token "$VERCEL_TOKEN"            # deployt zu zackerz-test Preview

# ODER über Git: Branch pushen, Vercel baut automatisch eine Preview-URL
git checkout -b edit/navbar-tweak
git push origin edit/navbar-tweak
```

## 4) Nur bei echten Releases → Prod

```bash
git checkout main
git merge edit/navbar-tweak
git push origin main
npm run build && vercel --prod --token "$VERCEL_TOKEN"
```

---

## Schnellreferenz

| Ziel | Befehl |
|------|--------|
| Lokal entwickeln (HMR) | `npm run dev` |
| TypeScript prüfen | `npm run check` |
| Production-Build | `npm run build` |
| Preview auf Staging | `vercel` (oder Branch pushen) |
| Prod-Release | `vercel --prod` |

## Warum es vorher anstrengend war

- Source lange nur auf Vercel, nicht in Git → kein Diff, kein Rollback.
- SPA-Bundle muss für jede Änderung neu gebaut + deployed werden.
- Mit `npm run dev` entfällt der Build/Deploy-Zyklus für jede kleine Edit komplett.
