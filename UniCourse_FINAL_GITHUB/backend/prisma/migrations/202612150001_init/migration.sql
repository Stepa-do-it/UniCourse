-- UniCourse MVP initial schema (PostgreSQL)
CREATE TYPE "UserRole" AS ENUM ('MANAGER', 'EMPLOYEE');
CREATE TYPE "CourseStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE "AssignmentStatus" AS ENUM ('ASSIGNED', 'IN_PROGRESS', 'COMPLETED');
CREATE TYPE "AttemptStatus" AS ENUM ('IN_PROGRESS', 'PASSED', 'FAILED');

CREATE TABLE "organization" (
  "id" BIGSERIAL PRIMARY KEY,
  "name" VARCHAR(200) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "app_user" (
  "id" BIGSERIAL PRIMARY KEY,
  "organization_id" BIGINT NOT NULL REFERENCES "organization"("id") ON DELETE CASCADE,
  "full_name" VARCHAR(200) NOT NULL,
  "email" VARCHAR(320) NOT NULL,
  "password_hash" TEXT NOT NULL,
  "role" "UserRole" NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "app_user_organization_id_email_key" UNIQUE ("organization_id", "email")
);
CREATE INDEX "app_user_organization_id_role_idx" ON "app_user"("organization_id", "role");

CREATE TABLE "course" (
  "id" BIGSERIAL PRIMARY KEY,
  "organization_id" BIGINT NOT NULL REFERENCES "organization"("id") ON DELETE CASCADE,
  "created_by_id" BIGINT NOT NULL REFERENCES "app_user"("id") ON DELETE RESTRICT,
  "title" VARCHAR(200) NOT NULL,
  "description" TEXT,
  "status" "CourseStatus" NOT NULL DEFAULT 'DRAFT',
  "passing_score" INTEGER NOT NULL DEFAULT 80,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "course_passing_score_check" CHECK ("passing_score" BETWEEN 0 AND 100)
);
CREATE INDEX "course_organization_id_status_idx" ON "course"("organization_id", "status");

CREATE TABLE "course_block" (
  "id" BIGSERIAL PRIMARY KEY,
  "course_id" BIGINT NOT NULL REFERENCES "course"("id") ON DELETE CASCADE,
  "title" VARCHAR(200) NOT NULL,
  "content" TEXT NOT NULL,
  "image_url" TEXT,
  "position" INTEGER NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "course_block_course_id_position_key" UNIQUE ("course_id", "position")
);
CREATE INDEX "course_block_course_id_idx" ON "course_block"("course_id");

CREATE TABLE "course_assignment" (
  "id" BIGSERIAL PRIMARY KEY,
  "course_id" BIGINT NOT NULL REFERENCES "course"("id") ON DELETE RESTRICT,
  "user_id" BIGINT NOT NULL REFERENCES "app_user"("id") ON DELETE RESTRICT,
  "status" "AssignmentStatus" NOT NULL DEFAULT 'ASSIGNED',
  "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "due_at" TIMESTAMPTZ(6),
  "completed_at" TIMESTAMPTZ(6),
  CONSTRAINT "course_assignment_course_id_user_id_key" UNIQUE ("course_id", "user_id")
);
CREATE INDEX "course_assignment_user_id_status_idx" ON "course_assignment"("user_id", "status");
CREATE INDEX "course_assignment_due_at_idx" ON "course_assignment"("due_at");

CREATE TABLE "block_progress" (
  "assignment_id" BIGINT NOT NULL REFERENCES "course_assignment"("id") ON DELETE CASCADE,
  "block_id" BIGINT NOT NULL REFERENCES "course_block"("id") ON DELETE CASCADE,
  "completed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("assignment_id", "block_id")
);

CREATE TABLE "test" (
  "id" BIGSERIAL PRIMARY KEY,
  "course_id" BIGINT NOT NULL UNIQUE REFERENCES "course"("id") ON DELETE CASCADE
);

CREATE TABLE "question" (
  "id" BIGSERIAL PRIMARY KEY,
  "test_id" BIGINT NOT NULL REFERENCES "test"("id") ON DELETE CASCADE,
  "text" TEXT NOT NULL,
  "position" INTEGER NOT NULL,
  CONSTRAINT "question_test_id_position_key" UNIQUE ("test_id", "position")
);

CREATE TABLE "answer_option" (
  "id" BIGSERIAL PRIMARY KEY,
  "question_id" BIGINT NOT NULL REFERENCES "question"("id") ON DELETE CASCADE,
  "text" TEXT NOT NULL,
  "is_correct" BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX "answer_option_question_id_idx" ON "answer_option"("question_id");

CREATE TABLE "test_attempt" (
  "id" BIGSERIAL PRIMARY KEY,
  "assignment_id" BIGINT NOT NULL REFERENCES "course_assignment"("id") ON DELETE CASCADE,
  "test_id" BIGINT NOT NULL REFERENCES "test"("id") ON DELETE RESTRICT,
  "score" INTEGER,
  "status" "AttemptStatus" NOT NULL DEFAULT 'IN_PROGRESS',
  "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completed_at" TIMESTAMPTZ(6),
  CONSTRAINT "test_attempt_score_check" CHECK ("score" IS NULL OR "score" BETWEEN 0 AND 100)
);
CREATE INDEX "test_attempt_assignment_id_started_at_idx" ON "test_attempt"("assignment_id", "started_at" DESC);

CREATE TABLE "attempt_answer" (
  "attempt_id" BIGINT NOT NULL REFERENCES "test_attempt"("id") ON DELETE CASCADE,
  "question_id" BIGINT NOT NULL REFERENCES "question"("id") ON DELETE RESTRICT,
  "selected_option_id" BIGINT NOT NULL REFERENCES "answer_option"("id") ON DELETE RESTRICT,
  "is_correct" BOOLEAN NOT NULL,
  PRIMARY KEY ("attempt_id", "question_id")
);
