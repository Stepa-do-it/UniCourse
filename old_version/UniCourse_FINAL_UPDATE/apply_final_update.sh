#!/usr/bin/env bash
set -euo pipefail

if [[ -s "$HOME/.nvm/nvm.sh" ]]; then
  source "$HOME/.nvm/nvm.sh"
  nvm use 22.18.0 >/dev/null
fi

CANDIDATES=(
  "$HOME/Desktop/UniCourse/UniCourse_MVP"
  "$HOME/Desktop/UniCourse_MVP"
  "$(pwd)"
)
PROJECT=""
for c in "${CANDIDATES[@]}"; do
  if [[ -f "$c/package.json" && -d "$c/frontend" && -d "$c/backend" ]]; then PROJECT="$c"; break; fi
done
if [[ -z "$PROJECT" ]]; then
  echo "Не найден UniCourse_MVP. Положи проект в ~/Desktop/UniCourse/UniCourse_MVP"
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
echo "Проект: $PROJECT"
echo "Применяю финальные файлы. backend/.env НЕ изменяется."
cp -R "$SCRIPT_DIR/files/." "$PROJECT/"

cd "$PROJECT/backend"
echo "1/3 Генерирую Prisma Client..."
npx prisma generate
echo "2/3 Обновляю схему PostgreSQL..."
npx prisma db push
echo "3/3 Загружаю финальные демо-данные..."
echo "ВНИМАНИЕ: seed заменяет текущие тестовые данные на финальный набор из двух организаций."
npm run db:seed

echo ""
echo "✅ FINAL UPDATE установлен."
echo "МЯСОВСЕМ manager: manager@demo.local / Demo123!"
echo "МЯСОВСЕМ employee: employee@demo.local / Demo123!"
echo "ТВОЙКОФЕ manager: manager@tvoykofe.demo / Demo123!"
echo "ТВОЙКОФЕ employee: maria@tvoykofe.demo / Demo123!"
echo "Перезапусти backend и frontend через npm run dev."
