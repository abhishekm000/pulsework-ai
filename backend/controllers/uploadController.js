const { randomUUID } = require("crypto");
const fs = require("fs");
const path = require("path");
const File = require("../models/File");
const cloudinary = require("../config/cloudinaryConfig");

const uploadToCloudinary = (file) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "pulsework",
        public_id: randomUUID(),
        resource_type: "auto",
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(result);
      }
    );

    stream.end(file.buffer);
  });

const getFiles = async (req, res) => {
  try {
    const files = await File.find().sort({ createdAt: -1 });
    res.json(files);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Please select a file",
      });
    }

    const cloudFile = await uploadToCloudinary(req.file);
    const fileData = new File({
      filename: cloudFile.public_id,
      originalName: req.file.originalname,
      path: cloudFile.secure_url,
      publicId: cloudFile.public_id,
      resourceType: cloudFile.resource_type,
      size: req.file.size,
      mimetype: req.file.mimetype,
    });

    try {
      await fileData.save();
    } catch (error) {
      await cloudinary.uploader.destroy(cloudFile.public_id, {
        resource_type: cloudFile.resource_type,
      });
      throw error;
    }

    res.status(201).json({
      message: "File uploaded and details saved successfully",
      file: fileData,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

const deleteFile = async (req, res) => {
  try {
    const file = await File.findById(req.params.id);
    if (!file) {
      return res.status(404).json({ message: "File not found" });
    }

    if (file.publicId) {
      const result = await cloudinary.uploader.destroy(file.publicId, {
        resource_type: file.resourceType || "image",
      });
      if (result.result !== "ok" && result.result !== "not found") {
        return res
          .status(502)
          .json({ message: "Could not delete file from Cloudinary" });
      }
    } else {
      const diskPath = path.join(
        __dirname,
        "../uploads",
        path.basename(file.filename)
      );
      if (fs.existsSync(diskPath)) {
        await fs.promises.unlink(diskPath);
      }
    }

    await file.deleteOne();
    res.json({ message: "File deleted successfully", file });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getFiles, uploadFile, deleteFile };
