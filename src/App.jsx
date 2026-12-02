<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ALOCAÇÃO MG1 - PCP</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
    <!-- SheetJS para leitura de arquivos Excel (.xlsx, .xls, .csv) -->
    <script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"></script>
    <script>
        tailwind.config = {
            theme: {
                extend: {
                    fontFamily: {
                        sans: ['Inter', 'sans-serif'],
                    },
                    colors: {
                        brand: {
                            blue: '#2563eb',
                            dark: '#0f172a',
                            yellow: '#eab308',
                            green: '#059669',
                            red: '#ef4444',
                        }
                    }
                }
            }
        }
    </script>
    <style>
        body {
            font-family: 'Inter', sans-serif;
            background-color: #f1f5f9;
        }
        ::-webkit-scrollbar {
            width: 8px;
            height: 8px;
        }
        ::-webkit-scrollbar-track {
            background: #f1f5f9;
        }
        ::-webkit-scrollbar-thumb {
            background: #cbd5e1;
            border-radius: 4px;
        }
        ::-webkit-scrollbar-thumb:hover {
            background: #94a3b8;
        }
    </style>
</head>
<body class="text-slate-800 antialiased min-h-screen flex flex-col">

    <!-- Cabeçalho Principal -->
    <header class="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-sm sticky top-0 z-30">
        <div class="flex items-center gap-4">
            <button onclick="toggleSidebarMenu()" class="text-slate-600 hover:text-slate-900 text-xl p-2 rounded-xl hover:bg-slate-100 transition-colors" title="Menu Principal">
                <i class="fa-solid fa-bars"></i>
            </button>
            <h1 class="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                ALOCAÇÃO MG1 - PCP
            </h1>
            <span id="sync-status-badge" class="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-black uppercase px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 border border-slate-200">
                <i class="fa-solid fa-cloud-arrow-up text-blue-600"></i>
                <span id="sync-status-text">Local</span>
            </span>
        </div>
        <div class="flex items-center gap-3">
            <button onclick="toggleEditMode()" id="edit-mode-btn" class="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm transition-all flex items-center gap-2">
                <i id="edit-mode-icon" class="fa-solid fa-lock-open text-sm text-emerald-400"></i>
                <span id="edit-mode-text">MODO EDIÇÃO (ATIVO)</span>
            </button>
            <button onclick="openSettingsModal()" class="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 transition-colors shadow-xs" title="Configurações (Incremento)">
                <i class="fa-solid fa-gear"></i>
            </button>
        </div>
    </header>

    <!-- Menu Lateral (Sidebar Drawer) -->
    <div id="sidebar-backdrop" onclick="toggleSidebarMenu()" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 hidden transition-opacity"></div>
    <aside id="sidebar-drawer" class="fixed top-0 left-0 h-full w-72 bg-white shadow-2xl border-r border-slate-200 z-50 transform -translate-x-full transition-transform duration-300 flex flex-col justify-between p-5">
        <div>
            <div class="flex items-center justify-between pb-4 border-b border-slate-100">
                <span class="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <i class="fa-solid fa-layer-group text-blue-600"></i> Menu PCP
                </span>
                <button onclick="toggleSidebarMenu()" class="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100">
                    <i class="fa-solid fa-xmark text-lg"></i>
                </button>
            </div>
            <nav class="mt-5 space-y-2">
                <button onclick="openSafetyStockModal()" class="w-full text-left px-4 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-3 shadow-sm transition-all">
                    <i class="fa-solid fa-shield-halved text-amber-400 text-sm"></i>
                    <span>Cadastrar Estoque de Segurança</span>
                </button>
                <button onclick="openGuiaAlocacaoModal()" class="w-full text-left px-4 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-3 shadow-sm transition-all">
                    <i class="fa-solid fa-book-open text-white text-sm"></i>
                    <span>Observação - Guia de Alocação</span>
                </button>
            </nav>
        </div>
        <div class="pt-4 border-t border-slate-100 text-[11px] font-semibold text-slate-400 text-center">
            ALOCAÇÃO MG1 - PCP • SALVAMENTO AUTOMÁTICO
        </div>
    </aside>

    <!-- Conteúdo Principal -->
    <main class="flex-1 p-3 sm:p-5 lg:p-6 w-full space-y-6">
        
        <!-- Cards de Resumo Superior -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <!-- Painel Geral -->
            <div class="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col justify-between relative overflow-hidden">
                <div class="flex items-center justify-between">
                    <div>
                        <span class="text-[11px] font-black text-slate-400 uppercase tracking-wider block mb-1">Painel Geral</span>
                        <div class="flex items-baseline gap-2">
                            <span id="total-allocations" class="text-3xl sm:text-4xl font-black text-slate-900">0</span>
                            <span class="text-xs font-bold text-slate-500 uppercase">Alocações Planeadas</span>
                        </div>
                    </div>
                    <div class="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-xl shrink-0 border border-blue-100">
                        <i class="fa-solid fa-clipboard-list"></i>
                    </div>
                </div>
            </div>

            <!-- Rendimento / Eficiência -->
            <div class="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col justify-between">
                <div class="flex items-center justify-between">
                    <div>
                        <span class="text-[11px] font-black text-slate-400 uppercase tracking-wider block mb-1">Rendimento</span>
                        <h3 class="text-lg font-black text-slate-900 flex items-center gap-2">
                            <i class="fa-solid fa-arrow-trend-up text-emerald-500"></i>
                            Eficiência de Conferência
                        </h3>
                    </div>
                    <span id="efficiency-rate" class="text-2xl font-black text-emerald-600 bg-emerald-50 px-3.5 py-1.5 rounded-2xl border border-emerald-100">0%</span>
                </div>
                <div class="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden mt-4">
                    <div id="progress-bar" class="bg-emerald-500 h-full transition-all duration-500" style="width: 0%"></div>
                </div>
                <div class="flex justify-between items-center mt-3 text-xs font-bold text-slate-500">
                    <span id="checked-count">0 Conferidos</span>
                    <span id="pending-count">0 Pendentes</span>
                </div>
            </div>
        </div>

        <!-- Barra de Ferramentas / Filtros e Ações -->
        <div class="bg-white rounded-3xl p-4 border border-slate-200 shadow-xs flex flex-col lg:flex-row items-center justify-between gap-4">
            
            <!-- Pesquisa e Abas TE/TR -->
            <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
                <div class="relative w-full sm:w-80">
                    <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <i class="fa-solid fa-magnifying-glass text-xs"></i>
                    </span>
                    <input type="text" id="search-input" oninput="renderTable()" placeholder="Pesquisar..." class="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs">
                </div>
                <!-- Abas TE, TF e TR -->
                <div class="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200 shrink-0">
                    <button onclick="setTabFilter('TODOS')" id="tab-todos" class="px-3.5 py-1.5 rounded-xl text-xs font-black uppercase transition-all bg-white text-slate-900 shadow-xs">Todos</button>
                    <button onclick="setTabFilter('TE')" id="tab-te" class="px-3.5 py-1.5 rounded-xl text-xs font-black uppercase transition-all text-slate-600 hover:text-slate-900">TE</button>
                    <button onclick="setTabFilter('TF')" id="tab-tf" class="px-3.5 py-1.5 rounded-xl text-xs font-black uppercase transition-all text-slate-600 hover:text-slate-900">TF</button>
                    <button onclick="setTabFilter('TR')" id="tab-tr" class="px-3.5 py-1.5 rounded-xl text-xs font-black uppercase transition-all text-slate-600 hover:text-slate-900">TR</button>
                </div>
            </div>

            <!-- Botões Principais de Ação -->
            <div class="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-end">
                <!-- Botão Incluir (Apenas aceita Excel de Alocação) -->
                <label class="bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase px-5 py-3 rounded-2xl shadow-sm transition-all flex items-center gap-2 cursor-pointer active:scale-95">
                    <i class="fa-solid fa-file-excel text-sm"></i>
                    <span>INCLUIR (EXCEL)</span>
                    <input type="file" id="excel-file-input" accept=".xlsx, .xls, .csv" onchange="handleExcelImport(event)" class="hidden">
                </label>

                <!-- Botão Inserir Estoque -->
                <label class="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase px-5 py-3 rounded-2xl shadow-sm transition-all flex items-center gap-2 cursor-pointer active:scale-95">
                    <i class="fa-solid fa-boxes-stacked text-sm"></i>
                    <span>INSERIR ESTOQUE</span>
                    <input type="file" id="estoque-file-input" accept=".xlsx, .xls, .csv" onchange="handleEstoqueImport(event)" class="hidden">
                </label>

                <button onclick="undoAction()" class="bg-amber-500 hover:bg-amber-600 text-slate-900 font-black text-xs uppercase px-5 py-3 rounded-2xl shadow-sm transition-all flex items-center gap-2 active:scale-95">
                    <i class="fa-solid fa-rotate-left text-sm"></i>
                    <span>Desfazer</span>
                </button>

                <button onclick="saveData()" class="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase px-5 py-3 rounded-2xl shadow-sm transition-all flex items-center gap-2 active:scale-95">
                    <i class="fa-solid fa-floppy-disk text-sm"></i>
                    <span>Salvar</span>
                </button>

                <button onclick="clearData()" class="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-black text-xs uppercase px-5 py-3 rounded-2xl transition-all flex items-center gap-2 active:scale-95">
                    <i class="fa-solid fa-trash-can text-sm"></i>
                    <span>Limpar</span>
                </button>
            </div>
        </div>

        <!-- Barra de Ferramentas Secundária (Sequenciar, Junção, Copiar Dados) -->
        <div class="flex flex-wrap items-center gap-3">
            <button onclick="sequenciarGrid()" class="bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase px-5 py-2.5 rounded-xl shadow-xs transition-all flex items-center gap-2">
                <i class="fa-solid fa-arrow-down-1-9 text-xs text-amber-400"></i>
                <span>Sequenciar</span>
            </button>
            <button onclick="juncionarData()" class="bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase px-5 py-2.5 rounded-xl shadow-xs transition-all flex items-center gap-2">
                <i class="fa-solid fa-object-ungroup text-xs text-blue-400"></i>
                <span>Junção</span>
            </button>
            <button onclick="copiarDados()" class="bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase px-5 py-2.5 rounded-xl shadow-xs transition-all flex items-center gap-2">
                <i class="fa-solid fa-copy text-xs text-emerald-400"></i>
                <span>Copiar Dados</span>
            </button>
        </div>

        <!-- Tabela Principal -->
        <div class="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden w-full">
            <div class="overflow-x-auto w-full">
                <table class="w-full text-left border-collapse min-w-[1380px]">
                    <thead>
                        <tr class="bg-blue-600 text-white text-xs font-black uppercase tracking-wider">
                            <th class="py-4 px-4 border-r border-blue-500/30 text-center w-16">Seq.</th>
                            <th class="py-4 px-4 border-r border-blue-500/30">Máquina</th>
                            <th class="py-4 px-4 border-r border-blue-500/30">Item</th>
                            <th class="py-4 px-4 border-r border-blue-500/30">Item Final</th>
                            <th class="py-4 px-4 border-r border-blue-500/30">Descrição</th>
                            <th class="py-4 px-4 border-r border-blue-500/30 text-right">Quantidade (KG)</th>
                            <th class="py-4 px-4 border-r border-blue-500/30 text-center bg-amber-500 text-slate-900">OP</th>
                            <th class="py-4 px-4 border-r border-blue-500/30 text-center bg-amber-500 text-slate-900 w-44" id="perda-header-label">+200</th>
                            <th class="py-4 px-4 border-r border-blue-500/30 text-center bg-amber-500 text-slate-900 w-32">Status</th>
                            <th class="py-4 px-4 border-r border-slate-700 text-center bg-slate-900 text-white w-28">Ações</th>
                            <th class="py-4 px-4 text-center bg-amber-400 text-slate-900 w-44">Estoque de Segurança</th>
                        </tr>
                    </thead>
                    <tbody id="table-body" class="divide-y divide-slate-100 text-xs font-semibold text-slate-800 bg-white">
                        <!-- Preenchido via JS -->
                    </tbody>
                </table>
            </div>

            <!-- Estado Vazio -->
            <div id="empty-state" class="hidden py-16 text-center">
                <div class="w-16 h-16 rounded-3xl bg-slate-100 text-slate-400 flex items-center justify-center text-2xl mx-auto mb-3">
                    <i class="fa-solid fa-folder-open"></i>
                </div>
                <h3 class="text-sm font-black text-slate-700 uppercase">Nenhuma alocação cadastrada</h3>
                <p class="text-xs text-slate-400 mt-1">Utilize o botão "INCLUIR (EXCEL)" para carregar os dados.</p>
            </div>
        </div>

    </main>

    <!-- Tela Cheia / Modal de Detalhes de Estoque e Logística (Duplo Clique) -->
    <div id="fullscreen-detail-modal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 hidden flex flex-col w-screen h-screen p-2 sm:p-4 md:p-6 overflow-hidden">
        <div class="bg-white rounded-3xl flex-1 flex flex-col shadow-2xl border border-slate-200 overflow-hidden w-full h-full">
            
            <!-- Cabeçalho Claro com Título e Cards de Resumo Solicitados -->
            <div class="p-4 sm:p-6 border-b border-slate-200 bg-white text-slate-900 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shrink-0 shadow-sm">
                <div class="flex items-center gap-3">
                    <div class="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl shrink-0 border border-emerald-100">
                        <i class="fa-solid fa-boxes-stacked"></i>
                    </div>
                    <div>
                        <h3 id="detail-modal-title" class="text-lg sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                            DETALHES DE ESTOQUE
                        </h3>
                        <p id="detail-modal-subtitle" class="text-xs font-bold text-slate-500 mt-0.5 uppercase tracking-wider">Item: -- | OP: -- | Máquina: --</p>
                    </div>
                </div>

                <!-- Cards de Resumo Solicitados em Tema Claro -->
                <div class="grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-wrap items-center gap-2">
                    <div class="bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-2xl text-center shadow-xs">
                        <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Estoque livre</span>
                        <span id="card-est-livre" class="text-sm font-black text-emerald-600">0,00</span>
                    </div>
                    <div class="bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-2xl text-center shadow-xs">
                        <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Estoque livre semi.</span>
                        <span id="card-est-semi" class="text-sm font-black text-emerald-600">0,00</span>
                    </div>
                    <div class="bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-2xl text-center shadow-xs">
                        <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Estoque QA</span>
                        <span id="card-est-qa" class="text-sm font-black text-amber-600">0,00</span>
                    </div>
                    <div class="bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-2xl text-center shadow-xs">
                        <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Estoque Bloqueado</span>
                        <span id="card-est-bloq" class="text-sm font-black text-rose-600">0,00</span>
                    </div>
                    <div class="bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-2xl text-center shadow-xs">
                        <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Pé de máquina</span>
                        <span id="card-est-maquina" class="text-sm font-black text-blue-600">0,00</span>
                    </div>
                </div>

                <button onclick="closeFullscreenDetail()" class="p-2.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-all self-end lg:self-center">
                    <i class="fa-solid fa-xmark text-2xl"></i>
                </button>
            </div>

            <!-- Conteúdo em Tabela com Rolagem Ampla e Cabeçalho Fixo (Sticky) -->
            <div class="flex-1 overflow-auto bg-slate-100/60 p-3 sm:p-5">
                <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-h-full flex flex-col justify-between">
                    <div class="overflow-x-auto flex-1">
                        <table class="w-full text-left border-collapse min-w-[1700px]">
                            <thead>
                                <tr id="detail-table-header" class="bg-blue-600 text-white text-[11px] font-black uppercase tracking-wider sticky top-0 z-20 shadow-xs">
                                    <th class="py-3 px-3 border-r border-blue-500/30">
                                        <div class="flex flex-col gap-1.5">
                                            <span class="flex items-center gap-1.5 whitespace-nowrap"><i class="fa-solid fa-filter text-[10px] opacity-80"></i> Tipo de depósito</span>
                                            <input type="text" id="filter-det-tipo" oninput="renderDetailTable()" placeholder="Filtrar..." class="w-full px-2 py-1 bg-white/10 hover:bg-white/20 focus:bg-white text-white focus:text-slate-900 rounded-lg text-[10px] font-semibold border border-blue-400/50 focus:outline-none placeholder-blue-200 transition-all">
                                        </div>
                                    </th>
                                    <th class="py-3 px-3 border-r border-blue-500/30">
                                        <div class="flex flex-col gap-1.5">
                                            <span class="flex items-center gap-1.5 whitespace-nowrap"><i class="fa-solid fa-filter text-[10px] opacity-80"></i> Produto</span>
                                            <input type="text" id="filter-det-prod" oninput="renderDetailTable()" placeholder="Filtrar..." class="w-full px-2 py-1 bg-white/10 hover:bg-white/20 focus:bg-white text-white focus:text-slate-900 rounded-lg text-[10px] font-semibold border border-blue-400/50 focus:outline-none placeholder-blue-200 transition-all">
                                        </div>
                                    </th>
                                    <th class="py-3 px-3 border-r border-blue-500/30">
                                        <div class="flex flex-col gap-1.5">
                                            <span class="flex items-center gap-1.5 whitespace-nowrap"><i class="fa-solid fa-filter text-[10px] opacity-80"></i> Unidade comercial</span>
                                        </div>
                                    </th>
                                    <th class="py-3 px-3 border-r border-blue-500/30">
                                        <div class="flex flex-col gap-1.5">
                                            <span class="flex items-center gap-1.5 whitespace-nowrap"><i class="fa-solid fa-filter text-[10px] opacity-80"></i> Posição no depósito</span>
                                            <input type="text" id="filter-det-pos" oninput="renderDetailTable()" placeholder="Filtrar..." class="w-full px-2 py-1 bg-white/10 hover:bg-white/20 focus:bg-white text-white focus:text-slate-900 rounded-lg text-[10px] font-semibold border border-blue-400/50 focus:outline-none placeholder-blue-200 transition-all">
                                        </div>
                                    </th>
                                    <th class="py-3 px-3 border-r border-blue-500/30 text-right">
                                        <div class="flex flex-col gap-1.5">
                                            <span class="flex items-center justify-end gap-1.5 whitespace-nowrap"><i class="fa-solid fa-filter text-[10px] opacity-80"></i> Quantidade</span>
                                        </div>
                                    </th>
                                    <th class="py-3 px-3 border-r border-blue-500/30">
                                        <div class="flex flex-col gap-1.5">
                                            <span class="flex items-center gap-1.5 whitespace-nowrap"><i class="fa-solid fa-filter text-[10px] opacity-80"></i> Lote</span>
                                            <input type="text" id="filter-det-lote" oninput="renderDetailTable()" placeholder="Filtrar..." class="w-full px-2 py-1 bg-white/10 hover:bg-white/20 focus:bg-white text-white focus:text-slate-900 rounded-lg text-[10px] font-semibold border border-blue-400/50 focus:outline-none placeholder-blue-200 transition-all">
                                        </div>
                                    </th>
                                    <th class="py-3 px-3 border-r border-blue-500/30">
                                        <div class="flex flex-col gap-1.5">
                                            <span class="flex items-center gap-1.5 whitespace-nowrap"><i class="fa-solid fa-filter text-[10px] opacity-80"></i> Denominação do tipo de estoque</span>
                                            <input type="text" id="filter-det-den" oninput="renderDetailTable()" placeholder="Filtrar..." class="w-full px-2 py-1 bg-white/10 hover:bg-white/20 focus:bg-white text-white focus:text-slate-900 rounded-lg text-[10px] font-semibold border border-blue-400/50 focus:outline-none placeholder-blue-200 transition-all">
                                        </div>
                                    </th>
                                    <th class="py-3 px-3 border-r border-blue-500/30">
                                        <div class="flex flex-col gap-1.5">
                                            <span class="flex items-center gap-1.5 whitespace-nowrap"><i class="fa-solid fa-filter text-[10px] opacity-80"></i> Descrição breve do produto</span>
                                            <input type="text" id="filter-det-desc" oninput="renderDetailTable()" placeholder="Filtrar..." class="w-full px-2 py-1 bg-white/10 hover:bg-white/20 focus:bg-white text-white focus:text-slate-900 rounded-lg text-[10px] font-semibold border border-blue-400/50 focus:outline-none placeholder-blue-200 transition-all">
                                        </div>
                                    </th>
                                    <th class="py-3 px-3 border-r border-blue-500/30 text-center">
                                        <div class="flex flex-col gap-1.5">
                                            <span class="flex items-center justify-center gap-1.5 whitespace-nowrap"><i class="fa-solid fa-filter text-[10px] opacity-80"></i> Data EM</span>
                                        </div>
                                    </th>
                                    <th class="py-3 px-3 border-r border-blue-500/30 text-center">
                                        <div class="flex flex-col gap-1.5">
                                            <span class="flex items-center justify-center gap-1.5 whitespace-nowrap"><i class="fa-solid fa-filter text-[10px] opacity-80"></i> Tipo ID verificação</span>
                                        </div>
                                    </th>
                                    <th class="py-3 px-3 border-r border-blue-500/30 text-center">
                                        <div class="flex flex-col gap-1.5">
                                            <span class="flex items-center justify-center gap-1.5 whitespace-nowrap"><i class="fa-solid fa-filter text-[10px] opacity-80"></i> Contr.qualid.</span>
                                        </div>
                                    </th>
                                    <th class="py-3 px-3 border-r border-blue-500/30 text-center">
                                        <div class="flex flex-col gap-1.5">
                                            <span class="flex items-center justify-center gap-1.5 whitespace-nowrap"><i class="fa-solid fa-filter text-[10px] opacity-80"></i> Hr.entr.mercadorias</span>
                                        </div>
                                    </th>
                                    <th class="py-3 px-3 border-r border-blue-500/30 text-center">
                                        <div class="flex flex-col gap-1.5">
                                            <span class="flex items-center justify-center gap-1.5 whitespace-nowrap"><i class="fa-solid fa-filter text-[10px] opacity-80"></i> Data do vencimento</span>
                                        </div>
                                    </th>
                                    <th class="py-3 px-3 text-center">
                                        <div class="flex flex-col gap-1.5">
                                            <span class="flex items-center justify-center gap-1.5 whitespace-nowrap"><i class="fa-solid fa-filter text-[10px] opacity-80"></i> UMB</span>
                                        </div>
                                    </th>
                                </tr>
                            </thead>
                            <tbody id="detail-table-body" class="divide-y divide-slate-100 text-xs font-semibold text-slate-800 bg-white">
                                <!-- Linhas dinâmicas inseridas via JS -->
                            </tbody>
                        </table>
                    </div>

                    <!-- Rodapé com Auto-Soma Fixo na Coluna Quantidade -->
                    <div class="bg-slate-50 border-t-2 border-slate-200 sticky bottom-0 z-20">
                        <table class="w-full text-left border-collapse min-w-[1700px]">
                            <tfoot id="detail-table-footer" class="text-xs font-black text-slate-900">
                                <!-- Preenchido dinamicamente -->
                            </tfoot>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Rodapé da Janela Modal -->
            <div class="p-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-3 shrink-0">
                <span id="detail-modal-count" class="text-xs font-extrabold text-slate-500 uppercase tracking-wider">0 REGISTROS ENCONTRADOS EM ESTOQUE</span>
                <div class="flex items-center gap-2">
                    <button onclick="clearDetailFilters()" class="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold uppercase py-2.5 px-4 rounded-xl transition-all shadow-xs flex items-center gap-2">
                        <i class="fa-solid fa-filter-circle-xmark"></i>
                        <span>Limpar Filtros</span>
                    </button>
                    <button onclick="closeFullscreenDetail()" class="bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase px-8 py-2.5 rounded-xl shadow-md transition-all active:scale-95">Fechar Detalhes</button>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal de Cadastro de Estoque de Segurança -->
    <div id="safety-stock-modal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 hidden flex items-center justify-center p-4">
        <div class="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <!-- Cabeçalho -->
            <div class="p-5 bg-slate-950 text-white flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-lg">
                        <i class="fa-solid fa-shield-halved"></i>
                    </div>
                    <div>
                        <h3 class="text-base font-black uppercase tracking-tight">Cadastro de Estoque de Segurança</h3>
                        <p class="text-[11px] text-slate-400 font-semibold">Gerencie o saldo mínimo por cliente e item</p>
                    </div>
                </div>
                <button onclick="closeSafetyStockModal()" class="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors">
                    <i class="fa-solid fa-xmark text-xl"></i>
                </button>
            </div>

            <!-- Formulário de Cadastro / Edição -->
            <form onsubmit="handleSafetyStockSubmit(event)" class="p-5 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <input type="hidden" id="safety-edit-id" value="">
                <div>
                    <label class="block text-[10px] font-black text-slate-500 uppercase mb-1">Cliente</label>
                    <input type="text" id="safety-input-cliente" required placeholder="Ex: FEMSA / AMBEV" class="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-slate-900">
                </div>
                <div>
                    <label class="block text-[10px] font-black text-slate-500 uppercase mb-1">Item</label>
                    <input type="text" id="safety-input-item" required placeholder="Ex: te1010" class="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-slate-900">
                </div>
                <div>
                    <label class="block text-[10px] font-black text-slate-500 uppercase mb-1">Quantidade (KG)</label>
                    <input type="number" step="0.01" id="safety-input-qtd" required placeholder="0,00" class="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-slate-900">
                </div>
                <div class="flex gap-2">
                    <button type="submit" id="safety-submit-btn" class="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase py-2.5 px-4 rounded-xl shadow-sm transition-all flex items-center justify-center gap-2">
                        <i class="fa-solid fa-plus"></i>
                        <span>Salvar</span>
                    </button>
                    <button type="button" id="safety-cancel-edit-btn" onclick="resetSafetyForm()" class="hidden bg-slate-200 hover:bg-slate-300 text-slate-700 font-black text-xs uppercase py-2.5 px-3 rounded-xl transition-all" title="Cancelar Edição">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
            </form>

            <!-- Tabela de Itens Cadastrados -->
            <div class="flex-1 overflow-y-auto p-5">
                <div class="border border-slate-200 rounded-2xl overflow-hidden">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="bg-slate-900 text-white text-[11px] font-black uppercase tracking-wider">
                                <th class="py-3 px-4 border-r border-slate-800">Cliente</th>
                                <th class="py-3 px-4 border-r border-slate-800">Item</th>
                                <th class="py-3 px-4 border-r border-slate-800 text-right">Quantidade (KG)</th>
                                <th class="py-3 px-4 text-center w-28">Ações</th>
                            </tr>
                        </thead>
                        <tbody id="safety-stock-tbody" class="divide-y divide-slate-100 text-xs font-semibold text-slate-800 bg-white">
                            <!-- Preenchido via JS -->
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Rodapé -->
            <div class="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
                <span class="text-[11px] font-bold text-slate-500">Os dados ficam salvos automaticamente na nuvem e no navegador.</span>
                <button onclick="closeSafetyStockModal()" class="bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase px-6 py-2.5 rounded-xl transition-all">Concluir</button>
            </div>
        </div>
    </div>

    <!-- Modal de Edição de Alocação -->
    <div id="allocation-modal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 hidden flex items-center justify-center p-4">
        <div class="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div class="p-5 bg-slate-900 text-white flex items-center justify-between">
                <h3 id="modal-title" class="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                    <i class="fa-solid fa-pen-to-square text-blue-400"></i> EDITAR ALOCAÇÃO
                </h3>
                <button onclick="closeModal()" class="text-slate-400 hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
            </div>
            <form onsubmit="handleFormSubmit(event)" class="p-5 space-y-4">
                <input type="hidden" id="edit-row-id">
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block text-[10px] font-black text-slate-500 uppercase mb-1">Máquina</label>
                        <input type="text" id="input-maquina" required class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold">
                    </div>
                    <div>
                        <label class="block text-[10px] font-black text-slate-500 uppercase mb-1">Item</label>
                        <input type="text" id="input-item" required class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold">
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block text-[10px] font-black text-slate-500 uppercase mb-1">Item Final</label>
                        <input type="text" id="input-item-final" required class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold">
                    </div>
                    <div>
                        <label class="block text-[10px] font-black text-slate-500 uppercase mb-1">OP</label>
                        <input type="text" id="input-op" required class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold">
                    </div>
                </div>
                <div>
                    <label class="block text-[10px] font-black text-slate-500 uppercase mb-1">Descrição</label>
                    <input type="text" id="input-descricao" required class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold">
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block text-[10px] font-black text-slate-500 uppercase mb-1">Quantidade (KG)</label>
                        <input type="number" step="0.01" id="input-quantidade" required class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold">
                    </div>
                    <div>
                        <label class="block text-[10px] font-black text-slate-500 uppercase mb-1">Perda</label>
                        <input type="number" step="0.01" id="input-perda" required class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold">
                    </div>
                </div>
                <div class="flex justify-end gap-2 pt-2">
                    <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold uppercase">Cancelar</button>
                    <button type="submit" class="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-black uppercase">Salvar Alterações</button>
                </div>
            </form>
        </div>
    </div>

    <!-- Modal de Configurações (+200) -->
    <div id="settings-modal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 hidden flex items-center justify-center p-4">
        <div class="bg-white rounded-3xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div class="p-5 bg-slate-900 text-white flex items-center justify-between">
                <h3 class="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                    <i class="fa-solid fa-gear text-amber-400"></i> Configurações
                </h3>
                <button onclick="closeSettingsModal()" class="text-slate-400 hover:text-white"><i class="fa-solid fa-xmark text-lg"></i></button>
            </div>
            <div class="p-5 space-y-4">
                <div>
                    <label class="block text-[11px] font-black text-slate-600 uppercase mb-1.5">Valor do Botão de Incremento (KG)</label>
                    <input type="number" step="0.01" id="input-increment-value" class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-black">
                </div>
                <div class="flex justify-end gap-2">
                    <button onclick="closeSettingsModal()" class="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold uppercase">Cancelar</button>
                    <button onclick="saveSettings()" class="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-black uppercase">Salvar</button>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal Observação - Guia de Alocação -->
    <div id="guia-alocacao-modal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 hidden flex items-center justify-center p-2 sm:p-4">
        <div class="bg-white rounded-3xl max-w-6xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh]">
            <!-- Cabeçalho -->
            <div class="p-5 bg-slate-900 text-white flex items-center justify-between shrink-0">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center text-lg">
                        <i class="fa-solid fa-book-open"></i>
                    </div>
                    <div>
                        <h3 class="text-base font-black uppercase tracking-tight">Observação - Guia de Alocação</h3>
                        <p class="text-[11px] text-slate-400 font-semibold">Regras de dias, códigos de cores, status de colunas e prioridades</p>
                    </div>
                </div>
                <button onclick="closeGuiaAlocacaoModal()" class="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors">
                    <i class="fa-solid fa-xmark text-xl"></i>
                </button>
            </div>

            <!-- Conteúdo Rolável com as 4 Tabelas das Imagens + Notas Extras -->
            <div class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-slate-50/50">
                
                <!-- Linha 1: Dia da Semana / Alocação + Cores / Tipo -->
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                    
                    <!-- Tabela 1: Dia da Semana | Alocação -->
                    <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                        <table class="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr class="bg-slate-200/80 text-slate-700 font-black uppercase tracking-wider border-b border-slate-200">
                                    <th class="py-3.5 px-4 border-r border-slate-200 w-1/2">Dia da Semana</th>
                                    <th class="py-3.5 px-4 w-1/2">Alocação</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-200 font-extrabold text-slate-800">
                                <tr class="hover:bg-slate-50">
                                    <td class="py-3.5 px-4 border-r border-slate-200">SEGUNDA</td>
                                    <td class="py-3.5 px-4">QUI</td>
                                </tr>
                                <tr class="hover:bg-slate-50">
                                    <td class="py-3.5 px-4 border-r border-slate-200">TERÇA</td>
                                    <td class="py-3.5 px-4">SEX</td>
                                </tr>
                                <tr class="hover:bg-slate-50">
                                    <td class="py-3.5 px-4 border-r border-slate-200">QUARTA</td>
                                    <td class="py-3.5 px-4">SAB - DOM</td>
                                </tr>
                                <tr class="hover:bg-slate-50">
                                    <td class="py-3.5 px-4 border-r border-slate-200">QUINTA</td>
                                    <td class="py-3.5 px-4">SEG</td>
                                </tr>
                                <tr class="hover:bg-slate-50">
                                    <td class="py-3.5 px-4 border-r border-slate-200">SEXTA</td>
                                    <td class="py-3.5 px-4">TER - QUA</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <!-- Tabela 2: Cores | Tipo -->
                    <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                        <table class="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr class="bg-slate-200/80 text-slate-700 font-black uppercase tracking-wider border-b border-slate-200">
                                    <th class="py-3.5 px-4 border-r border-slate-200 text-center w-36">Cores</th>
                                    <th class="py-3.5 px-4">Tipo</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-200 font-extrabold text-slate-800">
                                <tr class="hover:bg-slate-50">
                                    <td class="py-2.5 px-4 border-r border-slate-200 text-center">
                                        <span class="inline-block w-24 py-1 rounded-lg bg-[#ff0000] text-white font-black text-center shadow-2xs">C</span>
                                    </td>
                                    <td class="py-2.5 px-4">CANCELADO</td>
                                </tr>
                                <tr class="hover:bg-slate-50">
                                    <td class="py-2.5 px-4 border-r border-slate-200 text-center">
                                        <span class="inline-block w-24 py-1 rounded-lg bg-[#ff6600] text-white font-black text-center shadow-2xs">I</span>
                                    </td>
                                    <td class="py-2.5 px-4">48 HORAS</td>
                                </tr>
                                <tr class="hover:bg-slate-50">
                                    <td class="py-2.5 px-4 border-r border-slate-200 text-center">
                                        <span class="inline-block w-24 py-1 rounded-lg bg-[#1c598a] text-white font-black text-center shadow-2xs">U</span>
                                    </td>
                                    <td class="py-2.5 px-4">36 HORAS</td>
                                </tr>
                                <tr class="hover:bg-slate-50">
                                    <td class="py-2.5 px-4 border-r border-slate-200 text-center">
                                        <span class="inline-block w-24 py-1 rounded-lg bg-[#00a8f3] text-white font-black text-center shadow-2xs">ZA</span>
                                    </td>
                                    <td class="py-2.5 px-4">72 HORAS</td>
                                </tr>
                                <tr class="hover:bg-slate-50">
                                    <td class="py-2.5 px-4 border-r border-slate-200 text-center">
                                        <span class="inline-block w-24 py-1 rounded-lg bg-[#7ac11c] text-white font-black text-center shadow-2xs">A</span>
                                    </td>
                                    <td class="py-2.5 px-4">96 HORAS</td>
                                </tr>
                                <tr class="hover:bg-slate-50">
                                    <td class="py-2.5 px-4 border-r border-slate-200 text-center">
                                        <span class="inline-block w-24 py-1 rounded-lg bg-[#fce4ec] text-slate-900 border border-pink-200 font-black text-center shadow-2xs">R</span>
                                    </td>
                                    <td class="py-2.5 px-4">REIMPRESSÃO</td>
                                </tr>
                                <tr class="hover:bg-slate-50">
                                    <td class="py-2.5 px-4 border-r border-slate-200 text-center">
                                        <span class="inline-block w-24 py-1 rounded-lg bg-white text-slate-900 border border-slate-300 font-black text-center shadow-2xs">T</span>
                                    </td>
                                    <td class="py-2.5 px-4">ZONA BRANCA</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Linha 2: Coluna e Cores | Tipo -->
                <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                    <table class="w-full text-left border-collapse text-xs">
                        <thead>
                            <tr class="bg-slate-200/80 text-slate-700 font-black uppercase tracking-wider border-b border-slate-200">
                                <th class="py-3.5 px-4 border-r border-slate-200 w-72">Coluna e Cores</th>
                                <th class="py-3.5 px-4">Tipo</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-200 font-extrabold text-slate-800">
                            <tr class="hover:bg-slate-50">
                                <td class="py-2.5 px-4 border-r border-slate-200">
                                    <span class="inline-block w-full py-1.5 px-3 rounded-lg bg-[#9eaec3] text-white font-black text-center text-[11px] uppercase">ENGENHARIA E ITEM</span>
                                </td>
                                <td class="py-2.5 px-4">AMOSTRA</td>
                            </tr>
                            <tr class="hover:bg-slate-50">
                                <td class="py-2.5 px-4 border-r border-slate-200">
                                    <span class="inline-block w-full py-1.5 px-3 rounded-lg bg-[#8cc8ff] text-slate-900 font-black text-center text-[11px] uppercase">ITEM</span>
                                </td>
                                <td class="py-2.5 px-4">LOTE PILOTO</td>
                            </tr>
                            <tr class="hover:bg-slate-50">
                                <td class="py-2.5 px-4 border-r border-slate-200">
                                    <span class="inline-block w-full py-1.5 px-3 rounded-lg bg-[#ff0000] text-white font-black text-center text-[11px] uppercase">ITEM</span>
                                </td>
                                <td class="py-2.5 px-4">BLOQUEADO</td>
                            </tr>
                            <tr class="hover:bg-slate-50">
                                <td class="py-2.5 px-4 border-r border-slate-200">
                                    <span class="inline-block w-full py-1.5 px-3 rounded-lg bg-black text-white font-black text-center text-[11px] uppercase">ITEM</span>
                                </td>
                                <td class="py-2.5 px-4">OBSOLETO</td>
                            </tr>
                            <tr class="hover:bg-slate-50">
                                <td class="py-2.5 px-4 border-r border-slate-200">
                                    <span class="inline-block w-full py-1.5 px-3 rounded-lg bg-[#b7e4c7] text-slate-900 font-black text-center text-[11px] uppercase">ENGENHARIA</span>
                                </td>
                                <td class="py-2.5 px-4">REVISADO</td>
                            </tr>
                            <tr class="hover:bg-slate-50">
                                <td class="py-2.5 px-4 border-r border-slate-200">
                                    <span class="inline-block w-full py-1.5 px-3 rounded-lg bg-[#7c3aed] text-white font-black text-center text-[11px] uppercase">MÁQUINA</span>
                                </td>
                                <td class="py-2.5 px-4">SEM CADASTRO DE ACERTO</td>
                            </tr>
                            <tr class="hover:bg-slate-50">
                                <td class="py-2.5 px-4 border-r border-slate-200">
                                    <span class="inline-block w-full py-1.5 px-3 rounded-lg bg-[#9eaec3] text-white font-black text-center text-[11px] uppercase">ENGENHARIA</span>
                                </td>
                                <td class="py-2.5 px-4">PEDIDO VINDO DE AMOSTRA E NÃO PRECISA DE REVISÃO</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <!-- Linha 3: Organização dos Dias | Ordem -->
                <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                    <table class="w-full text-left border-collapse text-xs">
                        <thead>
                            <tr class="bg-slate-200/80 text-slate-700 font-black uppercase tracking-wider border-b border-slate-200">
                                <th class="py-3.5 px-4 border-r border-slate-200 text-center w-56">Organização dos Dias</th>
                                <th class="py-3.5 px-4 text-center">Ordem</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-200 font-extrabold text-slate-800">
                            <tr class="hover:bg-slate-50">
                                <td class="py-2.5 px-4 border-r border-slate-200 text-center">
                                    <span class="inline-block w-36 py-1.5 rounded-lg bg-[#fce4ec] text-slate-900 border border-pink-200 font-black text-center">R</span>
                                </td>
                                <td class="py-2.5 px-4 text-center text-sm font-black">1</td>
                            </tr>
                            <tr class="hover:bg-slate-50">
                                <td class="py-2.5 px-4 border-r border-slate-200 text-center">
                                    <span class="inline-block w-36 py-1.5 rounded-lg bg-[#1c598a] text-white font-black text-center">U</span>
                                </td>
                                <td class="py-2.5 px-4 text-center text-sm font-black">2</td>
                            </tr>
                            <tr class="hover:bg-slate-50">
                                <td class="py-2.5 px-4 border-r border-slate-200 text-center">
                                    <span class="inline-block w-36 py-1.5 rounded-lg bg-[#ff6600] text-white font-black text-center">I</span>
                                </td>
                                <td class="py-2.5 px-4 text-center text-sm font-black">3</td>
                            </tr>
                            <tr class="hover:bg-slate-50">
                                <td class="py-2.5 px-4 border-r border-slate-200 text-center">
                                    <span class="inline-block w-36 py-1.5 rounded-lg bg-[#00a8f3] text-white font-black text-center">ZA</span>
                                </td>
                                <td class="py-2.5 px-4 text-center text-sm font-black">4</td>
                            </tr>
                            <tr class="hover:bg-slate-50">
                                <td class="py-2.5 px-4 border-r border-slate-200 text-center">
                                    <span class="inline-block w-36 py-1.5 rounded-lg bg-[#7ac11c] text-white font-black text-center">A</span>
                                </td>
                                <td class="py-2.5 px-4 text-center text-sm font-black">5</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <!-- Observações Adicionais Editáveis (Salvas Sempre) -->
                <div class="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3">
                    <div class="flex items-center justify-between">
                        <label class="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                            <i class="fa-solid fa-note-sticky text-amber-500"></i> Anotações Complementares do PCP (Salvas Automaticamente)
                        </label>
                        <span id="guia-saved-badge" class="text-[10px] font-black uppercase px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200">
                            <i class="fa-solid fa-check mr-1"></i>Salvo
                        </span>
                    </div>
                    <textarea id="guia-extra-notes" oninput="saveGuiaExtraNotes()" rows="3" placeholder="Digite aqui observações adicionais importantes da equipe PCP..." class="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
                </div>

            </div>

            <!-- Rodapé -->
            <div class="p-4 bg-white border-t border-slate-200 flex justify-between items-center shrink-0">
                <span class="text-[11px] font-bold text-slate-500">Todas as regras e observações ficam salvas permanentemente.</span>
                <button onclick="closeGuiaAlocacaoModal()" class="bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase px-6 py-2.5 rounded-xl transition-all">Fechar Guia</button>
            </div>
        </div>
    </div>

    <!-- Toast Notification -->
    <div id="toast" class="fixed bottom-6 right-6 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 border border-slate-700 translate-y-20 opacity-0 transition-all duration-300 z-50 pointer-events-none">
        <i id="toast-icon" class="fa-solid fa-circle-check text-emerald-400"></i>
        <span id="toast-msg" class="text-xs font-bold uppercase tracking-wider">Ação realizada com sucesso</span>
    </div>

    <!-- Firebase SDK (Modular v10) -->
    <script type="module">
        import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
        import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
        import { getFirestore, doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

        const firebaseConfig = {
            apiKey: "AIzaSyCtZG8GZS4CTdiFJQJQgnen8rGxtUvNMLs",
            authDomain: "dados-pcp.firebaseapp.com",
            projectId: "dados-pcp",
            storageBucket: "dados-pcp.firebasestorage.app",
            messagingSenderId: "674776626674",
            appId: "1:674776626674:web:c582e4736a136d8777e76b",
            measurementId: "G-9RM5EFDD1S"
        };

        const app = initializeApp(firebaseConfig);
        const auth = getAuth(app);
        const db = getFirestore(app);

        const DOC_REF = doc(db, "pcp_mg1", "estado_principal");
        let cloudReady = false;
        let isApplyingCloudState = false;
        let syncDebounceTimer = null;

        function setSyncBadge(statusText, mode = "local") {
            const badge = document.getElementById("sync-status-badge");
            const textEl = document.getElementById("sync-status-text");
            if (!badge || !textEl) return;

            badge.classList.remove("hidden");
            textEl.innerText = statusText;

            if (mode === "cloud") {
                badge.className = "inline-flex items-center gap-1.5 text-[10px] font-black uppercase px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200";
            } else if (mode === "syncing") {
                badge.className = "inline-flex items-center gap-1.5 text-[10px] font-black uppercase px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200";
            } else {
                badge.className = "inline-flex items-center gap-1.5 text-[10px] font-black uppercase px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 border border-slate-200";
            }
        }

        window.syncToFirebaseNow = async function () {
            if (!cloudReady || isApplyingCloudState) return;
            setSyncBadge("Sincronizando...", "syncing");
            try {
                await setDoc(DOC_REF, {
                    allocations: window.allocations || [],
                    safetyStocks: window.safetyStocks || [],
                    incrementStep: window.incrementStep || 200,
                    guiaExtraNotes: window.guiaExtraNotes || "",
                    updatedAt: new Date().toISOString()
                }, { merge: true });
                setSyncBadge("Firebase Ativo", "cloud");
            } catch (err) {
                console.error("Erro ao salvar no Firebase:", err);
                setSyncBadge("Salvo Local", "local");
            }
        };

        window.scheduleCloudSync = function () {
            if (!cloudReady || isApplyingCloudState) return;
            setSyncBadge("Pendente...", "syncing");
            clearTimeout(syncDebounceTimer);
            syncDebounceTimer = setTimeout(() => {
                window.syncToFirebaseNow();
            }, 600);
        };

        async function loadFromFirebase() {
            try {
                const snap = await getDoc(DOC_REF);
                if (snap.exists()) {
                    const data = snap.data();
                    isApplyingCloudState = true;

                    if (Array.isArray(data.allocations)) {
                        window.allocations = data.allocations;
                    }
                    if (Array.isArray(data.safetyStocks)) {
                        window.safetyStocks = data.safetyStocks;
                    }
                    if (typeof data.incrementStep === "number" && !isNaN(data.incrementStep)) {
                        window.incrementStep = data.incrementStep;
                        const label = document.getElementById("perda-header-label");
                        if (label) label.innerText = `+${window.incrementStep}`;
                    }
                    if (typeof data.guiaExtraNotes === "string") {
                        window.guiaExtraNotes = data.guiaExtraNotes;
                    }

                    window.persistLocalOnly();
                    window.renderTable();
                    isApplyingCloudState = false;
                } else {
                    await window.syncToFirebaseNow();
                }
                setSyncBadge("Firebase Ativo", "cloud");
            } catch (err) {
                console.error("Erro ao ler Firebase:", err);
                setSyncBadge("Salvo Local", "local");
            }
        }

        onAuthStateChanged(auth, async (user) => {
            if (user) {
                cloudReady = true;
                await loadFromFirebase();
            }
        });

        signInAnonymously(auth).catch((err) => {
            console.warn("Auth anônimo não ativo ou sem rede; usando localStorage.", err);
            setSyncBadge("Salvo Local", "local");
        });
    </script>

    <script>
        // Chaves de Persistência Permanente
        const STORAGE_KEY_ALLOCATIONS = 'mg1_pcp_allocations_v1';
        const STORAGE_KEY_SAFETY = 'mg1_pcp_safety_stock_v1';
        const STORAGE_KEY_STEP = 'mg1_pcp_increment_step_v1';
        const STORAGE_KEY_GUIA_NOTES = 'mg1_pcp_guia_alocacao_notes_v1';
        const STORAGE_KEY_GUIA_DATA = 'mg1_pcp_guia_alocacao_data_v1';

        // Estado da aplicação (exposto em window para integração com Firebase)
        let isEditMode = true;
        window.incrementStep = 200;
        let currentTabFilter = 'TODOS';
        let historyStack = [];
        let currentDetailRowId = null;
        window.guiaExtraNotes = '';
        window.allocations = [];
        window.safetyStocks = [];

        const guiaDefaultRules = {
            dias: [
                { dia: 'SEGUNDA', alocacao: 'QUI' },
                { dia: 'TERÇA', alocacao: 'SEX' },
                { dia: 'QUARTA', alocacao: 'SAB - DOM' },
                { dia: 'QUINTA', alocacao: 'SEG' },
                { dia: 'SEXTA', alocacao: 'TER - QUA' }
            ],
            cores: [
                { codigo: 'C', tipo: 'CANCELADO' },
                { codigo: 'I', tipo: '48 HORAS' },
                { codigo: 'U', tipo: '36 HORAS' },
                { codigo: 'ZA', tipo: '72 HORAS' },
                { codigo: 'A', tipo: '96 HORAS' },
                { codigo: 'R', tipo: 'REIMPRESSÃO' },
                { codigo: 'T', tipo: 'ZONA BRANCA' }
            ],
            colunas: [
                { coluna: 'ENGENHARIA E ITEM', tipo: 'AMOSTRA' },
                { coluna: 'ITEM', tipo: 'LOTE PILOTO' },
                { coluna: 'ITEM', tipo: 'BLOQUEADO' },
                { coluna: 'ITEM', tipo: 'OBSOLETO' },
                { coluna: 'ENGENHARIA', tipo: 'REVISADO' },
                { coluna: 'MÁQUINA', tipo: 'SEM CADASTRO DE ACERTO' },
                { coluna: 'ENGENHARIA', tipo: 'PEDIDO VINDO DE AMOSTRA E NÃO PRECISA DE REVISÃO' }
            ],
            ordem: [
                { codigo: 'R', ordem: 1 },
                { codigo: 'U', ordem: 2 },
                { codigo: 'I', ordem: 3 },
                { codigo: 'ZA', ordem: 4 },
                { codigo: 'A', ordem: 5 }
            ]
        };

        function loadState() {
            try {
                const savedAllocations = localStorage.getItem(STORAGE_KEY_ALLOCATIONS);
                if (savedAllocations) {
                    window.allocations = JSON.parse(savedAllocations);
                }
                const savedSafety = localStorage.getItem(STORAGE_KEY_SAFETY);
                if (savedSafety) {
                    window.safetyStocks = JSON.parse(savedSafety);
                }
                const savedStep = localStorage.getItem(STORAGE_KEY_STEP);
                if (savedStep !== null && !isNaN(parseFloat(savedStep))) {
                    window.incrementStep = parseFloat(savedStep);
                    const label = document.getElementById('perda-header-label');
                    if (label) label.innerText = `+${window.incrementStep}`;
                }
                const savedGuiaNotes = localStorage.getItem(STORAGE_KEY_GUIA_NOTES);
                if (savedGuiaNotes !== null) {
                    window.guiaExtraNotes = savedGuiaNotes;
                }
                if (!localStorage.getItem(STORAGE_KEY_GUIA_DATA)) {
                    localStorage.setItem(STORAGE_KEY_GUIA_DATA, JSON.stringify(guiaDefaultRules));
                }
            } catch (e) {
                console.error("Erro ao carregar estado salvo:", e);
            }
        }

        function persistLocalOnly() {
            try {
                localStorage.setItem(STORAGE_KEY_ALLOCATIONS, JSON.stringify(window.allocations));
                localStorage.setItem(STORAGE_KEY_SAFETY, JSON.stringify(window.safetyStocks));
                localStorage.setItem(STORAGE_KEY_STEP, String(window.incrementStep));
                localStorage.setItem(STORAGE_KEY_GUIA_NOTES, window.guiaExtraNotes);
                localStorage.setItem(STORAGE_KEY_GUIA_DATA, JSON.stringify(guiaDefaultRules));
            } catch (e) {
                console.error("Erro ao salvar estado local:", e);
            }
        }
        window.persistLocalOnly = persistLocalOnly;

        function persistState() {
            persistLocalOnly();
            if (typeof window.scheduleCloudSync === 'function') {
                window.scheduleCloudSync();
            }
        }

        function showToast(msg, type = 'success') {
            const toast = document.getElementById('toast');
            const icon = document.getElementById('toast-icon');
            const text = document.getElementById('toast-msg');
            if (!toast || !text) return;

            text.innerText = msg;
            if (icon) {
                icon.className = type === 'error'
                    ? 'fa-solid fa-circle-exclamation text-rose-400'
                    : type === 'warning'
                    ? 'fa-solid fa-triangle-exclamation text-amber-400'
                    : 'fa-solid fa-circle-check text-emerald-400';
            }

            toast.classList.remove('translate-y-20', 'opacity-0');
            clearTimeout(window.__toastTimeout);
            window.__toastTimeout = setTimeout(() => {
                toast.classList.add('translate-y-20', 'opacity-0');
            }, 3000);
        }

        function formatNumber(val) {
            const num = parseFloat(val);
            if (isNaN(num)) return '0,00';
            return num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        }

        function parseDecimal(val) {
            if (typeof val === 'number') return val;
            if (!val) return 0;
            const str = String(val).trim().replace(/\./g, '').replace(',', '.');
            const num = parseFloat(str);
            return isNaN(num) ? 0 : num;
        }

        function toggleSidebarMenu() {
            const drawer = document.getElementById('sidebar-drawer');
            const backdrop = document.getElementById('sidebar-backdrop');
            if (!drawer || !backdrop) return;

            const isClosed = drawer.classList.contains('-translate-x-full');
            if (isClosed) {
                drawer.classList.remove('-translate-x-full');
                backdrop.classList.remove('hidden');
            } else {
                drawer.classList.add('-translate-x-full');
                backdrop.classList.add('hidden');
            }
        }

        function toggleEditMode() {
            isEditMode = !isEditMode;
            const icon = document.getElementById('edit-mode-icon');
            const text = document.getElementById('edit-mode-text');
            if (icon && text) {
                if (isEditMode) {
                    icon.className = 'fa-solid fa-lock-open text-sm text-emerald-400';
                    text.innerText = 'MODO EDIÇÃO (ATIVO)';
                } else {
                    icon.className = 'fa-solid fa-lock text-sm text-rose-400';
                    text.innerText = 'MODO LEITURA';
                }
            }
            renderTable();
        }

        function setTabFilter(tab) {
            currentTabFilter = tab;
            ['TODOS', 'TE', 'TF', 'TR'].forEach(t => {
                const btn = document.getElementById(`tab-${t.toLowerCase()}`);
                if (!btn) return;
                if (t === tab) {
                    btn.className = 'px-3.5 py-1.5 rounded-xl text-xs font-black uppercase transition-all bg-white text-slate-900 shadow-xs';
                } else {
                    btn.className = 'px-3.5 py-1.5 rounded-xl text-xs font-black uppercase transition-all text-slate-600 hover:text-slate-900';
                }
            });
            renderTable();
        }

        function saveHistory() {
            historyStack.push(JSON.stringify(window.allocations));
            if (historyStack.length > 30) historyStack.shift();
        }

        function undoAction() {
            if (historyStack.length === 0) {
                showToast('Nada para desfazer', 'warning');
                return;
            }
            window.allocations = JSON.parse(historyStack.pop());
            persistState();
            renderTable();
            showToast('Última ação desfeita');
        }

        async function saveData() {
            persistLocalOnly();
            if (typeof window.syncToFirebaseNow === 'function') {
                await window.syncToFirebaseNow();
            }
            showToast('Dados salvos com sucesso!');
        }

        function clearData() {
            saveHistory();
            window.allocations = [];
            persistState();
            renderTable();
            showToast('Todos os dados da tabela foram limpos');
        }

        function getSafetyStockByItem(itemCode) {
            if (!itemCode) return 0;
            const cleanItem = String(itemCode).trim().toLowerCase();
            const matches = window.safetyStocks.filter(s => String(s.item || '').trim().toLowerCase() === cleanItem);
            return matches.reduce((sum, s) => sum + (parseFloat(s.quantidade) || 0), 0);
        }

        function formatMachinePrefix(maquina) {
            const raw = String(maquina || '').trim();
            if (!raw) return '';
            const numMatch = raw.match(/\d+/);
            if (!numMatch) return raw.toUpperCase();
            const numStr = numMatch[0];
            const ffsMachines = ['1007', '1008', '1012', '1031'];
            if (ffsMachines.includes(numStr)) {
                return `FFS${numStr}`;
            }
            return `EXT${numStr}`;
        }

        function sequenciarGrid() {
            if (window.allocations.length === 0) {
                showToast('Adicione itens antes de sequenciar', 'warning');
                return;
            }
            saveHistory();
            let currentSeq = 0;
            let lastItem = null;

            window.allocations = window.allocations.map(row => {
                const itemNorm = String(row.item || '').trim().toLowerCase();
                if (itemNorm !== lastItem) {
                    currentSeq += 1;
                    lastItem = itemNorm;
                }
                return {
                    ...row,
                    seq: currentSeq,
                    maquina: formatMachinePrefix(row.maquina)
                };
            });

            persistState();
            renderTable();
            showToast('Sequenciamento e prefixos de máquinas aplicados!');
        }

        function juncionarData() {
            if (window.allocations.length === 0) {
                showToast('Nenhum dado para juntar', 'warning');
                return;
            }
            saveHistory();
            const merged = [];
            const mapBySeq = new Map();

            window.allocations.forEach(row => {
                const key = row.seq !== '' && row.seq !== null && row.seq !== undefined
                    ? `SEQ_${row.seq}_${String(row.item || '').trim().toLowerCase()}`
                    : `UNIQ_${row.id}`;

                if (row.seq !== '' && row.seq !== null && row.seq !== undefined && mapBySeq.has(key)) {
                    const existing = mapBySeq.get(key);
                    existing.quantidade = (parseFloat(existing.quantidade) || 0) + (parseFloat(row.quantidade) || 0);
                    existing.perda = (parseFloat(existing.perda) || 0) + (parseFloat(row.perda) || 0);
                    existing.perdaCount = (parseInt(existing.perdaCount, 10) || 0) + (parseInt(row.perdaCount, 10) || 0);

                    const trSet = new Set();
                    const addItems = (val) => {
                        if (!val) return;
                        String(val).split(/[,;/\s]+/).forEach(part => {
                            const clean = part.trim().toUpperCase();
                            if (clean && clean !== '-') trSet.add(clean);
                        });
                    };
                    addItems(existing.itemFinal);
                    addItems(row.itemFinal);
                    existing.itemFinal = trSet.size > 0 ? Array.from(trSet).join(' / ') : '';

                    if (Array.isArray(row.estoqueDetalhes) && row.estoqueDetalhes.length > 0) {
                        existing.estoqueDetalhes = [...(existing.estoqueDetalhes || []), ...row.estoqueDetalhes];
                    }
                } else {
                    const clone = { ...row, estoqueDetalhes: [...(row.estoqueDetalhes || [])] };
                    mapBySeq.set(key, clone);
                    merged.push(clone);
                }
            });

            window.allocations = merged;
            persistState();
            renderTable();
            showToast('Junção concluída mantendo a primeira OP!');
        }

        function copiarDados() {
            const conferidos = window.allocations.filter(r => r.conferido);
            if (conferidos.length === 0) {
                showToast('Nenhum item marcado como CONFERIDO para copiar', 'warning');
                return;
            }

            const lines = conferidos.map(r => {
                return [
                    r.maquina || '',
                    r.item || '',
                    r.itemFinal || '',
                    r.descricao || '',
                    formatNumber(r.quantidade),
                    r.op || ''
                ].join('\t');
            });

            const textToCopy = lines.join('\n');
            const textarea = document.createElement('textarea');
            textarea.value = textToCopy;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.select();
            try {
                document.execCommand('copy');
                showToast(`${conferidos.length} linha(s) conferida(s) copiada(s)!`);
            } catch (err) {
                showToast('Erro ao copiar dados', 'error');
            }
            document.body.removeChild(textarea);
        }

        function addPerdaIncrement(id) {
            if (!isEditMode) {
                showToast('Ative o Modo Edição para alterar', 'warning');
                return;
            }
            saveHistory();
            const row = window.allocations.find(r => r.id === id);
            if (row) {
                row.quantidade = (parseFloat(row.quantidade) || 0) + window.incrementStep;
                row.perda = (parseFloat(row.perda) || 0) + window.incrementStep;
                row.perdaCount = (parseInt(row.perdaCount, 10) || 0) + 1;
                persistState();
                renderTable();
                showToast(`+${window.incrementStep} KG adicionado ao item ${row.item}`);
            }
        }

        function resetPerdaIncrement(id) {
            if (!isEditMode) {
                showToast('Ative o Modo Edição para alterar', 'warning');
                return;
            }
            const row = window.allocations.find(r => r.id === id);
            if (!row) return;
            const addedAmount = parseFloat(row.perda) || 0;
            const addedCount = parseInt(row.perdaCount, 10) || 0;
            if (addedAmount === 0 && addedCount === 0) return;

            saveHistory();
            row.quantidade = Math.max(0, (parseFloat(row.quantidade) || 0) - addedAmount);
            row.perda = 0;
            row.perdaCount = 0;
            persistState();
            renderTable();
            showToast(`Incrementos zerados para o item ${row.item}`);
        }

        function toggleConferido(id) {
            const row = window.allocations.find(r => r.id === id);
            if (row) {
                row.conferido = !row.conferido;
                persistState();
                renderTable();
            }
        }

        function deleteRow(id) {
            if (!isEditMode) {
                showToast('Ative o Modo Edição para excluir', 'warning');
                return;
            }
            saveHistory();
            window.allocations = window.allocations.filter(r => r.id !== id);
            persistState();
            renderTable();
            showToast('Linha removida');
        }

        function openEditModal(id) {
            if (!isEditMode) {
                showToast('Ative o Modo Edição para editar', 'warning');
                return;
            }
            const row = window.allocations.find(r => r.id === id);
            if (!row) return;
            document.getElementById('edit-row-id').value = row.id;
            document.getElementById('input-maquina').value = row.maquina || '';
            document.getElementById('input-item').value = row.item || '';
            document.getElementById('input-item-final').value = row.itemFinal || '';
            document.getElementById('input-op').value = row.op || '';
            document.getElementById('input-descricao').value = row.descricao || '';
            document.getElementById('input-quantidade').value = row.quantidade || 0;
            document.getElementById('input-perda').value = row.perda || 0;
            document.getElementById('allocation-modal').classList.remove('hidden');
        }

        function closeModal() {
            document.getElementById('allocation-modal').classList.add('hidden');
        }

        function handleFormSubmit(e) {
            e.preventDefault();
            const id = document.getElementById('edit-row-id').value;
            const row = window.allocations.find(r => String(r.id) === String(id));
            if (row) {
                saveHistory();
                row.maquina = document.getElementById('input-maquina').value.trim();
                row.item = document.getElementById('input-item').value.trim();
                row.itemFinal = document.getElementById('input-item-final').value.trim();
                row.op = document.getElementById('input-op').value.trim();
                row.descricao = document.getElementById('input-descricao').value.trim();
                row.quantidade = parseFloat(document.getElementById('input-quantidade').value) || 0;
                row.perda = parseFloat(document.getElementById('input-perda').value) || 0;
                persistState();
                renderTable();
                showToast('Linha atualizada com sucesso!');
            }
            closeModal();
        }

        function openSettingsModal() {
            document.getElementById('input-increment-value').value = window.incrementStep;
            document.getElementById('settings-modal').classList.remove('hidden');
        }

        function closeSettingsModal() {
            document.getElementById('settings-modal').classList.add('hidden');
        }

        function saveSettings() {
            const val = parseFloat(document.getElementById('input-increment-value').value);
            if (!isNaN(val) && val > 0) {
                window.incrementStep = val;
                const label = document.getElementById('perda-header-label');
                if (label) label.innerText = `+${window.incrementStep}`;
                persistState();
                renderTable();
                showToast(`Valor do botão atualizado para +${window.incrementStep}`);
            }
            closeSettingsModal();
        }

        function openSafetyStockModal() {
            const drawer = document.getElementById('sidebar-drawer');
            if (drawer && !drawer.classList.contains('-translate-x-full')) {
                toggleSidebarMenu();
            }
            resetSafetyForm();
            renderSafetyStockTable();
            document.getElementById('safety-stock-modal').classList.remove('hidden');
        }

        function closeSafetyStockModal() {
            document.getElementById('safety-stock-modal').classList.add('hidden');
            renderTable();
        }

        function resetSafetyForm() {
            document.getElementById('safety-edit-id').value = '';
            document.getElementById('safety-input-cliente').value = '';
            document.getElementById('safety-input-item').value = '';
            document.getElementById('safety-input-qtd').value = '';
            document.getElementById('safety-cancel-edit-btn').classList.add('hidden');
        }

        function handleSafetyStockSubmit(e) {
            e.preventDefault();
            const editId = document.getElementById('safety-edit-id').value;
            const cliente = document.getElementById('safety-input-cliente').value.trim();
            const item = document.getElementById('safety-input-item').value.trim();
            const quantidade = parseFloat(document.getElementById('safety-input-qtd').value) || 0;

            if (editId) {
                const idx = window.safetyStocks.findIndex(s => String(s.id) === String(editId));
                if (idx !== -1) {
                    window.safetyStocks[idx] = { ...window.safetyStocks[idx], cliente, item, quantidade };
                    showToast('Estoque de segurança atualizado!');
                }
            } else {
                window.safetyStocks.push({
                    id: 'SS_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                    cliente,
                    item,
                    quantidade
                });
                showToast('Estoque de segurança cadastrado!');
            }

            persistState();
            resetSafetyForm();
            renderSafetyStockTable();
            renderTable();
        }

        function editSafetyStock(id) {
            const item = window.safetyStocks.find(s => String(s.id) === String(id));
            if (!item) return;
            document.getElementById('safety-edit-id').value = item.id;
            document.getElementById('safety-input-cliente').value = item.cliente;
            document.getElementById('safety-input-item').value = item.item;
            document.getElementById('safety-input-qtd').value = item.quantidade;
            document.getElementById('safety-cancel-edit-btn').classList.remove('hidden');
        }

        function deleteSafetyStock(id) {
            window.safetyStocks = window.safetyStocks.filter(s => String(s.id) !== String(id));
            persistState();
            renderSafetyStockTable();
            renderTable();
            showToast('Registro de estoque de segurança excluído');
        }

        function renderSafetyStockTable() {
            const tbody = document.getElementById('safety-stock-tbody');
            if (!tbody) return;
            if (window.safetyStocks.length === 0) {
                tbody.innerHTML = `<tr><td colspan="4" class="py-8 text-center text-slate-400 font-bold">Nenhum estoque de segurança cadastrado.</td></tr>`;
                return;
            }
            tbody.innerHTML = window.safetyStocks.map(s => `
                <tr class="hover:bg-slate-50">
                    <td class="py-3 px-4 border-r border-slate-100 font-bold">${s.cliente}</td>
                    <td class="py-3 px-4 border-r border-slate-100 font-black text-blue-600 uppercase">${s.item}</td>
                    <td class="py-3 px-4 border-r border-slate-100 text-right font-black text-slate-900">${formatNumber(s.quantidade)}</td>
                    <td class="py-3 px-4 text-center">
                        <div class="flex items-center justify-center gap-1.5">
                            <button onclick="editSafetyStock('${s.id}')" class="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100" title="Editar">
                                <i class="fa-solid fa-pen"></i>
                            </button>
                            <button onclick="deleteSafetyStock('${s.id}')" class="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100" title="Excluir">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `).join('');
        }

        function openGuiaAlocacaoModal() {
            const drawer = document.getElementById('sidebar-drawer');
            if (drawer && !drawer.classList.contains('-translate-x-full')) {
                toggleSidebarMenu();
            }
            const notesEl = document.getElementById('guia-extra-notes');
            if (notesEl) notesEl.value = window.guiaExtraNotes || '';
            document.getElementById('guia-alocacao-modal').classList.remove('hidden');
        }

        function closeGuiaAlocacaoModal() {
            document.getElementById('guia-alocacao-modal').classList.add('hidden');
        }

        function saveGuiaExtraNotes() {
            const notesEl = document.getElementById('guia-extra-notes');
            if (notesEl) {
                window.guiaExtraNotes = notesEl.value;
                persistState();
            }
        }

        function normalizeHeader(str) {
            return String(str || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .replace(/[^a-z0-9]/g, '');
        }

        function handleExcelImport(event) {
            const file = event.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = function (e) {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                    const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });

                    if (rows.length === 0) {
                        showToast('Planilha vazia!', 'warning');
                        return;
                    }

                    saveHistory();
                    const imported = rows.map((rawRow, idx) => {
                        const mapped = {};
                        Object.keys(rawRow).forEach(k => {
                            mapped[normalizeHeader(k)] = rawRow[k];
                        });

                        const maquinaRaw = mapped['maquina'] || mapped['maq'] || '';
                        const numMatch = String(maquinaRaw).match(/\d+/);
                        let maquinaFmt = String(maquinaRaw).trim();
                        if (numMatch && ['1007', '1008', '1012', '1031'].includes(numMatch[0])) {
                            maquinaFmt = `EXT${numMatch[0]}`;
                        }

                        return {
                            id: 'ROW_' + Date.now() + '_' + idx + '_' + Math.random().toString(36).slice(2, 6),
                            seq: mapped['seq'] || '',
                            maquina: maquinaFmt,
                            item: String(mapped['item'] || '').trim(),
                            itemFinal: String(mapped['itemfinal'] || '').trim(),
                            descricao: String(mapped['descricao'] || '').trim(),
                            quantidade: parseDecimal(mapped['quantidade'] || mapped['quantidadekg'] || 0),
                            op: String(mapped['op'] || '').trim(),
                            perda: parseDecimal(mapped['perda'] || 0),
                            perdaCount: 0,
                            conferido: false,
                            estoqueDetalhes: []
                        };
                    });

                    window.allocations = [...window.allocations, ...imported];
                    persistState();
                    renderTable();
                    showToast(`${imported.length} linha(s) importada(s) do Excel!`);
                } catch (err) {
                    console.error(err);
                    showToast('Erro ao ler arquivo Excel', 'error');
                } finally {
                    event.target.value = '';
                }
            };
            reader.readAsArrayBuffer(file);
        }

        function formatExcelDate(val) {
            if (!val && val !== 0) return '-';
            if (typeof val === 'number' && val > 20000) {
                const date = new Date(Math.round((val - 25569) * 86400 * 1000));
                return date.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
            }
            return String(val).trim() || '-';
        }

        function formatExcelTime(val) {
            if (!val && val !== 0) return '-';
            if (typeof val === 'number' && val < 1 && val > 0) {
                const totalSeconds = Math.round(val * 86400);
                const hrs = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
                const mins = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
                const secs = String(totalSeconds % 60).padStart(2, '0');
                return `${hrs}:${mins}:${secs}`;
            }
            return String(val).trim() || '-';
        }

        function handleEstoqueImport(event) {
            const file = event.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = function (e) {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                    const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });

                    if (rows.length === 0) {
                        showToast('Planilha de estoque vazia!', 'warning');
                        return;
                    }

                    saveHistory();
                    const stockByProduct = {};

                    rows.forEach(rawRow => {
                        const mapped = {};
                        Object.keys(rawRow).forEach(k => {
                            mapped[normalizeHeader(k)] = rawRow[k];
                        });

                        const produto = String(mapped['produto'] || mapped['item'] || '').trim();
                        if (!produto) return;
                        const prodKey = produto.toLowerCase();

                        const record = {
                            tipoDeposito: String(mapped['tipodedeposito'] || mapped['tipodeposito'] || '-').trim(),
                            produto: produto,
                            unidadeComercial: String(mapped['unidadecomercial'] || '-').trim(),
                            posicaoDeposito: String(mapped['posicaonodeposito'] || mapped['posicaodeposito'] || '-').trim(),
                            quantidade: parseDecimal(mapped['quantidade'] || 0),
                            lote: String(mapped['lote'] || '-').trim(),
                            denominacaoEstoque: String(mapped['denominacaodotipodeestoque'] || mapped['denominacaotipoestoque'] || '-').trim(),
                            descricaoBreve: String(mapped['descricaobrevedoproduto'] || mapped['descricaoproduto'] || '-').trim(),
                            dataEm: formatExcelDate(mapped['dataem']),
                            tipoIdVerificacao: String(mapped['tipoidverificacao'] || '-').trim(),
                            contrQualid: String(mapped['contrqualid'] || '-').trim(),
                            hrEntrMercadorias: formatExcelTime(mapped['hrentrmercadorias']),
                            dataVencimento: formatExcelDate(mapped['datadovencimento'] || mapped['datavencimento']),
                            umb: String(mapped['umb'] || '-').trim()
                        };

                        if (!stockByProduct[prodKey]) stockByProduct[prodKey] = [];
                        stockByProduct[prodKey].push(record);
                    });

                    let linkedCount = 0;
                    window.allocations.forEach(row => {
                        const itemKey = String(row.item || '').trim().toLowerCase();
                        if (stockByProduct[itemKey]) {
                            row.estoqueDetalhes = stockByProduct[itemKey];
                            const totalQtd = stockByProduct[itemKey].reduce((acc, r) => acc + r.quantidade, 0);
                            if (totalQtd > 0 && (!row.quantidade || row.quantidade === 0)) {
                                row.quantidade = totalQtd;
                            }
                            if (!row.descricao && stockByProduct[itemKey][0].descricaoBreve !== '-') {
                                row.descricao = stockByProduct[itemKey][0].descricaoBreve;
                            }
                            linkedCount++;
                        }
                    });

                    persistState();
                    renderTable();
                    showToast(`Estoque importado e vinculado a ${linkedCount} linha(s)!`);
                } catch (err) {
                    console.error(err);
                    showToast('Erro ao importar planilha de estoque', 'error');
                } finally {
                    event.target.value = '';
                }
            };
            reader.readAsArrayBuffer(file);
        }

        function openFullscreenDetail(id) {
            const row = window.allocations.find(r => String(r.id) === String(id));
            if (!row) return;
            currentDetailRowId = id;

            const subtitle = document.getElementById('detail-modal-subtitle');
            if (subtitle) {
                subtitle.innerText = `ITEM: ${row.item || '--'} | OP: ${row.op || '--'} | MÁQUINA: ${row.maquina || '--'}`;
            }

            clearDetailFilters(false);
            updateDetailCards(row);
            renderDetailTable();
            document.getElementById('fullscreen-detail-modal').classList.remove('hidden');
        }

        function closeFullscreenDetail() {
            document.getElementById('fullscreen-detail-modal').classList.add('hidden');
            currentDetailRowId = null;
        }

        function clearDetailFilters(shouldRender = true) {
            ['filter-det-tipo', 'filter-det-prod', 'filter-det-pos', 'filter-det-lote', 'filter-det-den', 'filter-det-desc'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });
            if (shouldRender) renderDetailTable();
        }

        function updateDetailCards(row) {
            const details = Array.isArray(row.estoqueDetalhes) ? row.estoqueDetalhes : [];
            let estLivre = 0;
            let estSemi = 0;
            let estQa = 0;
            let estBloq = 0;
            let peMaquina = 0;

            details.forEach(d => {
                const den = String(d.denominacaoEstoque || '').toLowerCase();
                const dep = String(d.tipoDeposito || '').toUpperCase();
                const q = parseFloat(d.quantidade) || 0;

                if (den.includes('livre 005')) estLivre += q;
                if (den.includes('livre f02')) estSemi += q;
                if (den.includes('qa 005')) estQa += q;
                if (den.includes('bloqueado 005')) estBloq += q;
                if (dep === 'AAP1') peMaquina += q;
            });

            document.getElementById('card-est-livre').innerText = formatNumber(estLivre);
            document.getElementById('card-est-semi').innerText = formatNumber(estSemi);
            document.getElementById('card-est-qa').innerText = formatNumber(estQa);
            document.getElementById('card-est-bloq').innerText = formatNumber(estBloq);
            document.getElementById('card-est-maquina').innerText = formatNumber(peMaquina);
        }

        function renderDetailTable() {
            const row = window.allocations.find(r => String(r.id) === String(currentDetailRowId));
            const tbody = document.getElementById('detail-table-body');
            const tfoot = document.getElementById('detail-table-footer');
            const countLabel = document.getElementById('detail-modal-count');
            if (!row || !tbody) return;

            let details = Array.isArray(row.estoqueDetalhes) && row.estoqueDetalhes.length > 0
                ? row.estoqueDetalhes
                : [{
                    tipoDeposito: '-',
                    produto: row.item || '-',
                    unidadeComercial: '-',
                    posicaoDeposito: '-',
                    quantidade: row.quantidade || 0,
                    lote: '-',
                    denominacaoEstoque: '-',
                    descricaoBreve: row.descricao || '-',
                    dataEm: '-',
                    tipoIdVerificacao: '-',
                    contrQualid: '-',
                    hrEntrMercadorias: '-',
                    dataVencimento: '-',
                    umb: 'KG'
                }];

            const fTipo = (document.getElementById('filter-det-tipo')?.value || '').toLowerCase();
            const fProd = (document.getElementById('filter-det-prod')?.value || '').toLowerCase();
            const fPos = (document.getElementById('filter-det-pos')?.value || '').toLowerCase();
            const fLote = (document.getElementById('filter-det-lote')?.value || '').toLowerCase();
            const fDen = (document.getElementById('filter-det-den')?.value || '').toLowerCase();
            const fDesc = (document.getElementById('filter-det-desc')?.value || '').toLowerCase();

            const filtered = details.filter(d => {
                return String(d.tipoDeposito || '').toLowerCase().includes(fTipo) &&
                       String(d.produto || '').toLowerCase().includes(fProd) &&
                       String(d.posicaoDeposito || '').toLowerCase().includes(fPos) &&
                       String(d.lote || '').toLowerCase().includes(fLote) &&
                       String(d.denominacaoEstoque || '').toLowerCase().includes(fDen) &&
                       String(d.descricaoBreve || '').toLowerCase().includes(fDesc);
            });

            let totalSum = 0;
            tbody.innerHTML = filtered.map(d => {
                totalSum += parseFloat(d.quantidade) || 0;
                return `
                    <tr class="hover:bg-blue-50/40 transition-colors">
                        <td class="py-3 px-3 border-r border-slate-100 font-bold">${d.tipoDeposito}</td>
                        <td class="py-3 px-3 border-r border-slate-100 font-black text-blue-600">${d.produto}</td>
                        <td class="py-3 px-3 border-r border-slate-100">${d.unidadeComercial}</td>
                        <td class="py-3 px-3 border-r border-slate-100 font-bold">${d.posicaoDeposito}</td>
                        <td class="py-3 px-3 border-r border-slate-100 text-right font-black text-emerald-700">${formatNumber(d.quantidade)}</td>
                        <td class="py-3 px-3 border-r border-slate-100 font-bold">${d.lote}</td>
                        <td class="py-3 px-3 border-r border-slate-100">${d.denominacaoEstoque}</td>
                        <td class="py-3 px-3 border-r border-slate-100 max-w-xs truncate" title="${d.descricaoBreve}">${d.descricaoBreve}</td>
                        <td class="py-3 px-3 border-r border-slate-100 text-center">${d.dataEm}</td>
                        <td class="py-3 px-3 border-r border-slate-100 text-center">${d.tipoIdVerificacao}</td>
                        <td class="py-3 px-3 border-r border-slate-100 text-center">${d.contrQualid}</td>
                        <td class="py-3 px-3 border-r border-slate-100 text-center">${d.hrEntrMercadorias}</td>
                        <td class="py-3 px-3 border-r border-slate-100 text-center">${d.dataVencimento}</td>
                        <td class="py-3 px-3 text-center font-bold">${d.umb}</td>
                    </tr>
                `;
            }).join('');

            if (tfoot) {
                tfoot.innerHTML = `
                    <tr>
                        <td colspan="4" class="py-3.5 px-4 text-right uppercase tracking-wider text-slate-500">Auto-Soma Quantidade:</td>
                        <td class="py-3.5 px-3 text-right text-sm font-black text-emerald-700 bg-emerald-50/70 border-x border-slate-200">${formatNumber(totalSum)}</td>
                        <td colspan="9"></td>
                    </tr>
                `;
            }

            if (countLabel) {
                countLabel.innerText = `${filtered.length} DE ${details.length} REGISTRO(S) ENCONTRADO(S) EM ESTOQUE`;
            }
        }

        function updateMetrics() {
            const total = window.allocations.length;
            const checked = window.allocations.filter(r => r.conferido).length;
            const pending = total - checked;
            const rate = total > 0 ? Math.round((checked / total) * 100) : 0;

            const totalEl = document.getElementById('total-allocations');
            const rateEl = document.getElementById('efficiency-rate');
            const barEl = document.getElementById('progress-bar');
            const checkedEl = document.getElementById('checked-count');
            const pendingEl = document.getElementById('pending-count');

            if (totalEl) totalEl.innerText = total;
            if (rateEl) rateEl.innerText = `${rate}%`;
            if (barEl) barEl.style.width = `${rate}%`;
            if (checkedEl) checkedEl.innerText = `${checked} Conferidos`;
            if (pendingEl) pendingEl.innerText = `${pending} Pendentes`;
        }

        function getAllTrsForItem(row) {
            const itemNorm = String(row.item || '').trim().toUpperCase();
            const trSet = new Set();

            const collectTr = (val) => {
                if (!val) return;
                const str = String(val).trim();
                if (!str || str === '-') return;
                str.split(/[,;/\s]+/).forEach(part => {
                    const clean = part.trim().toUpperCase();
                    if (clean && clean !== '-') trSet.add(clean);
                });
            };

            collectTr(row.itemFinal);

            if (itemNorm) {
                window.allocations.forEach(other => {
                    if (String(other.item || '').trim().toUpperCase() === itemNorm) {
                        collectTr(other.itemFinal);
                    }
                    if (String(other.itemFinal || '').trim().toUpperCase() === itemNorm && String(other.item || '').trim().toUpperCase().startsWith('TR')) {
                        collectTr(other.item);
                    }
                });
            }

            return trSet.size > 0 ? Array.from(trSet).join(' / ') : '-';
        }

        function renderTable() {
            const tbody = document.getElementById('table-body');
            const emptyState = document.getElementById('empty-state');
            const searchInput = document.getElementById('search-input');
            if (!tbody) return;

            const query = searchInput ? searchInput.value.trim().toLowerCase() : '';

            const filtered = window.allocations.filter(row => {
                const itemUpper = String(row.item || '').trim().toUpperCase();
                if (currentTabFilter === 'TE' && !itemUpper.startsWith('TE')) return false;
                if (currentTabFilter === 'TF' && !itemUpper.startsWith('TF')) return false;
                if (currentTabFilter === 'TR' && !itemUpper.startsWith('TR')) return false;

                const allTrsText = getAllTrsForItem(row).toLowerCase();

                if (!query) return true;
                return (
                    String(row.seq || '').toLowerCase().includes(query) ||
                    String(row.maquina || '').toLowerCase().includes(query) ||
                    String(row.item || '').toLowerCase().includes(query) ||
                    allTrsText.includes(query) ||
                    String(row.descricao || '').toLowerCase().includes(query) ||
                    String(row.op || '').toLowerCase().includes(query)
                );
            });

            if (filtered.length === 0) {
                tbody.innerHTML = '';
                if (emptyState) emptyState.classList.remove('hidden');
            } else {
                if (emptyState) emptyState.classList.add('hidden');
                tbody.innerHTML = filtered.map(row => {
                    const safetyQty = getSafetyStockByItem(row.item);
                    const hasSafetyStock = safetyQty > 0;
                    const hasStockDetails = Array.isArray(row.estoqueDetalhes) && row.estoqueDetalhes.length > 0;
                    const allTrs = getAllTrsForItem(row);
                    const countClicks = parseInt(row.perdaCount, 10) || (row.perda > 0 && window.incrementStep > 0 ? Math.round(row.perda / window.incrementStep) : 0);

                    return `
                        <tr ondblclick="openFullscreenDetail('${row.id}')" title="Clique 2x para abrir Detalhes de Estoque" class="hover:bg-blue-50/50 transition-colors cursor-pointer ${row.conferido ? 'bg-emerald-50/30' : ''}">
                            <td class="py-3.5 px-4 border-r border-slate-100 text-center font-black text-slate-900">${row.seq !== '' ? row.seq : '-'}</td>
                            <td class="py-3.5 px-4 border-r border-slate-100 font-black text-slate-800">${row.maquina || '-'}</td>
                            <td class="py-3.5 px-4 border-r border-slate-100 font-black text-blue-600">
                                <div class="flex items-center gap-2">
                                    <span>${row.item || '-'}</span>
                                    ${hasStockDetails ? '<span class="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Estoque vinculado"></span>' : ''}
                                </div>
                            </td>
                            <td class="py-3.5 px-4 border-r border-slate-100 font-semibold text-slate-600 max-w-[230px] whitespace-normal leading-relaxed">${allTrs}</td>
                            <td class="py-3.5 px-4 border-r border-slate-100 text-slate-600 max-w-xs truncate" title="${row.descricao || ''}">${row.descricao || '-'}</td>
                            <td class="py-3.5 px-4 border-r border-slate-100 text-right font-black text-slate-900">${formatNumber(row.quantidade)}</td>
                            <td class="py-3.5 px-4 border-r border-slate-100 text-center font-black text-amber-700 bg-amber-50/40">${row.op || '-'}</td>
                            <td class="py-3.5 px-4 border-r border-slate-100 text-center bg-amber-50/40">
                                <div class="flex items-center justify-center gap-2">
                                    <button onclick="event.stopPropagation(); addPerdaIncrement('${row.id}')" class="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-900 font-black text-[11px] shadow-2xs transition-all active:scale-95 shrink-0">
                                        +${window.incrementStep}
                                    </button>
                                    ${countClicks > 0 ? `
                                        <div class="flex flex-col items-center leading-none">
                                            <span class="px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-black text-[11px]">${countClicks}x</span>
                                            <button onclick="event.stopPropagation(); resetPerdaIncrement('${row.id}')" class="mt-1 text-[9px] font-black uppercase text-slate-400 hover:text-rose-600 flex items-center gap-0.5 transition-colors" title="Zerar incrementos">
                                                <i class="fa-solid fa-rotate-right text-[8px]"></i> RESET
                                            </button>
                                        </div>
                                    ` : ''}
                                </div>
                            </td>
                            <td class="py-3.5 px-4 border-r border-slate-100 text-center bg-amber-50/40">
                                <button onclick="event.stopPropagation(); toggleConferido('${row.id}')" class="px-3 py-1.5 rounded-xl font-black text-[10px] uppercase transition-all ${row.conferido ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'}">
                                    ${row.conferido ? 'Conferido' : 'Pendente'}
                                </button>
                            </td>
                            <td class="py-3.5 px-4 border-r border-slate-100 text-center">
                                <div class="flex items-center justify-center gap-1.5">
                                    <button onclick="event.stopPropagation(); openEditModal('${row.id}')" class="p-2 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors" title="Editar Linha">
                                        <i class="fa-solid fa-pen"></i>
                                    </button>
                                    <button onclick="event.stopPropagation(); deleteRow('${row.id}')" class="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors" title="Excluir Linha">
                                        <i class="fa-solid fa-trash"></i>
                                    </button>
                                </div>
                            </td>
                            <td class="py-3.5 px-4 text-center font-black transition-colors ${hasSafetyStock ? 'bg-emerald-500 text-white' : 'bg-white text-slate-700'}">
                                ${formatNumber(safetyQty)}
                            </td>
                        </tr>
                    `;
                }).join('');
            }

            updateMetrics();
        }
        window.renderTable = renderTable;

        window.addEventListener('DOMContentLoaded', () => {
            loadState();
            renderTable();
        });
    </script>
</body>
</html>                   
