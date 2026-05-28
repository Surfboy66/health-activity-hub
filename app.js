const STORE_KEY = "healthActivityHub.v1";

const blankState = {
  biometrics: [],
  activities: [],
  settings: {
    createdAt: new Date().toISOString(),
    schemaVersion: 1,
  },
};

const ACTIVITY_COLORS = {
  Walk: "#08766b",
  Run: "#d45f4a",
  Swim: "#2f80ed",
  Gym: "#7551a6",
  Cycle: "#b98224",
  Other: "#66747d",
};

let state = loadState();
let trendMode = "daily";
let bpDetailMode = "month";

const els = {
  currentDate: document.querySelector("#currentDate"),
  summaryGrid: document.querySelector("#summaryGrid"),
  todayTimeline: document.querySelector("#todayTimeline"),
  todayEntryCount: document.querySelector("#todayEntryCount"),
  biometricForm: document.querySelector("#biometricForm"),
  activityForm: document.querySelector("#activityForm"),
  biometricDate: document.querySelector("#biometricDate"),
  biometricTime: document.querySelector("#biometricTime"),
  activityDate: document.querySelector("#activityDate"),
  activityTime: document.querySelector("#activityTime"),
  biometricList: document.querySelector("#biometricList"),
  activityList: document.querySelector("#activityList"),
  weightChart: document.querySelector("#weightChart"),
  bloodPressureChart: document.querySelector("#bloodPressureChart"),
  heartRateChart: document.querySelector("#heartRateChart"),
  activityChart: document.querySelector("#activityChart"),
  activityDistanceChart: document.querySelector("#activityDistanceChart"),
  trendSummary: document.querySelector("#trendSummary"),
  trendRangeLabel: document.querySelector("#trendRangeLabel"),
  trendModes: document.querySelectorAll(".trend-mode"),
  bloodPressureTrendCard: document.querySelector("#bloodPressureTrendCard"),
  backToTrends: document.querySelector("#backToTrends"),
  addBloodPressureReading: document.querySelector("#addBloodPressureReading"),
  bpDetailModes: document.querySelectorAll(".bp-detail-mode"),
  bpSystolicRange: document.querySelector("#bpSystolicRange"),
  bpDiastolicRange: document.querySelector("#bpDiastolicRange"),
  bpDateRange: document.querySelector("#bpDateRange"),
  bpDetailChart: document.querySelector("#bpDetailChart"),
  exportJson: document.querySelector("#exportJson"),
  exportBiometrics: document.querySelector("#exportBiometrics"),
  exportActivities: document.querySelector("#exportActivities"),
  quickExport: document.querySelector("#quickExport"),
  importJson: document.querySelector("#importJson"),
  clearData: document.querySelector("#clearData"),
  storageStatus: document.querySelector("#storageStatus"),
  emptyTemplate: document.querySelector("#emptyTemplate"),
};

init();

function init() {
  const today = toDateInputValue(new Date());
  const now = toTimeInputValue(new Date());
  els.biometricDate.value = today;
  els.biometricTime.value = now;
  els.activityDate.value = today;
  els.activityTime.value = now;
  els.currentDate.textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => setView(tab.dataset.view));
  });
  els.trendModes.forEach((button) => {
    button.addEventListener("click", () => setTrendMode(button.dataset.trendMode));
  });
  els.bpDetailModes.forEach((button) => {
    button.addEventListener("click", () => setBloodPressureDetailMode(button.dataset.bpDetailMode));
  });
  els.bloodPressureTrendCard.addEventListener("click", showBloodPressureDetail);
  els.bloodPressureTrendCard.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      showBloodPressureDetail();
    }
  });
  els.backToTrends.addEventListener("click", () => setView("trends"));
  els.addBloodPressureReading.addEventListener("click", () => setView("biometrics"));

  els.biometricForm.addEventListener("submit", saveBiometric);
  els.activityForm.addEventListener("submit", saveActivity);
  els.exportJson.addEventListener("click", exportJson);
  els.quickExport.addEventListener("click", exportJson);
  els.exportBiometrics.addEventListener("click", () => exportCsv("biometrics"));
  els.exportActivities.addEventListener("click", () => exportCsv("activities"));
  els.importJson.addEventListener("change", importJson);
  els.clearData.addEventListener("click", clearData);

  render();
  registerServiceWorker();
}

function setTrendMode(mode) {
  trendMode = mode;
  renderCharts();
}

function setBloodPressureDetailMode(mode) {
  bpDetailMode = mode;
  renderBloodPressureDetail();
}

function showBloodPressureDetail() {
  setView("blood-pressure-detail");
  renderBloodPressureDetail();
}

