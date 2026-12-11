/* =========================================================================
   UI CONTROLLER: DOM REFERENCES, THEME, FORMS, FILTERS & INITIALIZATION
   ========================================================================= */
(function (global) {
  "use strict";

  const {
    STORAGE_KEYS,
    CUSTOM_CATEGORY_TRIGGER,
    state,
    writeToStorage,
    loadSavedState,
    getTodayDateString,
    formatINR,
    formatReadableDate,
    formatMonthLabel
  } = global.AppState;

  const {
    getCategoriesForType,
    ensureCategoryExists,
    addCustomCategory,
    saveTransaction,
    deleteTransactionById,
    getAvailableMonths,
    getFilteredTransactions,
    calculateDashboardMetrics
  } = global.AppLogic;

  const { renderCharts } = global.AppCharts;

  const dom = {
    themeToggle: document.getElementById("theme-toggle"),
    themeIcon: document.getElementById("theme-icon"),
    themeLabel: document.getElementById("theme-label"),

    totalBalance: document.getElementById("total-balance"),
    totalIncome: document.getElementById("total-income"),
    totalExpense: document.getElementById("total-expense"),
    todayExpense: document.getElementById("today-expense"),
    todayCount: document.getElementById("today-count"),

    formHeading: document.getElementById("form-heading"),
    editBanner: document.getElementById("edit-banner"),
    cancelEditTop: document.getElementById("cancel-edit-top"),
    form: document.getElementById("transaction-form"),
    typeExpenseRadio: document.getElementById("type-expense"),
    typeIncomeRadio: document.getElementById("type-income"),
    amountInput: document.getElementById("tx-amount"),
    categorySelect: document.getElementById("tx-category"),
    dateInput: document.getElementById("tx-date"),
    noteInput: document.getElementById("tx-note"),
    formError: document.getElementById("form-error"),
    submitBtn: document.getElementById("submit-btn"),
    cancelEditBtn: document.getElementById("cancel-edit-btn"),

    toggleCustomCatBtn: document.getElementById("toggle-custom-cat"),
    customCatBox: document.getElementById("custom-cat-box"),
    customCatTypeLabel: document.getElementById("custom-cat-type-label"),
    customCatInput: document.getElementById("custom-cat-input"),
    saveCustomCatBtn: document.getElementById("save-custom-cat"),
    cancelCustomCatBtn: document.getElementById("cancel-custom-cat"),
    customCatFeedback: document.getElementById("custom-cat-feedback"),

    filterMonth: document.getElementById("filter-month"),
    filterCategory: document.getElementById("filter-category"),
    filterFrom: document.getElementById("filter-from"),
    filterTo: document.getElementById("filter-to"),
    clearFiltersBtn: document.getElementById("clear-filters-btn"),
    filterStatus: document.getElementById("filter-status"),

    lineFilterPill: document.getElementById("line-filter-pill"),
    lineCanvas: document.getElementById("daily-line-chart"),
    lineEmpty: document.getElementById("line-empty"),
    lineEmptyText: document.getElementById("line-empty-text"),

    pieFilterPill: document.getElementById("pie-filter-pill"),
    pieContent: document.getElementById("pie-content"),
    pieCanvas: document.getElementById("category-pie-chart"),
    pieLegend: document.getElementById("pie-legend"),
    pieEmpty: document.getElementById("pie-empty"),
    pieEmptyText: document.getElementById("pie-empty-text"),

    txList: document.getElementById("transaction-list"),
    txCountBadge: document.getElementById("tx-count-badge"),
    listEmpty: document.getElementById("list-empty"),
    listEmptyTitle: document.getElementById("list-empty-title"),
    listEmptySubtitle: document.getElementById("list-empty-subtitle"),

    deleteDialog: document.getElementById("delete-dialog"),
    deleteDialogText: document.getElementById("delete-dialog-text"),
    confirmDeleteCancel: document.getElementById("confirm-delete-cancel"),
    confirmDeleteYes: document.getElementById("confirm-delete-yes")
  };

  /* =========================================================================
     THEME MANAGEMENT (LIGHT & DARK MODE)
     ========================================================================= */
  function getSunIconSvg() {
    return `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="4"></circle>
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>
      </svg>
    `;
  }

  function getMoonIconSvg() {
    return `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
      </svg>
    `;
  }

  function applyTheme(theme) {
    state.currentTheme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.currentTheme);

    const isDark = state.currentTheme === "dark";
    dom.themeIcon.innerHTML = isDark ? getSunIconSvg() : getMoonIconSvg();
    dom.themeLabel.textContent = isDark ? "Light" : "Dark";
    dom.themeToggle.setAttribute("aria-pressed", String(isDark));
    dom.themeToggle.setAttribute(
      "aria-label",
      isDark ? "Switch to light theme" : "Switch to dark theme"
    );
  }

  function toggleTheme() {
    const nextTheme = state.currentTheme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    writeToStorage(STORAGE_KEYS.theme, nextTheme);
    updateFilteredViews();
  }

  /* =========================================================================
     CATEGORY & FILTER SELECT RENDERING
     ========================================================================= */
  function getSelectedFormType() {
    return dom.typeIncomeRadio.checked ? "income" : "expense";
  }

  function populateFormCategorySelect(selectedCategory = "") {
    const type = getSelectedFormType();
    const categories = getCategoriesForType(type);

    dom.categorySelect.innerHTML = "";

    categories.forEach((category) => {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      dom.categorySelect.appendChild(option);
    });

    const addCustomOption = document.createElement("option");
    addCustomOption.value = CUSTOM_CATEGORY_TRIGGER;
    addCustomOption.textContent = "+ Add custom category…";
    dom.categorySelect.appendChild(addCustomOption);

    if (selectedCategory && categories.includes(selectedCategory)) {
      dom.categorySelect.value = selectedCategory;
    }

    state.lastValidCategory = dom.categorySelect.value;
    dom.customCatTypeLabel.textContent = type === "income" ? "Income" : "Expense";
  }

  function populateFilterCategorySelect() {
    const previousValue = dom.filterCategory.value;
    dom.filterCategory.innerHTML = "";

    const allOption = document.createElement("option");
    allOption.value = "";
    allOption.textContent = "All categories";
    dom.filterCategory.appendChild(allOption);

    const groups = [
      { label: "Expense Categories", type: "expense", items: getCategoriesForType("expense") },
      { label: "Income Categories", type: "income", items: getCategoriesForType("income") }
    ];

    groups.forEach((group) => {
      const optgroup = document.createElement("optgroup");
      optgroup.label = group.label;

      group.items.forEach((category) => {
        const option = document.createElement("option");
        option.value = `${group.type}::${category}`;
        option.textContent = category;
        optgroup.appendChild(option);
      });

      dom.filterCategory.appendChild(optgroup);
    });

    const stillExists = Array.from(dom.filterCategory.options).some(
      (opt) => opt.value === previousValue
    );
    dom.filterCategory.value = stillExists ? previousValue : "";
  }

  function populateFilterMonthSelect() {
    const previousValue = dom.filterMonth.value;
    const sortedMonths = getAvailableMonths();

    dom.filterMonth.innerHTML = "";
    const allOption = document.createElement("option");
    allOption.value = "";
    allOption.textContent = "All months";
    dom.filterMonth.appendChild(allOption);

    sortedMonths.forEach((monthKey) => {
      const option = document.createElement("option");
      option.value = monthKey;
      option.textContent = formatMonthLabel(monthKey);
      dom.filterMonth.appendChild(option);
    });

    dom.filterMonth.value = sortedMonths.includes(previousValue) ? previousValue : "";
  }

  /* =========================================================================
     CUSTOM CATEGORY BOX HANDLERS
     ========================================================================= */
  function openCustomCategoryBox() {
    dom.customCatBox.hidden = false;
    dom.customCatFeedback.hidden = true;
    dom.customCatInput.value = "";
    dom.customCatInput.focus();
  }

  function closeCustomCategoryBox() {
    dom.customCatBox.hidden = true;
    dom.customCatFeedback.hidden = true;
    dom.customCatInput.value = "";
  }

  function showCustomCategoryFeedback(message, isError) {
    dom.customCatFeedback.textContent = message;
    dom.customCatFeedback.className = isError
      ? "form-feedback feedback-error"
      : "form-feedback feedback-success";
    dom.customCatFeedback.hidden = false;
  }

  function handleSaveCustomCategory() {
    const type = getSelectedFormType();
    const result = addCustomCategory(type, dom.customCatInput.value);

    if (!result.ok) {
      showCustomCategoryFeedback(result.error, true);
      dom.customCatInput.focus();
      return;
    }

    populateFormCategorySelect(result.name);
    populateFilterCategorySelect();
    dom.customCatInput.value = "";
    showCustomCategoryFeedback(`Added "${result.name}" to ${type} categories.`, false);
  }

  /* =========================================================================
     FORM VALIDATION, ADD, EDIT & DELETE HANDLERS
     ========================================================================= */
  function clearFormError() {
    dom.formError.textContent = "";
    dom.formError.hidden = true;
    dom.amountInput.classList.remove("input-invalid");
    dom.categorySelect.classList.remove("input-invalid");
    dom.dateInput.classList.remove("input-invalid");
  }

  function showFormError(message, invalidElement) {
    dom.formError.textContent = message;
    dom.formError.hidden = false;
    if (invalidElement) {
      invalidElement.classList.add("input-invalid");
      invalidElement.focus();
    }
  }

  function resetFormToAddMode() {
    state.editingId = null;
    dom.formHeading.textContent = "Add transaction";
    dom.submitBtn.textContent = "Add transaction";
    dom.editBanner.hidden = true;
    dom.cancelEditBtn.hidden = true;

    dom.typeExpenseRadio.checked = true;
    dom.amountInput.value = "";
    dom.dateInput.value = getTodayDateString();
    dom.noteInput.value = "";
    populateFormCategorySelect();
    closeCustomCategoryBox();
    clearFormError();
  }

  function startEditTransaction(id) {
    const tx = state.transactions.find((item) => item.id === id);
    if (!tx) {
      return;
    }

    state.editingId = tx.id;
    dom.formHeading.textContent = "Edit transaction";
    dom.submitBtn.textContent = "Save changes";
    dom.editBanner.hidden = false;
    dom.cancelEditBtn.hidden = false;

    if (tx.type === "income") {
      dom.typeIncomeRadio.checked = true;
    } else {
      dom.typeExpenseRadio.checked = true;
    }

    if (ensureCategoryExists(tx.type, tx.category)) {
      populateFilterCategorySelect();
    }

    populateFormCategorySelect(tx.category);
    dom.amountInput.value = tx.amount;
    dom.dateInput.value = tx.date;
    dom.noteInput.value = tx.note || "";
    clearFormError();

    dom.form.scrollIntoView({ behavior: "smooth", block: "nearest" });
    dom.amountInput.focus();
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    clearFormError();

    const type = getSelectedFormType();
    const rawAmount = dom.amountInput.value.trim();
    const amount = Number(rawAmount);
    const category = dom.categorySelect.value.trim();
    const date = dom.dateInput.value.trim();
    const note = dom.noteInput.value.trim();

    if (!rawAmount || Number.isNaN(amount) || amount <= 0) {
      showFormError("Please enter a valid amount greater than ₹0.", dom.amountInput);
      return;
    }

    if (!category || category === CUSTOM_CATEGORY_TRIGGER) {
      showFormError("Please choose a valid category.", dom.categorySelect);
      return;
    }

    if (!date) {
      showFormError("Please choose a valid date.", dom.dateInput);
      return;
    }

    saveTransaction({ type, amount, category, date, note });
    resetFormToAddMode();
    refreshApp();
  }

  function requestDeleteTransaction(id) {
    const tx = state.transactions.find((item) => item.id === id);
    if (!tx) {
      return;
    }

    state.pendingDeleteId = id;
    dom.deleteDialogText.textContent =
      `Delete ${tx.type} "${tx.category}" of ${formatINR(tx.amount)} on ${formatReadableDate(tx.date)}?`;

    if (typeof dom.deleteDialog.showModal === "function") {
      dom.deleteDialog.showModal();
    } else if (global.confirm(dom.deleteDialogText.textContent)) {
      confirmDeleteTransaction();
    }
  }

  function confirmDeleteTransaction() {
    if (!state.pendingDeleteId) {
      return;
    }

    const deletedId = state.pendingDeleteId;
    deleteTransactionById(deletedId);

    if (state.editingId === deletedId) {
      resetFormToAddMode();
    }

    state.pendingDeleteId = null;
    if (dom.deleteDialog.open) {
      dom.deleteDialog.close();
    }
    refreshApp();
  }

  /* =========================================================================
     DASHBOARD & TRANSACTION LIST RENDERING
     ========================================================================= */
  function readFilterState() {
    return {
      monthFilter: dom.filterMonth.value,
      categoryFilter: dom.filterCategory.value,
      fromDate: dom.filterFrom.value,
      toDate: dom.filterTo.value
    };
  }

  function hasActiveFilters() {
    const f = readFilterState();
    return Boolean(f.monthFilter || f.categoryFilter || f.fromDate || f.toDate);
  }

  function clearAllFilters() {
    dom.filterMonth.value = "";
    dom.filterCategory.value = "";
    dom.filterFrom.value = "";
    dom.filterTo.value = "";
    updateFilteredViews();
  }

  function renderDashboard() {
    const {
      incomeSum,
      expenseSum,
      balance,
      todayExpenseSum,
      todayExpenseEntries
    } = calculateDashboardMetrics();

    dom.totalBalance.textContent = formatINR(balance);
    dom.totalBalance.classList.remove("balance-positive", "balance-negative", "balance-neutral");
    if (balance > 0) {
      dom.totalBalance.classList.add("balance-positive");
    } else if (balance < 0) {
      dom.totalBalance.classList.add("balance-negative");
    } else {
      dom.totalBalance.classList.add("balance-neutral");
    }

    dom.totalIncome.textContent = formatINR(incomeSum);
    dom.totalExpense.textContent = formatINR(expenseSum);
    dom.todayExpense.textContent = formatINR(todayExpenseSum);

    if (todayExpenseEntries === 0) {
      dom.todayCount.textContent = "No entries today";
    } else if (todayExpenseEntries === 1) {
      dom.todayCount.textContent = "1 expense entry today";
    } else {
      dom.todayCount.textContent = `${todayExpenseEntries} expense entries today`;
    }
  }

  function renderTransactionList(filteredTransactions) {
    dom.txList.innerHTML = "";

    const count = filteredTransactions.length;
    const filtersOn = hasActiveFilters();
    dom.txCountBadge.textContent = `${count} ${count === 1 ? "entry" : "entries"}`;

    if (filtersOn) {
      dom.filterStatus.textContent = `Showing ${count} of ${state.transactions.length} total entries.`;
    } else {
      dom.filterStatus.textContent = "";
    }

    dom.clearFiltersBtn.disabled = !filtersOn;

    if (count === 0) {
      dom.listEmpty.hidden = false;
      if (state.transactions.length === 0) {
        dom.listEmptyTitle.textContent = "No transactions yet";
        dom.listEmptySubtitle.textContent = "Add your first income or expense using the form.";
      } else {
        dom.listEmptyTitle.textContent = "No matching entries";
        dom.listEmptySubtitle.textContent = "Try adjusting or clearing your active filters.";
      }
      return;
    }

    dom.listEmpty.hidden = true;

    filteredTransactions.forEach((tx) => {
      const li = document.createElement("li");
      li.className = "tx-item";

      const dateCol = document.createElement("div");
      dateCol.className = "tx-date-col tabular";
      dateCol.textContent = formatReadableDate(tx.date);

      const mainDiv = document.createElement("div");
      mainDiv.className = "tx-main";

      const topMeta = document.createElement("div");
      topMeta.className = "tx-top-meta";

      const catSpan = document.createElement("span");
      catSpan.className = "tx-category";
      catSpan.textContent = tx.category;

      const badgeSpan = document.createElement("span");
      badgeSpan.className = `type-badge ${tx.type === "income" ? "badge-income" : "badge-expense"}`;
      badgeSpan.textContent = tx.type === "income" ? "Income" : "Expense";

      topMeta.appendChild(catSpan);
      topMeta.appendChild(badgeSpan);
      mainDiv.appendChild(topMeta);

      if (tx.note) {
        const noteDiv = document.createElement("div");
        noteDiv.className = "tx-note";
        noteDiv.textContent = tx.note;
        mainDiv.appendChild(noteDiv);
      }

      const rightDiv = document.createElement("div");
      rightDiv.className = "tx-right";

      const amountSpan = document.createElement("span");
      amountSpan.className = `tx-amount tabular ${tx.type === "income" ? "text-income" : "text-expense"}`;
      const sign = tx.type === "income" ? "+" : "−";
      amountSpan.textContent = `${sign}${formatINR(tx.amount)}`;

      const actionsDiv = document.createElement("div");
      actionsDiv.className = "tx-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-sm";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => startEditTransaction(tx.id));

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "btn btn-sm";
      deleteBtn.textContent = "Delete";
      deleteBtn.addEventListener("click", () => requestDeleteTransaction(tx.id));

      actionsDiv.appendChild(editBtn);
      actionsDiv.appendChild(deleteBtn);

      rightDiv.appendChild(amountSpan);
      rightDiv.appendChild(actionsDiv);

      li.appendChild(dateCol);
      li.appendChild(mainDiv);
      li.appendChild(rightDiv);
      dom.txList.appendChild(li);
    });
  }

  function updateFilteredViews() {
    const filtered = getFilteredTransactions(readFilterState());
    renderTransactionList(filtered);
    renderCharts(dom, filtered, hasActiveFilters());
  }

  function refreshApp() {
    populateFilterMonthSelect();
    renderDashboard();
    updateFilteredViews();
  }

  /* =========================================================================
     INITIALIZATION & EVENT LISTENERS
     ========================================================================= */
  function attachEventListeners() {
    dom.themeToggle.addEventListener("click", toggleTheme);

    dom.typeExpenseRadio.addEventListener("change", () => {
      populateFormCategorySelect();
      closeCustomCategoryBox();
    });
    dom.typeIncomeRadio.addEventListener("change", () => {
      populateFormCategorySelect();
      closeCustomCategoryBox();
    });

    dom.categorySelect.addEventListener("change", () => {
      if (dom.categorySelect.value === CUSTOM_CATEGORY_TRIGGER) {
        dom.categorySelect.value = state.lastValidCategory;
        openCustomCategoryBox();
      } else {
        state.lastValidCategory = dom.categorySelect.value;
      }
    });

    dom.toggleCustomCatBtn.addEventListener("click", () => {
      if (dom.customCatBox.hidden) {
        openCustomCategoryBox();
      } else {
        closeCustomCategoryBox();
      }
    });
    dom.saveCustomCatBtn.addEventListener("click", handleSaveCustomCategory);
    dom.cancelCustomCatBtn.addEventListener("click", closeCustomCategoryBox);
    dom.customCatInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        handleSaveCustomCategory();
      }
    });

    dom.form.addEventListener("submit", handleFormSubmit);
    dom.cancelEditBtn.addEventListener("click", resetFormToAddMode);
    dom.cancelEditTop.addEventListener("click", resetFormToAddMode);

    [dom.filterMonth, dom.filterCategory, dom.filterFrom, dom.filterTo].forEach((el) => {
      el.addEventListener("change", updateFilteredViews);
    });
    dom.clearFiltersBtn.addEventListener("click", clearAllFilters);

    dom.confirmDeleteCancel.addEventListener("click", () => {
      state.pendingDeleteId = null;
      dom.deleteDialog.close();
    });
    dom.confirmDeleteYes.addEventListener("click", confirmDeleteTransaction);
    dom.deleteDialog.addEventListener("click", (event) => {
      if (event.target === dom.deleteDialog) {
        state.pendingDeleteId = null;
        dom.deleteDialog.close();
      }
    });
  }

  function initApp() {
    loadSavedState();
    applyTheme(state.currentTheme);
    dom.dateInput.value = getTodayDateString();
    populateFormCategorySelect();
    populateFilterCategorySelect();
    attachEventListeners();
    refreshApp();
  }

  initApp();
})(window);
