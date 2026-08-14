/* ==========================================================================
   1. STATE & DOM ELEMENTS
   ========================================================================== */
let transactions = [];
let editingTransactionId = null;

const state = {
  searchQuery: "",
  filter: {
    date: "",
    category: "",
  },
  sort: "",
};

const balanceCurrent = document.getElementById("balanceCurrent");
const balanceContent = document.getElementById("balanceContent");
const balanceTemplate = document.getElementById("balanceTemplate");

const btnAddTransaction = document.getElementById("addTransaction");
const inputSearchTransaction = document.getElementById("inputSearch");

const filterDropdown = document.querySelector(".filter-dropdown");
const filterMenu = document.getElementById("filterMenu");

const sortDropdown = document.querySelector(".sort-dropdown");
const sortMenu = document.getElementById("sortMenu");

const transactionTemplate = document.getElementById("transactionTemplate");
const transactionsList = document.getElementById("transactionsList");

const transactionDialog = document.getElementById("transactionDialog");
const transactionDialogForm = document.getElementById("transactionDialogForm");
const transactionDialogFormTitle = document.getElementById(
  "transactionDialogFormTitle",
);

/* ==========================================================================
   2. CORE FUNCTIONS
   ========================================================================== */

// Storage
function loadTransactions() {
  try {
    transactions = JSON.parse(localStorage.getItem("transactions")) || [];
  } catch (error) {
    console.error("Failed to load transactions:", error);
    transactions = [];
  }
}

function saveTransactions() {
  localStorage.setItem("transactions", JSON.stringify(transactions));
}

// Rendering
function renderApp() {
  updateTransactionsView();
  renderBalance();
}

function renderTransactions(transactionList) {
  transactionsList.innerHTML = "";

  transactionList.forEach((transactionData) => {
    const transaction = transactionTemplate.content.cloneNode(true);

    const transactionCard = transaction.querySelector(".transaction-card");
    const type = transaction.querySelector(".transaction-type");
    const description = transaction.querySelector(".transaction-title");
    const category = transaction.querySelector(".transaction-category");
    const amount = transaction.querySelector(".transaction-amount");
    const date = transaction.querySelector(".transaction-date");

    transactionCard.dataset.id = transactionData.id;
    type.textContent = transactionData.type;
    description.textContent = transactionData.description;
    category.textContent = transactionData.category;
    amount.textContent = transactionData.amount;
    date.textContent = transactionData.date;

    transactionsList.prepend(transaction);
  });
}

function renderBalance() {
  const balanceData = calculateBalance();
  const balance = balanceTemplate.content.cloneNode(true);

  const expense = balance.querySelector(".expense");
  const income = balance.querySelector(".income");

  balanceContent.innerHTML = "";

  balanceCurrent.textContent = `$${balanceData.balance}`;
  expense.textContent = `-$${balanceData.expense}`;
  income.textContent = `+$${balanceData.income}`;

  balanceContent.append(balance);
}

// Calculations
function calculateBalance() {
  let income = 0;
  let expense = 0;

  transactions.forEach((transaction) => {
    const amount = Number(transaction.amount) || 0;
    if (transaction.type === "income") {
      income += amount;
    } else if (transaction.type === "expense") {
      expense += amount;
    }
  });

  return {
    income,
    expense,
    balance: income - expense,
  };
}

// Transactions CRUD
function addTransaction(transactionData) {
  const transaction = {
    ...transactionData,
    id: crypto.randomUUID(),
    amount: Number(transactionData.amount),
  };

  transactions.push(transaction);

  saveTransactions();
  renderApp();
}

function updateTransaction(transactionId, updatedData) {
  transactions = transactions.map((transaction) => {
    if (transaction.id === transactionId) {
      return {
        ...updatedData,
        id: transactionId,
        amount: Number(updatedData.amount),
      };
    }
    return transaction;
  });
  saveTransactions();
  renderApp();
}

function deleteTransaction(transactionId) {
  const index = transactions.findIndex(
    (transaction) => transaction.id === transactionId,
  );
  if (index !== -1) {
    transactions.splice(index, 1);
    saveTransactions();
    renderApp();
  }
}

// Dialog
function openTransactionDialog(transactionId = null) {
  editingTransactionId = transactionId;

  if (editingTransactionId) {
    const transaction = transactions.find(
      (transaction) => transaction.id === transactionId,
    );

    if (!transaction) {
      console.error("Transaction not found:", transactionId);
      return;
    }

    fillTransactionForm(transaction);
  } else {
    transactionDialogFormTitle.textContent = "Add transaction";
  }

  transactionDialog.showModal();
}

function closeTransactionDialog() {
  transactionDialog.close();
  editingTransactionId = null;
}

function resetTransactionForm() {
  transactionDialogForm.reset();
}

