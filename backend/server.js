console.log("⚡ server.js está sendo executado!");

const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const multer = require("multer");

const app = express();

app.use(cors());
app.use(express.json());

// 🔥 CORRIGINDO O CAMINHO DA PASTA UPLOADS
// A pasta uploads deve estar ao lado de backend e frontend
const uploadsDir = path.join(__dirname, "../uploads");

// Cria a pasta uploads se não existir
if (!fs.existsSync(uploadsDir)) {
    console.log(`📁 Criando pasta uploads: ${uploadsDir}`);
    fs.mkdirSync(uploadsDir, { recursive: true });
}

console.log(`📁 Pasta uploads: ${uploadsDir}`);

// ✅ Configuração do multer para uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        // Usa a pasta uploads já criada
        cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
        // Nome único para evitar sobrescrita
        const timestamp = Date.now();
        const random = Math.round(Math.random() * 1E9);
        const originalName = file.originalname.replace(/\.[^/.]+$/, ""); // Remove extensão
        const extension = path.extname(file.originalname).toLowerCase();
        
        const filename = `${originalName}_${timestamp}_${random}${extension}`;
        console.log(`📄 Salvando como: ${filename}`);
        cb(null, filename);
    }
});

const upload = multer({ 
    storage: storage,
    limits: { 
        fileSize: 50 * 1024 * 1024 // 50MB limite (para arquivos grandes de poker)
    },
    fileFilter: function (req, file, cb) {
        // Aceita apenas arquivos .txt
        const ext = path.extname(file.originalname).toLowerCase();
        if (ext === '.txt') {
            cb(null, true);
        } else {
            cb(new Error('Apenas arquivos .txt são permitidos'), false);
        }
    }
});

// ✅ Serve arquivos estáticos da pasta frontend
const frontendPath = path.join(__dirname, "../frontend");
app.use(express.static(frontendPath));

// ✅ Rota para upload de arquivo
app.post("/api/upload", upload.single("handHistory"), (req, res) => {
    console.log("📤 Recebendo upload...");
    
    try {
        if (!req.file) {
            console.log("❌ Nenhum arquivo recebido");
            return res.status(400).json({ 
                success: false, 
                error: "Nenhum arquivo enviado" 
            });
        }

        console.log(`✅ Arquivo recebido: ${req.file.originalname}`);
        console.log(`📁 Salvo em: ${req.file.path}`);
        console.log(`📏 Tamanho: ${req.file.size} bytes`);
        
        // Lê o conteúdo do arquivo
        const filePath = req.file.path;
        const content = fs.readFileSync(filePath, 'utf8');
        
        // Processa o conteúdo
        const hands = processHandHistory(content);
        
        // Lista arquivos na pasta uploads (para debug)
        const uploadsFiles = fs.readdirSync(uploadsDir);
        console.log(`📂 Arquivos em uploads/: ${uploadsFiles.length} arquivos`);
        if (uploadsFiles.length > 0) {
            console.log("   " + uploadsFiles.join(", "));
        }
        
        res.json({
            success: true,
            message: "Arquivo processado com sucesso",
            filename: req.file.originalname,
            savedAs: req.file.filename,
            fileSize: req.file.size,
            totalHands: hands.length,
            hands: hands.slice(0, 50), // Limita a 50 mãos para performance
            filePath: req.file.path,
            uploadsCount: uploadsFiles.length
        });
        
    } catch (error) {
        console.error("❌ Erro no upload:", error);
        res.status(500).json({ 
            success: false, 
            error: error.message,
            stack: error.stack // Para debug
        });
    }
});

// ✅ Função para processar histórico (parser melhorado)
function processHandHistory(content) {
    const hands = [];
    
    // Padrões de divisão de mãos (ajuste conforme necessário)
    const handSeparators = [
        /\n\s*\n\s*\n/g,  // Três linhas em branco
        /\r\n\r\n\r\n/g,  // Três linhas em branco (Windows)
        /Poker Hand #/g,  // Início de nova mão
        /Hand #/g         // Início de nova mão
    ];
    
    let handSections = [];
    
    // Tenta dividir usando diferentes separadores
    for (const separator of handSeparators) {
        const sections = content.split(separator);
        if (sections.length > 1) {
            handSections = sections.filter(s => s.trim().length > 10); // Pelo menos 10 caracteres
            console.log(`📊 Separador encontrado: ${separator.toString()}, ${handSections.length} mãos`);
            break;
        }
    }
    
    // Se não encontrou separador, trata todo o conteúdo como uma mão
    if (handSections.length === 0) {
        handSections = [content];
    }
    
    handSections.forEach((section, index) => {
        const lines = section.split('\n').map(line => line.trim()).filter(line => line);
        
        const hand = {
            id: index + 1,
            heroCards: [],
            board: [],
            actions: {
                preflop: [],
                flop: [],
                turn: [],
                river: []
            },
            result: "",
            rawPreview: section.substring(0, 500) + (section.length > 500 ? "..." : ""),
            lineCount: lines.length
        };
        
        let currentStreet = "preflop";
        let inHand = false;
        
        lines.forEach(line => {
            // Detecta início da mão
            if (line.includes("Dealt to") || line.includes("Hero") || line.includes("** Dealing down cards **")) {
                inHand = true;
                const heroMatch = line.match(/\[(.*?)\]/);
                if (heroMatch) {
                    hand.heroCards = heroMatch[1].split(/[\s,]+/).filter(card => card);
                }
            }
            
            // Detecta board
            const boardMatch = line.match(/Board.*?\[(.*?)\]/i);
            if (boardMatch) {
                hand.board = boardMatch[1].split(/[\s,]+/).filter(card => card);
            }
            
            // Detecta resultado
            if (line.includes("collected") || line.includes("won") || line.includes("balance") || line.includes("showed")) {
                hand.result = line;
            }
            
            // Detecta mudança de street
            if (line.includes("*** PREFLOP ***") || line.includes("** Dealing down cards **")) {
                currentStreet = "preflop";
            } else if (line.includes("*** FLOP ***")) {
                currentStreet = "flop";
            } else if (line.includes("*** TURN ***")) {
                currentStreet = "turn";
            } else if (line.includes("*** RIVER ***")) {
                currentStreet = "river";
            } else if (line.includes("*** SUMMARY ***")) {
                currentStreet = "summary";
            }
            
            // Adiciona ações (apenas se estivermos dentro de uma mão)
            else if (inHand && line.trim() && 
                     !line.includes("***") && 
                     !line.includes("Table:") && 
                     !line.includes("Seat") &&
                     !line.includes("Total number")) {
                // Limpa a linha
                const cleanLine = line
                    .replace(/\[\d+\]\s*/, '') // Remove timestamps como [123]
                    .replace(/\s+/g, ' ')      // Normaliza espaços
                    .trim();
                    
                if (cleanLine && currentStreet !== "summary") {
                    hand.actions[currentStreet].push(cleanLine);
                }
            }
        });
        
        // Só adiciona se tiver algum conteúdo válido
        if (hand.heroCards.length > 0 || hand.board.length > 0 || hand.result || hand.lineCount > 3) {
            hands.push(hand);
        }
    });
    
    console.log(`🃏 Mãos processadas: ${hands.length}`);
    return hands;
}

