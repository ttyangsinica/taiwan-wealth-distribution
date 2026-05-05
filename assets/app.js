const colors = {
  navy: "#1f3556",
  teal: "#137c74",
  wine: "#9b2f45",
  gold: "#c38a2e",
  green: "#5c8f54",
  gray: "#8a96a3",
  rose: "#cf6d61",
};

const topLabels = {
  top10: "前 10%",
  top1: "前 1%",
  top01: "前 0.1%",
  top001: "前 0.01%",
};

const classLabels = {
  1: "後 50%",
  2: "P50-P90",
  3: "P90-P99",
  4: "P99-P99.9",
  5: "P99.9-P99.99",
  6: "前 0.01%",
};

const ageLabels = {
  0: "0-9",
  1: "10-19",
  2: "20-29",
  3: "30-39",
  4: "40-49",
  5: "50-59",
  6: "60-69",
  7: "70+",
};

const formatPct = (value, digits = 1) =>
  `${Number(value).toLocaleString("zh-TW", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`;

const formatNumber = (value, digits = 2) =>
  Number(value).toLocaleString("zh-TW", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

function byYear(records, yearKey = "year") {
  return [...new Set(records.map((d) => d[yearKey]))].sort((a, b) => a - b);
}

function makeChart(id, config) {
  return new Chart(document.getElementById(id), {
    ...config,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          labels: {
            usePointStyle: true,
            boxWidth: 8,
            color: "#304052",
            font: { family: "'Noto Sans TC', sans-serif" },
          },
        },
        tooltip: {
          backgroundColor: "#18212f",
          padding: 12,
          titleFont: { family: "'Noto Sans TC', sans-serif" },
          bodyFont: { family: "'Noto Sans TC', sans-serif" },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: "#5f6c7b", maxRotation: 0 },
        },
        y: {
          grid: { color: "rgba(216, 224, 232, 0.8)" },
          ticks: { color: "#5f6c7b" },
        },
      },
      ...config.options,
    },
  });
}

function topSeries(data, group) {
  return byYear(data.topShares)
    .map((year) => data.topShares.find((d) => d.year === year && d.group === group))
    .filter(Boolean)
    .map((d) => d.share);
}

function initMeta(data) {
  const { summary } = data;
  document.getElementById("versionLabel").textContent = summary.version;
  document.getElementById("updateLabel").textContent = summary.lastUpdated;
  document.getElementById("kpiTop10").textContent = formatPct(summary.top10LatestShare);
  document.getElementById("kpiTop1").textContent = formatPct(summary.top1LatestShare);
  document.getElementById("kpiTop001").textContent = formatPct(summary.top001LatestShare, 2);
  document.getElementById("kpiGini").textContent = formatNumber(summary.latestGini, 3);
}

function initHero(data) {
  const latestYear = data.summary.latestYear;
  const latest = data.topShares.filter((d) => d.year === latestYear);

  makeChart("heroChart", {
    type: "bar",
    data: {
      labels: ["前 10%", "前 1%", "前 0.1%", "前 0.01%"],
      datasets: [
        {
          label: `${latestYear} 財富佔比`,
          data: ["top10", "top1", "top01", "top001"].map(
            (group) => latest.find((d) => d.group === group)?.share ?? null,
          ),
          backgroundColor: [colors.navy, colors.teal, colors.wine, colors.gold],
          borderRadius: 6,
        },
      ],
    },
    options: {
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: { label: (ctx) => formatPct(ctx.parsed.y) },
        },
      },
      scales: {
        y: {
          min: 0,
          max: 80,
          ticks: { callback: (value) => `${value}%` },
        },
      },
    },
  });
}