function fillTransactionForm(transactionData) {
  transactionDialogFormTitle.textContent = "Edit transaction";
  Object.keys(transactionData).forEach((key) => {
    const field = transactionDialogForm.elements[key];

    if (field) {
      field.value = transactionData[key];
    }
  });
}

// UI Controls
function toggleDropdown(dropdown, buttonSelector, menu) {
  dropdown.addEventListener("click", (event) => {
    if (event.target.closest(buttonSelector)) {
      menu.hidden = !menu.hidden;
    }
  });
}

// Search / Filter / Sort
function updateTransactionsView() {
  let visibleTransactions = [...transactions];

  // Search
  if (state.searchQuery) {
    visibleTransactions = searchTransactions(
      visibleTransactions,
      state.searchQuery,
    );
  }

  // Filter
  visibleTransactions = filterTransactions(visibleTransactions, state.filter);

  // Sort
  visibleTransactions = sortTransactions(visibleTransactions, state.sort);

  renderTransactions(visibleTransactions);
}

function searchTransactions(transactionList, query) {
  return transactionList.filter((transaction) => {
    return transaction.description.toLowerCase().includes(query.toLowerCase());
  });
}

function filterTransactions(transactionList, filter) {
  return transactionList.filter((transaction) => {
    const matchesCategory = filter.category
      ? transaction.category === filter.category
      : true;

    let matchesDate = true;

    if (filter.date && transaction.date) {
      const now = new Date();
      const txDate = new Date(transaction.date);

      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const transactionDay = new Date(
        txDate.getFullYear(),
        txDate.getMonth(),
        txDate.getDate(),
      );

      if (filter.date === "today") {
        matchesDate = transactionDay.getTime() === today.getTime();
      } else if (filter.date === "week") {
        const sevenDaysAgo = new Date(today);
        sevenDaysAgo.setDate(today.getDate() - 7);

        matchesDate = transactionDay >= sevenDaysAgo && transactionDay <= today;
      } else if (filter.date === "month") {
        matchesDate =
          txDate.getMonth() === now.getMonth() &&
          txDate.getFullYear() === now.getFullYear();
      }
    }

    return matchesCategory && matchesDate;
  });
}

function sortTransactions(transactionList, sortOption) {
  return [...transactionList].sort((a, b) => {
    if (sortOption === "date-desc") return new Date(b.date) - new Date(a.date);
    if (sortOption === "date-asc") return new Date(a.date) - new Date(b.date);
    if (sortOption === "amount-desc") return b.amount - a.amount;
    if (sortOption === "amount-asc") return a.amount - b.amount;
    return 0;
  });
}

// Initialization
function init() {
  toggleDropdown(filterDropdown, ".filter-button", filterMenu);
  toggleDropdown(sortDropdown, ".sort-button", sortMenu);
  loadTransactions();
  renderApp();
}

/* ==========================================================================
   3. EVENT LISTENERS
   ========================================================================== */
transactionDialogForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(transactionDialogForm);
  const transactionData = Object.fromEntries(formData);

  if (editingTransactionId) {
    updateTransaction(editingTransactionId, transactionData);
  } else {
    addTransaction(transactionData);
  }

  closeTransactionDialog();
});

btnAddTransaction.addEventListener("click", () => {
  openTransactionDialog();
});

transactionsList.addEventListener("click", (event) => {
  const editBtn = event.target.closest(".transaction-edit");
  const delBtn = event.target.closest(".transaction-delete");

  if (editBtn) {
    const transactionCard = editBtn.closest(".transaction-card");
    const transactionId = transactionCard.dataset.id;

    openTransactionDialog(transactionId);
  }
  if (delBtn) {
    const transactionCard = delBtn.closest(".transaction-card");
    const transactionId = transactionCard.dataset.id;

    deleteTransaction(transactionId);
  }
});

transactionDialog.addEventListener("close", () => {
  resetTransactionForm();
  editingTransactionId = null;
});

transactionDialog.addEventListener("click", (event) => {
  const closeBtn = event.target.closest(".transaction-form-close");
  if (closeBtn || event.target === transactionDialog) {
    transactionDialog.close();
  }
});

inputSearchTransaction.addEventListener("input", (event) => {
  state.searchQuery = event.target.value.trim().toLowerCase();
  updateTransactionsView();
});

filterMenu.addEventListener("change", (event) => {
  const { name, value } = event.target;

  if (name in state.filter) {
    state.filter[name] = value;
    updateTransactionsView();
  }
});

sortMenu.addEventListener("click", (event) => {
  const sortBtn = event.target.closest("[data-sort]");

  if (sortBtn) {
    state.sort = sortBtn.dataset.sort;

    updateTransactionsView();

    sortMenu.hidden = true;
  }
});

document.addEventListener("click", (event) => {
  if (!filterDropdown.contains(event.target)) filterMenu.hidden = true;
  if (!sortDropdown.contains(event.target)) sortMenu.hidden = true;
});
/* ==========================================================================
   4. INITIALIZATION
   ========================================================================== */
init();
