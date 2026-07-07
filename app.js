const STORAGE_KEY = "money-tracker-expenses-v1";

const categories = {
  shopping: { label: "Покупки", icon: "🛒" },
  food: { label: "Продукты", icon: "🍎" },
  transport: { label: "Транспорт", icon: "🚌" }
};

const form = document.querySelector("#expenseForm");
const dateInput = document.querySelector("#date");
const categoryInput = document.querySelector("#category");
const amountInput = document.querySelector("#amount");
const commentInput = document.querySelector("#comment");
const formError = document.querySelector("#formError");
const rows = document.querySelector("#expenseRows");
const emptyState = document.querySelector("#emptyState");
const countLabel = document.querySelector("#countLabel");
const todayLabel = document.querySelector("#todayLabel");

let expenses = loadExpenses();

function getTodayValue() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(new Date(`${value}T00:00:00`));
}

function formatMoney(value) {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

function loadExpenses() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function saveExpenses() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function showError(message) {
  formError.textContent = message;
  formError.classList.add("is-visible");
}

function clearError() {
  formError.textContent = "";
  formError.classList.remove("is-visible");
}

function addExpense(event) {
  event.preventDefault();
  clearError();

  const category = categoryInput.value;
  const amount = Number(amountInput.value);
  const date = dateInput.value || getTodayValue();
  const comment = commentInput.value.trim();

  if (!category) {
    showError("Выберите категорию.");
    categoryInput.focus();
    return;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    showError("Введите сумму больше 0.");
    amountInput.focus();
    return;
  }

  expenses.unshift({
    id: globalThis.crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    createdAt: Date.now(),
    date,
    category,
    amount: Math.round(amount * 100) / 100,
    comment
  });

  sortExpenses();
  saveExpenses();
  render();
  form.reset();
  dateInput.value = getTodayValue();
  categoryInput.focus();
}

function sortExpenses() {
  expenses.sort((a, b) => {
    const dateDiff = new Date(b.date) - new Date(a.date);
    return dateDiff || (b.createdAt || 0) - (a.createdAt || 0);
  });
}

function deleteExpense(id) {
  expenses = expenses.filter((expense) => expense.id !== id);
  saveExpenses();
  render();
}

function calculateTotals() {
  return expenses.reduce(
    (totals, expense) => {
      totals[expense.category] += expense.amount;
      totals.all += expense.amount;
      return totals;
    },
    { shopping: 0, food: 0, transport: 0, all: 0 }
  );
}

function renderTotals() {
  const totals = calculateTotals();
  document.querySelector("#shoppingTotal").textContent = formatMoney(totals.shopping);
  document.querySelector("#foodTotal").textContent = formatMoney(totals.food);
  document.querySelector("#transportTotal").textContent = formatMoney(totals.transport);
  document.querySelector("#grandTotal").textContent = formatMoney(totals.all);
}

function renderRows() {
  rows.innerHTML = "";

  expenses.forEach((expense) => {
    const row = document.createElement("tr");
    const category = categories[expense.category];

    row.innerHTML = `
      <td>${formatDate(expense.date)}</td>
      <td><span class="category-pill">${category.icon} ${category.label}</span></td>
      <td class="amount">${formatMoney(expense.amount)}</td>
      <td>${escapeHtml(expense.comment) || "—"}</td>
      <td><button class="delete-button" type="button" data-id="${expense.id}">Удалить</button></td>
    `;

    rows.append(row);
  });

  emptyState.classList.toggle("is-visible", expenses.length === 0);
  countLabel.textContent = `${expenses.length} ${getRecordWord(expenses.length)}`;
}

function getRecordWord(count) {
  const lastTwo = count % 100;
  const last = count % 10;

  if (lastTwo >= 11 && lastTwo <= 14) return "записей";
  if (last === 1) return "запись";
  if (last >= 2 && last <= 4) return "записи";
  return "записей";
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => {
    const replacements = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };
    return replacements[char];
  });
}

function render() {
  renderTotals();
  renderRows();
}

rows.addEventListener("click", (event) => {
  const button = event.target.closest(".delete-button");
  if (button) {
    deleteExpense(button.dataset.id);
  }
});

form.addEventListener("submit", addExpense);

dateInput.value = getTodayValue();
todayLabel.textContent = new Intl.DateTimeFormat("ru-RU", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric"
}).format(new Date());

sortExpenses();
render();