function initTopShares(data) {
  const years = byYear(data.topShares);
  makeChart("topShareChart", {
    type: "line",
    data: {
      labels: years,
      datasets: [
        { group: "top10", color: colors.navy },
        { group: "top1", color: colors.teal },
        { group: "top01", color: colors.wine },
        { group: "top001", color: colors.gold },
      ].map(({ group, color }) => ({
        label: topLabels[group],
        data: topSeries(data, group),
        borderColor: color,
        backgroundColor: color,
        pointRadius: 2,
        tension: 0.25,
      })),
    },
    options: {
      plugins: {
        tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${formatPct(ctx.parsed.y)}` } },
      },
      scales: {
        y: { ticks: { callback: (value) => `${value}%` } },
      },
    },
  });
}

function initGini(data) {
  makeChart("giniChart", {
    type: "line",
    data: {
      labels: data.gini.map((d) => d.year),
      datasets: [
        {
          label: "整體吉尼係數",
          data: data.gini.map((d) => d.gini),
          borderColor: colors.wine,
          backgroundColor: colors.wine,
          pointRadius: 2,
          tension: 0.25,
        },
      ],
    },
    options: {
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (ctx) => formatNumber(ctx.parsed.y, 3) } },
      },
      scales: {
        y: { min: 0.78, max: 0.88 },
      },
    },
  });
}

function initAssets(data) {
  const select = document.getElementById("assetYear");
  const years = byYear(data.assetComposition);
  years.forEach((year) => select.add(new Option(year, year)));
  select.value = data.summary.latestYear;

  const chart = makeChart("assetChart", {
    type: "bar",
    data: { labels: [], datasets: [] },
    options: {
      plugins: {
        tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${formatNumber(ctx.parsed.y)} 百萬元` } },
      },
      scales: {
        x: { stacked: true },
        y: { stacked: true },
      },
    },
  });

  function render(year) {
    const rows = data.assetComposition
      .filter((d) => d.year === Number(year))
      .sort((a, b) => a.class - b.class);
    chart.data.labels = rows.map((d) => classLabels[d.class]);
    chart.data.datasets = [
      ["房地產淨值", "realEstateNet", colors.navy],
      ["存款", "deposits", colors.teal],
      ["上市櫃股票", "listedStocks", colors.wine],
      ["非上市股票", "privateStocks", colors.gold],
      ["間接上市股票", "indirectListedStocks", colors.green],
      ["間接非上市股票", "indirectPrivateStocks", colors.rose],
      ["負債", "debt", colors.gray],
    ].map(([label, key, color]) => ({
      label,
      data: rows.map((d) => d[key]),
      backgroundColor: color,
      borderRadius: 3,
    }));
    chart.update();
  }

  select.addEventListener("change", () => render(select.value));
  render(select.value);
}

function initAge(data) {
  const select = document.getElementById("ageYear");
  const years = byYear(data.ageWealth);
  years.forEach((year) => select.add(new Option(year, year)));
  select.value = data.summary.latestYear;

  const chart = makeChart("ageChart", {
    type: "bar",
    data: { labels: [], datasets: [] },
    options: {
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (ctx) => `${formatNumber(ctx.parsed.y)} 百萬元` } },
      },
    },
  });

  function render(year) {
    const rows = data.ageWealth
      .filter((d) => d.year === Number(year))
      .sort((a, b) => a.ageGroup - b.ageGroup);
    chart.data.labels = rows.map((d) => ageLabels[d.ageGroup]);
    chart.data.datasets = [
      {
        label: "平均財富",
        data: rows.map((d) => d.averageWealth),
        backgroundColor: colors.teal,
        borderRadius: 5,
      },
    ];
    chart.update();
  }

  select.addEventListener("change", () => render(select.value));
  render(select.value);
}

function initGrowth(data) {
  const rows = data.growth
    .filter((d) => d.age >= 20 && d.age <= 100 && d.wealthGrowth2023v2004 !== null)
    .sort((a, b) => a.age - b.age);
  makeChart("growthChart", {
    type: "line",
    data: {
      labels: rows.map((d) => d.age),
      datasets: [
        {
          label: "2023 vs 2004",
          data: rows.map((d) => d.wealthGrowth2023v2004),
          borderColor: colors.gold,
          backgroundColor: colors.gold,
          pointRadius: 0,
          tension: 0.18,
        },
      ],
    },
    options: {
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (ctx) => formatPct(ctx.parsed.y) } },
      },
      scales: {
        x: { title: { display: true, text: "2023 年個人年齡" } },
        y: { ticks: { callback: (value) => `${value}%` } },
      },
    },
  });
}

async function boot() {
  const response = await fetch("data/wealth.json");
  const data = await response.json();
  initMeta(data);
  initHero(data);
  initTopShares(data);
  initGini(data);
  initAssets(data);
  initAge(data);
  initGrowth(data);
}

boot().catch((error) => {
  document.body.insertAdjacentHTML(
    "afterbegin",
    `<div style="padding:12px 20px;background:#9b2f45;color:white">資料載入失敗：${error.message}</div>`,
  );
});
