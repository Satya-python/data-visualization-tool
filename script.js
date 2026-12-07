const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD"
});

const localFinanceCsv = `month,income,expense,savings
January,310,478,-168
February,692,2055,-1363
March,487,1186,-699
April,4112,3153,959
May,3409,226,3183
June,2700,843,1857
July,2951,3914,-963
August,1141,4394,-3253
September,1691,4842,-3151
October,1627,4214,-2587
November,522,1823,-1301
December,1488,1359,129`;

const rows = document.getElementById("month-rows");
const incomeTotal = document.getElementById("total-income");
const expenseTotal = document.getElementById("total-expenses");
const netBalance = document.getElementById("net-balance");
const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const dataPanel = document.getElementById("data-panel");
const chartPanel = document.getElementById("chart-panel");
const chartFallback = document.getElementById("chart-fallback");
const uploadButton = document.getElementById("upload-button");
const filePicker = document.getElementById("file-picker");
const uploadStatus = document.getElementById("upload-status");
const downloadButton = document.getElementById("download-chart");
const usernameForm = document.getElementById("username-form");
const usernameInput = document.getElementById("username");
const usernameStatus = document.getElementById("username-status");

let chart;

usernameForm.addEventListener("submit", (event) => {
  event.preventDefault();
  usernameStatus.textContent = "Username meets the requirements.";
});
usernameInput.addEventListener("input", () => {
  usernameStatus.textContent = "";
});

uploadButton.addEventListener("click", () => filePicker.click());
filePicker.addEventListener("change", async () => {
  const [file] = filePicker.files;
  if (!file) return;

  if (file.name.toLowerCase().endsWith(".csv")) {
    try {
      showFinanceData(await file.text(), file.name);
    } catch (error) {
      uploadStatus.textContent = `Could not import ${file.name}: ${error.message}`;
    }
    return;
  }

  uploadStatus.textContent = `${file.name} selected. PDF and Excel files are not imported.`;
});

downloadButton.addEventListener("click", () => {
  if (!chart) renderChart();
  if (!chart) return;

  const link = document.createElement("a");
  link.download = "bucks2bar-cash-flow.png";
  link.href = chart.canvas.toDataURL("image/png");
  document.body.appendChild(link);
  link.click();
  link.remove();
});

function showFinanceData(csvText, sourceName) {
  const records = parseFinanceCsv(csvText);

  records.forEach((record, index) => {
    document.querySelector(`input[name="income-${index}"]`).value = record.income;
    document.querySelector(`input[name="expenses-${index}"]`).value = record.expense;
  });

  updateTotals();
  uploadStatus.textContent = `Showing data from ${sourceName}.`;
}

function parseFinanceCsv(csvText) {
  const lines = csvText.trim().split(/\r?\n/);
  if (!lines[0]) {
    throw new Error("The CSV file is empty.");
  }

  const headers = lines[0].split(",").map((header) => header.trim().toLowerCase());
  const monthColumn = headers.indexOf("month");
  const incomeColumn = headers.indexOf("income");
  const expenseColumn = headers.indexOf("expense");
  if (monthColumn < 0 || incomeColumn < 0 || expenseColumn < 0) {
    throw new Error("CSV must include month, income, and expense columns.");
  }

  const records = new Map();
  lines.slice(1).forEach((line, lineIndex) => {
    if (!line.trim()) return;

    const values = line.split(",").map((value) => value.trim());
    const monthName = values[monthColumn];
    const monthIndex = months.findIndex(
      (month) => month.toLowerCase() === monthName.toLowerCase()
    );
    const income = Number(values[incomeColumn]);
    const expense = Number(values[expenseColumn]);

    if (monthIndex < 0 || !Number.isFinite(income) || !Number.isFinite(expense)) {
      throw new Error(`Invalid data on CSV row ${lineIndex + 2}.`);
    }
    if (records.has(monthIndex)) {
      throw new Error(`Duplicate month on CSV row ${lineIndex + 2}.`);
    }
    records.set(monthIndex, { income, expense });
  });

  if (records.size !== months.length) {
    throw new Error("CSV must contain exactly one row for each month.");
  }

  return months.map((_, index) => records.get(index));
}

