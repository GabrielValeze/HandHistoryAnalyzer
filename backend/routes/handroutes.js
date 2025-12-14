const express = require("express");
const multer = require("multer");
const router = express.Router();
const handController = require("../controllers/handController");

// Salvar arquivos enviados na pasta uploads/
const upload = multer({ dest: "uploads/" });

// POST /api/hands/upload
router.post("/upload", upload.single("file"), handController.uploadHands);

module.exports = router;
