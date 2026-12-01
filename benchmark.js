"use strict";

const { datasets, metrics, main } = STIER_DATA;

const selected = { dataset: 0, metric: 0 };
const chartTitle = document.getElementById("chart-title");
const chartNote = document.getElementById("chart-note");
const mainRanking = document.getElementById("ranking");
const mainAxis = document.getElementById("axis-ticks");
const scoreDisplay = document.getElementById("selected-score");
const datasetDisplay = document.getElementById("selected-dataset");
const contextDisplay = document.getElementById("selected-context");
const profile = document.getElementById("profile");
const isSTIER = (name) => /\bstier\b|\bours\b/i.test(name);
const number = new Intl.NumberFormat("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const format = (value) => Number.isFinite(value) ? number.format(value) : "—";
const direction = (metric) => metric.lower ? "Lower is better" : "Higher is better";

function element(tag, content, className) {
  const item = document.createElement(tag);
  if (content !== undefined) item.textContent = content;
  if (className) item.className = className;
  return item;
}

function rankRows(rows, metric) {
  const sign = metric.lower ? 1 : -1;
  return [...rows].sort((a, b) => {
    if (!Number.isFinite(a.value)) return Number.isFinite(b.value) ? 1 : 0;
    if (!Number.isFinite(b.value)) return -1;
    return sign * (a.value - b.value);
  });
}

function axisMaximum(rows, metric) {
  if (metric.unit === "%") return 100;
  const max = Math.max(1, ...rows.filter((row) => Number.isFinite(row.value)).map((row) => row.value));
  const magnitude = 10 ** Math.floor(Math.log10(max / 4));
  return 4 * Math.ceil(max / (4 * magnitude)) * magnitude;
}

function renderRanking(container, axis, rows, metric) {
  const maximum = axisMaximum(rows, metric);
  const groups = rows.map((row) => {
    const item = element("li", undefined, row.highlight ? "rank-row stier" : "rank-row");
    const label = element("span", row.name, "rank-name");
    const track = element("span", undefined, "bar-track");
    track.setAttribute("aria-hidden", "true");
    const result = element("span", format(row.value), "rank-value");
    if (Number.isFinite(row.value)) {
      const bar = element("span", undefined, "bar");
      bar.style.setProperty("--size", row.value / maximum * 100 + "%");
      track.append(bar);
    } else {
      result.classList.add("unreported");
      result.setAttribute("aria-label", "Unreported");
    }
    item.append(label, track, result);
    return item;
  });
  container.replaceChildren(...groups);
  axis.replaceChildren(...[0, 1, 2, 3, 4].map((division) =>
    element("span", Number((division * maximum / 4).toFixed(3)))
  ));
}

function renderMain() {
  const metric = metrics[selected.metric];
  const dataset = datasets[selected.dataset];
  const rows = rankRows(main.map((method) => ({
    name: method.name,
    value: method.values[selected.dataset][selected.metric],
    highlight: isSTIER(method.name)
  })), metric);
  chartTitle.textContent = dataset + " · " + metric.name;
  chartNote.textContent = direction(metric) + " · " + metric.unit + " · Zero-based axis";
  renderRanking(mainRanking, mainAxis, rows, metric);
  const stier = rows.find((row) => row.highlight);
  const bestBaseline = rows.find((row) => !row.highlight && Number.isFinite(row.value));
  scoreDisplay.replaceChildren(document.createTextNode(format(stier.value) + " "), element("small", metric.unit));
  datasetDisplay.textContent = dataset + " · " + metric.short;
  if (bestBaseline && Number.isFinite(stier.value)) {
    const gain = metric.lower ? bestBaseline.value - stier.value : stier.value - bestBaseline.value;
    if (gain > 0 && metric.lower && bestBaseline.value > 0) {
      contextDisplay.textContent = (100 * gain / bestBaseline.value).toFixed(1) +
        "% lower than " + bestBaseline.name + ", the strongest baseline (" + format(bestBaseline.value) + " " + metric.unit + ").";
    } else if (gain > 0 && metric.unit === "%") {
      contextDisplay.textContent = gain.toFixed(2) + " percentage points above " + bestBaseline.name +
        ", the strongest baseline.";
    } else {
      contextDisplay.textContent = bestBaseline.name + " leads the baselines at " + format(bestBaseline.value) +
        " " + metric.unit + ".";
    }
  } else {
    contextDisplay.textContent = "The paper reports no matched baseline value for this metric.";
  }
  const stierValues = main.find((method) => isSTIER(method.name)).values[selected.dataset];
  profile.replaceChildren(...metrics.map((item, index) => {
    const row = element("div");
    row.append(element("dt", item.short), element("dd", format(stierValues[index]) + " " + item.unit));
    return row;
  }));
}

function syncSelection() {
  for (const key of ["dataset", "metric"]) {
    document.getElementById(key + "-switch").querySelectorAll("button").forEach((button, index) => {
      button.setAttribute("aria-pressed", String(index === selected[key]));
    });
  }
  renderMain();
}

function setupSwitch(container, labels, key) {
  const choices = labels.map((label, index) => {
    const control = element("button", label);
    control.type = "button";
    control.setAttribute("aria-pressed", String(index === selected[key]));
    control.addEventListener("click", () => {
      selected[key] = index;
      syncSelection();
    });
    return control;
  });
  container.append(...choices);
}

setupSwitch(document.getElementById("dataset-switch"), datasets, "dataset");
setupSwitch(document.getElementById("metric-switch"), metrics.map((metric) => metric.short), "metric");
renderMain();
const stierMethod = main.find((method) => isSTIER(method.name));
const absoluteError = metrics[0];
const summaries = datasets.map((name, index) => ({
  name,
  stier: { name: "STIER", value: stierMethod.values[index][0], highlight: true },
  baseline: rankRows(main.filter((method) => method !== stierMethod).map((method) => ({
    name: method.name,
    value: method.values[index][0]
  })), absoluteError)[0]
}));
const summaryMaximum = axisMaximum(summaries.flatMap(({ stier, baseline }) => [stier, baseline]), absoluteError);
const benchmarkExplorer = document.getElementById("benchmark-explorer");
document.getElementById("hero-scores").replaceChildren(...summaries.map(({ name, stier, baseline }, index) => {
  const card = element("a");
  card.href = "#benchmark-explorer";
  const comparison = (row) => {
    const line = element("span", undefined, row.highlight ? "summary-row stier" : "summary-row");
    const label = element("span", row.name, "summary-label");
    const value = element("strong", format(row.value));
    const track = element("span", undefined, "summary-track");
    track.setAttribute("aria-hidden", "true");
    const bar = element("span", undefined, "bar");
    bar.style.setProperty("--size", row.value / summaryMaximum * 100 + "%");
    track.append(bar);
    line.append(label, value, track);
    return line;
  };
  card.append(
    element("strong", name, "summary-dataset"),
    comparison(stier),
    comparison(baseline)
  );
  card.addEventListener("click", () => {
    selected.dataset = index;
    selected.metric = 0;
    syncSelection();
    benchmarkExplorer.open = true;
  });
  return card;
}));
