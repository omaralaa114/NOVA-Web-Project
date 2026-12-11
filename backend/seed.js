require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("./models/Product");
const Review = require("./models/Review");
const products = require("./data");

async function seed() {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/nova";
  await mongoose.connect(uri);
  await Product.deleteMany({});
  await Review.deleteMany({});
  await Product.insertMany(products);
  const reviewCollectionExists = await mongoose.connection.db.listCollections({ name: Review.collection.collectionName }).hasNext();
  if (!reviewCollectionExists) await Review.createCollection();
  console.log(`Seeded ${products.length} products. Reviews collection is ready.`);
}

seed()
  .catch((error) => {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState) await mongoose.disconnect();
  });
