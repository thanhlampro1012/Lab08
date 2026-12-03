/**
 * HF AI Studio — Lab 08 (Hugging Face Hub REST API + @huggingface/transformers)
 * Hoàn toàn miễn phí (0 Credit, không bao giờ gặp lỗi HTTP 402):
 *  1. Hugging Face Hub REST API: https://huggingface.co/api/models
 *  2. Hugging Face Transformers.js (@huggingface/transformers):
 *     - Sentiment Analysis: Xenova/distilbert-base-uncased-finetuned-sst-2-english
 *     - Zero-Shot Classification: Xenova/mobilebert-uncased-mnli
 *     - Text Summarization: Xenova/distilbart-cnn-6-6
 */

import { pipeline, env } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.0";

// Luôn tải mô hình từ Hugging Face Hub (https://huggingface.co)
env.allowLocalModels = false;

const LOG_STORAGE_KEY = "hf_studio_free_logs";

const state = {
  logs: JSON.parse(localStorage.getItem(LOG_STORAGE_KEY) || "[]"),
  pipelines: {
    sentiment: null,
    zeroshot: null,
    summarization: null,
  },
};

// =========================================================
// 1. DOM References
// =========================================================
const dom = {
  toast: document.getElementById("toast"),

  // Tab 1: Hub API
  hubSearchForm: document.getElementById("hub-search-form"),
  hubQuery: document.getElementById("hub-query"),
  hubTask: document.getElementById("hub-task"),
  hubSort: document.getElementById("hub-sort"),
  hubSearchBtn: document.getElementById("hub-search-btn"),
  hubStatus: document.getElementById("hub-status"),
  hubError: document.getElementById("hub-error"),
  hubResults: document.getElementById("hub-results"),
  hubRawWrap: document.getElementById("hub-raw-wrap"),
  hubRaw: document.getElementById("hub-raw"),

  // Tab 2: Sentiment
  sentModelBadge: document.getElementById("sent-model-badge"),
  sentimentInput: document.getElementById("sentiment-input"),
  runSentimentBtn: document.getElementById("run-sentiment-btn"),
  sentimentStatus: document.getElementById("sentiment-status"),
  sentimentProgressWrap: document.getElementById("sentiment-progress-wrap"),
  sentimentProgressText: document.getElementById("sentiment-progress-text"),
  sentimentProgressBar: document.getElementById("sentiment-progress-bar"),
  sentimentError: document.getElementById("sentiment-error"),
  sentimentResult: document.getElementById("sentiment-result"),
  sentimentRawWrap: document.getElementById("sentiment-raw-wrap"),
  sentimentRaw: document.getElementById("sentiment-raw"),

  // Tab 3: Zero-Shot
  zsModelBadge: document.getElementById("zs-model-badge"),
  zeroshotInput: document.getElementById("zeroshot-input"),
  zeroshotLabels: document.getElementById("zeroshot-labels"),
  runZeroshotBtn: document.getElementById("run-zeroshot-btn"),
  zeroshotStatus: document.getElementById("zeroshot-status"),
  zsProgressWrap: document.getElementById("zs-progress-wrap"),
  zsProgressText: document.getElementById("zs-progress-text"),
  zsProgressBar: document.getElementById("zs-progress-bar"),
  zeroshotError: document.getElementById("zeroshot-error"),
  zeroshotResult: document.getElementById("zeroshot-result"),
  zeroshotRawWrap: document.getElementById("zeroshot-raw-wrap"),
  zeroshotRaw: document.getElementById("zeroshot-raw"),

  // Tab 4: Summarization
  sumModelBadge: document.getElementById("sum-model-badge"),
  sumInput: document.getElementById("sum-input"),
  sumWordCount: document.getElementById("sum-word-count"),
  runSumBtn: document.getElementById("run-sum-btn"),
  copySumBtn: document.getElementById("copy-sum-btn"),
  sumOutput: document.getElementById("sum-output"),
  sumStats: document.getElementById("sum-stats"),
  sumProgressWrap: document.getElementById("sum-progress-wrap"),
  sumProgressText: document.getElementById("sum-progress-text"),
  sumProgressBar: document.getElementById("sum-progress-bar"),
  sumError: document.getElementById("sum-error"),
  sumRawWrap: document.getElementById("sum-raw-wrap"),
  sumRaw: document.getElementById("sum-raw"),

  // Logs
  logCount: document.getElementById("log-count"),
  apiLogList: document.getElementById("api-log-list"),
  clearLogsBtn: document.getElementById("clear-logs-btn"),
};