function setView(viewName) {
  document.querySelectorAll(".view").forEach((view) => {
    view.classList.toggle("is-active", view.id === `view-${viewName}`);
  });
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.classList.toggle("is-active", tab.dataset.view === viewName);
  });
  document.body.classList.toggle("detail-view-open", viewName === "blood-pressure-detail");
}

function saveBiometric(event) {
  event.preventDefault();
  const data = new FormData(els.biometricForm);
  const record = {
    id: crypto.randomUUID(),
    date: data.get("date"),
    time: data.get("time"),
    weight: numberOrNull(data.get("weight")),
    systolic: numberOrNull(data.get("systolic")),
    diastolic: numberOrNull(data.get("diastolic")),
    heartRate: numberOrNull(data.get("heartRate")),
    createdAt: new Date().toISOString(),
  };

  if (!record.weight && !record.systolic && !record.diastolic && !record.heartRate) {
    showToast("Add at least one biometric value.");
    return;
  }

  state.biometrics.unshift(record);
  persist();
  els.biometricForm.reset();
  els.biometricDate.value = toDateInputValue(new Date());
  els.biometricTime.value = toTimeInputValue(new Date());
  render();
  showToast("Biometrics saved.");
}

function saveActivity(event) {
  event.preventDefault();
  const data = new FormData(els.activityForm);
  const record = {
    id: crypto.randomUUID(),
    date: data.get("date"),
    time: data.get("time"),
    type: data.get("type"),
    duration: numberOrNull(data.get("duration")),
    distance: numberOrNull(data.get("distance")),
    intensity: data.get("intensity"),
    note: cleanText(data.get("note")),
    createdAt: new Date().toISOString(),
  };

  if (!record.duration && !record.distance && !record.note) {
    showToast("Add duration, distance, or a note.");
    return;
  }

  state.activities.unshift(record);
  persist();
  els.activityForm.reset();
  els.activityDate.value = toDateInputValue(new Date());
  els.activityTime.value = toTimeInputValue(new Date());
  els.activityForm.querySelector('input[value="Walk"]').checked = true;
  els.activityForm.querySelector('select[name="intensity"]').value = "Moderate";
  render();
  showToast("Activity saved.");
}

function render() {
  state.biometrics.sort(sortNewest);
  state.activities.sort(sortNewest);
  renderSummary();
  renderToday();
  renderLists();
  renderCharts();
  els.storageStatus.textContent = `${state.biometrics.length + state.activities.length} records stored on this device`;
}

function renderSummary() {
  const latestWeight = state.biometrics.find((item) => item.weight);
  const latestBp = state.biometrics.find((item) => item.systolic && item.diastolic);
  const latestHr = state.biometrics.find((item) => item.heartRate);
  const today = toDateInputValue(new Date());
  const todaysActivities = state.activities.filter((item) => item.date === today);
  const todaysMinutes = state.activities
    .filter((item) => item.date === today)
    .reduce((sum, item) => sum + (item.duration || 0), 0);

  const cards = [
    {
      label: "Weight",
      value: latestWeight ? `${formatNumber(latestWeight.weight)} kg` : "-",
      meta: latestWeight ? formatDate(latestWeight.date) : "No reading",
      color: "var(--teal)",
    },
    {
      label: "Blood pressure",
      value: latestBp ? `${latestBp.systolic}/${latestBp.diastolic}` : "-",
      meta: latestBp ? formatDate(latestBp.date) : "No reading",
      color: "var(--coral)",
    },
    {
      label: "Heart rate",
      value: latestHr ? `${latestHr.heartRate} bpm` : "-",
      meta: latestHr ? formatDate(latestHr.date) : "No reading",
      color: "var(--gold)",
    },
    {
      label: "Today active",
      value: todaysMinutes ? `${todaysMinutes} min activity` : "-",
      meta: activityDistanceByType(todaysActivities) || `${todaysActivities.length} activities`,
      color: "var(--green)",
    },
  ];

  els.summaryGrid.innerHTML = cards
    .map(
      (card) => `
        <article class="metric-card" style="border-top: 4px solid ${card.color}">
          <span>${card.label}</span>
          <strong>${card.value}</strong>
          <small>${card.meta}</small>
        </article>
      `,
    )
    .join("");
}

function renderToday() {
  const today = toDateInputValue(new Date());
  const entries = [
    ...state.biometrics.filter((item) => item.date === today).map((item) => ({ kind: "Vitals", ...item })),
    ...state.activities.filter((item) => item.date === today).map((item) => ({ kind: "Activity", ...item })),
  ].sort(sortNewest);

  els.todayEntryCount.textContent = `${entries.length} ${entries.length === 1 ? "entry" : "entries"}`;
  renderEntryContainer(els.todayTimeline, entries, (entry) =>
    entry.kind === "Vitals" ? biometricCard(entry, false) : activityCard(entry, false),
  );
}

