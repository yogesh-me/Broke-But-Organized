/* =========================================================================
   STATE, CONSTANTS, SAFE STORAGE & FORMATTING HELPERS
   ========================================================================= */
(function (global) {
  "use strict";

  const STORAGE_KEYS = {
    transactions: "expenseTracker_transactions_v1",
    customCategories: "expenseTracker_customCategories_v1",
    theme: "expenseTracker_theme_v1"
  };

  const CUSTOM_CATEGORY_TRIGGER = "__add_custom__";

  const DEFAULT_CATEGORIES = {
    expense: [
      "Food",
      "Travel / Transport",
      "Shopping",
      "Rent / Bills",
      "Entertainment",
      "Education",
      "Health",
      "Other"
    ],
    income: [
      "Pocket Money / Allowance",
      "Salary / Part-time job",
      "Gift",
      "Other"
    ]
  };

  const PIE_COLORS = [
    "#3b4bdb",
    "#0e9aa7",
    "#f29f05",
    "#d6457a",
    "#7a5af8",
    "#16a34a",
    "#ea580c",
    "#8a94a6",
    "#0284c7",
    "#65a30d"
  ];

  const state = {
    transactions: [],
    customCategories: { expense: [], income: [] },
    currentTheme: "light",
    editingId: null,
    pendingDeleteId: null,
    lastValidCategory: DEFAULT_CATEGORIES.expense[0],
    pieChartInstance: null,
    lineChartInstance: null
  };

  // Safe localStorage read/write wrapped in try/catch so the app runs even if storage is blocked
  function readFromStorage(key, fallbackValue) {
    try {
      const raw = global.localStorage.getItem(key);
      if (raw === null) {
        return fallbackValue;
      }
      return JSON.parse(raw);
    } catch (error) {
      return fallbackValue;
    }
  }

  function writeToStorage(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      // Ignore storage write failures so the app keeps running in memory
    }
  }

  function loadSavedState() {
    const savedTheme = readFromStorage(STORAGE_KEYS.theme, "light");
    state.currentTheme = savedTheme === "dark" ? "dark" : "light";

    const savedCategories = readFromStorage(STORAGE_KEYS.customCategories, null);
    if (savedCategories && typeof savedCategories === "object") {
      state.customCategories = {
        expense: Array.isArray(savedCategories.expense) ? savedCategories.expense : [],
        income: Array.isArray(savedCategories.income) ? savedCategories.income : []
      };
    }

    const savedTransactions = readFromStorage(STORAGE_KEYS.transactions, []);
    if (Array.isArray(savedTransactions)) {
      state.transactions = savedTransactions.filter(
        (tx) =>
          tx &&
          typeof tx.id === "string" &&
          (tx.type === "income" || tx.type === "expense") &&
          typeof tx.amount === "number" &&
          tx.amount > 0 &&
          typeof tx.category === "string" &&
          typeof tx.date === "string"
      );
    }
  }

  // Returns today's local date in YYYY-MM-DD format
  function getTodayDateString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  // Formats numbers in Indian numbering style, e.g. ₹1,25,000 or ₹1,25,000.50
  function formatINR(amount, includeDecimals = true) {
    const num = Number(amount) || 0;
    const absValue = Math.abs(num);
    const hasFraction = includeDecimals && !Number.isInteger(absValue);
    const formatted = new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: 2
    }).format(absValue);

    return num < 0 ? `-₹${formatted}` : `₹${formatted}`;
  }

  // Formats YYYY-MM-DD as "11 Dec 2026"
  function formatReadableDate(dateStr) {
    const parts = dateStr.split("-");
    if (parts.length !== 3) {
      return dateStr;
    }
    const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return dateObj.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  // Formats YYYY-MM-DD as "11 Dec" (or "Today" if it matches today's date)
  function formatCompactDate(dateStr) {
    if (dateStr === getTodayDateString()) {
      return "Today";
    }
    const parts = dateStr.split("-");
    if (parts.length !== 3) {
      return dateStr;
    }
    const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return dateObj.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short"
    });
  }

  // Formats YYYY-MM as "December 2026"
  function formatMonthLabel(monthKey) {
    const parts = monthKey.split("-");
    if (parts.length !== 2) {
      return monthKey;
    }
    const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
    return dateObj.toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric"
    });
  }

  function createTransactionId() {
    if (global.crypto && typeof global.crypto.randomUUID === "function") {
      return global.crypto.randomUUID();
    }
    return `tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  global.AppState = {
    STORAGE_KEYS,
    CUSTOM_CATEGORY_TRIGGER,
    DEFAULT_CATEGORIES,
    PIE_COLORS,
    state,
    readFromStorage,
    writeToStorage,
    loadSavedState,
    getTodayDateString,
    formatINR,
    formatReadableDate,
    formatCompactDate,
    formatMonthLabel,
    createTransactionId
  };
})(window);
