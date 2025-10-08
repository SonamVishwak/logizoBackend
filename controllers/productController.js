import Product from "../models/Product.js";

// ✅ Add Product
export const addProduct = async (req, res) => {
  try {
    const { category, productName, price, cutPrice, coins, description } =
      req.body;

    if (
      !category ||
      !productName ||
      !price ||
      !cutPrice ||
      !coins ||
      !description
    ) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const product = new Product({
      category,
      productName, // ✅ correct
      price,
      cutPrice, // ✅ correct
      coins,
      description,
      productImage: req.file ? req.file.path : null, // ✅ correct
    });

    await product.save();

    res.status(201).json({
      message: "✅ Product added successfully",
      product,
    });
  } catch (error) {
    console.error("❌ Error adding product:", error.message);
    res
      .status(500)
      .json({ error: "Failed to add product", details: error.message });
  }
};

// ✅ Get All Products
export const getAllProducts = async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch products" });
  }
};

// ✅ Get Product By ID
export const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch product" });
  }
};

// ✅ Update Product
export const updateProduct = async (req, res) => {
  try {
    const { category, productName, price, coinCutPrice, description } =
      req.body;

    const updatedData = {
      category,
      productName,
      price,
      coinCutPrice,
      description,
    };

    if (req.file) {
      updatedData.productImage = req.file.path;
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      updatedData,
      {
        new: true,
      }
    );

    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json({ message: "Product updated successfully", product });
  } catch (error) {
    res.status(500).json({ error: "Failed to update product" });
  }
};

// ✅ Delete Product
export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json({ message: "Product deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete product" });
  }
};

export const getProductsByCategory = async (req, res) => {
  try {
    const { category } = req.params;

    // Case-insensitive match
    const products = await Product.find({
      category: { $regex: new RegExp(`^${category}$`, "i") },
    });

    if (!products || products.length === 0) {
      return res
        .status(404)
        .json({ message: "No products found in this category" });
    }

    res.status(200).json(products);
  } catch (error) {
    console.error("Error fetching products by category:", error);
    res.status(500).json({ message: "Server error" });
  }
};
