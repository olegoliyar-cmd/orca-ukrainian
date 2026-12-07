#!/usr/bin/env bash
# Нічне оновлення перекладу на сервері (Linux, без Orca): бере останній реліз Orca з GitHub,
# розпаковує з .deb лише файли з рядками, перекладає нове (bin/update.mjs --no-orca), перевіряє,
# комітить, ставить тег v<версія> і надсилає на GitHub. Каталог Orca сам підхоплює новий тег.
# Стан — ~/.local/state/orca-uk/status.json (його читає Мак і показує банер).
#   bin/nightly.sh            звичайний запуск (cron)
#   bin/nightly.sh --big      дозволити велике оновлення (понад MAX_KEYS рядків)
#   bin/nightly.sh --dry      лише показати, що змінилось
set -uo pipefail
export PATH="$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STATE="$HOME/.local/state/orca-uk"; CACHE="$HOME/.cache/orca-uk"
MAX_KEYS="${MAX_KEYS:-6000}"
mkdir -p "$STATE" "$CACHE"
exec 9>"$STATE/lock"; flock -n 9 || { echo "уже працює"; exit 0; }
cd "$ROOT"

status() { # state version added changed message
  node -e 'const [s,v,a,c,m]=process.argv.slice(1);const f=process.env.F;let o={};try{o=require(f)}catch{}
    const fails=s==="failed"?(o.state==="failed"&&o.version===v?(o.fails||1)+1:1):0;
    require("fs").writeFileSync(f,JSON.stringify({state:s,version:v,added:+a||0,changed:+c||0,fails,message:m,at:new Date().toISOString()},null,2))' \
    "$@"; echo "[$(date -u +%FT%TZ)] $1 $2 $5"
}
export F="$STATE/status.json"

git pull -q --ff-only || { status failed "?" 0 0 "git pull не вдався"; exit 1; }
V="$(curl -sf https://api.github.com/repos/stablyai/orca/releases/latest | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>console.log(JSON.parse(d).tag_name.replace(/^v/,"")))')"
[[ "$V" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { status failed "?" 0 0 "не вдалося дізнатися версію Orca"; exit 1; }
CUR="$(node -p 'require("./orca-plugin.json").version')"
if [[ "$V" == "$CUR" ]]; then status ok "$V" 0 0 "переклад актуальний"; exit 0; fi

RES="$CACHE/$V/opt/Orca/resources"
if [[ ! -f "$RES/app.asar" ]]; then
  find "$CACHE" -mindepth 1 -maxdepth 1 -type d ! -name "$V" -exec rm -rf {} +   # старі версії не тримаємо
  curl -sfL -o "$CACHE/o.deb" "https://github.com/stablyai/orca/releases/download/v$V/orca-ide_${V}_amd64.deb" \
    && dpkg-deb -x "$CACHE/o.deb" "$CACHE/$V"; rm -f "$CACHE/o.deb"
  [[ -f "$RES/app.asar" ]] || { status failed "$V" 0 0 "не вдалося завантажити Orca $V (.deb)"; exit 1; }
fi
export ORCA_RES="$RES" ORCA_VERSION="$V"

LINE="$(node bin/update.mjs --dry | head -1)"; echo "$LINE"
ADDED="$(sed -nE 's/.*нових ([0-9]+).*/\1/p' <<<"$LINE")"; CHANGED="$(sed -nE 's/.*змінених ([0-9]+).*/\1/p' <<<"$LINE")"
[[ " $* " == *" --dry "* ]] && exit 0
if (( ADDED + CHANGED > MAX_KEYS )) && [[ " $* " != *" --big "* ]]; then
  status needs-ok "$V" "$ADDED" "$CHANGED" "Orca $V: $((ADDED + CHANGED)) нових рядків, більше за межу $MAX_KEYS — чекаю слова (bin/nightly.sh --big)"; exit 0
fi

if ! node bin/update.mjs --no-orca > "$STATE/update.log" 2>&1; then
  status failed "$V" "$ADDED" "$CHANGED" "переклад або перевірка не пройшли: $(grep -E '^(Error|[A-Za-z]*Error)[: ]|не знайдено|не пройш' "$STATE/update.log" | head -2 | tr '\n' ' ' | cut -c1-300)"; exit 1
fi
node bin/glossary-md.mjs
git add -A uk.json source orca-plugin.json GLOSSARY.md
git -c user.name="Oleh Oliyar" -c user.email="273304767+olegoliyar-cmd@users.noreply.github.com" \
  commit -q -m "Orca $V: +$ADDED нових, $CHANGED змінених рядків" || true
git rev-parse -q --verify "refs/tags/v$V" >/dev/null || git tag "v$V"   # тег не переставляємо: каталог Orca відкидає зсунутий тег
if git push -q origin HEAD:main && git push -q origin "v$V"; then
  status updated "$V" "$ADDED" "$CHANGED" "Orca $V: українська оновлена (+$ADDED нових, $CHANGED змінених рядків)"
else
  status failed "$V" "$ADDED" "$CHANGED" "push на GitHub не вдався"; exit 1
fi
