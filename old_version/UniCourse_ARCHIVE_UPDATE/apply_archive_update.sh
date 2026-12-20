#!/usr/bin/env bash
set -euo pipefail

ROOT="$HOME/Desktop/UniCourse/UniCourse_MVP"
PATCH_DIR="$(cd "$(dirname "$0")" && pwd)/files"

if [ ! -d "$ROOT/backend" ] || [ ! -d "$ROOT/frontend" ]; then
  echo "Ошибка: проект не найден по пути $ROOT"
  exit 1
fi

echo "Применяю обновление архива курсов..."
cp "$PATCH_DIR/backend/src/modules/courses/routes.ts" "$ROOT/backend/src/modules/courses/routes.ts"
cp "$PATCH_DIR/backend/src/modules/assignments/routes.ts" "$ROOT/backend/src/modules/assignments/routes.ts"
cp "$PATCH_DIR/backend/src/modules/learning/routes.ts" "$ROOT/backend/src/modules/learning/routes.ts"
cp "$PATCH_DIR/backend/src/modules/testing/routes.ts" "$ROOT/backend/src/modules/testing/routes.ts"
cp "$PATCH_DIR/frontend/src/pages/ManagerCoursesPage.tsx" "$ROOT/frontend/src/pages/ManagerCoursesPage.tsx"
cp "$PATCH_DIR/frontend/src/styles/global.css" "$ROOT/frontend/src/styles/global.css"

echo "Готово: архивирование курсов добавлено."
echo "Данные, фотографии, .env и база данных не изменялись."
echo "Перезапусти backend и frontend через npm run dev."
