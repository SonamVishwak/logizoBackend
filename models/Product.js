// models/Product.js
import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    category: { type: String, required: true },
    productName: { type: String, required: true }, // ✅ match frontend
    productImage: { type: String, required: true }, // ✅ match frontend
    price: { type: Number, required: true },
    cutPrice: { type: Number, required: true }, // ✅ match frontend
    coins: { type: Number, required: true },
    description: { type: String, required: true },
  },
  { timestamps: true }
);

const Product = mongoose.model("Product", productSchema);

export default Product;
