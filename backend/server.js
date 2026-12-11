require("dotenv").config();
const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const Product = require("./models/Product");
const Review = require("./models/Review");

const app = express();
const port = Number(process.env.PORT) || 3000;
const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/nova";

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "..", "frontend")));

function isValidId(id) {
  return mongoose.isValidObjectId(id);
}

function sendError(res, status, message) {
  return res.status(status).json({ error: message });
}

function validationMessage(error) {
  const first = Object.values(error.errors || {})[0];
  return first ? first.message : "Please check the submitted data.";
}

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", database: mongoose.connection.readyState === 1 ? "connected" : "disconnected" });
});

app.get("/api/items", async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.category) filter.category = new RegExp(`^${String(req.query.category).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
    if (req.query.featured === "true") filter.featured = true;
    if (req.query.q) filter.name = new RegExp(String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const items = await Product.find(filter).sort({ createdAt: -1 });
    res.json(items);
  } catch (error) { next(error); }
});

app.get("/api/items/:id", async (req, res, next) => {
  if (!isValidId(req.params.id)) return sendError(res, 400, "Invalid product ID.");
  try {
    const item = await Product.findById(req.params.id);
    if (!item) return sendError(res, 404, "Product not found.");
    res.json(item);
  } catch (error) { next(error); }
});

app.post("/api/items", async (req, res, next) => {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body) || Object.keys(req.body).length === 0) {
    return sendError(res, 400, "Product data is required.");
  }
  try {
    const item = await Product.create(req.body);
    res.status(201).json(item);
  } catch (error) {
    if (error.name === "ValidationError") return sendError(res, 400, validationMessage(error));
    next(error);
  }
});

app.put("/api/items/:id", async (req, res, next) => {
  if (!isValidId(req.params.id)) return sendError(res, 400, "Invalid product ID.");
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return sendError(res, 400, "Product data is required.");
  }
  try {
    const requiredFields = ["name", "category", "price", "image", "description", "designedFor", "material"];
    if (requiredFields.some((field) => req.body[field] === undefined || req.body[field] === "")) {
      return sendError(res, 400, "Provide all required product fields to update a product.");
    }
    const item = await Product.findById(req.params.id);
    if (!item) return sendError(res, 404, "Product not found.");
    for (const field of [...requiredFields, "badge", "featured"]) {
      if (req.body[field] !== undefined) item[field] = req.body[field];
    }
    await item.save();
    res.json(item);
  } catch (error) {
    if (error.name === "ValidationError") return sendError(res, 400, validationMessage(error));
    next(error);
  }
});

app.delete("/api/items/:id", async (req, res, next) => {
  if (!isValidId(req.params.id)) return sendError(res, 400, "Invalid product ID.");
  try {
    const item = await Product.findByIdAndDelete(req.params.id);
    if (!item) return sendError(res, 404, "Product not found.");
    await Review.deleteMany({ product: item._id });
    res.json({ message: "Product deleted.", id: item._id });
  } catch (error) { next(error); }
});

app.get("/api/reviews", async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.productId) {
      if (!isValidId(req.query.productId)) return sendError(res, 400, "Invalid product ID.");
      filter.product = req.query.productId;
    }
    const reviews = await Review.find(filter).populate("product", "name").sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) { next(error); }
});

app.post("/api/reviews", async (req, res, next) => {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return sendError(res, 400, "Review data is required.");
  }
  try {
    if (!req.body.product) return sendError(res, 400, "Choose a product for this review.");
    if (!isValidId(req.body.product)) return sendError(res, 400, "Invalid product ID.");
    if (!(await Product.exists({ _id: req.body.product }))) return sendError(res, 404, "Product not found.");
    const review = await Review.create(req.body);
    await review.populate("product", "name");
    res.status(201).json(review);
  } catch (error) {
    if (error.name === "ValidationError") return sendError(res, 400, validationMessage(error));
    next(error);
  }
});

app.use("/api", (_req, res) => sendError(res, 404, "API route not found."));
app.use((error, _req, res, _next) => {
  console.error(error);
  const status = error.status === 400 ? 400 : 500;
  res.status(status).json({ error: status === 400 ? "The request body is not valid JSON." : "Something went wrong while handling the request." });
});

mongoose.connect(mongoUri)
  .then(() => {
    app.listen(port, () => console.log(`NOVA is ready at http://localhost:${port}`));
  })
  .catch((error) => {
    console.error("MongoDB connection failed. Check that MongoDB is running and MONGODB_URI is correct.", error.message);
    process.exit(1);
  });