function renderLists() {
  renderEntryContainer(els.biometricList, state.biometrics, (item) => biometricCard(item, true));
  renderEntryContainer(els.activityList, state.activities, (item) => activityCard(item, true));
}

function renderEntryContainer(container, entries, cardRenderer) {
  if (!entries.length) {
    container.replaceChildren(els.emptyTemplate.content.cloneNode(true));
    return;
  }
  container.innerHTML = entries.map(cardRenderer).join("");
  container.querySelectorAll("[data-delete]").forEach((button) => {
    button.addEventListener("click", () => deleteRecord(button.dataset.type, button.dataset.delete));
  });
}

function biometricCard(item, canDelete) {
  const parts = [];
  if (item.weight) parts.push(`${formatNumber(item.weight)} kg`);
  if (item.systolic && item.diastolic) parts.push(`${item.systolic}/${item.diastolic} mmHg`);
  if (item.heartRate) parts.push(`${item.heartRate} bpm`);
  return `
    <article class="entry-card">
      <div>
        <strong>${formatDate(item.date)} - Vitals</strong>
        <small class="entry-time">${entryTimingLabel("Measured", item.time, item.createdAt)}</small>
        <p>${parts.join(" - ") || "Biometric entry"}</p>
      </div>
      ${canDelete ? deleteButton("biometrics", item.id) : ""}
    </article>
  `;
}

function activityCard(item, canDelete) {
  const parts = [];
  if (item.duration) parts.push(`${item.duration} min`);
  if (item.distance) parts.push(`${formatNumber(item.distance)} km`);
  if (item.intensity) parts.push(item.intensity);
  return `
    <article class="entry-card">
      <div>
        <strong>${formatDate(item.date)} - ${item.type}</strong>
        <small class="entry-time">${entryTimingLabel("Activity", item.time, item.createdAt)}</small>
        <p class="entry-detail">${parts.join(" - ") || "Activity entry"}</p>
        ${item.note ? `<p class="entry-note">${item.note}</p>` : ""}
      </div>
      ${canDelete ? deleteButton("activities", item.id) : ""}
    </article>
  `;
}

function deleteButton(type, id) {
  return `<button class="delete-button" type="button" data-type="${type}" data-delete="${id}" aria-label="Delete entry">x</button>`;
}

function deleteRecord(type, id) {
  state[type] = state[type].filter((item) => item.id !== id);
  persist();
  render();
  showToast("Entry deleted.");
}

function renderCharts() {
  const periods = buildTrendPeriods(trendMode);
  const labels = {
    daily: "Last 30 days",
    weekly: "Last 12 weeks",
    monthly: "Last 12 months",
    yearly: "Last 5 years",
  };

  els.trendRangeLabel.textContent = labels[trendMode];
  els.trendModes.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.trendMode === trendMode);
  });
  renderTrendSummary(periods);

  renderLineTrendChart(
    els.weightChart,
    latestBiometricValues(periods, (item) => item.weight),
    "kg",
    "#0f766e",
    "Add weight readings to see a trend.",
  );
  renderBloodPressureTrend(
    els.bloodPressureChart,
    latestBloodPressureValues(periods),
  );
  renderLineTrendChart(
    els.heartRateChart,
    latestBiometricValues(periods, (item) => item.heartRate),
    "bpm",
    "#c98a19",
    "Add heart rate readings to see a trend.",
  );

  renderActivityHistogram(
    els.activityChart,
    activityMinutesByPeriod(periods),
    "min",
    "Add activities to see totals.",
    "Total time per period",
  );
  renderActivityHistogram(
    els.activityDistanceChart,
    activityDistanceByPeriod(periods),
    "km",
    "Add activity distances to see totals.",
    "Total distance per period",
  );
}

function renderBloodPressureDetail() {
  const period = buildBloodPressureDetailPeriod(bpDetailMode);
  const readings = state.biometrics
    .filter((item) => item.systolic && item.diastolic && isWithinPeriod(item.date, period))
    .slice()
    .reverse();
  const systolicValues = readings.map((item) => item.systolic);
  const diastolicValues = readings.map((item) => item.diastolic);

  els.bpDetailModes.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.bpDetailMode === bpDetailMode);
  });
  els.bpDateRange.textContent = detailDateRange(period, bpDetailMode);
  els.bpSystolicRange.textContent = rangeLabel(systolicValues);
  els.bpDiastolicRange.textContent = rangeLabel(diastolicValues);
  els.bpDetailChart.innerHTML = renderBloodPressureDetailChart(readings, period, bpDetailMode);
}

