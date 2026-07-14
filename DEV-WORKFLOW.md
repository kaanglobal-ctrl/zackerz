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

## 3) Staging auf `zackerz-test` (git-connected)

**Wichtig — wie deine Vercel-Projekte wirklich verbunden sind:**

- `zackerz-test` ist das Projekt, das mit GitHub verknüpft ist. Jeder `git push`
  triggert hier einen Build:
  - Push auf `main` → Production-Deploy des `zackerz-test`-Projekts
    (Test-Domain wie `zackerz-test.vercel.app`, NICHT www.zackerz.com)
  - Push auf einen Branch → Preview-Deployment mit eigener URL
- `zackerz` (www.zackerz.com, projectId `prj_XMZF8RtXX27DmfGIcEK9mBnpHoH9`)
  ist **nicht** mit Git verknüpft. Das ist echtes Prod und wird manuell deployt.

Staging also = auf einen Branch pushen, Preview-URL aus dem Vercel-Commit-Status nehmen:

```bash
git checkout -b edit/navbar-tweak
git push origin edit/navbar-tweak     # → Vercel baut Preview-URL
# Preview-URL steht als "Vercel"-Status am Commit / im PR
```

> Push auf `main` aktualisiert nur das `zackerz-test`-Projekt, NICHT www.zackerz.com.

## 4) Nur bei echten Releases → Prod (www.zackerz.com)

Prod ist das `zackerz`-Projekt (nicht git-connected), separater manueller Deploy:

```bash
git checkout main
git merge edit/navbar-tweak
git push origin main                 # aktualisiert zackerz-test (staging-prod)
npm run build
vercel --prod --token "$VERCEL_TOKEN"   # deployt echtes Prod www.zackerz.com
```

> Achtung: `vercel --prod` muss auf das `zackerz`-Projekt zeigen, nicht `zackerz-test`.
> Falls lokal das falsche Projekt verlinkt ist, einmalig `vercel link` ausführen
> und `zackerz` (prj_XMZF8RtXX27DmfGIcEK9mBnpHoH9) wählen.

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
