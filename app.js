const colors = {
  cyan: "#00f0ff",
  blue: "#3b82f6",
  indigo: "#6366f1",
  violet: "#8b5cf6",
  purple: "#a855f7",
  magenta: "#d946ef",
  green: "#10b981",
  orange: "#f59e0b",
};

function fitScreen() {
  const screen = document.querySelector(".screen");
  const minScale = 1440 / 1920;
  const fitScale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  const hasMinimumViewport = window.innerWidth >= 1440 && window.innerHeight >= 810;
  const scale = hasMinimumViewport ? Math.max(minScale, fitScale) : fitScale;
  screen.style.transform = `translate(-50%, -50%) scale(${scale})`;
}

function setupCanvas(id) {
  const canvas = document.getElementById(id);
  const dpr = window.devicePixelRatio || 1;
  const width = Number(canvas.getAttribute("width"));
  const height = Number(canvas.getAttribute("height"));
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const targetWidth = Math.floor(width * dpr);
  const targetHeight = Math.floor(height * dpr);
  if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return { ctx, width, height };
}

function write(ctx, value, x, y, size = 10, fill = "#90a1b9", align = "left", weight = "400") {
  ctx.fillStyle = fill;
  ctx.font = `${weight} ${size}px Inter, Arial`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(value, x, y);
}

function roundedRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function ellipsePath(ctx, x, y, radiusX, radiusY, rotation = 0, startAngle = 0, endAngle = Math.PI * 2) {
  if (typeof ctx.ellipse === "function") {
    ctx.ellipse(x, y, radiusX, radiusY, rotation, startAngle, endAngle);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(radiusX, radiusY);
  ctx.arc(0, 0, 1, startAngle, endAngle);
  ctx.restore();
}

function drawGeoChart(progress = 1) {
  const { ctx, width } = setupCanvas("geoChart");
  const data = [
    ["男性", 54, colors.blue],
    ["女性", 46, colors.magenta],
  ];
  const cx = 102;
  const cy = 78;
  let start = -Math.PI / 2;
  const total = data.reduce((sum, item) => sum + item[1], 0);

  ctx.lineWidth = 30;
  data.forEach(([, value, color]) => {
    const segment = (value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.arc(cx, cy, 50, start, start + segment * progress - 0.04);
    ctx.stroke();
    start += segment + 0.055;
  });
  ctx.shadowBlur = 0;
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(cx, cy, 31, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";

  write(ctx, "男性", 0, 31, 12, "#fff", "left", "700");
  write(ctx, "54%", 0, 49, 13, colors.blue, "left", "800");
  write(ctx, "女性", width - 1, 108, 12, "#fff", "right", "700");
  write(ctx, "46%", width - 1, 126, 13, colors.magenta, "right", "800");
  write(ctx, "男", cx, cy - 7, 11, colors.blue, "center", "700");
  write(ctx, "女", cx, cy + 10, 11, colors.magenta, "center", "700");
}

function drawAgeStackChart(progress = 1) {
  const { ctx, width } = setupCanvas("ageStackChart");
  const groups = [
    ["18岁以下", 320, 286],
    ["26-35岁", 560, 482],
    ["36-55岁", 438, 392],
  ];
  const maxValue = 600;
  const chart = { left: 22, top: 18, bottom: 123, bar: 10, gap: 5 };

  [600, 400, 200, 0].forEach((label) => {
    const y = chart.bottom - (label / maxValue) * (chart.bottom - chart.top);
    write(ctx, String(label), 0, y, 9, "#7d8da8");
    ctx.beginPath();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
    ctx.moveTo(chart.left, y);
    ctx.lineTo(width - 2, y);
    ctx.stroke();
  });

  groups.forEach(([label, male, female], index) => {
    const groupX = chart.left + 22 + index * 46;
    [
      [male, colors.blue, groupX],
      [female, colors.magenta, groupX + chart.bar + chart.gap],
    ].forEach(([value, color, x]) => {
      const h = ((value / maxValue) * (chart.bottom - chart.top)) * progress;
      const y = chart.bottom - h;
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 9;
      roundedRect(ctx, x, y, chart.bar, h, 4);
      ctx.fill();
      ctx.shadowBlur = 0;
    });
    write(ctx, label, groupX + 12, 140, 8, "#94a3b8", "center");
  });

  write(ctx, "男", width - 37, 9, 9, colors.blue, "left", "700");
  write(ctx, "女", width - 18, 9, 9, colors.magenta, "left", "700");
}

let complaintMode = "daily";
let complaintBarIndex = 0;
const complaintModeOrder = ["daily", "weekly", "monthly", "yearly"];
const complaintDatasets = {
  daily: {
    max: 36,
    bars: [
      ["08:00", 12],
      ["10:00", 18],
      ["12:00", 25],
      ["14:00", 19],
      ["16:00", 31],
      ["18:00", 16],
    ],
  },
  weekly: {
    max: 40,
    bars: [
      ["周一", 18],
      ["周二", 26],
      ["周三", 21],
      ["周四", 34],
      ["周五", 28],
      ["周六", 31],
      ["周日", 24],
    ],
  },
  monthly: {
    max: 160,
    bars: [
      ["第1周", 96],
      ["第2周", 128],
      ["第3周", 114],
      ["第4周", 142],
    ],
  },
  yearly: {
    max: 480,
    bars: [
      ["Q1", 320],
      ["Q2", 386],
      ["Q3", 418],
      ["Q4", 446],
    ],
  },
};

function syncComplaintTabs() {
  document.querySelectorAll("[data-complaint-mode]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.complaintMode === complaintMode);
  });
}

function drawSkillFlowChart(progress = 1) {
  const { ctx, width, height } = setupCanvas("skillFlowChart");
  const dataset = complaintDatasets[complaintMode] || complaintDatasets.daily;
  const data = dataset.bars;
  complaintBarIndex %= data.length;
  const maxValue = dataset.max;
  const chart = { left: 28, right: width - 8, top: 10, bottom: height - 22 };
  const step = (chart.right - chart.left) / data.length;
  const barWidth = Math.min(34, Math.max(22, step * 0.42));

  [0, maxValue / 3, (maxValue / 3) * 2, maxValue].forEach((label) => {
    const y = chart.bottom - (label / maxValue) * (chart.bottom - chart.top);
    write(ctx, String(Math.round(label)), 2, y, 9, "#7d8da8");
    ctx.beginPath();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
    ctx.moveTo(chart.left, y);
    ctx.lineTo(chart.right, y);
    ctx.stroke();
  });

  data.forEach(([label, value], index) => {
    const active = index === complaintBarIndex;
    const x = chart.left + index * step + (step - barWidth) / 2;
    const h = ((value / maxValue) * (chart.bottom - chart.top)) * progress;
    const y = chart.bottom - h;
    const gradient = ctx.createLinearGradient(0, y, 0, chart.bottom);
    gradient.addColorStop(0, active ? colors.cyan : colors.magenta);
    gradient.addColorStop(0.55, colors.violet);
    gradient.addColorStop(1, "rgba(59, 130, 246, 0.26)");
    ctx.fillStyle = gradient;
    ctx.shadowColor = active ? colors.cyan : value > maxValue * 0.68 ? colors.magenta : colors.violet;
    ctx.shadowBlur = active ? 14 : 10;
    roundedRect(ctx, x, y, barWidth, h, 5);
    ctx.fill();
    ctx.shadowBlur = 0;
    if (!active) write(ctx, String(value), x + barWidth / 2, y - 7, 9, "#e8f7ff", "center", "700");
    write(ctx, label, x + barWidth / 2, height - 8, 9, "#94a3b8", "center");
  });

  const [activeLabel, activeValue] = data[complaintBarIndex];
  const activeX = chart.left + complaintBarIndex * step + step / 2;
  const activeY = chart.bottom - ((activeValue / maxValue) * (chart.bottom - chart.top)) * progress;
  const cardW = 82;
  const cardH = 38;
  const cardX = Math.max(4, Math.min(width - cardW - 4, activeX - cardW / 2));
  const cardY = Math.max(2, activeY - cardH - 12);
  ctx.fillStyle = "rgba(3, 7, 18, 0.92)";
  ctx.strokeStyle = "rgba(0, 240, 255, 0.58)";
  ctx.lineWidth = 1;
  roundedRect(ctx, cardX, cardY, cardW, cardH, 6);
  ctx.fill();
  ctx.stroke();
  write(ctx, activeLabel, cardX + 10, cardY + 13, 11, "#f8fdff", "left", "700");
  write(ctx, `${activeValue}件`, cardX + 10, cardY + 28, 12, colors.cyan, "left", "800");
}

function drawHeatmapChart(progress = 1) {
  const { ctx } = setupCanvas("heatmapChart");
  const rows = ["70-74", "75-89", "80-84", "30-58", "59+"];
  const topLabels = ["0.8", "0.2", "0.6", "0.5", "0.4", "0.2", "0.8"];
  const bottomLabels = ["0.1", "0.2", "0.3", "0.4", "0.5", "0.6", "0.7"];
  const palette = [colors.green, colors.cyan, colors.blue, colors.violet, colors.purple];
  topLabels.forEach((label, i) => write(ctx, label, 78 + i * 49.15, 26, 10, "#e8e1ff", "center"));
  bottomLabels.forEach((label, i) => write(ctx, label, 78 + i * 49.15, 174, 10, "#e8e1ff", "center"));
  rows.forEach((row, r) => {
    write(ctx, row, 8, 55 + r * 23, 10, "#c7c8df");
    for (let c = 0; c < 7; c += 1) {
      const cellIndex = r * 7 + c;
      const cellProgress = Math.max(0, Math.min(1, progress * 35 - cellIndex));
      const color = palette[(c + Math.floor(r / 2)) % palette.length];
      ctx.fillStyle = color;
      ctx.globalAlpha = cellProgress;
      ctx.shadowColor = color;
      ctx.shadowBlur = 7;
      roundedRect(ctx, 56 + c * 49.7, 47 + r * 23 + (17 * (1 - cellProgress)) / 2, 45.7, 17 * cellProgress, 5);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    }
  });
}

let trafficTrendIndex = 6;
let trafficTrendMode = "recent";
const recentTrafficTrendData = [
  ["06/26", 9680],
  ["06/27", 10420],
  ["06/28", 9870],
  ["06/29", 11260],
  ["06/30", 10740],
  ["07/01", 13420],
  ["07/02", 12580],
];
const futureTrafficTrendData = [
  ["07/03", 11860],
  ["07/04", 12340],
  ["07/05", 13120],
  ["07/06", 12980],
  ["07/07", 13640],
  ["07/08", 12880],
  ["07/09", 14120],
];

function syncTrafficTabs() {
  document.querySelectorAll("[data-traffic-mode]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.trafficMode === trafficTrendMode);
  });
  const trafficPanel = document.querySelector(".bottom-a");
  if (trafficPanel) trafficPanel.classList.toggle("is-future", trafficTrendMode === "future");
}

function drawHoursChart(progress = 1) {
  const { ctx, width, height } = setupCanvas("hoursChart");
  const trafficTrendData = trafficTrendMode === "recent" ? recentTrafficTrendData : futureTrafficTrendData;
  trafficTrendIndex %= trafficTrendData.length;
  const minValue = 8000;
  const maxValue = 15000;
  const plot = { left: 36, right: width - 12, top: 12, bottom: height - 24 };
  const points = trafficTrendData.map(([label, value], index) => {
    const x = plot.left + (index / (trafficTrendData.length - 1)) * (plot.right - plot.left);
    const y = plot.bottom - ((value - minValue) / (maxValue - minValue)) * (plot.bottom - plot.top) * progress;
    return { label, value, x, y };
  });

  [8000, 10000, 12000, 14000].forEach((label) => {
    const y = plot.bottom - ((label - minValue) / (maxValue - minValue)) * (plot.bottom - plot.top);
    write(ctx, String(label / 1000) + "k", 2, y, 9, "#7d8da8");
    ctx.beginPath();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
    ctx.moveTo(plot.left, y);
    ctx.lineTo(plot.right, y);
    ctx.stroke();
  });

  if (trafficTrendMode === "recent") {
    const area = ctx.createLinearGradient(0, plot.top, 0, plot.bottom);
    area.addColorStop(0, "rgba(0, 240, 255, 0.28)");
    area.addColorStop(1, "rgba(0, 240, 255, 0.02)");
    ctx.beginPath();
    points.forEach((point, index) => (index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)));
    ctx.lineTo(points[points.length - 1].x, plot.bottom);
    ctx.lineTo(points[0].x, plot.bottom);
    ctx.closePath();
    ctx.fillStyle = area;
    ctx.fill();

    ctx.beginPath();
    points.forEach((point, index) => (index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)));
    ctx.strokeStyle = colors.cyan;
    ctx.lineWidth = 2;
    ctx.shadowColor = colors.cyan;
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else {
    const barWidth = 48;
    points.forEach((point, index) => {
      const h = plot.bottom - point.y;
      const gradient = ctx.createLinearGradient(0, point.y, 0, plot.bottom);
      gradient.addColorStop(0, index === trafficTrendIndex ? colors.magenta : colors.cyan);
      gradient.addColorStop(1, "rgba(30, 64, 175, 0.22)");
      ctx.fillStyle = gradient;
      ctx.shadowColor = index === trafficTrendIndex ? colors.magenta : colors.cyan;
      ctx.shadowBlur = index === trafficTrendIndex ? 12 : 7;
      roundedRect(ctx, point.x - barWidth / 2, point.y, barWidth, h, 6);
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }

  points.forEach((point, index) => {
    const active = index === trafficTrendIndex;
    if (trafficTrendMode === "recent") {
      ctx.fillStyle = active ? colors.magenta : colors.cyan;
      ctx.shadowColor = active ? colors.magenta : colors.cyan;
      ctx.shadowBlur = active ? 12 : 6;
      ctx.beginPath();
      ctx.arc(point.x, point.y, active ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    write(ctx, point.label, point.x, height - 8, 9, "#94a3b8", "center");
  });

  const active = points[trafficTrendIndex];
  const cardW = 92;
  const cardH = 40;
  const cardX = Math.max(4, Math.min(width - cardW - 4, active.x - cardW / 2));
  const cardY = Math.max(2, active.y - cardH - 10);
  ctx.fillStyle = "rgba(3, 7, 18, 0.92)";
  ctx.strokeStyle = "rgba(0, 240, 255, 0.56)";
  ctx.lineWidth = 1;
  roundedRect(ctx, cardX, cardY, cardW, cardH, 6);
  ctx.fill();
  ctx.stroke();
  write(ctx, active.label, cardX + 10, cardY + 13, 11, "#f8fdff", "left", "700");
  write(ctx, `${active.value.toLocaleString()}人`, cardX + 10, cardY + 29, 12, trafficTrendMode === "recent" ? colors.cyan : colors.magenta, "left", "800");
}

function drawSubjectRadarChart(progress = 1) {
  const { ctx, width, height } = setupCanvas("subjectRadarChart");
  const cx = width / 2;
  const cy = height / 2;
  const r = 78;
  const labels = ["数学", "语文", "英语", "物理", "化学", "历史"];
  const student = [0.72, 0.8, 0.74, 0.58, 0.82, 0.7];
  const avg = [0.88, 0.78, 0.82, 0.7, 0.62, 0.76];

  ctx.strokeStyle = "rgba(148, 163, 184, 0.36)";
  for (let level = 1; level <= 4; level += 1) {
    ctx.beginPath();
    labels.forEach((_, i) => {
      const angle = -Math.PI / 2 + (Math.PI * 2 * i) / labels.length;
      const x = cx + Math.cos(angle) * r * (level / 4);
      const y = cy + Math.sin(angle) * r * (level / 4);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.stroke();
  }
  labels.forEach((label, i) => {
    const angle = -Math.PI / 2 + (Math.PI * 2 * i) / labels.length;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
    ctx.stroke();
    write(ctx, label, cx + Math.cos(angle) * (r + 24), cy + Math.sin(angle) * (r + 20), 11, "#94a3b8", "center");
  });

  function radar(data, color, alpha) {
    ctx.beginPath();
    data.forEach((value, i) => {
      const angle = -Math.PI / 2 + (Math.PI * 2 * i) / data.length;
      const x = cx + Math.cos(angle) * r * value * progress;
      const y = cy + Math.sin(angle) * r * value * progress;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.shadowColor = color;
    ctx.shadowBlur = 9;
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  radar(student, colors.cyan, "rgba(0, 240, 255, 0.16)");
  radar(avg, colors.purple, "rgba(168, 85, 247, 0.14)");
  write(ctx, "优等生", width - 86, 18, 11, colors.cyan);
  write(ctx, "平均线", width - 36, 18, 11, colors.purple);
}

function drawGaugeChart(progress = 1) {
  const { ctx, width, height } = setupCanvas("gaugeChart");
  const cx = width / 2;
  const cy = 118;
  ctx.lineWidth = 26;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.strokeStyle = "rgba(30, 64, 175, 0.68)";
  ctx.arc(cx, cy, 58, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.strokeStyle = colors.cyan;
  ctx.shadowColor = colors.cyan;
  ctx.shadowBlur = 12;
  ctx.arc(cx, cy, 58, Math.PI, Math.PI + Math.PI * 0.72 * progress);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.lineCap = "butt";
  ctx.lineWidth = 3;
  const needleAngle = Math.PI + Math.PI * 0.72 * progress;
  ctx.strokeStyle = "#e6efff";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needleAngle) * 48, cy + Math.sin(needleAngle) * 48);
  ctx.stroke();
  ctx.fillStyle = "#7aa7ff";
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.fill();
  write(ctx, "GAUGE", cx, height - 24, 10, "#a9a7c4", "center");
}

let stayDurationIndex = 1;
const stayDurationData = [
  { label: "1小时以内", shortLabel: "<1h", value: 18, color: colors.blue, areas: "操场 / 食堂 / 活动广场" },
  { label: "1-3小时", shortLabel: "1-3h", value: 34, color: colors.cyan, areas: "操场 / 体育馆 / 酒店 / 图书馆 / 活动广场" },
  { label: "3-5小时", shortLabel: "3-5h", value: 24, color: colors.violet, areas: "酒店 / 教学楼B / 教学楼C / 图书馆" },
  { label: "5-8小时", shortLabel: "5-8h", value: 16, color: colors.magenta, areas: "酒店 / 食堂 / 图书馆 / 活动广场" },
  { label: "8小时以上", shortLabel: ">8h", value: 8, color: colors.green, areas: "酒店 / 食堂 / 教学楼B / 体育馆" },
];

function drawStayDurationChart(progress = 1) {
  const { ctx, width } = setupCanvas("stayDurationChart");
  const data = stayDurationData;
  const selected = data[stayDurationIndex];
  const cx = 92;
  const cy = 70;
  const radius = 45;
  let start = -Math.PI / 2;

  ctx.lineWidth = 22;
  data.forEach(({ value, color }) => {
    const segment = (value / 100) * Math.PI * 2;
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.arc(cx, cy, radius, start, start + segment * progress - 0.035);
    ctx.stroke();
    start += segment + 0.05;
  });
  ctx.shadowBlur = 0;
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(cx, cy, 25, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  write(ctx, selected.shortLabel, cx, cy - 7, 13, selected.color, "center", "800");
  write(ctx, `${selected.value}%`, cx, cy + 12, 13, "#f8fdff", "center", "800");

  data.forEach(({ label, value, color }, index) => {
    const x = 176 + (index % 2) * 112;
    const y = 34 + Math.floor(index / 2) * 23;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 6;
    roundedRect(ctx, x, y - 5, 8, 8, 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    write(ctx, label, x + 14, y, 10, index === stayDurationIndex ? "#fff" : "#cbd5e1", "left", index === stayDurationIndex ? "700" : "400");
    write(ctx, `${value}%`, x + 86, y, 10, color, "right", "700");
  });

  const selectedStart = data.slice(0, stayDurationIndex).reduce((angle, item) => angle + (item.value / 100) * Math.PI * 2 + 0.05, -Math.PI / 2);
  const selectedSegment = (selected.value / 100) * Math.PI * 2;
  const selectedAngle = selectedStart + selectedSegment / 2;
  const anchorX = cx + Math.cos(selectedAngle) * radius;
  const anchorY = cy + Math.sin(selectedAngle) * radius;
  const cardW = 270;
  const cardH = 60;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const cardX = clamp(anchorX + Math.cos(selectedAngle) * 34, 8, width - cardW - 8);
  const cardY = clamp(anchorY + Math.sin(selectedAngle) * 28 - cardH / 2, 6, 88);
  const lineEndX = anchorX < cardX ? cardX + 12 : cardX + cardW - 12;
  const lineEndY = cardY + 12;
  ctx.beginPath();
  ctx.strokeStyle = selected.color;
  ctx.lineWidth = 1;
  ctx.moveTo(anchorX, anchorY);
  ctx.lineTo(lineEndX, lineEndY);
  ctx.stroke();
  ctx.fillStyle = selected.color;
  ctx.shadowColor = selected.color;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(anchorX, anchorY, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(3, 7, 18, 0.9)";
  ctx.strokeStyle = selected.color;
  ctx.lineWidth = 1;
  roundedRect(ctx, cardX, cardY, cardW, cardH, 7);
  ctx.fill();
  ctx.stroke();
  write(ctx, `${selected.label}  ${selected.value}%`, cardX + 12, cardY + 18, 14, "#f8fdff", "left", "800");
  write(ctx, `区域: ${selected.areas}`, cardX + 12, cardY + 40, 12, selected.color);
}

function drawSourceGaugeChart(progress = 1) {
  const { ctx, width, height } = setupCanvas("sourceGaugeChart");
  const cx = width / 2;
  const cy = 78;
  const value = 0.68;
  ctx.lineWidth = 18;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.strokeStyle = "rgba(30, 64, 175, 0.68)";
  ctx.arc(cx, cy, 40, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.strokeStyle = colors.cyan;
  ctx.shadowColor = colors.cyan;
  ctx.shadowBlur = 12;
  ctx.arc(cx, cy, 40, Math.PI, Math.PI + Math.PI * value * progress);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.lineCap = "butt";
  ctx.lineWidth = 3;
  const needleAngle = Math.PI + Math.PI * value * progress;
  ctx.strokeStyle = "#e6efff";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needleAngle) * 35, cy + Math.sin(needleAngle) * 35);
  ctx.stroke();
  ctx.fillStyle = "#7aa7ff";
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fill();
  write(ctx, "68%", cx, height - 15, 18, colors.cyan, "center", "800");
}

function drawTeacherLineChart(progress = 1) {
  const { ctx, width, height } = setupCanvas("teacherLineChart");
  const plot = { x: 28, y: 28, w: width - 42, h: 136 };
  ["60", "45", "30", "15", "0"].forEach((label, i) => write(ctx, label, 2, plot.y + i * (plot.h / 4), 9, "#96a1cc"));
  ["100", "300", "500", "700", "900"].forEach((label, i) => write(ctx, label, plot.x + i * (plot.w / 4), height - 7, 9, "#96a1cc", "center"));
  const points = [44, 58, 78, 70, 88].map((value, i) => [plot.x + i * (plot.w / 4), plot.y + plot.h - value * 0.78 * progress]);
  const baseY = plot.y + plot.h;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.lineTo(points[points.length - 1][0], baseY);
  ctx.lineTo(points[0][0], baseY);
  ctx.closePath();
  const areaGradient = ctx.createLinearGradient(0, plot.y, 0, baseY);
  areaGradient.addColorStop(0, "rgba(217, 70, 239, 0.62)");
  areaGradient.addColorStop(1, "rgba(217, 70, 239, 0.04)");
  ctx.fillStyle = areaGradient;
  ctx.fill();
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = colors.magenta;
  ctx.lineWidth = 2;
  ctx.shadowColor = colors.magenta;
  ctx.shadowBlur = 10;
  ctx.stroke();
  ctx.shadowBlur = 0;
  write(ctx, "Mell Graph", width - 120, 18, 9, "#d5d8f5");
  write(ctx, "Area Graph", width - 20, 18, 9, "#d5d8f5", "right");
}

function drawLatencyChart(progress = 1) {
  const { ctx, width, height } = setupCanvas("latencyChart");
  write(ctx, "Network Latency", 0, 8, 11, "#cbd5e1");
  ["60", "120", "180", "270", "300"].forEach((label, i) => write(ctx, label, 40 + i * 50, height - 8, 9, "#94a3b8", "center"));
  write(ctx, "120", 13, 20, 9, "#94a3b8");
  const pts = [22, 24, 23, 23, 21, 24].map((y, i) => [38 + i * 43.4, 17 + (y - 17) * progress]);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = colors.cyan;
  ctx.lineWidth = 2;
  ctx.shadowColor = colors.cyan;
  ctx.shadowBlur = 7;
  ctx.stroke();
  ctx.shadowBlur = 0;
  pts.forEach(([x, y]) => {
    ctx.fillStyle = colors.cyan;
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  });
}

function easeOutCubic(value) {
  return 1 - Math.pow(1 - value, 3);
}

function renderPanel(panel, progress) {
  if (panel.classList.contains("left-a")) {
    drawGeoChart(progress);
    drawAgeStackChart(progress);
  }
  if (panel.classList.contains("left-b")) drawSkillFlowChart(progress);
  if (panel.classList.contains("left-c")) drawHeatmapChart(progress);
  if (panel.classList.contains("bottom-a")) drawHoursChart(progress);
  if (panel.classList.contains("right-a")) {
    drawStayDurationChart(progress);
  }
  if (panel.classList.contains("right-b")) drawSourceGaugeChart(progress);
  if (panel.classList.contains("right-c")) drawLatencyChart(progress);
}

function animatePanel(panel, duration = 1050) {
  const startedAt = performance.now();
  function tick(now) {
    const raw = Math.min(1, (now - startedAt) / duration);
    renderPanel(panel, easeOutCubic(raw));
    if (raw < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

const parkBuildings = [
  { name: "酒店", type: "tower", x: -220, z: -120, w: 132, d: 92, h: 128, people: "1,650人", crowding: "较拥挤" },
  { name: "教学楼B", type: "tower", x: -55, z: -150, w: 124, d: 88, h: 116, people: "1,420人", crowding: "较拥挤" },
  { name: "教学楼C", type: "tower", x: 105, z: -120, w: 118, d: 82, h: 108, people: "1,280人", crowding: "舒适" },
  { name: "综合实践区", type: "campus", x: -210, z: 70, w: 168, d: 108, h: 82, people: "2,150人", crowding: "拥挤" },
  { name: "主题馆", type: "hall", x: 10, z: 82, w: 154, d: 112, h: 96, people: "1,850人", crowding: "较拥挤" },
  { name: "停车场", type: "parking", x: 230, z: 38, w: 170, d: 126, h: 12, people: "486车", crowding: "舒适" },
  { name: "餐饮区", type: "lowrise", x: 205, z: 205, w: 142, d: 96, h: 72, people: "1,580人", crowding: "较拥挤" },
];

const crowdingColors = {
  "舒适": "#10b981",
  "较拥挤": "#f59e0b",
  "拥挤": "#ef4444",
};

const parkTimeline = {
  aerialDuration: 5,
  focusDuration: 4,
};

function mix(start, end, amount) {
  return start + (end - start) * amount;
}

function hexToRgb(hex) {
  const normalized = hex.replace("#", "");
  const value = parseInt(normalized, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

function shade(hex, amount) {
  const { r, g, b } = hexToRgb(hex);
  const channel = (value) => Math.max(0, Math.min(255, Math.round(value + 255 * amount)));
  return `rgb(${channel(r)}, ${channel(g)}, ${channel(b)})`;
}

function drawPolygon(ctx, points, fill, stroke = "rgba(10, 24, 44, 0.95)", lineWidth = 1) {
  ctx.beginPath();
  points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function drawIsoBlock(ctx, cx, cy, w, d, h, color, active = false) {
  const skew = 0.46;
  const depthX = d * 0.42;
  const depthY = -d * skew;
  const leftBottom = [cx - w / 2, cy + d * 0.2];
  const rightBottom = [cx + w / 2, cy + d * 0.2];
  const backRightBottom = [rightBottom[0] + depthX, rightBottom[1] + depthY];
  const backLeftBottom = [leftBottom[0] + depthX, leftBottom[1] + depthY];
  const lift = ([x, y]) => [x, y - h];
  const leftTop = lift(leftBottom);
  const rightTop = lift(rightBottom);
  const backRightTop = lift(backRightBottom);
  const backLeftTop = lift(backLeftBottom);
  const frontFace = [leftTop, rightTop, rightBottom, leftBottom];
  const sideFace = [rightTop, backRightTop, backRightBottom, rightBottom];
  const roofFace = [leftTop, rightTop, backRightTop, backLeftTop];
  const roofColor = shade(color, 0.16);
  const frontColor = shade(color, -0.55);
  const sideColor = shade(color, -0.72);
  const stroke = active ? shade(color, 0.25) : "rgba(12, 29, 52, 0.95)";

  ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
  ctx.beginPath();
  ellipsePath(ctx, cx + depthX * 0.45, cy + d * 0.3, w * 0.66, d * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  drawPolygon(ctx, sideFace, sideColor, stroke, active ? 1.6 : 1);
  drawPolygon(ctx, frontFace, frontColor, stroke, active ? 1.8 : 1);
  drawPolygon(ctx, roofFace, roofColor, stroke, active ? 2 : 1.2);

  const floors = Math.max(2, Math.floor(h / 24));
  for (let row = 1; row < floors; row += 1) {
    const y = leftTop[1] + (h / floors) * row;
    ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftTop[0] + 8, y);
    ctx.lineTo(rightTop[0] - 8, y);
    ctx.stroke();
  }

  const cols = Math.max(3, Math.floor(w / 24));
  const windowColor = active ? "rgb(170, 238, 255)" : "rgb(80, 126, 160)";
  for (let row = 0; row < floors - 1; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const wx = leftTop[0] + 14 + col * ((w - 28) / cols);
      const wy = leftTop[1] + 15 + row * (h / floors);
      ctx.fillStyle = windowColor;
      ctx.fillRect(wx, wy, 8, 5);
    }
  }

  ctx.fillStyle = shade(color, -0.18);
  roundedRect(ctx, backLeftTop[0] + 14, backLeftTop[1] + 10, Math.max(24, w * 0.22), 10, 3);
  ctx.fill();
  ctx.fillStyle = "rgb(19, 36, 58)";
  roundedRect(ctx, backRightTop[0] - 38, backRightTop[1] + 12, 24, 14, 3);
  ctx.fill();

  if (active) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    drawPolygon(ctx, roofFace, "rgba(0, 0, 0, 0)", color, 2);
    ctx.shadowBlur = 0;
  }
}

function drawParkingLot(ctx, cx, cy, w, d, color, active = false) {
  const skew = 0.46;
  const depthX = d * 0.42;
  const depthY = -d * skew;
  const left = [cx - w / 2, cy + d * 0.2];
  const right = [cx + w / 2, cy + d * 0.2];
  const backRight = [right[0] + depthX, right[1] + depthY];
  const backLeft = [left[0] + depthX, left[1] + depthY];
  drawPolygon(ctx, [left, right, backRight, backLeft], "rgb(28, 42, 56)", active ? color : "rgba(75, 95, 118, 0.9)", active ? 2 : 1);

  ctx.strokeStyle = "rgba(226, 232, 240, 0.58)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i += 1) {
    const t = i / 6;
    const x1 = mix(left[0], right[0], t);
    const y1 = mix(left[1], right[1], t);
    const x2 = mix(backLeft[0], backRight[0], t);
    const y2 = mix(backLeft[1], backRight[1], t);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ["#60a5fa", "#10b981", "#f59e0b"].forEach((carColor, index) => {
    ctx.fillStyle = carColor;
    roundedRect(ctx, left[0] + 22 + index * 44, left[1] - 24 - index * 9, 28, 12, 3);
    ctx.fill();
  });
  write(ctx, "P", cx + depthX * 0.45, cy - 36, 30, active ? color : "#94a3b8", "center", "900");
  ctx.shadowBlur = 0;
}

function drawParkLabel(ctx, text, x, y, color, active) {
  ctx.fillStyle = active ? "rgba(2, 6, 23, 0.88)" : "rgba(2, 6, 23, 0.62)";
  roundedRect(ctx, x - 45, y - 17, 90, 28, 6);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = active ? 1.5 : 1;
  ctx.stroke();
  write(ctx, text, x, y - 2, active ? 14 : 12, "#f8fdff", "center", active ? "800" : "600");
}

function updateParkBuildingCard(activeBuilding, x, y) {
  const card = document.querySelector(".building-card");
  if (!card) return;
  if (!activeBuilding) {
    card.classList.remove("is-visible");
    card.dataset.activeBuilding = "";
    card.dataset.crowding = "";
    return;
  }

  card.dataset.activeBuilding = activeBuilding.name;
  card.dataset.crowding = activeBuilding.crowding;
  const stageX = x - 289;
  const stageY = y - 3;
  card.style.setProperty("--card-x", `${Math.max(150, Math.min(870, stageX))}px`);
  card.style.setProperty("--card-y", `${Math.max(120, Math.min(500, stageY - 158))}px`);
  card.querySelector(".building-card-title").textContent = activeBuilding.name;
  card.querySelector(".building-card-list").innerHTML = [
    ["当前人数", activeBuilding.people],
    ["拥挤状态", activeBuilding.crowding],
  ]
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)
    .join("");
  card.classList.add("is-visible");
}

function drawParkScene(now = Date.now()) {
  const canvas = document.getElementById("campusScene");
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const width = Number(canvas.getAttribute("width"));
  const height = Number(canvas.getAttribute("height"));
  const targetWidth = Math.floor(width * dpr);
  const targetHeight = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const totalDuration = parkTimeline.aerialDuration + parkBuildings.length * parkTimeline.focusDuration;
  const time = (now / 1000) % totalDuration;
  const focusIndex = Math.max(0, Math.min(parkBuildings.length - 1, Math.floor((time - parkTimeline.aerialDuration) / parkTimeline.focusDuration)));
  const isAerial = time < parkTimeline.aerialDuration;
  const activeBuilding = isAerial ? null : parkBuildings[focusIndex];
  const focus = activeBuilding || { x: 0, z: 20 };
  const scale = isAerial ? 1 : 1.52;
  const offsetX = isAerial ? 0 : -focus.x * 0.82;
  const offsetY = isAerial ? 0 : focus.z * 0.28;

  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "#050816");
  gradient.addColorStop(0.45, "#07111f");
  gradient.addColorStop(1, "#02040b");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(width / 2 + offsetX, 430 + offsetY);
  ctx.scale(scale, scale);

  ctx.fillStyle = "rgb(8, 19, 31)";
  ctx.beginPath();
  ellipsePath(ctx, 0, 75, 560, 300, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(0, 240, 255, 0.18)";
  ctx.lineWidth = 2;
  ctx.stroke();

  for (let i = -5; i <= 5; i += 1) {
    ctx.beginPath();
    ctx.strokeStyle = "rgba(99, 102, 241, 0.08)";
    ctx.moveTo(-560, i * 44 + 75);
    ctx.lineTo(560, i * 44 + 75);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i * 84, -220);
    ctx.lineTo(i * 84, 365);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgb(36, 55, 76)";
  ctx.lineWidth = 28;
  ctx.beginPath();
  ctx.moveTo(-360, 110);
  ctx.bezierCurveTo(-190, -10, 60, 18, 330, -80);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(226, 232, 240, 0.28)";
  ctx.stroke();
  ctx.lineWidth = 18;
  ctx.strokeStyle = "rgb(22, 65, 54)";
  ctx.beginPath();
  ctx.moveTo(-430, 230);
  ctx.bezierCurveTo(-140, 150, 70, 210, 360, 140);
  ctx.stroke();

  const projected = parkBuildings
    .map((building) => {
      const px = building.x + building.z * 0.34;
      const py = building.z * 0.48 - building.x * 0.08 + 80;
      return { ...building, color: crowdingColors[building.crowding] || "#10b981", px, py };
    })
    .sort((a, b) => a.py - b.py);

  projected.forEach((building) => {
    const active = activeBuilding && activeBuilding.name === building.name;
    if (building.type === "parking") {
      drawParkingLot(ctx, building.px, building.py, building.w, building.d, building.color, active);
    } else {
      drawIsoBlock(ctx, building.px, building.py, building.w, building.d, building.h * (active ? 1.08 : 1), building.color, active);
    }
  });

  projected.forEach((building) => {
    const active = activeBuilding && activeBuilding.name === building.name;
    drawParkLabel(ctx, building.name, building.px + building.d * 0.18, building.py - building.h - 26, building.color, active);
  });

  const activeProjected = activeBuilding ? projected.find((building) => building.name === activeBuilding.name) : null;
  ctx.restore();

  if (activeProjected) {
    const labelX = activeProjected.px + activeProjected.d * 0.18;
    const labelY = activeProjected.type === "parking" ? activeProjected.py - 36 : activeProjected.py - activeProjected.h - 34;
    const screenX = width / 2 + offsetX + labelX * scale;
    const screenY = 430 + offsetY + labelY * scale;
    updateParkBuildingCard(activeProjected, screenX, screenY);
  } else {
    updateParkBuildingCard(null);
  }
}

fitScreen();
window.addEventListener("resize", fitScreen);
drawParkScene();
window.setInterval(drawParkScene, 1000);
document.querySelectorAll(".chart-panel").forEach((panel, index) => {
  renderPanel(panel, 1);
});
window.setInterval(() => {
  stayDurationIndex = (stayDurationIndex + 1) % stayDurationData.length;
  drawStayDurationChart(1);
}, 5000);
document.querySelectorAll("[data-traffic-mode]").forEach((button) => {
  button.addEventListener("click", () => {
    trafficTrendMode = button.dataset.trafficMode;
    trafficTrendIndex = trafficTrendMode === "recent" ? recentTrafficTrendData.length - 1 : 0;
    syncTrafficTabs();
    drawHoursChart(1);
  });
});
window.setInterval(() => {
  const trafficTrendData = trafficTrendMode === "recent" ? recentTrafficTrendData : futureTrafficTrendData;
  trafficTrendIndex = (trafficTrendIndex + 1) % trafficTrendData.length;
  drawHoursChart(1);
}, 5000);
window.setInterval(() => {
  trafficTrendMode = trafficTrendMode === "recent" ? "future" : "recent";
  trafficTrendIndex = trafficTrendMode === "recent" ? recentTrafficTrendData.length - 1 : 0;
  syncTrafficTabs();
  drawHoursChart(1);
}, 8000);
document.querySelectorAll("[data-complaint-mode]").forEach((button) => {
  button.addEventListener("click", () => {
    complaintMode = button.dataset.complaintMode;
    complaintBarIndex = 0;
    syncComplaintTabs();
    drawSkillFlowChart(1);
  });
});
window.setInterval(() => {
  const bars = complaintDatasets[complaintMode] ? complaintDatasets[complaintMode].bars : complaintDatasets.daily.bars;
  complaintBarIndex = (complaintBarIndex + 1) % bars.length;
  drawSkillFlowChart(1);
}, 5000);
window.setInterval(() => {
  const currentIndex = complaintModeOrder.indexOf(complaintMode);
  complaintMode = complaintModeOrder[(currentIndex + 1) % complaintModeOrder.length];
  complaintBarIndex = 0;
  syncComplaintTabs();
  drawSkillFlowChart(1);
}, 10000);