function buildBloodPressureDetailPeriod(mode) {
  const today = new Date();
  let start;
  let end = endOfDay(today);

  if (mode === "day") {
    start = startOfDay(today);
  } else if (mode === "week") {
    start = startOfDay(today);
    start.setDate(start.getDate() - 6);
  } else if (mode === "month") {
    start = startOfDay(today);
    start.setDate(start.getDate() - 30);
  } else if (mode === "sixMonth") {
    start = startOfDay(today);
    start.setMonth(start.getMonth() - 6);
  } else {
    start = startOfDay(today);
    start.setFullYear(start.getFullYear() - 1);
  }

  return { start, end };
}

function renderBloodPressureDetailChart(readings, period, mode) {
  if (!readings.length) {
    return `
      <svg viewBox="0 0 320 320" role="img" aria-label="No blood pressure readings">
        ${detailGridLines(320, 320, 34, 34, 32, 24, 60, 160)}
        <text x="160" y="164" fill="#637083" font-size="12" text-anchor="middle">Add blood pressure readings to see this chart.</text>
      </svg>
    `;
  }

  const width = 320;
  const height = 320;
  const left = 34;
  const right = 34;
  const top = 32;
  const bottom = 28;
  const values = readings.flatMap((item) => [item.systolic, item.diastolic]);
  const yMin = Math.min(60, Math.floor(Math.min(...values) / 10) * 10);
  const yMax = Math.max(160, Math.ceil(Math.max(...values) / 10) * 10);
  const xMin = period.start.getTime();
  const xMax = period.end.getTime();
  const xRange = Math.max(xMax - xMin, 1);
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const toX = (date) => left + ((date.getTime() - xMin) / xRange) * plotWidth;
  const toY = (value) => top + ((yMax - value) / Math.max(yMax - yMin, 1)) * plotHeight;
  const pointMarkup = readings
    .map((reading) => {
      const date = bloodPressurePointDate(reading, mode);
      const x = toX(date);
      const systolicY = toY(reading.systolic);
      const diastolicY = toY(reading.diastolic);
      return `
        <circle cx="${x}" cy="${systolicY}" r="4.4" fill="#000" />
        <rect x="${x - 4}" y="${diastolicY - 4}" width="8" height="8" rx="1.5" fill="#ef3761" transform="rotate(45 ${x} ${diastolicY})" />
      `;
    })
    .join("");

  return `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Blood pressure detail chart">
      ${detailGridLines(width, height, left, right, top, bottom, yMin, yMax)}
      ${detailXAxisLabels(period, mode, width, left, right, height, bottom)}
      ${pointMarkup}
    </svg>
  `;
}

function detailGridLines(width, height, left, right, top, bottom, yMin, yMax) {
  const plotHeight = height - top - bottom;
  const yTicks = [60, 80, 100, 120, 140, 160].filter((tick) => tick >= yMin && tick <= yMax);
  const yLines = yTicks
    .map((tick) => {
      const y = top + ((yMax - tick) / Math.max(yMax - yMin, 1)) * plotHeight;
      return `
        <line x1="${left}" y1="${y}" x2="${width - right}" y2="${y}" stroke="#e6e8ea" />
        <text x="${width - right + 4}" y="${y + 4}" fill="#b9bdc2" font-size="12" font-weight="800">${tick}</text>
      `;
    })
    .join("");
  const xLines = [0, 0.25, 0.5, 0.75, 1]
    .map((ratio) => {
      const x = left + ratio * (width - left - right);
      const strokeDasharray = ratio === 0 || ratio === 1 ? "" : 'stroke-dasharray="3 4"';
      return `<line x1="${x}" y1="${top}" x2="${x}" y2="${height - bottom}" stroke="#d7dadc" ${strokeDasharray} />`;
    })
    .join("");

  return `
    <rect x="${left}" y="${top}" width="${width - left - right}" height="${height - top - bottom}" fill="#fff" stroke="#e0e3e5" />
    ${yLines}
    ${xLines}
  `;
}

function detailXAxisLabels(period, mode, width, left, right, height, bottom) {
  const labels = detailAxisLabels(period, mode);
  return labels
    .map((item, index) => {
      const ratio = labels.length === 1 ? 0.5 : index / (labels.length - 1);
      const x = left + ratio * (width - left - right);
      const anchor = index === 0 ? "start" : index === labels.length - 1 ? "end" : "middle";
      return `<text x="${x}" y="${height - 7}" fill="#b9bdc2" font-size="13" font-weight="850" text-anchor="${anchor}">${item}</text>`;
    })
    .join("");
}

