import bcrypt from "bcryptjs";
import Admin from "../models/Admin.js";

export async function seedAdmin() {
  try {
    // check if an admin already exists
    const existingAdmin = await Admin.findOne();
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);

      const admin = new Admin({
        email: process.env.ADMIN_EMAIL,
        password: hashedPassword, // ✅ store hashed password
      });

      await admin.save();
      console.log("✅ Admin account created:", admin.email);
    } else {
      console.log("⚠️ Admin already exists:", existingAdmin.email);
    }
  } catch (err) {
    console.error("❌ Error seeding admin:", err.message);
  }
}
