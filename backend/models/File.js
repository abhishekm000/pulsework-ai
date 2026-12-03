const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    path: {
      type: String,
      required: true,
    },
    publicId: String,
    resourceType: String,
    size: Number,
    mimetype: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("File", fileSchema);
