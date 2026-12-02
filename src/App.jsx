import React, { useState, useEffect, useMemo } from "react";
import { initializeApp, getApps } from "firebase/app";
import { getAuth, signInAnonymously, onAuthStateChanged } from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc } from "firebase/firestore";
import * as XLSX from "xlsx";

const firebaseConfig = {
  apiKey: "AIzaSyCtZG8GZS4CTdiFJQJQgnen8rGxtUvNMLs",
  authDomain: "dados-pcp.firebaseapp.com",
  projectId: "dados-pcp",
  storageBucket: "dados-pcp.firebasestorage.app",
  messagingSenderId: "674776626674",
  appId: "1:674776626674:web:c582e4736a136d8777e76b",
  measurementId: "G-9RM5EFDD1S"
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const DOC_REF = doc(db, "pcp_mg1", "estado_principal");

const STORAGE_KEYS = {
  allocations: "mg1_pcp_allocations_v1",
  safety: "mg1_pcp_safety_stock_v1",
  step: "mg1_pcp_increment_step_v1",
  notes: "mg1_pcp_guia_alocacao_notes_v1"
};

const DIAS_ALOCACAO = [
  { dia: "SEGUNDA", alocacao: "QUI" },
  { dia: "TERÇA", alocacao: "SEX" },
  { dia: "QUARTA", alocacao: "SAB - DOM" },
  { dia: "QUINTA", alocacao: "SEG" },
  { dia: "SEXTA", alocacao: "TER - QUA" }
];

const CORES_TIPO = [
  { codigo: "C", tipo: "CANCELADO", cls: "bg-[#ff0000] text-white" },
  { codigo: "I", tipo: "48 HORAS", cls: "bg-[#ff6600] text-white" },
  { codigo: "U", tipo: "36 HORAS", cls: "bg-[#1c598a] text-white" },
  { codigo: "ZA", tipo: "72 HORAS", cls: "bg-[#00a8f3] text-white" },
  { codigo: "A", tipo: "96 HORAS", cls: "bg-[#7ac11c] text-white" },
  { codigo: "R", tipo: "REIMPRESSÃO", cls: "bg-[#fce4ec] text-slate-900 border border-pink-200" },
  { codigo: "T", tipo: "ZONA BRANCA", cls: "bg-white text-slate-900 border border-slate-300" }
];

const COLUNAS_CORES = [
  { coluna: "ENGENHARIA E ITEM", tipo: "AMOSTRA", cls: "bg-[#9eaec3] text-white" },
  { coluna: "ITEM", tipo: "LOTE PILOTO", cls: "bg-[#8cc8ff] text-slate-900" },
  { coluna: "ITEM", tipo: "BLOQUEADO", cls: "bg-[#ff0000] text-white" },
  { coluna: "ITEM", tipo: "OBSOLETO", cls: "bg-black text-white" },
  { coluna: "ENGENHARIA", tipo: "REVISADO", cls: "bg-[#b7e4c7] text-slate-900" },
  { coluna: "MÁQUINA", tipo: "SEM CADASTRO DE ACERTO", cls: "bg-[#7c3aed] text-white" },
  { coluna: "ENGENHARIA", tipo: "PEDIDO VINDO DE AMOSTRA E NÃO PRECISA DE REVISÃO", cls: "bg-[#9eaec3] text-white" }
];

const ORDEM_DIAS = [
  { codigo: "R", ordem: 1, cls: "bg-[#fce4ec] text-slate-900 border border-pink-200" },
  { codigo: "U", ordem: 2, cls: "bg-[#1c598a] text-white" },
  { codigo: "I", ordem: 3, cls: "bg-[#ff6600] text-white" },
  { codigo: "ZA", ordem: 4, cls: "bg-[#00a8f3] text-white" },
  { codigo: "A", ordem: 5, cls: "bg-[#7ac11c] text-white" }
];

function formatNumber(val) {
  const num = parseFloat(val);
  if (isNaN(num)) return "0,00";
  return num.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function parseDecimal(val) {
  if (typeof val === "number") return val;
  if (!val) return 0;
  const str = String(val).trim().replace(/\./g, "").replace(",", ".");
  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
}

function normalizeHeader(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function formatExcelDate(val) {
  if (!val && val !== 0) return "-";
  if (typeof val === "number" && val > 20000) {
    const date = new Date(Math.round((val - 25569) * 86400 * 1000));
    return date.toLocaleDateString("pt-BR", { timeZone: "UTC" });
  }
  return String(val).trim() || "-";
}

function formatExcelTime(val) {
  if (!val && val !== 0) return "-";
  if (typeof val === "number" && val < 1 && val > 0) {
    const totalSeconds = Math.round(val * 86400);
    const hrs = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
    const mins = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
    const secs = String(totalSeconds % 60).padStart(2, "0");
    return `${hrs}:${mins}:${secs}`;
  }
  return String(val).trim() || "-";
}

function formatMachinePrefix(maquina) {
  const raw = String(maquina || "").trim();
  if (!raw) return "";
  const numMatch = raw.match(/\d+/);
  if (!numMatch) return raw.toUpperCase();
  const numStr = numMatch[0];
  const ffsMachines = ["1007", "1008", "1012", "1031"];
  if (ffsMachines.includes(numStr)) return `FFS${numStr}`;
  return `EXT${numStr}`;
}

export default function App() {
  const [allocations, setAllocations] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.allocations);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [safetyStocks, setSafetyStocks] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.safety);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [incrementStep, setIncrementStep] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.step);
      const parsed = parseFloat(saved);
      return !isNaN(parsed) && parsed > 0 ? parsed : 200;
    } catch {
      return 200;
    }
  });

  const [guiaExtraNotes, setGuiaExtraNotes] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.notes) || "";
    } catch {
      return "";
    }
  });

  const [isEditMode, setIsEditMode] = useState(true);
  const [currentTabFilter, setCurrentTabFilter] = useState("TODOS");
  const [searchQuery, setSearchQuery] = useState("");
  const [historyStack, setHistoryStack] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [syncMode, setSyncMode] = useState("local");
  const [cloudReady, setCloudReady] = useState(false);

  const [editingRow, setEditingRow] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tempStepInput, setTempStepInput] = useState(200);
  const [safetyModalOpen, setSafetyModalOpen] = useState(false);
  const [guiaModalOpen, setGuiaModalOpen] = useState(false);
  const [detailRowId, setDetailRowId] = useState(null);

  const [safetyForm, setSafetyForm] = useState({ id: "", cliente: "", item: "", quantidade: "" });
  const [detFilters, setDetFilters] = useState({
    tipo: "",
    prod: "",
    pos: "",
    lote: "",
    den: "",
    desc: ""
  });

  const [toast, setToast] = useState({ visible: false, msg: "", type: "success" });

  const notify = (msg, type = "success") => {
    setToast({ visible: true, msg, type });
    window.clearTimeout(window.__appToastTimer);
    window.__appToastTimer = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 3000);
  };

  const writeLocalStorage = (nextAlloc, nextSafety, nextStep, nextNotes) => {
    try {
      localStorage.setItem(STORAGE_KEYS.allocations, JSON.stringify(nextAlloc));
      localStorage.setItem(STORAGE_KEYS.safety, JSON.stringify(nextSafety));
      localStorage.setItem(STORAGE_KEYS.step, String(nextStep));
      localStorage.setItem(STORAGE_KEYS.notes, nextNotes);
    } catch (e) {
      console.error("Erro ao gravar localStorage:", e);
    }
  };

  const pushToFirestore = async (nextAlloc, nextSafety, nextStep, nextNotes) => {
    if (!cloudReady) return;
    setSyncMode("syncing");
    try {
      await setDoc(
        DOC_REF,
        {
          allocations: nextAlloc,
          safetyStocks: nextSafety,
          incrementStep: nextStep,
          guiaExtraNotes: nextNotes,
          updatedAt: new Date().toISOString()
        },
        { merge: true }
      );
      setSyncMode("cloud");
    } catch (err) {
      console.error("Erro ao sincronizar com Firestore:", err);
      setSyncMode("local");
    }
  };

  const commitState = (nextAlloc, nextSafety, nextStep, nextNotes, immediateCloud = false) => {
    setAllocations(nextAlloc);
    setSafetyStocks(nextSafety);
    setIncrementStep(nextStep);
    setGuiaExtraNotes(nextNotes);
    writeLocalStorage(nextAlloc, nextSafety, nextStep, nextNotes);

    if (!cloudReady) return;
    if (immediateCloud) {
      pushToFirestore(nextAlloc, nextSafety, nextStep, nextNotes);
    } else {
      setSyncMode("syncing");
      window.clearTimeout(window.__cloudSyncTimer);
      window.__cloudSyncTimer = window.setTimeout(() => {
        pushToFirestore(nextAlloc, nextSafety, nextStep, nextNotes);
      }, 600);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      setCloudReady(true);
      try {
        const snap = await getDoc(DOC_REF);
        if (snap.exists()) {
          const data = snap.data();
          const nextAlloc = Array.isArray(data.allocations) ? data.allocations : allocations;
          const nextSafety = Array.isArray(data.safetyStocks) ? data.safetyStocks : safetyStocks;
          const nextStep =
            typeof data.incrementStep === "number" && !isNaN(data.incrementStep)
              ? data.incrementStep
              : incrementStep;
          const nextNotes = typeof data.guiaExtraNotes === "string" ? data.guiaExtraNotes : guiaExtraNotes;

          setAllocations(nextAlloc);
          setSafetyStocks(nextSafety);
          setIncrementStep(nextStep);
          setGuiaExtraNotes(nextNotes);
          writeLocalStorage(nextAlloc, nextSafety, nextStep, nextNotes);
        } else {
          await setDoc(
            DOC_REF,
            {
              allocations,
              safetyStocks,
              incrementStep,
              guiaExtraNotes,
              updatedAt: new Date().toISOString()
            },
            { merge: true }
          );
        }
        setSyncMode("cloud");
      } catch (err) {
        console.error("Erro ao carregar Firestore:", err);
        setSyncMode("local");
      }
    });

    signInAnonymously(auth).catch(() => {
      setSyncMode("local");
    });

    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const recordUndo = () => {
    setHistoryStack((prev) => [...prev.slice(-29), JSON.stringify(allocations)]);
  };

  const handleUndo = () => {
    if (historyStack.length === 0) {
      notify("Nada para desfazer", "warning");
      return;
    }
    const previous = JSON.parse(historyStack[historyStack.length - 1]);
    setHistoryStack((prev) => prev.slice(0, -1));
    commitState(previous, safetyStocks, incrementStep, guiaExtraNotes);
    notify("Última ação desfeita");
  };

  const handleManualSave = async () => {
    writeLocalStorage(allocations, safetyStocks, incrementStep, guiaExtraNotes);
    if (cloudReady) {
      await pushToFirestore(allocations, safetyStocks, incrementStep, guiaExtraNotes);
    }
    notify("Dados salvos com sucesso!");
  };

  const handleClearAllocations = () => {
    recordUndo();
    commitState([], safetyStocks, incrementStep, guiaExtraNotes);
    notify("Todos os dados da tabela foram limpos");
  };

  const getSafetyStockByItem = (itemCode) => {
    if (!itemCode) return 0;
    const clean = String(itemCode).trim().toLowerCase();
    return safetyStocks
      .filter((s) => String(s.item || "").trim().toLowerCase() === clean)
      .reduce((sum, s) => sum + (parseFloat(s.quantidade) || 0), 0);
  };

  const getAllTrsForItem = (row) => {
    const itemNorm = String(row.item || "").trim().toUpperCase();
    const trSet = new Set();

    const collect = (val) => {
      if (!val) return;
      const str = String(val).trim();
      if (!str || str === "-") return;
      str.split(/[,;/\s]+/).forEach((part) => {
        const clean = part.trim().toUpperCase();
        if (clean && clean !== "-") trSet.add(clean);
      });
    };

    collect(row.itemFinal);

    if (itemNorm) {
      allocations.forEach((other) => {
        if (String(other.item || "").trim().toUpperCase() === itemNorm) {
          collect(other.itemFinal);
        }
        if (
          String(other.itemFinal || "").trim().toUpperCase() === itemNorm &&
          String(other.item || "").trim().toUpperCase().startsWith("TR")
        ) {
          collect(other.item);
        }
      });
    }

    return trSet.size > 0 ? Array.from(trSet).join(" / ") : "-";
  };

  const handleSequence = () => {
    if (allocations.length === 0) {
      notify("Adicione itens antes de sequenciar", "warning");
      return;
    }
    recordUndo();
    let currentSeq = 0;
    let lastItem = null;

    const nextAlloc = allocations.map((row) => {
      const itemNorm = String(row.item || "").trim().toLowerCase();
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

    commitState(nextAlloc, safetyStocks, incrementStep, guiaExtraNotes);
    notify("Sequenciamento e prefixos de máquinas aplicados!");
  };

  const handleMerge = () => {
    if (allocations.length === 0) {
      notify("Nenhum dado para juntar", "warning");
      return;
    }
    recordUndo();
    const merged = [];
    const mapBySeq = new Map();

    allocations.forEach((row) => {
      const key =
        row.seq !== "" && row.seq !== null && row.seq !== undefined
          ? `SEQ_${row.seq}_${String(row.item || "").trim().toLowerCase()}`
          : `UNIQ_${row.id}`;

      if (row.seq !== "" && row.seq !== null && row.seq !== undefined && mapBySeq.has(key)) {
        const existing = mapBySeq.get(key);
        existing.quantidade = (parseFloat(existing.quantidade) || 0) + (parseFloat(row.quantidade) || 0);
        existing.perda = (parseFloat(existing.perda) || 0) + (parseFloat(row.perda) || 0);
        existing.perdaCount = (parseInt(existing.perdaCount, 10) || 0) + (parseInt(row.perdaCount, 10) || 0);

        const trSet = new Set();
        const addItems = (val) => {
          if (!val) return;
          String(val)
            .split(/[,;/\s]+/)
            .forEach((part) => {
              const clean = part.trim().toUpperCase();
              if (clean && clean !== "-") trSet.add(clean);
            });
        };
        addItems(existing.itemFinal);
        addItems(row.itemFinal);
        existing.itemFinal = trSet.size > 0 ? Array.from(trSet).join(" / ") : "";

        if (Array.isArray(row.estoqueDetalhes) && row.estoqueDetalhes.length > 0) {
          existing.estoqueDetalhes = [...(existing.estoqueDetalhes || []), ...row.estoqueDetalhes];
        }
      } else {
        const clone = { ...row, estoqueDetalhes: [...(row.estoqueDetalhes || [])] };
        mapBySeq.set(key, clone);
        merged.push(clone);
      }
    });

    commitState(merged, safetyStocks, incrementStep, guiaExtraNotes);
    notify("Junção concluída mantendo a primeira OP!");
  };

  const handleCopyChecked = () => {
    const checkedRows = allocations.filter((r) => r.conferido);
    if (checkedRows.length === 0) {
      notify("Nenhum item marcado como CONFERIDO para copiar", "warning");
      return;
    }

    const lines = checkedRows.map((r) =>
      [
        r.maquina || "",
        r.item || "",
        r.itemFinal || "",
        r.descricao || "",
        formatNumber(r.quantidade),
        r.op || ""
      ].join("\t")
    );

    navigator.clipboard?.writeText(lines.join("\n")).then(
      () => notify(`${checkedRows.length} linha(s) conferida(s) copiada(s)!`),
      () => notify("Erro ao copiar dados", "error")
    );
  };

  const handleIncrement = (id) => {
    if (!isEditMode) {
      notify("Ative o Modo Edição para alterar", "warning");
      return;
    }
    recordUndo();
    const target = allocations.find((r) => r.id === id);
    const nextAlloc = allocations.map((r) =>
      r.id === id
        ? {
            ...r,
            quantidade: (parseFloat(r.quantidade) || 0) + incrementStep,
            perda: (parseFloat(r.perda) || 0) + incrementStep,
            perdaCount: (parseInt(r.perdaCount, 10) || 0) + 1
          }
        : r
    );
    commitState(nextAlloc, safetyStocks, incrementStep, guiaExtraNotes);
    if (target) notify(`+${incrementStep} KG adicionado ao item ${target.item}`);
  };

  const handleResetIncrement = (id) => {
    if (!isEditMode) {
      notify("Ative o Modo Edição para alterar", "warning");
      return;
    }
    const row = allocations.find((r) => r.id === id);
    if (!row) return;
    const addedAmount = parseFloat(row.perda) || 0;
    const addedCount = parseInt(row.perdaCount, 10) || 0;
    if (addedAmount === 0 && addedCount === 0) return;

    recordUndo();
    const nextAlloc = allocations.map((r) =>
      r.id === id
        ? {
            ...r,
            quantidade: Math.max(0, (parseFloat(r.quantidade) || 0) - addedAmount),
            perda: 0,
            perdaCount: 0
          }
        : r
    );
    commitState(nextAlloc, safetyStocks, incrementStep, guiaExtraNotes);
    notify(`Incrementos zerados para o item ${row.item}`);
  };

  const handleToggleChecked = (id) => {
    const nextAlloc = allocations.map((r) => (r.id === id ? { ...r, conferido: !r.conferido } : r));
    commitState(nextAlloc, safetyStocks, incrementStep, guiaExtraNotes);
  };

  const handleDeleteRow = (id) => {
    if (!isEditMode) {
      notify("Ative o Modo Edição para excluir", "warning");
      return;
    }
    recordUndo();
    const nextAlloc = allocations.filter((r) => r.id !== id);
    commitState(nextAlloc, safetyStocks, incrementStep, guiaExtraNotes);
    notify("Linha removida");
  };

  const handleSaveEditedRow = (e) => {
    e.preventDefault();
    if (!editingRow) return;
    recordUndo();
    const nextAlloc = allocations.map((r) =>
      r.id === editingRow.id
        ? {
            ...r,
            maquina: String(editingRow.maquina || "").trim(),
            item: String(editingRow.item || "").trim(),
            itemFinal: String(editingRow.itemFinal || "").trim(),
            op: String(editingRow.op || "").trim(),
            descricao: String(editingRow.descricao || "").trim(),
            quantidade: parseFloat(editingRow.quantidade) || 0,
            perda: parseFloat(editingRow.perda) || 0
          }
        : r
    );
    commitState(nextAlloc, safetyStocks, incrementStep, guiaExtraNotes);
    setEditingRow(null);
    notify("Linha atualizada com sucesso!");
  };

  const handleExcelImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: "" });

        if (!rows.length) {
          notify("Planilha vazia!", "warning");
          return;
        }

        recordUndo();
        const imported = rows.map((rawRow, idx) => {
          const mapped = {};
          Object.keys(rawRow).forEach((k) => {
            mapped[normalizeHeader(k)] = rawRow[k];
          });

          const maquinaRaw = mapped.maquina || mapped.maq || "";
          const numMatch = String(maquinaRaw).match(/\d+/);
          let maquinaFmt = String(maquinaRaw).trim();
          if (numMatch && ["1007", "1008", "1012", "1031"].includes(numMatch[0])) {
            maquinaFmt = `EXT${numMatch[0]}`;
          }

          return {
            id: `ROW_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
            seq: mapped.seq || "",
            maquina: maquinaFmt,
            item: String(mapped.item || "").trim(),
            itemFinal: String(mapped.itemfinal || "").trim(),
            descricao: String(mapped.descricao || "").trim(),
            quantidade: parseDecimal(mapped.quantidade || mapped.quantidadekg || 0),
            op: String(mapped.op || "").trim(),
            perda: parseDecimal(mapped.perda || 0),
            perdaCount: 0,
            conferido: false,
            estoqueDetalhes: []
          };
        });

        commitState([...allocations, ...imported], safetyStocks, incrementStep, guiaExtraNotes);
        notify(`${imported.length} linha(s) importada(s) do Excel!`);
      } catch (err) {
        console.error(err);
        notify("Erro ao ler arquivo Excel", "error");
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleEstoqueImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: "" });

        if (!rows.length) {
          notify("Planilha de estoque vazia!", "warning");
          return;
        }

        recordUndo();
        const stockByProduct = {};

        rows.forEach((rawRow) => {
          const mapped = {};
          Object.keys(rawRow).forEach((k) => {
            mapped[normalizeHeader(k)] = rawRow[k];
          });

          const produto = String(mapped.produto || mapped.item || "").trim();
          if (!produto) return;
          const prodKey = produto.toLowerCase();

          const record = {
            tipoDeposito: String(mapped.tipodedeposito || mapped.tipodeposito || "-").trim(),
            produto,
            unidadeComercial: String(mapped.unidadecomercial || "-").trim(),
            posicaoDeposito: String(mapped.posicaonodeposito || mapped.posicaodeposito || "-").trim(),
            quantidade: parseDecimal(mapped.quantidade || 0),
            lote: String(mapped.lote || "-").trim(),
            denominacaoEstoque: String(
              mapped.denominacaodotipodeestoque || mapped.denominacaotipoestoque || "-"
            ).trim(),
            descricaoBreve: String(mapped.descricaobrevedoproduto || mapped.descricaoproduto || "-").trim(),
            dataEm: formatExcelDate(mapped.dataem),
            tipoIdVerificacao: String(mapped.tipoidverificacao || "-").trim(),
            contrQualid: String(mapped.contrqualid || "-").trim(),
            hrEntrMercadorias: formatExcelTime(mapped.hrentrmercadorias),
            dataVencimento: formatExcelDate(mapped.datadovencimento || mapped.datavencimento),
            umb: String(mapped.umb || "-").trim()
          };

          if (!stockByProduct[prodKey]) stockByProduct[prodKey] = [];
          stockByProduct[prodKey].push(record);
        });

        let linkedCount = 0;
        const nextAlloc = allocations.map((row) => {
          const itemKey = String(row.item || "").trim().toLowerCase();
          if (!stockByProduct[itemKey]) return row;

          linkedCount += 1;
          const list = stockByProduct[itemKey];
          const totalQtd = list.reduce((acc, r) => acc + r.quantidade, 0);

          return {
            ...row,
            estoqueDetalhes: list,
            quantidade: totalQtd > 0 && (!row.quantidade || row.quantidade === 0) ? totalQtd : row.quantidade,
            descricao:
              !row.descricao && list[0]?.descricaoBreve !== "-" ? list[0].descricaoBreve : row.descricao
          };
        });

        commitState(nextAlloc, safetyStocks, incrementStep, guiaExtraNotes);
        notify(`Estoque importado e vinculado a ${linkedCount} linha(s)!`);
      } catch (err) {
        console.error(err);
        notify("Erro ao importar planilha de estoque", "error");
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleSafetySubmit = (e) => {
    e.preventDefault();
    const cliente = safetyForm.cliente.trim();
    const item = safetyForm.item.trim();
    const quantidade = parseFloat(safetyForm.quantidade) || 0;
    if (!cliente || !item) return;

    let nextSafety;
    if (safetyForm.id) {
      nextSafety = safetyStocks.map((s) =>
        s.id === safetyForm.id ? { ...s, cliente, item, quantidade } : s
      );
      notify("Estoque de segurança atualizado!");
    } else {
      nextSafety = [
        ...safetyStocks,
        {
          id: `SS_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          cliente,
          item,
          quantidade
        }
      ];
      notify("Estoque de segurança cadastrado!");
    }

    commitState(allocations, nextSafety, incrementStep, guiaExtraNotes);
    setSafetyForm({ id: "", cliente: "", item: "", quantidade: "" });
  };

  const handleDeleteSafety = (id) => {
    const nextSafety = safetyStocks.filter((s) => s.id !== id);
    commitState(allocations, nextSafety, incrementStep, guiaExtraNotes);
    notify("Registro de estoque de segurança excluído");
  };

  const filteredAllocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allocations.filter((row) => {
      const itemUpper = String(row.item || "").trim().toUpperCase();
      if (currentTabFilter === "TE" && !itemUpper.startsWith("TE")) return false;
      if (currentTabFilter === "TF" && !itemUpper.startsWith("TF")) return false;
      if (currentTabFilter === "TR" && !itemUpper.startsWith("TR")) return false;

      if (!q) return true;
      const allTrsText = getAllTrsForItem(row).toLowerCase();
      return (
        String(row.seq || "").toLowerCase().includes(q) ||
        String(row.maquina || "").toLowerCase().includes(q) ||
        String(row.item || "").toLowerCase().includes(q) ||
        allTrsText.includes(q) ||
        String(row.descricao || "").toLowerCase().includes(q) ||
        String(row.op || "").toLowerCase().includes(q)
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allocations, currentTabFilter, searchQuery]);

  const totalCount = allocations.length;
  const checkedCount = allocations.filter((r) => r.conferido).length;
  const pendingCount = totalCount - checkedCount;
  const efficiencyRate = totalCount > 0 ? Math.round((checkedCount / totalCount) * 100) : 0;

  const detailRow = useMemo(
    () => allocations.find((r) => String(r.id) === String(detailRowId)) || null,
    [allocations, detailRowId]
  );

  const detailSummary = useMemo(() => {
    const details = detailRow && Array.isArray(detailRow.estoqueDetalhes) ? detailRow.estoqueDetalhes : [];
    let livre = 0;
    let semi = 0;
    let qa = 0;
    let bloq = 0;
    let maquina = 0;

    details.forEach((d) => {
      const den = String(d.denominacaoEstoque || "").toLowerCase();
      const dep = String(d.tipoDeposito || "").toUpperCase();
      const qty = parseFloat(d.quantidade) || 0;

      if (den.includes("livre 005")) livre += qty;
      if (den.includes("livre f02")) semi += qty;
      if (den.includes("qa 005")) qa += qty;
      if (den.includes("bloqueado 005")) bloq += qty;
      if (dep === "AAP1") maquina += qty;
    });

    return { livre, semi, qa, bloq, maquina };
  }, [detailRow]);

  const filteredDetailRows = useMemo(() => {
    if (!detailRow) return [];
    const base =
      Array.isArray(detailRow.estoqueDetalhes) && detailRow.estoqueDetalhes.length > 0
        ? detailRow.estoqueDetalhes
        : [
            {
              tipoDeposito: "-",
              produto: detailRow.item || "-",
              unidadeComercial: "-",
              posicaoDeposito: "-",
              quantidade: detailRow.quantidade || 0,
              lote: "-",
              denominacaoEstoque: "-",
              descricaoBreve: detailRow.descricao || "-",
              dataEm: "-",
              tipoIdVerificacao: "-",
              contrQualid: "-",
              hrEntrMercadorias: "-",
              dataVencimento: "-",
              umb: "KG"
            }
          ];

    return base.filter((d) => {
      return (
        String(d.tipoDeposito || "").toLowerCase().includes(detFilters.tipo.toLowerCase()) &&
        String(d.produto || "").toLowerCase().includes(detFilters.prod.toLowerCase()) &&
        String(d.posicaoDeposito || "").toLowerCase().includes(detFilters.pos.toLowerCase()) &&
        String(d.lote || "").toLowerCase().includes(detFilters.lote.toLowerCase()) &&
        String(d.denominacaoEstoque || "").toLowerCase().includes(detFilters.den.toLowerCase()) &&
        String(d.descricaoBreve || "").toLowerCase().includes(detFilters.desc.toLowerCase())
      );
    });
  }, [detailRow, detFilters]);

  const detailTotalSum = useMemo(
    () => filteredDetailRows.reduce((acc, d) => acc + (parseFloat(d.quantidade) || 0), 0),
    [filteredDetailRows]
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-800 antialiased">
      {/* Cabeçalho Principal */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-sm sticky top-0 z-30">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="text-slate-600 hover:text-slate-900 text-xl p-2 rounded-xl hover:bg-slate-100 transition-colors"
            title="Menu Principal"
          >
            <i className="fa-solid fa-bars" />
          </button>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">ALOCAÇÃO MG1 - PCP</h1>
          <span
            className={`hidden sm:inline-flex items-center gap-1.5 text-[10px] font-black uppercase px-2.5 py-1 rounded-lg border ${
              syncMode === "cloud"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : syncMode === "syncing"
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : "bg-slate-100 text-slate-600 border-slate-200"
            }`}
          >
            <i className="fa-solid fa-cloud-arrow-up text-blue-600" />
            <span>
              {syncMode === "cloud" ? "Firebase Ativo" : syncMode === "syncing" ? "Sincronizando..." : "Salvo Local"}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsEditMode((prev) => !prev)}
            className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm transition-all flex items-center gap-2"
          >
            <i
              className={`fa-solid ${isEditMode ? "fa-lock-open text-emerald-400" : "fa-lock text-rose-400"} text-sm`}
            />
            <span>{isEditMode ? "MODO EDIÇÃO (ATIVO)" : "MODO LEITURA"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTempStepInput(incrementStep);
              setSettingsOpen(true);
            }}
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 transition-colors"
            title="Configurações (Incremento)"
          >
            <i className="fa-solid fa-gear" />
          </button>
        </div>
      </header>

      {/* Menu Lateral */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-full bg-white h-full shadow-2xl border-r border-slate-200 z-50 flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <span className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <i className="fa-solid fa-layer-group text-blue-600" /> Menu PCP
                </span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100"
                >
                  <i className="fa-solid fa-xmark text-lg" />
                </button>
              </div>
              <nav className="mt-5 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    setSafetyForm({ id: "", cliente: "", item: "", quantidade: "" });
                    setSafetyModalOpen(true);
                  }}
                  className="w-full text-left px-4 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-3 shadow-sm transition-all"
                >
                  <i className="fa-solid fa-shield-halved text-amber-400 text-sm" />
                  <span>Cadastrar Estoque de Segurança</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    setGuiaModalOpen(true);
                  }}
                  className="w-full text-left px-4 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-3 shadow-sm transition-all"
                >
                  <i className="fa-solid fa-book-open text-white text-sm" />
                  <span>Observação - Guia de Alocação</span>
                </button>
              </nav>
            </div>
            <div className="pt-4 border-t border-slate-100 text-[11px] font-semibold text-slate-400 text-center">
              ALOCAÇÃO MG1 - PCP • SALVAMENTO AUTOMÁTICO
            </div>
          </aside>
        </div>
      )}

      {/* Conteúdo Principal */}
      <main className="flex-1 p-3 sm:p-5 lg:p-6 w-full space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider block mb-1">
                Painel Geral
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-black text-slate-900">{totalCount}</span>
                <span className="text-xs font-bold text-slate-500 uppercase">Alocações Planeadas</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-xl shrink-0 border border-blue-100">
              <i className="fa-solid fa-clipboard-list" />
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider block mb-1">
                  Rendimento
                </span>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <i className="fa-solid fa-arrow-trend-up text-emerald-500" />
                  Eficiência de Conferência
                </h3>
              </div>
              <span className="text-2xl font-black text-emerald-600 bg-emerald-50 px-3.5 py-1.5 rounded-2xl border border-emerald-100">
                {efficiencyRate}%
              </span>
            </div>
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden mt-4">
              <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${efficiencyRate}%` }} />
            </div>
            <div className="flex justify-between items-center mt-3 text-xs font-bold text-slate-500">
              <span>{checkedCount} Conferidos</span>
              <span>{pendingCount} Pendentes</span>
            </div>
          </div>
        </div>

        {/* Barra de Ferramentas */}
        <div className="bg-white rounded-3xl p-4 border border-slate-200 flex flex-col lg:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
            <div className="relative w-full sm:w-80">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <i className="fa-solid fa-magnifying-glass text-xs" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200 shrink-0">
              {["TODOS", "TE", "TF", "TR"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setCurrentTabFilter(tab)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase transition-all ${
                    currentTabFilter === tab
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab === "TODOS" ? "Todos" : tab}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-end">
            <label className="bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase px-5 py-3 rounded-2xl shadow-sm transition-all flex items-center gap-2 cursor-pointer active:scale-95">
              <i className="fa-solid fa-file-excel text-sm" />
              <span>INCLUIR (EXCEL)</span>
              <input type="file" accept=".xlsx, .xls, .csv" onChange={handleExcelImport} className="hidden" />
            </label>

            <label className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase px-5 py-3 rounded-2xl shadow-sm transition-all flex items-center gap-2 cursor-pointer active:scale-95">
              <i className="fa-solid fa-boxes-stacked text-sm" />
              <span>INSERIR ESTOQUE</span>
              <input type="file" accept=".xlsx, .xls, .csv" onChange={handleEstoqueImport} className="hidden" />
            </label>

            <button
              type="button"
              onClick={handleUndo}
              className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-black text-xs uppercase px-5 py-3 rounded-2xl shadow-sm transition-all flex items-center gap-2 active:scale-95"
            >
              <i className="fa-solid fa-rotate-left text-sm" />
              <span>Desfazer</span>
            </button>

            <button
              type="button"
              onClick={handleManualSave}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase px-5 py-3 rounded-2xl shadow-sm transition-all flex items-center gap-2 active:scale-95"
            >
              <i className="fa-solid fa-floppy-disk text-sm" />
              <span>Salvar</span>
            </button>

            <button
              type="button"
              onClick={handleClearAllocations}
              className="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-black text-xs uppercase px-5 py-3 rounded-2xl transition-all flex items-center gap-2 active:scale-95"
            >
              <i className="fa-solid fa-trash-can text-sm" />
              <span>Limpar</span>
            </button>
          </div>
        </div>

        {/* Ferramentas Secundárias */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleSequence}
            className="bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase px-5 py-2.5 rounded-xl transition-all flex items-center gap-2"
          >
            <i className="fa-solid fa-arrow-down-1-9 text-xs text-amber-400" />
            <span>Sequenciar</span>
          </button>
          <button
            type="button"
            onClick={handleMerge}
            className="bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase px-5 py-2.5 rounded-xl transition-all flex items-center gap-2"
          >
            <i className="fa-solid fa-object-ungroup text-xs text-blue-400" />
            <span>Junção</span>
          </button>
          <button
            type="button"
            onClick={handleCopyChecked}
            className="bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase px-5 py-2.5 rounded-xl transition-all flex items-center gap-2"
          >
            <i className="fa-solid fa-copy text-xs text-emerald-400" />
            <span>Copiar Dados</span>
          </button>
        </div>

        {/* Tabela Principal */}
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden w-full">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse min-w-[1380px]">
              <thead>
                <tr className="bg-blue-600 text-white text-xs font-black uppercase tracking-wider">
                  <th className="py-4 px-4 border-r border-blue-500/30 text-center w-16">Seq.</th>
                  <th className="py-4 px-4 border-r border-blue-500/30">Máquina</th>
                  <th className="py-4 px-4 border-r border-blue-500/30">Item</th>
                  <th className="py-4 px-4 border-r border-blue-500/30">Item Final</th>
                  <th className="py-4 px-4 border-r border-blue-500/30">Descrição</th>
                  <th className="py-4 px-4 border-r border-blue-500/30 text-right">Quantidade (KG)</th>
                  <th className="py-4 px-4 border-r border-blue-500/30 text-center bg-amber-500 text-slate-900">OP</th>
                  <th className="py-4 px-4 border-r border-blue-500/30 text-center bg-amber-500 text-slate-900 w-44">
                    +{incrementStep}
                  </th>
                  <th className="py-4 px-4 border-r border-blue-500/30 text-center bg-amber-500 text-slate-900 w-32">
                    Status
                  </th>
                  <th className="py-4 px-4 border-r border-slate-700 text-center bg-slate-900 text-white w-28">
                    Ações
                  </th>
                  <th className="py-4 px-4 text-center bg-amber-400 text-slate-900 w-44">Estoque de Segurança</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-800 bg-white">
                {filteredAllocations.map((row) => {
                  const safetyQty = getSafetyStockByItem(row.item);
                  const hasSafetyStock = safetyQty > 0;
                  const hasStockDetails = Array.isArray(row.estoqueDetalhes) && row.estoqueDetalhes.length > 0;
                  const allTrs = getAllTrsForItem(row);
                  const countClicks =
                    parseInt(row.perdaCount, 10) ||
                    (row.perda > 0 && incrementStep > 0 ? Math.round(row.perda / incrementStep) : 0);

                  return (
                    <tr
                      key={row.id}
                      onDoubleClick={() => {
                        setDetFilters({ tipo: "", prod: "", pos: "", lote: "", den: "", desc: "" });
                        setDetailRowId(row.id);
                      }}
                      title="Clique 2x para abrir Detalhes de Estoque"
                      className={`hover:bg-blue-50/50 transition-colors cursor-pointer ${
                        row.conferido ? "bg-emerald-50/30" : ""
                      }`}
                    >
                      <td className="py-3.5 px-4 border-r border-slate-100 text-center font-black text-slate-900">
                        {row.seq !== "" ? row.seq : "-"}
                      </td>
                      <td className="py-3.5 px-4 border-r border-slate-100 font-black text-slate-800">
                        {row.maquina || "-"}
                      </td>
                      <td className="py-3.5 px-4 border-r border-slate-100 font-black text-blue-600">
                        <div className="flex items-center gap-2">
                          <span>{row.item || "-"}</span>
                          {hasStockDetails && (
                            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Estoque vinculado" />
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 border-r border-slate-100 font-semibold text-slate-600 max-w-[230px] whitespace-normal leading-relaxed">
                        {allTrs}
                      </td>
                      <td
                        className="py-3.5 px-4 border-r border-slate-100 text-slate-600 max-w-xs truncate"
                        title={row.descricao || ""}
                      >
                        {row.descricao || "-"}
                      </td>
                      <td className="py-3.5 px-4 border-r border-slate-100 text-right font-black text-slate-900">
                        {formatNumber(row.quantidade)}
                      </td>
                      <td className="py-3.5 px-4 border-r border-slate-100 text-center font-black text-amber-700 bg-amber-50/40">
                        {row.op || "-"}
                      </td>
                      <td className="py-3.5 px-4 border-r border-slate-100 text-center bg-amber-50/40">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleIncrement(row.id);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-900 font-black text-[11px] transition-all active:scale-95 shrink-0"
                          >
                            +{incrementStep}
                          </button>
                          {countClicks > 0 && (
                            <div className="flex flex-col items-center leading-none">
                              <span className="px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-black text-[11px]">
                                {countClicks}x
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleResetIncrement(row.id);
                                }}
                                className="mt-1 text-[9px] font-black uppercase text-slate-400 hover:text-rose-600 flex items-center gap-0.5 transition-colors"
                                title="Zerar incrementos"
                              >
                                <i className="fa-solid fa-rotate-right text-[8px]" /> RESET
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 border-r border-slate-100 text-center bg-amber-50/40">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleChecked(row.id);
                          }}
                          className={`px-3 py-1.5 rounded-xl font-black text-[10px] uppercase transition-all ${
                            row.conferido
                              ? "bg-emerald-600 text-white shadow-xs"
                              : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                          }`}
                        >
                          {row.conferido ? "Conferido" : "Pendente"}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 border-r border-slate-100 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!isEditMode) {
                                notify("Ative o Modo Edição para editar", "warning");
                                return;
                              }
                              setEditingRow({ ...row });
                            }}
                            className="p-2 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                            title="Editar Linha"
                          >
                            <i className="fa-solid fa-pen" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteRow(row.id);
                            }}
                            className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
                            title="Excluir Linha"
                          >
                            <i className="fa-solid fa-trash" />
                          </button>
                        </div>
                      </td>
                      <td
                        className={`py-3.5 px-4 text-center font-black transition-colors ${
                          hasSafetyStock ? "bg-emerald-500 text-white" : "bg-white text-slate-700"
                        }`}
                      >
                        {formatNumber(safetyQty)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredAllocations.length === 0 && (
            <div className="py-16 text-center">
              <div className="w-16 h-16 rounded-3xl bg-slate-100 text-slate-400 flex items-center justify-center text-2xl mx-auto mb-3">
                <i className="fa-solid fa-folder-open" />
              </div>
              <h3 className="text-sm font-black text-slate-700 uppercase">Nenhuma alocação cadastrada</h3>
              <p className="text-xs text-slate-400 mt-1">
                Utilize o botão &quot;INCLUIR (EXCEL)&quot; para carregar os dados.
              </p>
            </div>
          )}
        </div>
      </main>

      {/* Modal Fullscreen de Detalhes de Estoque */}
      {detailRow && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex flex-col w-screen h-screen p-2 sm:p-4 md:p-6 overflow-hidden">
          <div className="bg-white rounded-3xl flex-1 flex flex-col shadow-2xl border border-slate-200 overflow-hidden w-full h-full">
            <div className="p-4 sm:p-6 border-b border-slate-200 bg-white text-slate-900 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl shrink-0 border border-emerald-100">
                  <i className="fa-solid fa-boxes-stacked" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">DETALHES DE ESTOQUE</h3>
                  <p className="text-xs font-bold text-slate-500 mt-0.5 uppercase tracking-wider">
                    ITEM: {detailRow.item || "--"} | OP: {detailRow.op || "--"} | MÁQUINA: {detailRow.maquina || "--"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-wrap items-center gap-2">
                <div className="bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-2xl text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Estoque livre
                  </span>
                  <span className="text-sm font-black text-emerald-600">{formatNumber(detailSummary.livre)}</span>
                </div>
                <div className="bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-2xl text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Estoque livre semi.
                  </span>
                  <span className="text-sm font-black text-emerald-600">{formatNumber(detailSummary.semi)}</span>
                </div>
                <div className="bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-2xl text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Estoque QA
                  </span>
                  <span className="text-sm font-black text-amber-600">{formatNumber(detailSummary.qa)}</span>
                </div>
                <div className="bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-2xl text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Estoque Bloqueado
                  </span>
                  <span className="text-sm font-black text-rose-600">{formatNumber(detailSummary.bloq)}</span>
                </div>
                <div className="bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-2xl text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Pé de máquina
                  </span>
                  <span className="text-sm font-black text-blue-600">{formatNumber(detailSummary.maquina)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDetailRowId(null)}
                className="p-2.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-all self-end lg:self-center"
              >
                <i className="fa-solid fa-xmark text-2xl" />
              </button>
            </div>

            <div className="flex-1 overflow-auto bg-slate-100/60 p-3 sm:p-5">
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden min-h-full flex flex-col justify-between">
                <div className="overflow-x-auto flex-1">
                  <table className="w-full text-left border-collapse min-w-[1700px]">
                    <thead>
                      <tr className="bg-blue-600 text-white text-[11px] font-black uppercase tracking-wider sticky top-0 z-20">
                        <th className="py-3 px-3 border-r border-blue-500/30">
                          <div className="flex flex-col gap-1.5">
                            <span>Tipo de depósito</span>
                            <input
                              type="text"
                              value={detFilters.tipo}
                              onChange={(e) => setDetFilters((p) => ({ ...p, tipo: e.target.value }))}
                              placeholder="Filtrar..."
                              className="w-full px-2 py-1 bg-white/10 focus:bg-white text-white focus:text-slate-900 rounded-lg text-[10px] font-semibold border border-blue-400/50 focus:outline-none"
                            />
                          </div>
                        </th>
                        <th className="py-3 px-3 border-r border-blue-500/30">
                          <div className="flex flex-col gap-1.5">
                            <span>Produto</span>
                            <input
                              type="text"
                              value={detFilters.prod}
                              onChange={(e) => setDetFilters((p) => ({ ...p, prod: e.target.value }))}
                              placeholder="Filtrar..."
                              className="w-full px-2 py-1 bg-white/10 focus:bg-white text-white focus:text-slate-900 rounded-lg text-[10px] font-semibold border border-blue-400/50 focus:outline-none"
                            />
                          </div>
                        </th>
                        <th className="py-3 px-3 border-r border-blue-500/30">Unidade comercial</th>
                        <th className="py-3 px-3 border-r border-blue-500/30">
                          <div className="flex flex-col gap-1.5">
                            <span>Posição no depósito</span>
                            <input
                              type="text"
                              value={detFilters.pos}
                              onChange={(e) => setDetFilters((p) => ({ ...p, pos: e.target.value }))}
                              placeholder="Filtrar..."
                              className="w-full px-2 py-1 bg-white/10 focus:bg-white text-white focus:text-slate-900 rounded-lg text-[10px] font-semibold border border-blue-400/50 focus:outline-none"
                            />
                          </div>
                        </th>
                        <th className="py-3 px-3 border-r border-blue-500/30 text-right">Quantidade</th>
                        <th className="py-3 px-3 border-r border-blue-500/30">
                          <div className="flex flex-col gap-1.5">
                            <span>Lote</span>
                            <input
                              type="text"
                              value={detFilters.lote}
                              onChange={(e) => setDetFilters((p) => ({ ...p, lote: e.target.value }))}
                              placeholder="Filtrar..."
                              className="w-full px-2 py-1 bg-white/10 focus:bg-white text-white focus:text-slate-900 rounded-lg text-[10px] font-semibold border border-blue-400/50 focus:outline-none"
                            />
                          </div>
                        </th>
                        <th className="py-3 px-3 border-r border-blue-500/30">
                          <div className="flex flex-col gap-1.5">
                            <span>Denominação do tipo de estoque</span>
                            <input
                              type="text"
                              value={detFilters.den}
                              onChange={(e) => setDetFilters((p) => ({ ...p, den: e.target.value }))}
                              placeholder="Filtrar..."
                              className="w-full px-2 py-1 bg-white/10 focus:bg-white text-white focus:text-slate-900 rounded-lg text-[10px] font-semibold border border-blue-400/50 focus:outline-none"
                            />
                          </div>
                        </th>
                        <th className="py-3 px-3 border-r border-blue-500/30">
                          <div className="flex flex-col gap-1.5">
                            <span>Descrição breve do produto</span>
                            <input
                              type="text"
                              value={detFilters.desc}
                              onChange={(e) => setDetFilters((p) => ({ ...p, desc: e.target.value }))}
                              placeholder="Filtrar..."
                              className="w-full px-2 py-1 bg-white/10 focus:bg-white text-white focus:text-slate-900 rounded-lg text-[10px] font-semibold border border-blue-400/50 focus:outline-none"
                            />
                          </div>
                        </th>
                        <th className="py-3 px-3 border-r border-blue-500/30 text-center">Data EM</th>
                        <th className="py-3 px-3 border-r border-blue-500/30 text-center">Tipo ID verificação</th>
                        <th className="py-3 px-3 border-r border-blue-500/30 text-center">Contr.qualid.</th>
                        <th className="py-3 px-3 border-r border-blue-500/30 text-center">Hr.entr.mercadorias</th>
                        <th className="py-3 px-3 border-r border-blue-500/30 text-center">Data do vencimento</th>
                        <th className="py-3 px-3 text-center">UMB</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-800 bg-white">
                      {filteredDetailRows.map((d, idx) => (
                        <tr key={idx} className="hover:bg-blue-50/40 transition-colors">
                          <td className="py-3 px-3 border-r border-slate-100 font-bold">{d.tipoDeposito}</td>
                          <td className="py-3 px-3 border-r border-slate-100 font-black text-blue-600">{d.produto}</td>
                          <td className="py-3 px-3 border-r border-slate-100">{d.unidadeComercial}</td>
                          <td className="py-3 px-3 border-r border-slate-100 font-bold">{d.posicaoDeposito}</td>
                          <td className="py-3 px-3 border-r border-slate-100 text-right font-black text-emerald-700">
                            {formatNumber(d.quantidade)}
                          </td>
                          <td className="py-3 px-3 border-r border-slate-100 font-bold">{d.lote}</td>
                          <td className="py-3 px-3 border-r border-slate-100">{d.denominacaoEstoque}</td>
                          <td className="py-3 px-3 border-r border-slate-100 max-w-xs truncate" title={d.descricaoBreve}>
                            {d.descricaoBreve}
                          </td>
                          <td className="py-3 px-3 border-r border-slate-100 text-center">{d.dataEm}</td>
                          <td className="py-3 px-3 border-r border-slate-100 text-center">{d.tipoIdVerificacao}</td>
                          <td className="py-3 px-3 border-r border-slate-100 text-center">{d.contrQualid}</td>
                          <td className="py-3 px-3 border-r border-slate-100 text-center">{d.hrEntrMercadorias}</td>
                          <td className="py-3 px-3 border-r border-slate-100 text-center">{d.dataVencimento}</td>
                          <td className="py-3 px-3 text-center font-bold">{d.umb}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="bg-slate-50 border-t-2 border-slate-200 sticky bottom-0 z-20">
                  <table className="w-full text-left border-collapse min-w-[1700px]">
                    <tfoot className="text-xs font-black text-slate-900">
                      <tr>
                        <td colSpan={4} className="py-3.5 px-4 text-right uppercase tracking-wider text-slate-500">
                          Auto-Soma Quantidade:
                        </td>
                        <td className="py-3.5 px-3 text-right text-sm font-black text-emerald-700 bg-emerald-50/70 border-x border-slate-200">
                          {formatNumber(detailTotalSum)}
                        </td>
                        <td colSpan={9} />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>

            <div className="p-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-3 shrink-0">
              <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                {filteredDetailRows.length} REGISTRO(S) ENCONTRADO(S) EM ESTOQUE
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDetFilters({ tipo: "", prod: "", pos: "", lote: "", den: "", desc: "" })}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold uppercase py-2.5 px-4 rounded-xl transition-all flex items-center gap-2"
                >
                  <i className="fa-solid fa-filter-circle-xmark" />
                  <span>Limpar Filtros</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDetailRowId(null)}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase px-8 py-2.5 rounded-xl shadow-md transition-all active:scale-95"
                >
                  Fechar Detalhes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Estoque de Segurança */}
      {safetyModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 bg-slate-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-lg">
                  <i className="fa-solid fa-shield-halved" />
                </div>
                <div>
                  <h3 className="text-base font-black uppercase tracking-tight">
                    Cadastro de Estoque de Segurança
                  </h3>
                  <p className="text-[11px] text-slate-400 font-semibold">
                    Gerencie o saldo mínimo por cliente e item
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSafetyModalOpen(false)}
                className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800"
              >
                <i className="fa-solid fa-xmark text-xl" />
              </button>
            </div>

            <form
              onSubmit={handleSafetySubmit}
              className="p-5 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
            >
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Cliente</label>
                <input
                  type="text"
                  required
                  value={safetyForm.cliente}
                  onChange={(e) => setSafetyForm((p) => ({ ...p, cliente: e.target.value }))}
                  placeholder="Ex: FEMSA / AMBEV"
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Item</label>
                <input
                  type="text"
                  required
                  value={safetyForm.item}
                  onChange={(e) => setSafetyForm((p) => ({ ...p, item: e.target.value }))}
                  placeholder="Ex: te1010"
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Quantidade (KG)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={safetyForm.quantidade}
                  onChange={(e) => setSafetyForm((p) => ({ ...p, quantidade: e.target.value }))}
                  placeholder="0,00"
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase py-2.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <i className="fa-solid fa-plus" />
                  <span>Salvar</span>
                </button>
                {safetyForm.id && (
                  <button
                    type="button"
                    onClick={() => setSafetyForm({ id: "", cliente: "", item: "", quantidade: "" })}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-black text-xs uppercase py-2.5 px-3 rounded-xl"
                  >
                    <i className="fa-solid fa-xmark" />
                  </button>
                )}
              </div>
            </form>

            <div className="flex-1 overflow-y-auto p-5">
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-white text-[11px] font-black uppercase tracking-wider">
                      <th className="py-3 px-4 border-r border-slate-800">Cliente</th>
                      <th className="py-3 px-4 border-r border-slate-800">Item</th>
                      <th className="py-3 px-4 border-r border-slate-800 text-right">Quantidade (KG)</th>
                      <th className="py-3 px-4 text-center w-28">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-800 bg-white">
                    {safetyStocks.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 border-r border-slate-100 font-bold">{s.cliente}</td>
                        <td className="py-3 px-4 border-r border-slate-100 font-black text-blue-600 uppercase">
                          {s.item}
                        </td>
                        <td className="py-3 px-4 border-r border-slate-100 text-right font-black text-slate-900">
                          {formatNumber(s.quantidade)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setSafetyForm({
                                  id: s.id,
                                  cliente: s.cliente,
                                  item: s.item,
                                  quantidade: s.quantidade
                                })
                              }
                              className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"
                              title="Editar"
                            >
                              <i className="fa-solid fa-pen" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSafety(s.id)}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"
                              title="Excluir"
                            >
                              <i className="fa-solid fa-trash" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {safetyStocks.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-400 font-bold">
                          Nenhum estoque de segurança cadastrado.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
              <span className="text-[11px] font-bold text-slate-500">
                Os dados ficam salvos automaticamente na nuvem e no navegador.
              </span>
              <button
                type="button"
                onClick={() => setSafetyModalOpen(false)}
                className="bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase px-6 py-2.5 rounded-xl"
              >
                Concluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edição de Linha */}
      {editingRow && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                <i className="fa-solid fa-pen-to-square text-blue-400" /> EDITAR ALOCAÇÃO
              </h3>
              <button type="button" onClick={() => setEditingRow(null)} className="text-slate-400 hover:text-white">
                <i className="fa-solid fa-xmark text-lg" />
              </button>
            </div>
            <form onSubmit={handleSaveEditedRow} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Máquina</label>
                  <input
                    type="text"
                    required
                    value={editingRow.maquina || ""}
                    onChange={(e) => setEditingRow((p) => ({ ...p, maquina: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Item</label>
                  <input
                    type="text"
                    required
                    value={editingRow.item || ""}
                    onChange={(e) => setEditingRow((p) => ({ ...p, item: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Item Final</label>
                  <input
                    type="text"
                    required
                    value={editingRow.itemFinal || ""}
                    onChange={(e) => setEditingRow((p) => ({ ...p, itemFinal: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">OP</label>
                  <input
                    type="text"
                    required
                    value={editingRow.op || ""}
                    onChange={(e) => setEditingRow((p) => ({ ...p, op: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Descrição</label>
                <input
                  type="text"
                  required
                  value={editingRow.descricao || ""}
                  onChange={(e) => setEditingRow((p) => ({ ...p, descricao: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
                    Quantidade (KG)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editingRow.quantidade ?? 0}
                    onChange={(e) => setEditingRow((p) => ({ ...p, quantidade: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Perda</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editingRow.perda ?? 0}
                    onChange={(e) => setEditingRow((p) => ({ ...p, perda: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRow(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold uppercase"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-black uppercase"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Configurações */}
      {settingsOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                <i className="fa-solid fa-gear text-amber-400" /> Configurações
              </h3>
              <button type="button" onClick={() => setSettingsOpen(false)} className="text-slate-400 hover:text-white">
                <i className="fa-solid fa-xmark text-lg" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-[11px] font-black text-slate-600 uppercase mb-1.5">
                  Valor do Botão de Incremento (KG)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={tempStepInput}
                  onChange={(e) => setTempStepInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-black"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold uppercase"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const val = parseFloat(tempStepInput);
                    if (!isNaN(val) && val > 0) {
                      commitState(allocations, safetyStocks, val, guiaExtraNotes);
                      notify(`Valor do botão atualizado para +${val}`);
                    }
                    setSettingsOpen(false);
                  }}
                  className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-black uppercase"
                >
                  Salvar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Guia de Alocação */}
      {guiaModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-3xl max-w-6xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh]">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center text-lg">
                  <i className="fa-solid fa-book-open" />
                </div>
                <div>
                  <h3 className="text-base font-black uppercase tracking-tight">Observação - Guia de Alocação</h3>
                  <p className="text-[11px] text-slate-400 font-semibold">
                    Regras de dias, códigos de cores, status de colunas e prioridades
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuiaModalOpen(false)}
                className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800"
              >
                <i className="fa-solid fa-xmark text-xl" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-slate-50/50">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-200/80 text-slate-700 font-black uppercase tracking-wider border-b border-slate-200">
                        <th className="py-3.5 px-4 border-r border-slate-200 w-1/2">Dia da Semana</th>
                        <th className="py-3.5 px-4 w-1/2">Alocação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-extrabold text-slate-800">
                      {DIAS_ALOCACAO.map((item) => (
                        <tr key={item.dia} className="hover:bg-slate-50">
                          <td className="py-3.5 px-4 border-r border-slate-200">{item.dia}</td>
                          <td className="py-3.5 px-4">{item.alocacao}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-200/80 text-slate-700 font-black uppercase tracking-wider border-b border-slate-200">
                        <th className="py-3.5 px-4 border-r border-slate-200 text-center w-36">Cores</th>
                        <th className="py-3.5 px-4">Tipo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-extrabold text-slate-800">
                      {CORES_TIPO.map((c) => (
                        <tr key={c.codigo} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 border-r border-slate-200 text-center">
                            <span className={`inline-block w-24 py-1 rounded-lg font-black text-center ${c.cls}`}>
                              {c.codigo}
                            </span>
                          </td>
                          <td className="py-2.5 px-4">{c.tipo}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-200/80 text-slate-700 font-black uppercase tracking-wider border-b border-slate-200">
                      <th className="py-3.5 px-4 border-r border-slate-200 w-72">Coluna e Cores</th>
                      <th className="py-3.5 px-4">Tipo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-extrabold text-slate-800">
                    {COLUNAS_CORES.map((col, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 border-r border-slate-200">
                          <span
                            className={`inline-block w-full py-1.5 px-3 rounded-lg font-black text-center text-[11px] uppercase ${col.cls}`}
                          >
                            {col.coluna}
                          </span>
                        </td>
                        <td className="py-2.5 px-4">{col.tipo}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-200/80 text-slate-700 font-black uppercase tracking-wider border-b border-slate-200">
                      <th className="py-3.5 px-4 border-r border-slate-200 text-center w-56">Organização dos Dias</th>
                      <th className="py-3.5 px-4 text-center">Ordem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-extrabold text-slate-800">
                    {ORDEM_DIAS.map((o) => (
                      <tr key={o.codigo} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 border-r border-slate-200 text-center">
                          <span className={`inline-block w-36 py-1.5 rounded-lg font-black text-center ${o.cls}`}>
                            {o.codigo}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-center text-sm font-black">{o.ordem}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    <i className="fa-solid fa-note-sticky text-amber-500" /> Anotações Complementares do PCP (Salvas
                    Automaticamente)
                  </label>
                  <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200">
                    <i className="fa-solid fa-check mr-1" />
                    Salvo
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={guiaExtraNotes}
                  onChange={(e) => commitState(allocations, safetyStocks, incrementStep, e.target.value)}
                  placeholder="Digite aqui observações adicionais importantes da equipe PCP..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="p-4 bg-white border-t border-slate-200 flex justify-between items-center shrink-0">
              <span className="text-[11px] font-bold text-slate-500">
                Todas as regras e observações ficam salvas permanentemente.
              </span>
              <button
                type="button"
                onClick={() => setGuiaModalOpen(false)}
                className="bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase px-6 py-2.5 rounded-xl"
              >
                Fechar Guia
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      <div
        className={`fixed bottom-6 right-6 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 border border-slate-700 transition-all duration-300 z-50 pointer-events-none ${
          toast.visible ? "translate-y-0 opacity-100" : "translate-y-20 opacity-0"
        }`}
      >
        <i
          className={`fa-solid ${
            toast.type === "error"
              ? "fa-circle-exclamation text-rose-400"
              : toast.type === "warning"
              ? "fa-triangle-exclamation text-amber-400"
              : "fa-circle-check text-emerald-400"
          }`}
        />
        <span className="text-xs font-bold uppercase tracking-wider">{toast.msg}</span>
      </div>
    </div>
  );
}
