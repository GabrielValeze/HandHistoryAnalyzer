document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ Poker Analyzer inicializado');
    
    // Elementos DOM
    const fileInput = document.getElementById('fileInput');
    const uploadBtn = document.getElementById('uploadBtn');
    const fileNameDisplay = document.getElementById('fileName');
    const loader = document.getElementById('loader');
    const resultTitle = document.getElementById('resultTitle');
    const handList = document.getElementById('handList');
    
    // Variável para armazenar o arquivo selecionado
    let selectedFile = null;
    
    // Evento: Clique no botão para abrir seletor de arquivos
    uploadBtn.addEventListener('click', function(e) {
        e.preventDefault(); // 🔥 IMPEDE O COMPORTAMENTO PADRÃO DO BOTÃO
        fileInput.click();
    });
    
    // Evento: Arquivo selecionado
    fileInput.addEventListener('change', function(e) {
        selectedFile = e.target.files[0];
        
        if (selectedFile) {
            // Atualiza display do nome do arquivo
            fileNameDisplay.textContent = `📄 ${selectedFile.name} (${formatFileSize(selectedFile.size)})`;
            fileNameDisplay.style.color = '#4ecca3';
            
            // Processa o arquivo automaticamente após seleção
            processSelectedFile();
        } else {
            fileNameDisplay.textContent = 'Nenhum arquivo escolhido';
            fileNameDisplay.style.color = '#aaa';
        }
    });
    
    // Função para processar o arquivo selecionado
    async function processSelectedFile() {
        if (!selectedFile) {
            alert('Por favor, selecione um arquivo primeiro.');
            return;
        }
        
        // Validação do arquivo
        if (!selectedFile.name.toLowerCase().endsWith('.txt')) {
            alert('Por favor, selecione apenas arquivos .txt');
            return;
        }
        
        // Mostra loader
        showLoader();
        
        try {
            console.log('📤 Enviando arquivo:', selectedFile.name);
            
            // Cria FormData para enviar o arquivo
            const formData = new FormData();
            formData.append('handHistory', selectedFile);
            
            // Faz a requisição para o servidor
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            
            // Verifica se a resposta foi bem sucedida
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || `Erro ${response.status}: ${response.statusText}`);
            }
            
            // Processa a resposta
            const data = await response.json();
            console.log('📥 Resposta do servidor:', data);
            
            if (data.success) {
                displayResults(data);
            } else {
                throw new Error(data.error || 'Erro ao processar arquivo');
            }
            
        } catch (error) {
            console.error('❌ Erro:', error);
            showError(`Erro: ${error.message}`);
        } finally {
            hideLoader();
        }
    }
    
    // Função para formatar tamanho do arquivo
    function formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
    
    // Função para mostrar loader
    function showLoader() {
        if (loader) {
            loader.classList.remove('hidden');
            loader.classList.add('show');
        }
        if (handList) handList.innerHTML = '';
        if (resultTitle) resultTitle.textContent = '';
        
        // Desabilita o botão durante o processamento
        uploadBtn.disabled = true;
        uploadBtn.style.opacity = '0.7';
        uploadBtn.textContent = '⏳ Processando...';
    }
    
    // Função para esconder loader
    function hideLoader() {
        if (loader) {
            loader.classList.add('hidden');
            loader.classList.remove('show');
        }
        
        // Reabilita o botão
        uploadBtn.disabled = false;
        uploadBtn.style.opacity = '1';
        uploadBtn.textContent = '📁 Escolher Arquivo';
    }
    
    // Função para mostrar erro
    function showError(message) {
        if (handList) {
            handList.innerHTML = `
                <div class="error" style="
                    background: rgba(255, 68, 68, 0.1);
                    border-left: 4px solid #ff4444;
                    padding: 25px;
                    margin: 20px 0;
                    border-radius: 8px;
                    color: #ff8888;
                ">
                    <h3 style="margin-top: 0; color: #ff4444;">❌ Ocorreu um erro</h3>
                    <p>${message}</p>
                    <button onclick="location.reload()" style="
                        background: #ff4444;
                        color: white;
                        border: none;
                        padding: 10px 20px;
                        border-radius: 5px;
                        cursor: pointer;
                        margin-top: 15px;
                        font-weight: bold;
                    ">
                        🔄 Tentar novamente
                    </button>
                </div>
            `;
        }
    }
    
    // Função para exibir resultados
    function displayResults(data) {
        console.log('Exibindo resultados:', data);
        
        // Atualiza título
        if (resultTitle) {
            resultTitle.innerHTML = `
                <span style="color: #4ecca3; font-weight: bold;">
                    📊 ${data.totalHands} mãos encontradas em "${data.filename}"
                </span>
            `;
        }
        
        // Exibe estatísticas
        if (handList) {
            handList.innerHTML = '';
            
            // Adiciona estatísticas no topo
            const statsDiv = document.createElement('div');
            statsDiv.className = 'stats';
            statsDiv.innerHTML = `
                <h4>📈 Estatísticas da Análise</h4>
                <div style="display: flex; justify-content: center; gap: 30px; flex-wrap: wrap;">
                    <div>
                        <div style="font-size: 2em; color: #4ecca3; font-weight: bold;">${data.totalHands}</div>
                        <div style="color: #aaa;">Total de Mãos</div>
                    </div>
                    <div>
                        <div style="font-size: 2em; color: #4ecca3; font-weight: bold;">${data.hands ? data.hands.length : 0}</div>
                        <div style="color: #aaa;">Mãos Exibidas</div>
                    </div>
                    <div>
                        <div style="font-size: 2em; color: #4ecca3; font-weight: bold;">${formatFileSize(data.fileSize || 0)}</div>
                        <div style="color: #aaa;">Tamanho do Arquivo</div>
                    </div>
                </div>
                <p style="margin-top: 15px; color: #aaa; font-size: 0.9em;">
                    Processado em ${new Date().toLocaleString()}
                </p>
            `;
            handList.appendChild(statsDiv);
            
            // Exibe cada mão
            if (data.hands && data.hands.length > 0) {
                data.hands.forEach(hand => {
                    const handDiv = document.createElement('div');
                    handDiv.className = 'hand';
                    
                    // Formata as ações para cada street
                    const formatActions = (actions, street) => {
                        if (!actions || actions.length === 0) return 'Nenhuma ação';
                        return actions.map(action => `• ${action}`).join('\n');
                    };
                    
                    handDiv.innerHTML = `
                        <h3>Mão #${hand.id}</h3>
                        
                        ${hand.heroCards && hand.heroCards.length > 0 ? `
                            <p><strong>Hero:</strong> 
                            <span style="
                                font-family: 'Courier New', monospace;
                                font-weight: bold;
                                color: #ffcc00;
                                letter-spacing: 1px;
                            ">${hand.heroCards.join(' ')}</span></p>
                        ` : ''}
                        
                        ${hand.board && hand.board.length > 0 ? `
                            <p><strong>Board:</strong> 
                            <span style="
                                font-family: 'Courier New', monospace;
                                font-weight: bold;
                                color: #66ccff;
                                letter-spacing: 1px;
                            ">${hand.board.join(' ')}</span></p>
                        ` : ''}
                        
                        ${hand.result ? `
                            <p><strong>Resultado:</strong> 
                            <span style="color: #ff9966;">${hand.result}</span></p>
                        ` : ''}
                        
                        <div class="actions">
                            <h4>Pré-flop</h4>
                            <pre>${formatActions(hand.actions?.preflop, 'preflop')}</pre>
                            
                            ${hand.actions?.flop && hand.actions.flop.length > 0 ? `
                                <h4>Flop</h4>
                                <pre>${formatActions(hand.actions.flop, 'flop')}</pre>
                            ` : ''}
                            
                            ${hand.actions?.turn && hand.actions.turn.length > 0 ? `
                                <h4>Turn</h4>
                                <pre>${formatActions(hand.actions.turn, 'turn')}</pre>
                            ` : ''}
                            
                            ${hand.actions?.river && hand.actions.river.length > 0 ? `
                                <h4>River</h4>
                                <pre>${formatActions(hand.actions.river, 'river')}</pre>
                            ` : ''}
                        </div>
                        
                        <details style="margin-top: 15px;">
                            <summary style="color: #888; cursor: pointer; font-size: 0.9em;">
                                🔍 Ver detalhes completos
                            </summary>
                            <pre style="
                                background: rgba(0,0,0,0.3);
                                padding: 15px;
                                border-radius: 5px;
                                font-size: 0.85em;
                                color: #aaa;
                                overflow-x: auto;
                                margin-top: 10px;
                                max-height: 200px;
                                overflow-y: auto;
                            ">${hand.rawPreview || 'Detalhes não disponíveis'}</pre>
                        </details>
                    `;
                    
                    handList.appendChild(handDiv);
                });
            } else {
                const noHandsDiv = document.createElement('div');
                noHandsDiv.innerHTML = `
                    <div style="
                        text-align: center;
                        padding: 40px;
                        color: #888;
                        background: rgba(255,255,255,0.05);
                        border-radius: 10px;
                        margin: 20px 0;
                    ">
                        <p style="font-size: 1.2em;">📭 Nenhuma mão foi encontrada no arquivo.</p>
                        <p>Verifique se o arquivo está no formato correto.</p>
                    </div>
                `;
                handList.appendChild(noHandsDiv);
            }
        }
    }
    
    // Testa a conexão com o servidor
    async function testServerConnection() {
        try {
            const response = await fetch('/api/status');
            if (response.ok) {
                console.log('✅ Servidor conectado com sucesso');
            }
        } catch (error) {
            console.warn('⚠️ Servidor não está respondendo:', error.message);
        }
    }
    
    // Inicializa
    testServerConnection();
    
    console.log('🎰 Poker Analyzer pronto para uso!');
    console.log('📤 Para enviar um arquivo: Clique em "Escolher Arquivo" e selecione um .txt');
});