async function loadFinanceCsv() {
  if (window.location.protocol === "file:") {
    showFinanceData(localFinanceCsv, "finances.csv");
    return;
  }

  try {
    const response = await fetch("finances.csv");
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}.`);
    }
    showFinanceData(await response.text(), "finances.csv");
  } catch (error) {
    uploadStatus.textContent = `Could not load finances.csv: ${error.message}`;
  }
}

function createRows() {
  const fragment = document.createDocumentFragment();

  months.forEach((month, index) => {
    const row = document.createElement("tr");
    const monthCell = document.createElement("th");
    monthCell.scope = "row";
    monthCell.textContent = month;
    row.appendChild(monthCell);

    ["income", "expenses"].forEach((type) => {
      const cell = document.createElement("td");
      const label = `${month} ${type}`;
      const wrapper = document.createElement("label");
      wrapper.className = "money-input";
      wrapper.setAttribute("aria-label", label);

      const prefix = document.createElement("span");
      prefix.setAttribute("aria-hidden", "true");
      prefix.textContent = "$";

      const input = document.createElement("input");
      input.type = "number";
      input.min = "0";
      input.step = "0.01";
      input.inputMode = "decimal";
      input.name = `${type}-${index}`;
      input.setAttribute("aria-label", label);
      input.dataset.type = type;
      input.dataset.month = String(index);

      wrapper.append(prefix, input);
      cell.appendChild(wrapper);
      row.appendChild(cell);
    });

    fragment.appendChild(row);
  });

  rows.appendChild(fragment);
}

function getValues(type) {
  return Array.from(document.querySelectorAll(`input[data-type="${type}"]`))
    .map((input) => input.value === "" ? 0 : Number(input.value));
}

function updateTotals() {
  const incomes = getValues("income");
  const expenses = getValues("expenses");
  const totalIncome = incomes.reduce((sum, amount) => sum + amount, 0);
  const totalExpenses = expenses.reduce((sum, amount) => sum + amount, 0);

  incomeTotal.textContent = currency.format(totalIncome);
  expenseTotal.textContent = currency.format(totalExpenses);
  netBalance.textContent = currency.format(totalIncome - totalExpenses);

  if (chart) {
    chart.data.datasets[0].data = incomes;
    chart.data.datasets[1].data = expenses;
    chart.update();
  }
}

function showPanel(selectedTab) {
  const showData = selectedTab.id === "data-tab";
  tabs.forEach((tab) => {
    const selected = tab === selectedTab;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
  dataPanel.hidden = !showData;
  chartPanel.hidden = showData;

  if (!showData) {
    renderChart();
  }
}

function renderChart() {
  if (chart) {
    chart.resize();
    return;
  }

  if (typeof Chart === "undefined") {
    chartFallback.hidden = false;
    return;
  }

  chart = new Chart(document.getElementById("cash-flow-chart"), {
    type: "bar",
    data: {
      labels: months.map((month) => month.slice(0, 3)),
      datasets: [
        {
          label: "Income",
          data: getValues("income"),
          backgroundColor: "#237a57",
          borderRadius: 4,
          maxBarThickness: 22
        },
        {
          label: "Expenses",
          data: getValues("expenses"),
          backgroundColor: "#e5a15e",
          borderRadius: 4,
          maxBarThickness: 22
        }
      ]
    },
    options: {
      maintainAspectRatio: false,
      responsive: true,
      interaction: { intersect: false, mode: "index" },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label(context) {
              return `${context.dataset.label}: ${currency.format(context.parsed.y)}`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { color: "#78827c", font: { size: 11 } }
        },
        y: {
          beginAtZero: true,
          border: { display: false, dash: [4, 4] },
          grid: { color: "#eef0ed" },
          ticks: {
            color: "#78827c",
            maxTicksLimit: 6,
            callback(value) {
              return currency.format(value);
            }
          }
        }
      }
    }
  });
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => showPanel(tab));
  tab.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const nextTab = tabs[(index + direction + tabs.length) % tabs.length];
    nextTab.focus();
    showPanel(nextTab);
  });
});

rows.addEventListener("input", updateTotals);
createRows();
updateTotals();
loadFinanceCsv();
