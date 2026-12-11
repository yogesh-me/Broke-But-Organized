/* =========================================================================
   BUSINESS LOGIC: CATEGORIES, CRUD OPERATIONS, CALCULATIONS & FILTERS
   ========================================================================= */
(function (global) {
  "use strict";

  const {
    STORAGE_KEYS,
    DEFAULT_CATEGORIES,
    state,
    writeToStorage,
    getTodayDateString,
    createTransactionId
  } = global.AppState;

  function getCategoriesForType(type) {
    const defaults = DEFAULT_CATEGORIES[type] || [];
    const custom = Array.isArray(state.customCategories[type])
      ? state.customCategories[type]
      : [];
    return [...defaults, ...custom];
  }

  function ensureCategoryExists(type, category) {
    if (!getCategoriesForType(type).includes(category)) {
      state.customCategories[type].push(category);
      writeToStorage(STORAGE_KEYS.customCategories, state.customCategories);
      return true;
    }
    return false;
  }

  function addCustomCategory(type, rawName) {
    const newName = rawName.trim();
    if (!newName) {
      return { ok: false, error: "Please enter a category name." };
    }

    const existing = getCategoriesForType(type);
    const duplicate = existing.some(
      (item) => item.toLowerCase() === newName.toLowerCase()
    );

    if (duplicate) {
      return { ok: false, error: `"${newName}" already exists in ${type} categories.` };
    }

    state.customCategories[type].push(newName);
    writeToStorage(STORAGE_KEYS.customCategories, state.customCategories);
    return { ok: true, name: newName };
  }

  function saveTransaction({ type, amount, category, date, note }) {
    const cleanAmount = Math.round(amount * 100) / 100;

    if (state.editingId) {
      const index = state.transactions.findIndex((item) => item.id === state.editingId);
      if (index !== -1) {
        state.transactions[index] = {
          ...state.transactions[index],
          type,
          amount: cleanAmount,
          category,
          date,
          note
        };
      }
    } else {
      state.transactions.push({
        id: createTransactionId(),
        type,
        amount: cleanAmount,
        category,
        date,
        note,
        createdAt: Date.now()
      });
    }

    writeToStorage(STORAGE_KEYS.transactions, state.transactions);
  }

  function deleteTransactionById(id) {
    state.transactions = state.transactions.filter((item) => item.id !== id);
    writeToStorage(STORAGE_KEYS.transactions, state.transactions);
  }

  function getAvailableMonths() {
    const monthSet = new Set([getTodayDateString().slice(0, 7)]);
    state.transactions.forEach((tx) => {
      if (tx.date && tx.date.length >= 7) {
        monthSet.add(tx.date.slice(0, 7));
      }
    });
    return Array.from(monthSet).sort((a, b) => b.localeCompare(a));
  }

  function getFilteredTransactions({ monthFilter, categoryFilter, fromDate, toDate }) {
    const filtered = state.transactions.filter((tx) => {
      if (monthFilter && !tx.date.startsWith(monthFilter)) {
        return false;
      }

      if (categoryFilter) {
        const [filterType, filterCat] = categoryFilter.split("::");
        if (tx.type !== filterType || tx.category !== filterCat) {
          return false;
        }
      }

      if (fromDate && tx.date < fromDate) {
        return false;
      }

      if (toDate && tx.date > toDate) {
        return false;
      }

      return true;
    });

    return filtered.sort((a, b) => {
      const dateOrder = b.date.localeCompare(a.date);
      if (dateOrder !== 0) {
        return dateOrder;
      }
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }

  function calculateDashboardMetrics() {
    const today = getTodayDateString();
    let incomeSum = 0;
    let expenseSum = 0;
    let todayExpenseSum = 0;
    let todayExpenseEntries = 0;

    state.transactions.forEach((tx) => {
      if (tx.type === "income") {
        incomeSum += tx.amount;
      } else {
        expenseSum += tx.amount;
        if (tx.date === today) {
          todayExpenseSum += tx.amount;
          todayExpenseEntries += 1;
        }
      }
    });

    return {
      incomeSum,
      expenseSum,
      balance: incomeSum - expenseSum,
      todayExpenseSum,
      todayExpenseEntries
    };
  }

  function buildCategoryTotals(expenses) {
    const categoryTotals = {};
    expenses.forEach((tx) => {
      categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
    });

    const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
    return {
      labels: sortedCategories.map(([cat]) => cat),
      values: sortedCategories.map(([, total]) => total)
    };
  }

  function buildDailyTotals(expenses) {
    const dailyTotals = {};
    expenses.forEach((tx) => {
      dailyTotals[tx.date] = (dailyTotals[tx.date] || 0) + tx.amount;
    });

    const sortedDates = Object.keys(dailyTotals).sort((a, b) => a.localeCompare(b));
    return {
      dates: sortedDates,
      values: sortedDates.map((d) => dailyTotals[d])
    };
  }

  global.AppLogic = {
    getCategoriesForType,
    ensureCategoryExists,
    addCustomCategory,
    saveTransaction,
    deleteTransactionById,
    getAvailableMonths,
    getFilteredTransactions,
    calculateDashboardMetrics,
    buildCategoryTotals,
    buildDailyTotals
  };
})(window);
