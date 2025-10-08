// middleware/uploadKyc.js
import multer from "multer";
import path from "path";
import fs from "fs";

// ✅ Dynamic folder creation based on field name
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let folder = "uploads/";

    if (file.fieldname === "profileImage") {
      folder += "profile/";
    } else if (file.fieldname === "documentImage") {
      folder += "kyc/";
    }

    // Ensure directory exists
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

const uploadKyc = multer({
  storage,
  fileFilter,
});

export default uploadKyc;
