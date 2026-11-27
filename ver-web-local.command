#!/bin/bash
# Levanta la web FORAX con su intranet en este Mac y la abre en el navegador.
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null 2>&1 || { echo "Falta Node.js. Instálalo desde https://nodejs.org (versión 20 o superior)."; exit 1; }
if [ ! -f .env.local ]; then
  echo "Primera vez: elige una clave para la intranet (mínimo 8 caracteres). No se muestra al escribir."
  read -r -s -p "Clave: " CLAVE; echo
  if [ ${#CLAVE} -lt 8 ]; then echo "La clave debe tener al menos 8 caracteres."; exit 1; fi
  printf 'ADMIN_PASSWORD=%s\n' "$CLAVE" > .env.local
  chmod 600 .env.local
fi
if [ ! -d node_modules ]; then
  echo "Instalando dependencias (1 a 2 minutos la primera vez)..."
  npm install --no-audit --no-fund || { echo "Falló npm install. Revisa la conexión a internet."; exit 1; }
fi
( sleep 5 && open "http://localhost:3000" && open "http://localhost:3000/intranet/" ) &
npm run dev