function detailAxisLabels(period, mode) {
  if (mode === "day") return ["12 AM", "6", "12 PM", "6"];
  if (mode === "week") {
    const labels = [];
    for (let offset = 0; offset < 7; offset += 1) {
      const date = new Date(period.start);
      date.setDate(date.getDate() + offset);
      labels.push(new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(date));
    }
    return labels;
  }
  if (mode === "month") {
    return [formatAxisDate(period.start), formatAxisDate(midpointDate(period)), formatAxisDate(period.end)];
  }
  if (mode === "sixMonth") {
    return [formatAxisMonth(period.start), formatAxisMonth(midpointDate(period)), formatAxisMonth(period.end)];
  }
  return [String(period.start.getFullYear()), String(period.end.getFullYear())];
}

function bloodPressurePointDate(reading, mode) {
  if (mode === "day" && reading.time) return combineDateAndTime(reading.date, reading.time);
  const base = combineDateAndTime(reading.date, reading.time || "12:00");
  return Number.isNaN(base.getTime()) ? new Date() : base;
}

function detailDateRange(period, mode) {
  if (mode === "day") {
    return new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(period.end);
  }
  return `${formatDetailDate(period.start)} - ${formatDetailDate(period.end)}`;
}

function formatDetailDate(date) {
  return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function formatAxisDate(date) {
  return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" }).format(date);
}

function formatAxisMonth(date) {
  return new Intl.DateTimeFormat(undefined, { month: "short" }).format(date);
}

function midpointDate(period) {
  return new Date((period.start.getTime() + period.end.getTime()) / 2);
}

function rangeLabel(values) {
  if (!values.length) return "-";
  const min = Math.min(...values);
  const max = Math.max(...values);
  return min === max ? String(min) : `${min}-${max}`;
}

function renderTrendSummary(periods) {
  const firstPeriod = periods[0];
  const lastPeriod = periods[periods.length - 1];
  const inRangeBiometrics = state.biometrics.filter((item) => isWithinPeriod(item.date, { start: firstPeriod.start, end: lastPeriod.end }));
  const inRangeActivities = state.activities.filter((item) => isWithinPeriod(item.date, { start: firstPeriod.start, end: lastPeriod.end }));
  const weightReadings = inRangeBiometrics.filter((item) => item.weight).slice().reverse();
  const latestWeight = weightReadings[weightReadings.length - 1];
  const firstWeight = weightReadings[0];
  const latestBp = inRangeBiometrics.find((item) => item.systolic && item.diastolic);
  const latestHr = inRangeBiometrics.find((item) => item.heartRate);
  const activeMinutes = inRangeActivities.reduce((sum, item) => sum + (item.duration || 0), 0);
  const activeDistance = inRangeActivities.reduce((sum, item) => sum + (item.distance || 0), 0);
  const weightChange =
    latestWeight && firstWeight && latestWeight.id !== firstWeight.id ? latestWeight.weight - firstWeight.weight : null;

  els.trendSummary.innerHTML = [
    {
      label: "Weight",
      value: weightChange === null ? (latestWeight ? `${formatNumber(latestWeight.weight)} kg` : "-") : signedNumber(weightChange, "kg"),
      meta: weightChange === null ? "Latest reading" : "Change in period",
    },
    {
      label: "Blood pressure",
      value: latestBp ? `${latestBp.systolic}/${latestBp.diastolic}` : "-",
      meta: latestBp ? "Latest reading" : "No reading",
    },
    {
      label: "Heart rate",
      value: latestHr ? `${latestHr.heartRate} bpm` : "-",
      meta: latestHr ? "Latest reading" : "No reading",
    },
    {
      label: "Activity",
      value: `${activeMinutes} min`,
      meta: `${formatNumber(activeDistance)} km - ${inRangeActivities.length} sessions`,
    },
  ]
    .map(
      (item) => `
        <article class="trend-insight">
          <span>${item.label}</span>
          <strong>${item.value}</strong>
          <small>${item.meta}</small>
        </article>
      `,
    )
    .join("");
}

function renderBloodPressureTrend(container, points) {
  const visible = points.filter((point) => point.systolic && point.diastolic);
  if (!visible.length) {
    container.innerHTML = emptyChart("Add blood pressure readings.");
    return;
  }

  const width = 320;
  const height = 150;
  const pad = 24;
  const values = visible.flatMap((point) => [point.systolic, point.diastolic]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const slot = (width - pad * 2) / points.length;
  const toY = (value) => height - pad - ((value - min) / range) * (height - pad * 2);
  const latest = visible[visible.length - 1];
  const markers = points
    .map((point, index) => {
      if (!point.systolic || !point.diastolic) return "";
      const x = pad + index * slot + slot / 2;
      const systolicY = toY(point.systolic);
      const diastolicY = toY(point.diastolic);
      return `
        <line x1="${x}" y1="${systolicY}" x2="${x}" y2="${diastolicY}" stroke="#d8ded7" stroke-width="3" stroke-linecap="round" />
        <circle cx="${x}" cy="${systolicY}" r="4.8" fill="#d94f32" />
        <circle cx="${x}" cy="${diastolicY}" r="4.8" fill="#7551a6" />
      `;
    })
    .join("");
  const bottomLabels = chartBottomLabels(points, width, pad);

  container.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Blood pressure trend">
      <line x1="${pad}" y1="${height - pad}" x2="${width - pad}" y2="${height - pad}" stroke="#d8ded7" />
      ${markers}
      <text x="${pad}" y="20" fill="#d94f32" font-size="12" font-weight="800">SYS</text>
      <text x="${pad + 36}" y="20" fill="#7551a6" font-size="12" font-weight="800">DIA</text>
      <text x="${width - pad}" y="20" fill="#1f2933" font-size="13" font-weight="800" text-anchor="end">${latest.systolic}/${latest.diastolic}</text>
      ${bottomLabels}
    </svg>
  `;
}

function renderLineTrendChart(container, points, unit, color, emptyMessage) {
  const visible = points.filter((point) => point.value);
  if (!visible.length) {
    container.innerHTML = emptyChart(emptyMessage);
    return;
  }

  const width = 320;
  const height = 150;
  const pad = 24;
  const values = visible.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const slot = (width - pad * 2) / points.length;
  const latest = visible[visible.length - 1];
  const coords = points
    .map((point, index) => {
      if (!point.value) return null;
      return {
        x: pad + index * slot + slot / 2,
        y: height - pad - ((point.value - min) / range) * (height - pad * 2),
        value: point.value,
      };
    })
    .filter(Boolean);
  const path = coords.length > 1 ? coords.map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`).join(" ") : "";
  const dots = coords.map((point) => `<circle cx="${point.x}" cy="${point.y}" r="4.6" fill="${color}" />`).join("");
  const bottomLabels = chartBottomLabels(points, width, pad);

  container.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Trend chart">
      <line x1="${pad}" y1="${height - pad}" x2="${width - pad}" y2="${height - pad}" stroke="#d8ded7" />
      ${path ? `<path d="${path}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />` : ""}
      ${dots}
      <text x="${pad}" y="20" fill="#637083" font-size="12">Latest per period</text>
      <text x="${width - pad}" y="20" fill="#1f2933" font-size="13" font-weight="800" text-anchor="end">${formatNumber(latest.value)} ${unit}</text>
      ${bottomLabels}
    </svg>
  `;
}

function renderActivityHistogram(container, points, unit, emptyMessage, chartLabel) {
  const visible = points.filter((point) => point.value);
  if (!visible.length) {
    container.innerHTML = emptyChart(emptyMessage);
    return;
  }

  const width = 320;
  const height = 150;
  const pad = 24;
  const plotHeight = height - pad * 2;
  const max = Math.max(...visible.map((point) => point.value), 1);
  const gap = trendMode === "daily" ? 3 : 5;
  const slot = (width - pad * 2) / points.length;
  const barWidth = Math.max(4, Math.min(16, slot - gap));
  const total = visible.reduce((sum, point) => sum + point.value, 0);
  const bars = points
    .map((point, index) => {
      if (!point.value) return "";
      const x = pad + index * slot + (slot - barWidth) / 2;
      let runningHeight = 0;
      return point.segments
        .map((segment) => {
          if (!segment.value) return "";
          const segmentHeight = Math.max(2, (plotHeight * segment.value) / max);
          runningHeight += segmentHeight;
          const y = height - pad - runningHeight;
          return `<rect x="${x}" y="${y}" width="${barWidth}" height="${segmentHeight}" rx="2.5" fill="${segment.color}" />`;
        })
        .join("");
    })
    .join("");
  const legend = activityLegend(points, pad);
  const bottomLabels = chartBottomLabels(points, width, pad);

  container.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Activity histogram">
      <line x1="${pad}" y1="${height - pad}" x2="${width - pad}" y2="${height - pad}" stroke="#d8ded7" />
      ${bars}
      <text x="${pad}" y="20" fill="#637083" font-size="12">${chartLabel}</text>
      <text x="${width - pad}" y="20" fill="#1f2933" font-size="13" font-weight="800" text-anchor="end">${formatNumber(total)} ${unit}</text>
      ${legend}
      ${bottomLabels}
    </svg>
  `;
}

function emptyChart(message) {
  return `
    <svg viewBox="0 0 320 150" role="img" aria-label="${message}">
      <line x1="24" y1="126" x2="296" y2="126" stroke="#d8ded7" />
      <text x="160" y="78" fill="#637083" font-size="13" text-anchor="middle">${message}</text>
    </svg>
  `;
}

function buildTrendPeriods(mode) {
  const configs = {
    daily: { count: 30, unit: "day" },
    weekly: { count: 12, unit: "week" },
    monthly: { count: 12, unit: "month" },
    yearly: { count: 5, unit: "year" },
  };
  const config = configs[mode] || configs.daily;
  const periods = [];

  for (let index = config.count - 1; index >= 0; index -= 1) {
    const date = new Date();
    let start;
    let end;
    if (config.unit === "day") {
      date.setDate(date.getDate() - index);
      start = startOfDay(date);
      end = endOfDay(date);
    } else if (config.unit === "week") {
      date.setDate(date.getDate() - index * 7);
      start = startOfWeek(date);
      end = endOfDay(new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6));
    } else if (config.unit === "month") {
      start = new Date(date.getFullYear(), date.getMonth() - index, 1);
      end = endOfDay(new Date(start.getFullYear(), start.getMonth() + 1, 0));
    } else {
      start = new Date(date.getFullYear() - index, 0, 1);
      end = endOfDay(new Date(start.getFullYear(), 11, 31));
    }
    periods.push({
      start,
      end,
      label: periodLabel(start, config.unit),
    });
  }

  return periods;
}

