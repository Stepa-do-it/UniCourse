UniCourse — обновление US-02 + US-04

Добавлено:
1) Раздел «Сотрудники» у менеджера.
   - список пользователей своей компании;
   - создание пользователя;
   - роли «Сотрудник» / «Менеджер»;
   - изменение ФИО, email, роли;
   - необязательный сброс пароля;
   - активация / деактивация без физического удаления истории.

2) Загрузка изображений для карточек курса.
   - выбор файла с Mac;
   - JPG / PNG / WEBP / GIF до 8 МБ;
   - загрузка через backend в Supabase Storage;
   - предпросмотр;
   - замена/удаление ссылки;
   - URL изображения всё ещё можно вставить вручную.

Хранение:
- сам файл изображения: Supabase Storage, bucket course-media;
- PostgreSQL: только imageUrl в CourseBlock.
- bucket автоматически создаётся при первой загрузке, если backend имеет secret key.

После применения обновления база данных не меняется: prisma db push выполнять не нужно.

Настройка Storage в backend/.env:
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SECRET_KEY=sb_secret_...
SUPABASE_STORAGE_BUCKET=course-media

Secret key хранится ТОЛЬКО в backend/.env и не должен попадать во frontend или GitHub.