// =========================================================
// 2. UI Helpers, Tabs & Logging
// =========================================================
function showToast(msg) {
  dom.toast.textContent = msg;
  dom.toast.classList.remove("hidden");
  clearTimeout(dom.toast._timer);
  dom.toast._timer = setTimeout(() => dom.toast.classList.add("hidden"), 2500);
}

function addApiLog(task, model, statusText, kind = "ok", durationMs = 0) {
  state.logs.unshift({
    time: new Date().toLocaleTimeString("vi-VN"),
    task,
    model,
    statusText,
    kind,
    durationMs,
  });
  if (state.logs.length > 25) state.logs.pop();
  localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(state.logs));
  renderLogs();
}

function renderLogs() {
  dom.logCount.textContent = state.logs.length;
  dom.apiLogList.innerHTML = "";
  if (!state.logs.length) {
    dom.apiLogList.innerHTML = `<li class="muted">Chưa có yêu cầu nào được ghi nhận.</li>`;
    return;
  }
  state.logs.forEach((item) => {
    const tagClass = item.kind === "ok" ? "log-ok" : "log-err";
    const li = document.createElement("li");
    li.className = "log-item";
    li.innerHTML = `
      <div>
        <strong>${item.task}</strong> — <code>${item.model}</code>
        <span class="muted">(${item.time}${item.durationMs ? ` • ${item.durationMs}ms` : ""})</span>
      </div>
      <span class="log-tag ${tagClass}">${item.statusText}</span>
    `;
    dom.apiLogList.appendChild(li);
  });
}

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.remove("active");
      b.setAttribute("aria-selected", "false");
    });
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

function renderScoreBars(container, items) {
  container.innerHTML = "";
  items.forEach(({ label, score }) => {
    const pct = (score * 100).toFixed(1);
    const lower = label.toLowerCase();
    const fillClass = lower.includes("pos") ? "positive" : lower.includes("neg") ? "negative" : "";
    const row = document.createElement("div");
    row.className = "score-row";
    row.innerHTML = `
      <div class="score-header">
        <span>${label}</span>
        <span>${pct}%</span>
      </div>
      <div class="bar-track">
        <div class="bar-fill ${fillClass}" style="width: ${pct}%"></div>
      </div>
    `;
    container.appendChild(row);
  });
  container.classList.remove("hidden");
}

function makeProgressCallback(wrapEl, textEl, barEl) {
  return (progress) => {
    wrapEl.classList.remove("hidden");
    if (progress.status === "progress" && typeof progress.progress === "number") {
      const pct = Math.round(progress.progress);
      textEl.textContent = `Đang tải trọng số từ Hugging Face: ${progress.file || ""} (${pct}%)`;
      barEl.style.width = `${pct}%`;
    } else if (progress.status === "done" || progress.status === "ready") {
      barEl.style.width = "100%";
      textEl.textContent = "✓ Đã nạp xong mô hình vào trình duyệt!";
    }
  };
}