function latestBiometricValues(periods, valueGetter) {
  return periods.map((period) => {
    const latest = latestRecordInPeriod(state.biometrics, period, (item) => valueGetter(item));
    return {
      label: period.label,
      value: latest ? valueGetter(latest) : null,
    };
  });
}

function latestBloodPressureValues(periods) {
  return periods.map((period) => {
    const latest = latestRecordInPeriod(state.biometrics, period, (item) => item.systolic && item.diastolic);
    return {
      label: period.label,
      systolic: latest ? latest.systolic : null,
      diastolic: latest ? latest.diastolic : null,
    };
  });
}

function activityMinutesByPeriod(periods) {
  return activityByPeriod(periods, "duration");
}

function activityDistanceByPeriod(periods) {
  return activityByPeriod(periods, "distance");
}

function activityByPeriod(periods, field) {
  return periods.map((period) => {
    const grouped = state.activities
      .filter((item) => isWithinPeriod(item.date, period))
      .reduce((totals, item) => {
        const value = item[field] || 0;
        if (!value) return totals;
        const type = item.type || "Other";
        totals[type] = (totals[type] || 0) + value;
        return totals;
      }, {});
    const segments = Object.entries(grouped).map(([type, value]) => ({
      type,
      value,
      color: activityColor(type),
    }));
    return {
      label: period.label,
      value: segments.reduce((sum, segment) => sum + segment.value, 0),
      segments,
    };
  });
}