// ✅ Rota para ver arquivos uploads (para debug)
app.get("/api/uploads", (req, res) => {
    try {
        const files = fs.readdirSync(uploadsDir);
        const fileInfo = files.map(filename => {
            const filePath = path.join(uploadsDir, filename);
            const stats = fs.statSync(filePath);
            return {
                name: filename,
                size: stats.size,
                created: stats.birthtime,
                modified: stats.mtime,
                path: filePath
            };
        });
        
        res.json({
            success: true,
            uploadsDir: uploadsDir,
            count: files.length,
            files: fileInfo
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// ✅ Rota para limpar uploads (opcional)
app.delete("/api/uploads", (req, res) => {
    try {
        const files = fs.readdirSync(uploadsDir);
        let deleted = 0;
        
        files.forEach(filename => {
            const filePath = path.join(uploadsDir, filename);
            fs.unlinkSync(filePath);
            deleted++;
        });
        
        res.json({
            success: true,
            message: `${deleted} arquivos deletados`,
            uploadsDir: uploadsDir
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// ✅ Rota principal
app.get("/", (req, res) => {
    const indexPath = path.join(frontendPath, "index.html");
    res.sendFile(indexPath);
});

// ✅ Rota para status
app.get("/api/status", (req, res) => {
    const uploadsCount = fs.existsSync(uploadsDir) ? fs.readdirSync(uploadsDir).length : 0;
    
    res.json({
        status: "online",
        timestamp: new Date().toISOString(),
        version: "1.0.0",
        uploadsDir: uploadsDir,
        uploadsCount: uploadsCount,
        frontendPath: frontendPath
    });
});

// Porta
const PORT = 3000;

app.listen(PORT, () => {
    console.log("\n" + "=".repeat(50));
    console.log("🚀 SERVIDOR POKER ANALYZER INICIADO");
    console.log("=".repeat(50));
    console.log(`🌐 URL: http://localhost:${PORT}`);
    console.log(`📁 Frontend: ${frontendPath}`);
    console.log(`📂 Uploads: ${uploadsDir}`);
    console.log(`📤 Endpoint: POST /api/upload`);
    console.log(`📊 Endpoint: GET /api/uploads (para debug)`);
    console.log("=".repeat(50));
    
    // Verifica se as pastas existem
    console.log("\n📂 VERIFICAÇÃO DE PASTAS:");
    console.log(`   ${fs.existsSync(frontendPath) ? '✅' : '❌'} Frontend: ${frontendPath}`);
    console.log(`   ${fs.existsSync(uploadsDir) ? '✅' : '❌'} Uploads: ${uploadsDir}`);
    
    // Lista arquivos no frontend
    if (fs.existsSync(frontendPath)) {
        const frontendFiles = fs.readdirSync(frontendPath);
        console.log(`\n📄 Arquivos no frontend (${frontendFiles.length}):`);
        frontendFiles.forEach(file => {
            const filePath = path.join(frontendPath, file);
            const stats = fs.statSync(filePath);
            const size = stats.size > 1024 ? 
                `${(stats.size / 1024).toFixed(2)} KB` : 
                `${stats.size} bytes`;
            console.log(`   📄 ${file.padEnd(20)} (${size})`);
        });
    }
    
    // Lista arquivos em uploads (se existir)
    if (fs.existsSync(uploadsDir)) {
        const uploadFiles = fs.readdirSync(uploadsDir);
        console.log(`\n📦 Arquivos em uploads (${uploadFiles.length}):`);
        if (uploadFiles.length === 0) {
            console.log("   (pasta vazia)");
        } else {
            uploadFiles.forEach(file => {
                const filePath = path.join(uploadsDir, file);
                const stats = fs.statSync(filePath);
                const size = stats.size > 1024 ? 
                    `${(stats.size / 1024).toFixed(2)} KB` : 
                    `${stats.size} bytes`;
                const date = stats.birthtime.toLocaleTimeString();
                console.log(`   📦 ${file.padEnd(30)} (${size}, ${date})`);
            });
        }
    }
    
    console.log("\n" + "=".repeat(50));
    console.log("✅ Servidor pronto para receber arquivos!");
    console.log("=".repeat(50) + "\n");
});