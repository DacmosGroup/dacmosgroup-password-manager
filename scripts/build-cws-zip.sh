#!/usr/bin/env bash
# build-cws-zip.sh — arma el ZIP de la Extension para Chrome Web Store desde un tag anotado.
# Uso: bash scripts/build-cws-zip.sh <tag> [carpeta-de-salida]
#      (por defecto la salida es ../releases, la carpeta local de builds fuera del repo)
#
# Procedimiento oficial de CWS (arquitecto, 2026-12-02): el ZIP sale solo de un tag anotado alcanzable
# desde main, con `git archive` y core.autocrlf=false, así no depende de la copia de trabajo ni de la
# configuración de la máquina. El contenido es una lista explícita de rutas (no export-ignore: GitHub lo
# aplicaría también a los "Source code" de las Releases y a "Download ZIP" del repo público). Después de
# armarlo, el ZIP se extrae y se compara byte a byte con los blobs del tag: esa es la verificación del
# contenido. Al final imprime el SHA-256 y la versión de Git, que se anotan en el standup como huella del
# artefacto subido. El SHA-256 no prueba que el build sea reproducible: el formato ZIP de `git archive`
# puede cambiar entre versiones de Git sin que cambie un byte del contenido.
set -euo pipefail

# Rutas que van al ZIP: las de los 39 archivos del ZIP publicado de 0.5.1. Un archivo nuevo fuera de
# estas rutas no entra en CWS por accidente: hay que agregarlo aquí a propósito.
RUTAS=(manifest.json _locales src assets/icons)

error() { echo "ERROR: $*" >&2; exit 1; }

tag="${1:-}"
[ -n "$tag" ] || { echo "Uso: bash scripts/build-cws-zip.sh <tag> [carpeta-de-salida]" >&2; exit 2; }

raiz="$(cd "$(dirname "$0")/.." && pwd)"
cd "$raiz"
salida_dir="${2:-$raiz/../releases}"

command -v unzip >/dev/null     || error "falta unzip (se usa para verificar el ZIP)"
command -v sha256sum >/dev/null || error "falta sha256sum"

# 1. El ref tiene que ser un tag anotado (no ligero) y su commit tiene que estar en main.
[ "$(git cat-file -t "refs/tags/$tag" 2>/dev/null || true)" = "tag" ] \
  || error "'$tag' no es un tag anotado de este repo; no se arma nada"
commit="$(git rev-parse "refs/tags/$tag^{commit}")"
git rev-parse --verify --quiet refs/heads/main >/dev/null || error "no existe la rama main local"
git merge-base --is-ancestor "$commit" refs/heads/main \
  || error "el commit de '$tag' (${commit:0:7}) no es alcanzable desde main; no se arma nada"

mkdir -p "$salida_dir"
zip_final="$salida_dir/dacmos-pm-$tag-cws.zip"
[ ! -e "$zip_final" ] || error "ya existe $zip_final; no se sobrescribe"

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

# 2. Armar el ZIP desde el tag, sin conversión de fin de línea de la máquina.
git -c core.autocrlf=false archive --format=zip -o "$tmp/cws.zip" "refs/tags/$tag" -- "${RUTAS[@]}"

# 3. Verificar: mismos archivos que el tag en esas rutas y mismos bytes que cada blob.
mkdir "$tmp/x"
unzip -q "$tmp/cws.zip" -d "$tmp/x"
git ls-tree -r --name-only "refs/tags/$tag" -- "${RUTAS[@]}" | sort > "$tmp/esperado.txt"
( cd "$tmp/x" && find . -type f | sed 's#^\./##' | sort ) > "$tmp/en-zip.txt"
diff -u "$tmp/esperado.txt" "$tmp/en-zip.txt" >&2 || error "la lista de archivos del ZIP no coincide con el tag"

distintos=0
while IFS= read -r f; do
  if ! git cat-file blob "refs/tags/$tag:$f" | cmp -s - "$tmp/x/$f"; then
    echo "DISTINTO: $f" >&2
    distintos=$((distintos + 1))
  fi
done < "$tmp/esperado.txt"
[ "$distintos" -eq 0 ] || error "$distintos archivo(s) del ZIP no son byte a byte iguales al tag"

total="$(wc -l < "$tmp/esperado.txt" | tr -d ' ')"
mv "$tmp/cws.zip" "$zip_final"

echo "OK: $total archivos, byte a byte iguales a $tag (${commit:0:7})"
echo "ZIP: $zip_final"
echo "SHA-256: $(sha256sum "$zip_final" | cut -d' ' -f1)"
echo "Git: $(git --version)"