function activityLegend(points, x) {
  const types = [];
  points.forEach((point) => {
    point.segments.forEach((segment) => {
      if (!types.includes(segment.type)) types.push(segment.type);
    });
  });
  return types
    .slice(0, 4)
    .map((type, index) => {
      const legendX = x + index * 58;
      return `
        <rect x="${legendX}" y="31" width="8" height="8" rx="2" fill="${activityColor(type)}" />
        <text x="${legendX + 12}" y="39" fill="#637083" font-size="9" font-weight="700">${type}</text>
      `;
    })
    .join("");
}

function activityColor(type) {
  return ACTIVITY_COLORS[type] || ACTIVITY_COLORS.Other;
}

function latestRecordInPeriod(records, period, hasValue) {
  return records
    .filter((item) => isWithinPeriod(item.date, period) && hasValue(item))
    .sort(sortNewest)[0];
}

function isWithinPeriod(value, period) {
  const date = new Date(`${value}T00:00:00`);
  return date >= period.start && date <= period.end;
}

function chartBottomLabels(points, width, pad) {
  const first = points[0]?.label || "";
  const last = points[points.length - 1]?.label || "";
  return `
    <text x="${pad}" y="146" fill="#637083" font-size="10">${first}</text>
    <text x="${width - pad}" y="146" fill="#637083" font-size="10" text-anchor="end">${last}</text>
  `;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function endOfDay(date) {
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  end.setHours(23, 59, 59, 999);
  return end;
}

function startOfWeek(date) {
  const start = startOfDay(date);
  const day = start.getDay() || 7;
  start.setDate(start.getDate() - day + 1);
  return start;
}

function periodLabel(date, unit) {
  if (unit === "day") {
    return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" }).format(date);
  }
  if (unit === "week") {
    return `W ${new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" }).format(date)}`;
  }
  if (unit === "month") {
    return new Intl.DateTimeFormat(undefined, { month: "short" }).format(date);
  }
  return String(date.getFullYear());
}

function exportJson() {
  downloadFile(
    `health-activity-hub-${toDateInputValue(new Date())}.json`,
    "application/json",
    JSON.stringify({ exportedAt: new Date().toISOString(), ...state }, null, 2),
  );
  showToast("JSON export created.");
}

function exportCsv(type) {
  const csvRows =
    type === "biometrics"
      ? [
          ["date", "time", "logged_time", "weight_kg", "systolic", "diastolic", "heart_rate_bpm", "created_at"],
          ...state.biometrics.map((item) => [
            item.date,
            item.time,
            formatLoggedTime(item.createdAt),
            item.weight,
            item.systolic,
            item.diastolic,
            item.heartRate,
            item.createdAt,
          ]),
        ]
      : [
          ["date", "time", "logged_time", "type", "duration_min", "distance_km", "intensity", "note", "created_at"],
          ...state.activities.map((item) => [
            item.date,
            item.time,
            formatLoggedTime(item.createdAt),
            item.type,
            item.duration,
            item.distance,
            item.intensity,
            item.note,
            item.createdAt,
          ]),
        ];

  const csv = csvRows.map((row) => row.map(csvCell).join(",")).join("\n");
  downloadFile(`${type}-${toDateInputValue(new Date())}.csv`, "text/csv", csv);
  showToast("CSV export created.");
}

async function importJson(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  try {
    const imported = JSON.parse(await file.text());
    const nextState = {
      biometrics: Array.isArray(imported.biometrics) ? imported.biometrics : [],
      activities: Array.isArray(imported.activities) ? imported.activities : [],
      settings: { ...blankState.settings, ...(imported.settings || {}) },
    };
    state = nextState;
    persist();
    render();
    showToast("JSON import complete.");
  } catch (error) {
    showToast("That file could not be imported.");
  } finally {
    event.target.value = "";
  }
}

function clearData() {
  const ok = window.confirm("Clear all saved health and activity records from this device?");
  if (!ok) return;
  state = structuredClone(blankState);
  persist();
  render();
  showToast("Data cleared.");
}

function downloadFile(filename, type, content) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY));
    if (!saved) return structuredClone(blankState);
    return {
      biometrics: Array.isArray(saved.biometrics) ? saved.biometrics : [],
      activities: Array.isArray(saved.activities) ? saved.activities : [],
      settings: { ...blankState.settings, ...(saved.settings || {}) },
    };
  } catch (error) {
    return structuredClone(blankState);
  }
}

