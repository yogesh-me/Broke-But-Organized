/* =========================================================================
   CHART.JS RENDERING: CATEGORY PIE CHART + DAILY EXPENSE LINE CHART
   ========================================================================= */
(function (global) {
  "use strict";

  const {
    PIE_COLORS,
    state,
    formatINR,
    formatReadableDate,
    formatCompactDate
  } = global.AppState;

  const { buildCategoryTotals, buildDailyTotals } = global.AppLogic;

  function renderPieLegend(pieLegendEl, labels, values) {
    pieLegendEl.innerHTML = "";
    labels.forEach((label, index) => {
      const row = document.createElement("div");
      row.className = "pie-legend-row";

      const dot = document.createElement("span");
      dot.className = "pie-dot";
      dot.style.backgroundColor = PIE_COLORS[index % PIE_COLORS.length];

      const nameSpan = document.createElement("span");
      nameSpan.className = "pie-cat-name";
      nameSpan.textContent = label;

      const amountBold = document.createElement("b");
      amountBold.className = "pie-cat-amount tabular";
      amountBold.textContent = formatINR(values[index]);

      row.appendChild(dot);
      row.appendChild(nameSpan);
      row.appendChild(amountBold);
      pieLegendEl.appendChild(row);
    });
  }

  function renderCharts(dom, filteredTransactions, filtersOn) {
    const expenses = filteredTransactions.filter((tx) => tx.type === "expense");
    const chartAvailable = typeof global.Chart !== "undefined";

    dom.lineFilterPill.hidden = !filtersOn;
    dom.pieFilterPill.hidden = !filtersOn;

    if (state.pieChartInstance) {
      state.pieChartInstance.destroy();
      state.pieChartInstance = null;
    }
    if (state.lineChartInstance) {
      state.lineChartInstance.destroy();
      state.lineChartInstance = null;
    }

    if (!chartAvailable) {
      dom.pieContent.hidden = true;
      dom.pieEmpty.hidden = false;
      dom.pieEmptyText.textContent = "Charts require internet to load Chart.js";

      dom.lineCanvas.hidden = true;
      dom.lineEmpty.hidden = false;
      dom.lineEmptyText.textContent = "Charts require internet to load Chart.js";
      return;
    }

    if (expenses.length === 0) {
      const emptyMsg = filtersOn ? "No expense data matches these filters" : "No data yet";

      dom.pieContent.hidden = true;
      dom.pieEmpty.hidden = false;
      dom.pieEmptyText.textContent = emptyMsg;
      dom.pieLegend.innerHTML = "";

      dom.lineCanvas.hidden = true;
      dom.lineEmpty.hidden = false;
      dom.lineEmptyText.textContent = emptyMsg;
      return;
    }

    dom.pieContent.hidden = false;
    dom.pieEmpty.hidden = true;
    dom.lineCanvas.hidden = false;
    dom.lineEmpty.hidden = true;

    const rootStyles = global.getComputedStyle(document.documentElement);
    const cardSurfaceColor = rootStyles.getPropertyValue("--bg-surface").trim() || "#ffffff";
    const heroLineColor = rootStyles.getPropertyValue("--hero-line").trim() || "#3b4bdb";
    const heroTickColor = rootStyles.getPropertyValue("--text-secondary").trim() || "#404040";

    // 1. Category-wise Pie Chart + Custom Side Legend
    const { labels: pieLabels, values: pieValues } = buildCategoryTotals(expenses);
    const totalExpenseForPie = pieValues.reduce((sum, val) => sum + val, 0);

    renderPieLegend(dom.pieLegend, pieLabels, pieValues);

    state.pieChartInstance = new global.Chart(dom.pieCanvas, {
      type: "pie",
      data: {
        labels: pieLabels,
        datasets: [
          {
            data: pieValues,
            backgroundColor: pieLabels.map((_, idx) => PIE_COLORS[idx % PIE_COLORS.length]),
            borderColor: cardSurfaceColor,
            borderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            callbacks: {
              label(context) {
                const val = context.parsed || 0;
                const pct = totalExpenseForPie > 0
                  ? ((val / totalExpenseForPie) * 100).toFixed(1)
                  : "0.0";
                return ` ${context.label}: ${formatINR(val)} (${pct}%)`;
              }
            }
          }
        }
      }
    });

    // 2. Day-by-Day Expense Trend Line Chart (inside Hero Panel, solid line with zero grid lines or gradients)
    const { dates: sortedDates, values: lineValues } = buildDailyTotals(expenses);
    const lineLabels = sortedDates.map((d) => formatCompactDate(d));

    state.lineChartInstance = new global.Chart(dom.lineCanvas, {
      type: "line",
      data: {
        labels: lineLabels,
        datasets: [
          {
            label: "Daily Expense (₹)",
            data: lineValues,
            borderColor: heroLineColor,
            backgroundColor: heroLineColor,
            borderWidth: 3,
            pointRadius: 4.5,
            pointHoverRadius: 6.5,
            pointBackgroundColor: cardSurfaceColor,
            pointBorderColor: heroLineColor,
            pointBorderWidth: 2.5,
            fill: false,
            tension: 0.25
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            callbacks: {
              title(items) {
                const idx = items[0]?.dataIndex ?? 0;
                return formatReadableDate(sortedDates[idx]);
              },
              label(context) {
                return ` Expense: ${formatINR(context.parsed.y)}`;
              }
            }
          }
        },
        scales: {
          x: {
            offset: true,
            ticks: {
              color: heroTickColor,
              maxRotation: 0,
              autoSkip: true
            },
            grid: {
              display: false,
              drawTicks: false
            },
            border: {
              display: false
            }
          },
          y: {
            position: "right",
            beginAtZero: true,
            ticks: {
              color: heroTickColor,
              callback(value) {
                return formatINR(value, false);
              }
            },
            grid: {
              display: false,
              drawTicks: false
            },
            border: {
              display: false
            }
          }
        }
      }
    });
  }

  global.AppCharts = {
    renderCharts
  };
})(window);
