const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, required: true, trim: true, maxlength: 50 },
    price: { type: Number, required: true, min: 0 },
    image: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (value) => /^https?:\/\//i.test(value),
        message: "Image must be an http or https URL.",
      },
    },
    description: { type: String, required: true, trim: true, maxlength: 1200 },
    designedFor: { type: String, required: true, trim: true, maxlength: 120 },
    material: { type: String, required: true, trim: true, maxlength: 120 },
    badge: { type: String, trim: true, maxlength: 40, default: "" },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true },
);

productSchema.index({ category: 1, featured: 1 });

module.exports = mongoose.model("Product", productSchema);
