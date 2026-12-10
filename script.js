const STORAGE_KEY = "pagamentos_natal_v1";

const DEFAULT_ITEMS = [
  {
    id: 1,
    category: "Geral",
    name: "Nelson Bocão",
    note: "",
    total: 400,
    paid: 0,
  },
  {
    id: 2,
    category: "Paraipaba",
    name: "Funcionários — Paraipaba",
    note: "Falta pagar",
    total: 6720,
    paid: 0,
  },
  {
    id: 3,
    category: "Paracuru",
    name: "Funcionários — Paracuru",
    note: "Valor a definir (preencher em breve)",
    total: 0,
    paid: 0,
  },
];

let items = loadItems();

function loadItems() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn("Erro ao ler localStorage:", e);
  }
  return DEFAULT_ITEMS.map((item) => ({ ...item }));
}

function saveItems() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    console.warn("Erro ao salvar localStorage:", e);
  }
}

function formatBRL(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function getStatus(item) {
  if (item.total <= 0) return "definir";
  const pending = Math.max(0, item.total - item.paid);
  if (pending <= 0) return "pago";
  if (item.paid > 0) return "parcial";
  return "pendente";
}

function getStatusLabel(status) {
  if (status === "pago") return "Pago";
  if (status === "parcial") return "Parcial";
  if (status === "definir") return "A definir";
  return "Pendente";
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getFilteredItems() {
  const query = document.getElementById("search-input").value.trim().toLowerCase();
  const status = document.getElementById("status-filter").value;

  return items.filter((item) => {
    if (status !== "all" && getStatus(item) !== status) return false;
    if (query) {
      const hay = `${item.category} ${item.name} ${item.note}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

function render() {
  const filtered = getFilteredItems();
  const tbody = document.getElementById("table-body");
  tbody.innerHTML = "";

  let grandTotal = 0;
  let grandPaid = 0;
  let grandPending = 0;
  let pendingCount = 0;

  filtered.forEach((item) => {
    const pending = Math.max(0, item.total - item.paid);
    const status = getStatus(item);

    grandTotal += item.total;
    grandPaid += item.paid;
    grandPending += pending;
    if (status === "pendente" || status === "parcial" || status === "definir") {
      pendingCount++;
    }

    const tr = document.createElement("tr");
    tr.className = "data-row";
    tr.innerHTML = `
      <td>${escapeHtml(item.category)}</td>
      <td>
        <strong>${escapeHtml(item.name)}</strong>
        ${item.note ? `<span class="item-note">${escapeHtml(item.note)}</span>` : ""}
      </td>
      <td class="col-num">
        <input
          type="number"
          class="money-input"
          min="0"
          step="0.01"
          value="${item.total}"
          data-id="${item.id}"
          data-field="total"
          aria-label="Valor total de ${escapeHtml(item.name)}"
        />
        <span class="print-only-value">${item.total > 0 ? formatBRL(item.total) : "A definir"}</span>
      </td>
      <td class="col-num">
        <input
          type="number"
          class="money-input"
          min="0"
          step="0.01"
          value="${item.paid}"
          data-id="${item.id}"
          data-field="paid"
          aria-label="Valor pago de ${escapeHtml(item.name)}"
        />
        <span class="print-only-value">${formatBRL(item.paid)}</span>
      </td>
      <td class="col-num">
        <span class="pending-value ${pending === 0 && item.total > 0 ? "zero" : ""}">
          ${item.total > 0 ? formatBRL(pending) : "A definir"}
        </span>
      </td>
      <td class="col-status">
        <span class="badge badge-${status}">${getStatusLabel(status)}</span>
      </td>
      <td class="col-actions no-print">
        <button type="button" class="btn-delete" data-delete-id="${item.id}" title="Remover item">&times;</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  if (filtered.length === 0) {
    const emptyRow = document.createElement("tr");
    emptyRow.innerHTML = `<td colspan="7" style="text-align:center; padding: 24px; color: #64748b;">Nenhum pagamento encontrado.</td>`;
    tbody.appendChild(emptyRow);
  }

  document.getElementById("kpi-total").textContent = formatBRL(grandTotal);
  document.getElementById("kpi-paid").textContent = formatBRL(grandPaid);
  document.getElementById("kpi-pending").textContent = formatBRL(grandPending);
  document.getElementById("kpi-count").textContent = String(pendingCount);

  document.getElementById("foot-total").textContent = formatBRL(grandTotal);
  document.getElementById("foot-paid").textContent = formatBRL(grandPaid);
  document.getElementById("foot-pending").textContent = formatBRL(grandPending);
}

// Edição inline
document.getElementById("table-body").addEventListener("change", (e) => {
  const input = e.target.closest(".money-input");
  if (!input) return;
  const id = Number(input.dataset.id);
  const field = input.dataset.field;
  const val = Math.max(0, parseFloat(input.value) || 0);
  const item = items.find((i) => i.id === id);
  if (item) {
    item[field] = val;
    saveItems();
    render();
  }
});

// Remover item
document.getElementById("table-body").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-delete-id]");
  if (!btn) return;
  const id = Number(btn.dataset.deleteId);
  const item = items.find((i) => i.id === id);
  if (item && confirm(`Remover "${item.name}" da planilha?`)) {
    items = items.filter((i) => i.id !== id);
    saveItems();
    render();
  }
});

// Filtros
document.getElementById("search-input").addEventListener("input", render);
document.getElementById("status-filter").addEventListener("change", render);

// Salvar em PDF
document.getElementById("btn-pdf").addEventListener("click", () => {
  window.print();
});

// Restaurar dados originais
document.getElementById("btn-reset").addEventListener("click", () => {
  if (confirm("Deseja restaurar os dados originais da planilha de pagamentos?")) {
    items = DEFAULT_ITEMS.map((item) => ({ ...item }));
    saveItems();
    render();
  }
});

// Modal de novo pagamento
const modal = document.getElementById("item-modal");
const form = document.getElementById("item-form");

document.getElementById("btn-add-item").addEventListener("click", () => {
  form.reset();
  document.getElementById("f-paid").value = "0";
  modal.classList.remove("hidden");
  document.getElementById("f-category").focus();
});

document.getElementById("btn-cancel-modal").addEventListener("click", () => {
  modal.classList.add("hidden");
});

modal.addEventListener("click", (e) => {
  if (e.target === modal) modal.classList.add("hidden");
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const nextId = items.reduce((max, i) => Math.max(max, i.id), 0) + 1;
  items.push({
    id: nextId,
    category: document.getElementById("f-category").value.trim(),
    name: document.getElementById("f-name").value.trim(),
    note: document.getElementById("f-note").value.trim(),
    total: Math.max(0, parseFloat(document.getElementById("f-total").value) || 0),
    paid: Math.max(0, parseFloat(document.getElementById("f-paid").value) || 0),
  });
  saveItems();
  modal.classList.add("hidden");
  render();
});

// Data atual no cabeçalho
document.getElementById("current-date").textContent =
  "Atualizado em: " +
  new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

render();
