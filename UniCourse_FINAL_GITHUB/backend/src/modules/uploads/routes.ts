import { Router } from "express";
import multer from "multer";
import { createClient } from "@supabase/supabase-js";
import { requireAuth, requireRole } from "../../middleware/auth.js";

export const uploadsRouter = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, file.mimetype.startsWith("image/")),
});

uploadsRouter.post("/image", requireAuth, requireRole("MANAGER"), upload.single("image"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Выберите изображение" });

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "course-media";
  if (!url || !key) {
    return res.status(503).json({ message: "Supabase Storage не настроен: заполните SUPABASE_URL и SUPABASE_SECRET_KEY в backend/.env" });
  }

  const supabase = createClient(url, key, { auth: { persistSession: false } });

  // Для MVP создаём публичный bucket автоматически при первой загрузке.
  const { data: bucketInfo, error: bucketReadError } = await supabase.storage.getBucket(bucket);
  if (!bucketInfo) {
    const { error: bucketCreateError } = await supabase.storage.createBucket(bucket, {
      public: true,
      fileSizeLimit: 8 * 1024 * 1024,
      allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
    });
    if (bucketCreateError) {
      return res.status(500).json({ message: `Не удалось создать Storage bucket: ${bucketCreateError.message}` });
    }
  } else if (bucketReadError) {
    return res.status(500).json({ message: `Ошибка Storage: ${bucketReadError.message}` });
  }

  const extByMime: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
  };
  const ext = extByMime[req.file.mimetype] || req.file.originalname.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "jpg";
  const path = `courses/${Date.now()}-${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, req.file.buffer, {
    contentType: req.file.mimetype,
    upsert: false,
    cacheControl: "3600",
  });
  if (error) return res.status(500).json({ message: `Ошибка загрузки: ${error.message}` });

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  res.status(201).json({ url: data.publicUrl, path, bucket });
});
