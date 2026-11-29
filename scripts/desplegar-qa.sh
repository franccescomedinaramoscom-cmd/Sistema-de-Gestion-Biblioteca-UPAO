#!/usr/bin/env bash
set -euo pipefail
sha=${1:?commit}; [[ "$sha" =~ ^[0-9a-f]{40}$ ]] || exit 2
base="$HOME/biblioteca-qa"; mkdir -p "$base/releases" "$base/data" "$base/backups"
exec 9>"$base/deploy.lock"; flock -x 9
archive="$base/incoming/$sha.tar.gz"; release="$base/releases/$sha"
# Existing validated release can be reused for retry; no modification of active DB.
if [[ ! -f "$release/REVISION" ]]; then
  mkdir -p "$release"; tar -xzf "$archive" -C "$release"; cd "$release"
  npm ci --omit=dev --no-audit --no-fund; printf '%s\n' "$sha" > REVISION
fi
prev=$(readlink -f "$base/current" || true)
systemctl --user stop biblioteca-qa.service
if [[ -f "$base/data/biblioteca.sqlite" ]]; then
  if ! sqlite3 "$base/data/biblioteca.sqlite" ".backup '$base/backups/$(date -u +%Y%m%dT%H%M%SZ)-${sha:0:8}.sqlite'"; then
    if [[ -n "$prev" && -d "$prev" ]]; then systemctl --user start biblioteca-qa.service || true; fi
    echo "Respaldo fallido; no se activa el nuevo release." >&2; exit 1
  fi
fi
ln -sfn "$release" "$base/current.next"; mv -Tf "$base/current.next" "$base/current"
if systemctl --user start biblioteca-qa.service; then
  for i in $(seq 1 30); do
    if curl -fsS --max-time 3 http://127.0.0.1:3000/api/version | grep -Fq "\"revision\":\"$sha\""; then echo "DESPLIEGUE QA OK: $sha"; exit 0; fi
    sleep 1
  done
fi
systemctl --user stop biblioteca-qa.service || true
if [[ -n "$prev" && -d "$prev" && "$prev" != "$release" ]]; then ln -sfn "$prev" "$base/current.next"; mv -Tf "$base/current.next" "$base/current"; systemctl --user start biblioteca-qa.service || true; fi
# No restaurar DB automáticamente: podría borrar movimientos. Respaldo queda disponible.
echo 'Despliegue no verificado; revisar servicio y respaldo.' >&2; exit 1
