# Backend deployment notes

Для Supabase используйте PostgreSQL connection string из настроек проекта. Для runtime лучше pooled TCP URL, а для миграций — direct URL, если это рекомендует текущая конфигурация Supabase.

В production обязательно задайте длинный случайный JWT_SECRET и ограничьте FRONTEND_URL доменом опубликованного frontend.