function persist() {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

function showToast(message) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    document.body.append(toast);
  }
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove("is-visible"), 2200);
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

function sortNewest(a, b) {
  return recordTimestamp(b) - recordTimestamp(a);
}

function recordTimestamp(item) {
  const dateTime = item.date ? combineDateAndTime(item.date, item.time || "23:59") : new Date(item.createdAt);
  return Number.isNaN(dateTime.getTime()) ? new Date(item.createdAt || 0).getTime() : dateTime.getTime();
}

function toDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toTimeInputValue(date) {
  const hour = String(date.getHours()).padStart(2, "0");
  const minute = String(date.getMinutes()).padStart(2, "0");
  return `${hour}:${minute}`;
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" }).format(new Date(`${value}T00:00:00`));
}

function formatLoggedTime(value) {
  if (!value) return "unknown time";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "unknown time";
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date);
}

function formatManualTime(value) {
  if (!value) return "";
  const [hour, minute] = value.split(":").map(Number);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return "";
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(
    new Date(2000, 0, 1, hour, minute),
  );
}

function entryTimingLabel(label, manualTime, loggedAt) {
  const actualTime = formatManualTime(manualTime);
  const loggedTime = formatLoggedTime(loggedAt);
  return actualTime ? `${label} ${actualTime} - Logged ${loggedTime}` : `Logged ${loggedTime}`;
}

function combineDateAndTime(date, time) {
  return new Date(`${date}T${time || "12:00"}:00`);
}

function formatNumber(value) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(value);
}

function activityDistanceByType(activities) {
  const totals = activities.reduce((grouped, item) => {
    if (!item.distance) return grouped;
    const key = item.type || "Activity";
    grouped[key] = (grouped[key] || 0) + item.distance;
    return grouped;
  }, {});

  return Object.entries(totals)
    .map(([type, distance]) => `${formatNumber(distance)} km ${type.toLowerCase()}`)
    .join(" - ");
}

function signedNumber(value, unit) {
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${formatNumber(value)} ${unit}`;
}

function numberOrNull(value) {
  if (value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function cleanText(value) {
  return String(value || "").trim();
}

function csvCell(value) {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}