// =========================================================
// 3. TAB 1: HUGGING FACE HUB REST API (/api/models)
// =========================================================
function formatNumber(n) {
  if (typeof n !== "number") return "0";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

async function searchHubModels() {
  const query = dom.hubQuery.value.trim();
  const task = dom.hubTask.value;
  const sort = dom.hubSort.value;

  const params = new URLSearchParams({
    sort,
    direction: "-1",
    limit: "12",
  });
  if (query) params.set("search", query);
  if (task) params.set("pipeline_tag", task);

  const url = `https://huggingface.co/api/models?${params.toString()}`;
  dom.hubError.classList.add("hidden");
  dom.hubStatus.textContent = "Đang truy vấn Hugging Face Hub API...";
  dom.hubSearchBtn.disabled = true;
  const t0 = performance.now();

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} từ Hugging Face Hub API`);
    const models = await res.json();

    dom.hubResults.innerHTML = "";
    if (!models.length) {
      dom.hubResults.innerHTML = `<p class="muted">Không tìm thấy mô hình phù hợp.</p>`;
    } else {
      models.forEach((m) => {
        const card = document.createElement("article");
        card.className = "model-card";
        const taskLabel = m.pipeline_tag || "general";
        const libLabel = m.library_name || "transformers";
        card.innerHTML = `
          <div>
            <a class="model-title" href="https://huggingface.co/${m.id}" target="_blank" rel="noopener">
              ${m.id} ↗
            </a>
            <div class="model-meta" style="margin-top:8px;">
              <span class="meta-pill task">${taskLabel}</span>
              <span class="meta-pill">${libLabel}</span>
            </div>
          </div>
          <div class="model-stats">
            <span>⬇ ${formatNumber(m.downloads)} lượt tải</span>
            <span>❤️ ${formatNumber(m.likes)} thích</span>
          </div>
        `;
        dom.hubResults.appendChild(card);
      });
    }

    dom.hubRaw.textContent = JSON.stringify(models.slice(0, 3), null, 2);
    dom.hubRawWrap.classList.remove("hidden");
    const elapsed = Math.round(performance.now() - t0);
    dom.hubStatus.textContent = `✓ Đã tải ${models.length} mô hình từ huggingface.co/api/models (${elapsed}ms)`;
    addApiLog("HF Hub REST API", query || task || "top-models", "200 OK", "ok", elapsed);
  } catch (err) {
    dom.hubStatus.textContent = "";
    dom.hubError.textContent = err.message;
    dom.hubError.classList.remove("hidden");
    addApiLog("HF Hub REST API", query || "models", "ERROR", "err", Math.round(performance.now() - t0));
  } finally {
    dom.hubSearchBtn.disabled = false;
  }
}

dom.hubSearchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  searchHubModels();
});

document.querySelectorAll(".hub-quick").forEach((btn) => {
  btn.addEventListener("click", () => {
    dom.hubQuery.value = btn.dataset.q;
    dom.hubTask.value = btn.dataset.task;
    searchHubModels();
  });
});

// =========================================================
// 4. TAB 2: SENTIMENT ANALYSIS (TRANSFORMERS.JS)
// =========================================================
const SENTIMENT_MODEL = "Xenova/distilbert-base-uncased-finetuned-sst-2-english";

document.querySelectorAll(".sentiment-sample").forEach((btn) => {
  btn.addEventListener("click", () => {
    dom.sentimentInput.value = btn.dataset.text;
  });
});

dom.runSentimentBtn.addEventListener("click", async () => {
  const text = dom.sentimentInput.value.trim();
  if (!text) {
    showToast("Vui lòng nhập câu tiếng Anh cần phân tích.");
    return;
  }

  dom.sentimentError.classList.add("hidden");
  dom.runSentimentBtn.disabled = true;
  const t0 = performance.now();

  try {
    if (!state.pipelines.sentiment) {
      dom.sentimentStatus.textContent = "Đang tải mô hình từ Hugging Face (lần đầu ~10-15s)...";
      state.pipelines.sentiment = await pipeline("sentiment-analysis", SENTIMENT_MODEL, {
        progress_callback: makeProgressCallback(
          dom.sentimentProgressWrap,
          dom.sentimentProgressText,
          dom.sentimentProgressBar
        ),
      });
      dom.sentModelBadge.textContent = "● Đã nạp sẵn (Cached)";
      dom.sentModelBadge.classList.add("ready");
    }

    dom.sentimentStatus.textContent = "Đang suy luận...";
    const output = await state.pipelines.sentiment(text, { top_k: 2 });
    const elapsed = Math.round(performance.now() - t0);

    renderScoreBars(dom.sentimentResult, output);
    dom.sentimentRaw.textContent = JSON.stringify(output, null, 2);
    dom.sentimentRawWrap.classList.remove("hidden");
    dom.sentimentProgressWrap.classList.add("hidden");
    dom.sentimentStatus.textContent = `✓ Hoàn tất (${elapsed}ms)`;
    addApiLog("Sentiment (Transformers.js)", SENTIMENT_MODEL, "200 OK", "ok", elapsed);
  } catch (err) {
    dom.sentimentStatus.textContent = "";
    dom.sentimentError.textContent = `Lỗi: ${err.message}`;
    dom.sentimentError.classList.remove("hidden");
    addApiLog("Sentiment (Transformers.js)", SENTIMENT_MODEL, "ERROR", "err", Math.round(performance.now() - t0));
  } finally {
    dom.runSentimentBtn.disabled = false;
  }
});

// =========================================================
// 5. TAB 3: ZERO-SHOT CLASSIFICATION (TRANSFORMERS.JS)
// =========================================================
const ZEROSHOT_MODEL = "Xenova/mobilebert-uncased-mnli";

document.querySelectorAll(".zeroshot-sample").forEach((btn) => {
  btn.addEventListener("click", () => {
    dom.zeroshotInput.value = btn.dataset.text;
    dom.zeroshotLabels.value = btn.dataset.labels;
  });
});

dom.runZeroshotBtn.addEventListener("click", async () => {
  const text = dom.zeroshotInput.value.trim();
  const labels = dom.zeroshotLabels.value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (!text || labels.length < 2) {
    showToast("Vui lòng nhập văn bản và ít nhất 2 nhãn ngăn cách bằng dấu phẩy.");
    return;
  }

  dom.zeroshotError.classList.add("hidden");
  dom.runZeroshotBtn.disabled = true;
  const t0 = performance.now();

  try {
    if (!state.pipelines.zeroshot) {
      dom.zeroshotStatus.textContent = "Đang tải mô hình MobileBERT từ Hugging Face...";
      state.pipelines.zeroshot = await pipeline("zero-shot-classification", ZEROSHOT_MODEL, {
        progress_callback: makeProgressCallback(
          dom.zsProgressWrap,
          dom.zsProgressText,
          dom.zsProgressBar
        ),
      });
      dom.zsModelBadge.textContent = "● Đã nạp sẵn (Cached)";
      dom.zsModelBadge.classList.add("ready");
    }

    dom.zeroshotStatus.textContent = "Đang phân loại chủ đề...";
    const output = await state.pipelines.zeroshot(text, labels);
    const elapsed = Math.round(performance.now() - t0);

    const items = output.labels.map((label, i) => ({ label, score: output.scores[i] }));
    renderScoreBars(dom.zeroshotResult, items);
    dom.zeroshotRaw.textContent = JSON.stringify(output, null, 2);
    dom.zeroshotRawWrap.classList.remove("hidden");
    dom.zsProgressWrap.classList.add("hidden");
    dom.zeroshotStatus.textContent = `✓ Hoàn tất (${elapsed}ms)`;
    addApiLog("Zero-Shot (Transformers.js)", ZEROSHOT_MODEL, "200 OK", "ok", elapsed);
  } catch (err) {
    dom.zeroshotStatus.textContent = "";
    dom.zeroshotError.textContent = `Lỗi: ${err.message}`;
    dom.zeroshotError.classList.remove("hidden");
    addApiLog("Zero-Shot (Transformers.js)", ZEROSHOT_MODEL, "ERROR", "err", Math.round(performance.now() - t0));
  } finally {
    dom.runZeroshotBtn.disabled = false;
  }
});

// =========================================================
// 6. TAB 4: TEXT SUMMARIZATION (TRANSFORMERS.JS)
// =========================================================
const SUM_MODEL = "Xenova/distilbart-cnn-6-6";

function countWords(str) {
  return str.trim() ? str.trim().split(/\s+/).length : 0;
}

dom.sumInput.addEventListener("input", () => {
  dom.sumWordCount.textContent = `${countWords(dom.sumInput.value)} từ`;
});

document.querySelectorAll(".sum-sample").forEach((btn) => {
  btn.addEventListener("click", () => {
    dom.sumInput.value = btn.dataset.text;
    dom.sumWordCount.textContent = `${countWords(btn.dataset.text)} từ`;
  });
});

dom.runSumBtn.addEventListener("click", async () => {
  const text = dom.sumInput.value.trim();
  if (countWords(text) < 15) {
    showToast("Vui lòng nhập đoạn văn dài ít nhất 15 từ.");
    return;
  }

  dom.sumError.classList.add("hidden");
  dom.runSumBtn.disabled = true;
  const t0 = performance.now();

  try {
    if (!state.pipelines.summarization) {
      dom.sumOutput.textContent = "Đang tải mô hình DistilBART từ Hugging Face (lần đầu ~20-30s)...";
      state.pipelines.summarization = await pipeline("summarization", SUM_MODEL, {
        progress_callback: makeProgressCallback(
          dom.sumProgressWrap,
          dom.sumProgressText,
          dom.sumProgressBar
        ),
      });
      dom.sumModelBadge.textContent = "● Đã nạp sẵn (Cached)";
      dom.sumModelBadge.classList.add("ready");
    }

    dom.sumOutput.textContent = "Đang tạo bản tóm tắt...";
    const output = await state.pipelines.summarization(text, {
      max_new_tokens: 90,
      min_length: 20,
    });
    const elapsed = Math.round(performance.now() - t0);

    const summaryText = output?.[0]?.summary_text || "";
    const origW = countWords(text);
    const sumW = countWords(summaryText);

    dom.sumOutput.textContent = summaryText;
    dom.sumStats.textContent = `Gốc: ${origW} từ → Tóm tắt: ${sumW} từ (Rút gọn ${Math.max(0, Math.round((1 - sumW / origW) * 100))}%) • ${elapsed}ms`;
    dom.sumStats.classList.remove("hidden");
    dom.sumRaw.textContent = JSON.stringify(output, null, 2);
    dom.sumRawWrap.classList.remove("hidden");
    dom.sumProgressWrap.classList.add("hidden");
    addApiLog("Summarization (Transformers.js)", SUM_MODEL, "200 OK", "ok", elapsed);
  } catch (err) {
    dom.sumOutput.innerHTML = `<span class="muted">Không thể tóm tắt.</span>`;
    dom.sumError.textContent = `Lỗi: ${err.message}`;
    dom.sumError.classList.remove("hidden");
    addApiLog("Summarization (Transformers.js)", SUM_MODEL, "ERROR", "err", Math.round(performance.now() - t0));
  } finally {
    dom.runSumBtn.disabled = false;
  }
});

dom.copySumBtn.addEventListener("click", () => {
  const txt = dom.sumOutput.textContent.trim();
  if (!txt || txt.includes("Bản tóm tắt sẽ hiển thị")) return;
  navigator.clipboard.writeText(txt);
  showToast("Đã sao chép bản tóm tắt");
});

// =========================================================
// 7. Nhật ký & Khởi chạy ban đầu
// =========================================================
dom.clearLogsBtn.addEventListener("click", () => {
  state.logs = [];
  localStorage.removeItem(LOG_STORAGE_KEY);
  renderLogs();
  showToast("Đã xóa nhật ký");
});

(function init() {
  renderLogs();
  searchHubModels(); // Tự động gọi Hugging Face Hub API ngay khi mở trang
})();
