import multer from "multer";
import path from "path";
import fs from "fs";

// ✅ Storage setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = "uploads/ads/";
    fs.mkdirSync(folder, { recursive: true });
    cb(null, folder);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = `${Date.now()}-${file.fieldname}${ext}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ["image/jpeg", "image/png", "image/jpg"];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type. Only JPG and PNG allowed."), false);
  }
};

const uploadAdImage = multer({
  storage,
  fileFilter,
});

export default uploadAdImage;
