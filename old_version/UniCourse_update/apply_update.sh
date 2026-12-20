#!/bin/bash
set -e
PROJECT="$HOME/Desktop/UniCourse/UniCourse_MVP"
PATCH_DIR="$(cd "$(dirname "$0")" && pwd)/files"
if [ ! -f "$PROJECT/package.json" ]; then
  echo "Не найден проект: $PROJECT"
  exit 1
fi
cp "$PATCH_DIR/frontend/src/components/Layout.tsx" "$PROJECT/frontend/src/components/Layout.tsx"
cp "$PATCH_DIR/frontend/src/pages/CourseEditorPage.tsx" "$PROJECT/frontend/src/pages/CourseEditorPage.tsx"
cp "$PATCH_DIR/frontend/src/pages/ManagerCoursesPage.tsx" "$PROJECT/frontend/src/pages/ManagerCoursesPage.tsx"
cp "$PATCH_DIR/frontend/src/styles/global.css" "$PROJECT/frontend/src/styles/global.css"
cp "$PATCH_DIR/backend/src/modules/courses/routes.ts" "$PROJECT/backend/src/modules/courses/routes.ts"
echo "Готово: обновление UniCourse применено."
echo "Перезапусти backend и frontend через npm run dev."
