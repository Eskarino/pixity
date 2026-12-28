// VS Code ouvre parfois le dossier en « c:\ » minuscule, ce que Vitest ne supporte pas : on rétablit le vrai chemin.
import { spawnSync } from 'node:child_process'
import { realpathSync } from 'node:fs'

// Les fichiers tournent en parallèle, et une ville simulée quelques minutes demande du calcul : 60 secondes par test, même sur un petit serveur.
const cwd = realpathSync.native(process.cwd()).replace(/^[a-z]:/, (d) => d.toUpperCase())
const r = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', '--testTimeout=60000', ...process.argv.slice(2)], { cwd, stdio: 'inherit' })
process.exit(r.status ?? 1)
