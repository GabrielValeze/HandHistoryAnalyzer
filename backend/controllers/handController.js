// controllers/handcontroller.js - VERSÃO COMPLETA SEM ERROS
const fs = require("fs");

function uploadHands(req, res) {
    if (!req.file) {
        return res.status(400).json({ error: "Nenhum arquivo enviado" });
    }

    try {
        const filePath = req.file.path;
        console.log("📁 Arquivo salvo:", filePath);

        // Lê o arquivo para contar as mãos
        const content = fs.readFileSync(filePath, "utf8");
        
        // Conta quantas mãos tem no arquivo
        const handCount = (content.match(/\*\*\*\*\* Hand History For Game/g) || []).length;
        
        // Resposta de SUCESSO
        return res.json({
            success: true,
            message: "✅ Upload realizado com sucesso!",
            details: {
                fileName: req.file.originalname,
                fileSize: `${(req.file.size / 1024).toFixed(2)} KB`,
                totalHands: handCount,
                savedAs: req.file.filename,
                downloadUrl: `/uploads/${req.file.filename}`
            }
        });
        
    } catch (error) {
        console.error("Erro:", error.message);
        return res.status(500).json({ 
            success: false,
            message: "Erro ao processar arquivo"
        });
    }
}

module.exports = { uploadHands };