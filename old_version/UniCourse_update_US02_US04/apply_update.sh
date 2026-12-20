#!/usr/bin/env bash
set -euo pipefail

# Ищем текущий проект пользователя в наиболее вероятных местах.
CANDIDATES=(
  "$HOME/Desktop/UniCourse/UniCourse_MVP"
  "$HOME/Desktop/UniCourse_MVP"
  "$(pwd)"
)
PROJECT=""
for c in "${CANDIDATES[@]}"; do
  if [[ -f "$c/package.json" && -d "$c/frontend" && -d "$c/backend" ]]; then
    PROJECT="$c"
    break
  fi
done

if [[ -z "$PROJECT" ]]; then
  echo "Не найден UniCourse_MVP. Запусти скрипт из проекта или положи проект в ~/Desktop/UniCourse/UniCourse_MVP"
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cp -R "$SCRIPT_DIR/files/frontend/." "$PROJECT/frontend/"
cp -R "$SCRIPT_DIR/files/backend/src/." "$PROJECT/backend/src/"

# .env.example обновляем, но настоящий .env с паролем БД не трогаем.
cp "$SCRIPT_DIR/files/backend/.env.example" "$PROJECT/backend/.env.example"

echo "Готово: US-02 (Сотрудники) и US-04 (загрузка изображений) добавлены."
echo "Проект: $PROJECT"
echo "ВАЖНО: для загрузки изображений заполни SUPABASE_URL и SUPABASE_SECRET_KEY в backend/.env"
