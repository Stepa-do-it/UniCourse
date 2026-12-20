# UniCourse MVP

Рабочий MVP B2B-платформы корпоративного обучения персонала HoReCa.

## Что реализовано

Полный сквозной сценарий:

**менеджер создаёт курс → добавляет карточки и тест → публикует → назначает сотруднику → сотрудник проходит обучение → сдаёт тест → менеджер видит результат.**

### Роль Manager
- авторизация;
- dashboard;
- список курсов;
- создание и редактирование курса;
- карточки курса;
- тест из вопросов с одним правильным вариантом;
- публикация;
- назначение сотруднику;
- результаты и прогресс.

### Роль Employee
- авторизация;
- список назначенных курсов;
- прогресс;
- последовательное прохождение карточек;
- тестирование;
- расчёт результата;
- повторная попытка при неуспехе.

## Стек

- React 19 + TypeScript + Vite 8
- Node.js + TypeScript + Express
- PostgreSQL
- Prisma ORM 7
- JWT + bcrypt
- Zod
- Supabase PostgreSQL / Storage

Архитектура backend: **модульный монолит**, в соответствии с архитектурным решением лабораторной работы №3.

## Требования

- Node.js **22.18+**
- npm
- PostgreSQL или проект Supabase

## Быстрый запуск локально

### 1. Установить зависимости

Из корня проекта:

```bash
npm install
```

### 2. Подготовить PostgreSQL

Вариант A — Supabase:
1. Создать проект Supabase.
2. Скопировать PostgreSQL connection string в `backend/.env` как `DATABASE_URL`.

Вариант B — локальный PostgreSQL через Docker:

```bash
docker compose up -d
```

Тогда строка подключения:

```env
DATABASE_URL=postgresql://unicourse:unicourse@localhost:5432/unicourse
```

### 3. Создать env

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Обязательно замените `JWT_SECRET` в backend `.env`.

### 4. Создать Prisma Client и таблицы

```bash
npm run db:generate
npm run db:migrate
```

### 5. Добавить тестовые данные

```bash
npm run db:seed
```

### 6. Запустить

```bash
npm run dev
```

Frontend: `http://localhost:5173`  
Backend: `http://localhost:4000`

## Тестовые аккаунты

**Менеджер**  
Email: `manager@demo.local`  
Пароль: `Demo123!`

**Сотрудник**  
Email: `employee@demo.local`  
Пароль: `Demo123!`

Есть также второй сотрудник `maria@demo.local` с тем же тестовым паролем.

## Supabase Storage

Загрузка изображений предусмотрена endpoint-ом backend, но для неё нужно дополнительно заполнить:

```env
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_STORAGE_BUCKET=course-media
```

Создайте public bucket `course-media`. Без этих переменных основной MVP продолжает работать; карточки могут быть без изображения либо с внешним `imageUrl`.

## Развёртывание

### Frontend — Cloudflare Pages
- root directory: `frontend`
- build command: `npm run build`
- output: `dist`
- env: `VITE_API_URL=https://YOUR-BACKEND/api`

### Backend — Render / Railway
- root directory: `backend`
- build: `npm install && npm run db:generate && npm run build`
- start: `npm start`
- env: значения из `backend/.env.example`
- перед первым запуском: `npm run db:migrate` (из корня) или `npm run db:deploy` внутри backend

## Структура

```text
UniCourse_MVP/
├── frontend/               React UI
├── backend/
│   ├── prisma/             модель БД + seed
│   └── src/
│       ├── modules/
│       │   ├── auth/
│       │   ├── users/
│       │   ├── courses/
│       │   ├── assignments/
│       │   ├── learning/
│       │   ├── testing/
│       │   ├── results/
│       │   └── uploads/
│       └── middleware/
└── docker-compose.yml
```

## MVP / backlog

В MVP сознательно не входят AI-генерация, push/email, сложная аналитика, HR-интеграции, SCORM, мобильные native-приложения и сравнение филиалов. Эти функции остаются в Should/Could backlog.

## Демонстрация на защите

1. Войти как manager.
2. Создать курс.
3. Добавить 3+ карточки.
4. Добавить 3+ вопроса.
5. Опубликовать курс.
6. Назначить сотруднику.
7. Выйти и войти как employee.
8. Открыть курс и пройти карточки.
9. Пройти тест.
10. Получить результат.
11. Войти manager и открыть «Результаты».

Это основной критический путь приложения.

## Финальный демонстрационный набор данных

Команда `npm run db:seed` в папке `backend` пересоздаёт демонстрационные данные.

Организации полностью изолированы по `organizationId`:

- **МЯСОВСЕМ** — 3 менеджера и 12 сотрудников.
  - `manager@demo.local` / `Demo123!`
  - `employee@demo.local` / `Demo123!`
  - Курсы: «Стейки: степени прожарки» (2 вопроса) и «Ресторанная подача мясных блюд» (3 вопроса).
- **ТВОЙКОФЕ** — 1 менеджер и 5 сотрудников.
  - `manager@tvoykofe.demo` / `Demo123!`
  - `maria@tvoykofe.demo` / `Demo123!`
  - Курсы: «Кофейная карта: база» и «Стандарты сервиса кофейни».

В финальной версии также реализованы обложки курсов, необязательный дедлайн, блокировка просроченного обучения, продление срока менеджером и предупреждение при назначении неопубликованного курса.
