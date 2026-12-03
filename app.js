/**
 * HF AI Studio — Core Application Logic (Lab 08: Hugging Face API)
 * Tích hợp Hugging Face Inference Router:
 *  1. Chat Completions (LLM): https://router.huggingface.co/v1/chat/completions
 *  2. Sentiment Analysis:     https://router.huggingface.co/hf-inference/models/distilbert/distilbert-base-uncased-finetuned-sst-2-english
 *  3. Zero-Shot Classify:     https://router.huggingface.co/hf-inference/models/facebook/bart-large-mnli
 *  4. Text Summarization:     https://router.huggingface.co/hf-inference/models/facebook/bart-large-cnn
 *  5. Text-to-Image:          https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell
 */

const HF_ROUTER_BASE = "https://router.huggingface.co";
const TOKEN_STORAGE_KEY = "hf_studio_access_token";
const LOG_STORAGE_KEY = "hf_studio_api_logs";

const PERSONA_PROMPTS = {
  general:
    "Bạn là trợ lý học tập ngành Công nghệ Thông tin thân thiện, giải thích súc tích, rõ ràng và ưu tiên trả lời bằng tiếng Việt.",
  english:
    "You are an IELTS English tutor. Help the user improve English writing, vocabulary, and grammar clearly with concise Vietnamese explanations when helpful.",
  code:
    "Bạn là kỹ sư phần mềm giúp giải thích thuật toán, review code sạch và chỉ ra độ phức tạp thời gian/không gian ngắn gọn.",
};

const state = {
  token: localStorage.getItem(TOKEN_STORAGE_KEY) || "",
  chatHistory: [],
  logs: JSON.parse(localStorage.getItem(LOG_STORAGE_KEY) || "[]"),
  lastImageUrl: null,
};

// =========================================================
// 1. DOM References
// =========================================================
const dom = {
  tokenStatusBadge: document.getElementById("token-status-badge"),
  demoBanner: document.getElementById("demo-banner"),
  openTokenBtn: document.getElementById("open-token-btn"),
  bannerTokenBtn: document.getElementById("banner-token-btn"),
  tokenModal: document.getElementById("token-modal"),
  closeModalBtn: document.getElementById("close-modal-btn"),
  hfTokenInput: document.getElementById("hf-token-input"),
  saveTokenBtn: document.getElementById("save-token-btn"),
  clearTokenBtn: document.getElementById("clear-token-btn"),
  toast: document.getElementById("toast"),

  // Chat
  chatModel: document.getElementById("chat-model"),
  refreshModelsBtn: document.getElementById("refresh-models-btn"),
  chatPersona: document.getElementById("chat-persona"),
  clearChatBtn: document.getElementById("clear-chat-btn"),
  chatMessages: document.getElementById("chat-messages"),
  chatForm: document.getElementById("chat-form"),
  chatInput: document.getElementById("chat-input"),
  chatSendBtn: document.getElementById("chat-send-btn"),
  chatError: document.getElementById("chat-error"),

  // Sentiment
  sentimentInput: document.getElementById("sentiment-input"),
  runSentimentBtn: document.getElementById("run-sentiment-btn"),
  sentimentStatus: document.getElementById("sentiment-status"),
  sentimentError: document.getElementById("sentiment-error"),
  sentimentResult: document.getElementById("sentiment-result"),
  sentimentRawWrap: document.getElementById("sentiment-raw-wrap"),
  sentimentRaw: document.getElementById("sentiment-raw"),

  // Zero-Shot
  zeroshotInput: document.getElementById("zeroshot-input"),
  zeroshotLabels: document.getElementById("zeroshot-labels"),
  runZeroshotBtn: document.getElementById("run-zeroshot-btn"),
  zeroshotStatus: document.getElementById("zeroshot-status"),
  zeroshotError: document.getElementById("zeroshot-error"),
  zeroshotResult: document.getElementById("zeroshot-result"),
  zeroshotRawWrap: document.getElementById("zeroshot-raw-wrap"),
  zeroshotRaw: document.getElementById("zeroshot-raw"),

  // Summarization
  sumInput: document.getElementById("sum-input"),
  sumMaxLen: document.getElementById("sum-max-len"),
  sumWordCount: document.getElementById("sum-word-count"),
  runSumBtn: document.getElementById("run-sum-btn"),
  copySumBtn: document.getElementById("copy-sum-btn"),
  sumOutput: document.getElementById("sum-output"),
  sumStats: document.getElementById("sum-stats"),
  sumError: document.getElementById("sum-error"),
  sumRawWrap: document.getElementById("sum-raw-wrap"),
  sumRaw: document.getElementById("sum-raw"),

  // Text-to-Image
  imageModel: document.getElementById("image-model"),
  imagePrompt: document.getElementById("image-prompt"),
  runImageBtn: document.getElementById("run-image-btn"),
  imageStatus: document.getElementById("image-status"),
  imageError: document.getElementById("image-error"),
  imageStage: document.getElementById("image-stage"),
  generatedImg: document.getElementById("generated-img"),
  imageMeta: document.getElementById("image-meta"),
  downloadImgBtn: document.getElementById("download-img-btn"),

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
  dom.toast._timer = setTimeout(() => dom.toast.classList.add("hidden"), 2600);
}

function updateTokenUI() {
  if (state.token) {
    dom.tokenStatusBadge.textContent = "● Hugging Face Live API (Token Active)";
    dom.tokenStatusBadge.className = "status-badge badge-live";
    dom.demoBanner.classList.add("hidden");
  } else {
    dom.tokenStatusBadge.textContent = "● Chế độ Demo (Chưa có Token)";
    dom.tokenStatusBadge.className = "status-badge badge-demo";
    dom.demoBanner.classList.remove("hidden");
  }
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
    dom.apiLogList.innerHTML = `<li class="muted">Chưa có yêu cầu API nào được ghi nhận.</li>`;
    return;
  }
  state.logs.forEach((item) => {
    const tagClass =
      item.kind === "ok" ? "log-ok" : item.kind === "demo" ? "log-demo" : "log-err";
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

// Chuyển Tab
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

// =========================================================
// 3. Core Fetch Wrapper cho Hugging Face API
// =========================================================
function parseHfError(status, payloadText) {
  let detail = payloadText;
  try {
    const parsed = JSON.parse(payloadText);
    detail = parsed.error?.message || parsed.error || parsed.message || payloadText;
  } catch {
    // giữ nguyên chuỗi text
  }

  if (status === 401) {
    return "Lỗi 401: Hugging Face Access Token không hợp lệ. Vui lòng kiểm tra lại chuỗi hf_...";
  }
  if (status === 403) {
    return "Lỗi 403: Token thiếu quyền gọi Inference API. Hãy tạo Fine-grained token và bật quyền 'Make calls to Inference Providers'.";
  }
  if (status === 503) {
    return `Lỗi 503: Mô hình đang khởi động (Cold Start). Vui lòng đợi 10–20 giây rồi bấm thử lại. (${detail})`;
  }
  if (status === 400 && /not supported by any provider/i.test(String(detail))) {
    return (
      `Lỗi 400: Mô hình này chưa có provider hỗ trợ trên tài khoản của bạn. ` +
      `Hãy bấm nút "🔄 Tải model khả dụng" phía trên để lấy đúng danh sách model dùng được, ` +
      `hoặc bật thêm Inference Providers tại huggingface.co/settings/inference-providers.`
    );
  }
  if (status === 429) {
    return "Lỗi 429: Đã chạm giới hạn lượt gọi miễn phí tạm thời. Vui lòng thử lại sau ít phút.";
  }
  return `Lỗi HTTP ${status}: ${detail}`;
}

async function callHfJson(url, bodyObj) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${state.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(bodyObj),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(parseHfError(response.status, text));
  }
  return response.json();
}

// =========================================================
// 3.5. Tự động tải danh sách LLM khả dụng từ HF Router (/v1/models)
// =========================================================
async function loadAvailableChatModels(silent = false) {
  if (!state.token) {
    if (!silent) showToast("Vui lòng nhập Hugging Face Token trước khi tải danh sách model.");
    return;
  }

  dom.refreshModelsBtn.disabled = true;
  const origLabel = dom.refreshModelsBtn.textContent;
  dom.refreshModelsBtn.textContent = "⏳ Đang tải...";

  try {
    const res = await fetch(`${HF_ROUTER_BASE}/v1/models`, {
      headers: { Authorization: `Bearer ${state.token}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await res.json();
    const allModels = Array.isArray(payload.data) ? payload.data : [];

    // Ưu tiên các model có provider khả dụng và phổ biến (Qwen, Llama, Gemma, DeepSeek, SmolLM, Mistral)
    const chatCandidates = allModels.filter((m) => {
      const id = (m.id || "").toLowerCase();
      const hasProviders = !Array.isArray(m.providers) || m.providers.some((p) => p.status === "live");
      return hasProviders && !id.includes("embed") && !id.includes("whisper") && !id.includes("flux");
    });

    const preferredKeywords = ["qwen", "llama", "smollm", "deepseek", "gemma", "mistral"];
    chatCandidates.sort((a, b) => {
      const score = (id) => {
        const l = id.toLowerCase();
        const idx = preferredKeywords.findIndex((k) => l.includes(k));
        return idx === -1 ? 99 : idx;
      };
      return score(a.id) - score(b.id);
    });

    const topModels = chatCandidates.slice(0, 30);
    if (!topModels.length) {
      if (!silent) showToast("Chưa tìm thấy model khả dụng. Hãy bật Inference Providers trên Hugging Face.");
      return;
    }

    const previousVal = dom.chatModel.value;
    dom.chatModel.innerHTML = "";
    topModels.forEach((m) => {
      const opt = document.createElement("option");
      opt.value = m.id;
      const liveProviders = Array.isArray(m.providers)
        ? m.providers.filter((p) => p.status === "live").map((p) => p.provider).slice(0, 2).join(", ")
        : "";
      opt.textContent = liveProviders ? `${m.id} (${liveProviders})` : m.id;
      dom.chatModel.appendChild(opt);
    });

    if (topModels.some((m) => m.id === previousVal)) {
      dom.chatModel.value = previousVal;
    }

    if (!silent) showToast(`Đã tải ${topModels.length} model khả dụng từ Hugging Face!`);
  } catch (err) {
    if (!silent) showToast(`Không tải được danh sách model (${err.message}).`);
  } finally {
    dom.refreshModelsBtn.disabled = false;
    dom.refreshModelsBtn.textContent = origLabel;
  }
}

// =========================================================
// 4. TAB 1: AI Chat Assistant (HF Router /v1/chat/completions)
// =========================================================
function appendChatMessage(role, text) {
  const div = document.createElement("div");
  div.className = `chat-msg ${role}`;
  div.innerHTML = `<div class="msg-role">${role === "user" ? "👤 Bạn" : "🤗 HF Assistant"}</div><div class="msg-body"></div>`;
  div.querySelector(".msg-body").textContent = text;
  dom.chatMessages.appendChild(div);
  dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;
  return div;
}

async function handleChatSubmit(promptText) {
  const model = dom.chatModel.value;
  const personaKey = dom.chatPersona.value;
  dom.chatError.classList.add("hidden");

  appendChatMessage("user", promptText);
  state.chatHistory.push({ role: "user", content: promptText });

  const thinkingEl = appendChatMessage("assistant", "Đang suy nghĩ và gọi Hugging Face Router API...");
  dom.chatSendBtn.disabled = true;

  const t0 = performance.now();

  // Chế độ Demo khi chưa có HF Token
  if (!state.token) {
    await new Promise((r) => setTimeout(r, 450));
    const demoReply =
      `[CHẾ ĐỘ DEMO — ${model}]
` +
      `Bạn vừa gửi câu hỏi: "${promptText}"

` +
      `Hãy bấm nút "🔑 Cấu hình HF Token" ở góc trên bên phải và dán Hugging Face Access Token miễn phí để nhận câu trả lời trực tiếp từ mô hình ${model} qua endpoint /v1/chat/completions.`;
    thinkingEl.querySelector(".msg-body").textContent = demoReply;
    state.chatHistory.push({ role: "assistant", content: demoReply });
    addApiLog("Chat Completions", model, "DEMO", "demo", Math.round(performance.now() - t0));
    dom.chatSendBtn.disabled = false;
    return;
  }

  try {
    const messages = [
      { role: "system", content: PERSONA_PROMPTS[personaKey] },
      ...state.chatHistory.slice(-8),
    ];

    const data = await callHfJson(`${HF_ROUTER_BASE}/v1/chat/completions`, {
      model,
      messages,
      max_tokens: 512,
      temperature: 0.7,
    });

    const reply = data?.choices?.[0]?.message?.content?.trim() || "(Mô hình không trả về nội dung)";
    thinkingEl.querySelector(".msg-body").textContent = reply;
    state.chatHistory.push({ role: "assistant", content: reply });
    addApiLog("Chat Completions", model, "200 OK", "ok", Math.round(performance.now() - t0));
  } catch (err) {
    thinkingEl.remove();
    state.chatHistory.pop();
    dom.chatError.textContent = err.message;
    dom.chatError.classList.remove("hidden");
    addApiLog("Chat Completions", model, "ERROR", "err", Math.round(performance.now() - t0));
  } finally {
    dom.chatSendBtn.disabled = false;
  }
}

dom.chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const prompt = dom.chatInput.value.trim();
  if (!prompt) return;
  dom.chatInput.value = "";
  handleChatSubmit(prompt);
});

dom.chatInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    dom.chatForm.requestSubmit();
  }
});

dom.clearChatBtn.addEventListener("click", () => {
  state.chatHistory = [];
  dom.chatMessages.innerHTML = `
    <div class="chat-msg assistant">
      <div class="msg-role">🤗 HF Assistant</div>
      <div class="msg-body">Đã làm mới cuộc hội thoại. Hãy đặt câu hỏi mới nhé!</div>
    </div>`;
});

document.querySelectorAll(".chat-sample").forEach((btn) => {
  btn.addEventListener("click", () => {
    dom.chatInput.value = btn.dataset.prompt;
    dom.chatInput.focus();
  });
});

// =========================================================
// 5. TAB 2A: Sentiment Analysis
// =========================================================
const SENTIMENT_MODEL = "distilbert/distilbert-base-uncased-finetuned-sst-2-english";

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

dom.runSentimentBtn.addEventListener("click", async () => {
  const text = dom.sentimentInput.value.trim();
  if (!text) {
    showToast("Vui lòng nhập văn bản cần phân tích cảm xúc.");
    return;
  }

  dom.sentimentError.classList.add("hidden");
  dom.sentimentStatus.textContent = "Đang gọi Hugging Face API...";
  dom.runSentimentBtn.disabled = true;
  const t0 = performance.now();

  if (!state.token) {
    await new Promise((r) => setTimeout(r, 350));
    const isNeg = /(bad|slow|error|timeout|confusing|hate|worst|outdated)/i.test(text);
    const mockRaw = [[
      { label: isNeg ? "NEGATIVE" : "POSITIVE", score: 0.9624 },
      { label: isNeg ? "POSITIVE" : "NEGATIVE", score: 0.0376 },
    ]];
    renderScoreBars(dom.sentimentResult, mockRaw[0]);
    dom.sentimentRaw.textContent = JSON.stringify(mockRaw, null, 2);
    dom.sentimentRawWrap.classList.remove("hidden");
    dom.sentimentStatus.textContent = "✓ Hoàn tất (Demo Mode)";
    addApiLog("Sentiment Analysis", SENTIMENT_MODEL, "DEMO", "demo", Math.round(performance.now() - t0));
    dom.runSentimentBtn.disabled = false;
    return;
  }

  try {
    const data = await callHfJson(`${HF_ROUTER_BASE}/hf-inference/models/${SENTIMENT_MODEL}`, {
      inputs: text,
    });
    const scores = Array.isArray(data[0]) ? data[0] : data;
    scores.sort((a, b) => b.score - a.score);
    renderScoreBars(dom.sentimentResult, scores);
    dom.sentimentRaw.textContent = JSON.stringify(data, null, 2);
    dom.sentimentRawWrap.classList.remove("hidden");
    dom.sentimentStatus.textContent = "✓ Hoàn tất (Live)";
    addApiLog("Sentiment Analysis", SENTIMENT_MODEL, "200 OK", "ok", Math.round(performance.now() - t0));
  } catch (err) {
    dom.sentimentStatus.textContent = "";
    dom.sentimentError.textContent = err.message;
    dom.sentimentError.classList.remove("hidden");
    addApiLog("Sentiment Analysis", SENTIMENT_MODEL, "ERROR", "err", Math.round(performance.now() - t0));
  } finally {
    dom.runSentimentBtn.disabled = false;
  }
});

document.querySelectorAll(".sentiment-sample").forEach((btn) => {
  btn.addEventListener("click", () => {
    dom.sentimentInput.value = btn.dataset.text;
  });
});

// =========================================================
// 6. TAB 2B: Zero-Shot Classification
// =========================================================
const ZEROSHOT_MODEL = "facebook/bart-large-mnli";

dom.runZeroshotBtn.addEventListener("click", async () => {
  const text = dom.zeroshotInput.value.trim();
  const labels = dom.zeroshotLabels.value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (!text || labels.length < 2) {
    showToast("Nhập văn bản và ít nhất 2 nhãn chủ đề ngăn cách bằng dấu phẩy.");
    return;
  }

  dom.zeroshotError.classList.add("hidden");
  dom.zeroshotStatus.textContent = "Đang gọi Hugging Face API...";
  dom.runZeroshotBtn.disabled = true;
  const t0 = performance.now();

  if (!state.token) {
    await new Promise((r) => setTimeout(r, 400));
    const mockScores = labels.map((label, idx) => ({
      label,
      score: idx === 0 ? 0.62 : idx === 1 ? 0.24 : 0.14 / Math.max(1, labels.length - 2),
    }));
    const mockRaw = {
      sequence: text,
      labels: mockScores.map((s) => s.label),
      scores: mockScores.map((s) => Number(s.score.toFixed(4))),
    };
    renderScoreBars(dom.zeroshotResult, mockScores);
    dom.zeroshotRaw.textContent = JSON.stringify(mockRaw, null, 2);
    dom.zeroshotRawWrap.classList.remove("hidden");
    dom.zeroshotStatus.textContent = "✓ Hoàn tất (Demo Mode)";
    addApiLog("Zero-Shot Classify", ZEROSHOT_MODEL, "DEMO", "demo", Math.round(performance.now() - t0));
    dom.runZeroshotBtn.disabled = false;
    return;
  }

  try {
    const data = await callHfJson(`${HF_ROUTER_BASE}/hf-inference/models/${ZEROSHOT_MODEL}`, {
      inputs: text,
      parameters: { candidate_labels: labels },
    });

    // Hỗ trợ cả định dạng mảng [{label, score}] và object {labels, scores}
    let items = [];
    if (Array.isArray(data)) {
      items = data;
    } else if (data.labels && data.scores) {
      items = data.labels.map((label, i) => ({ label, score: data.scores[i] }));
    }
    items.sort((a, b) => b.score - a.score);

    renderScoreBars(dom.zeroshotResult, items);
    dom.zeroshotRaw.textContent = JSON.stringify(data, null, 2);
    dom.zeroshotRawWrap.classList.remove("hidden");
    dom.zeroshotStatus.textContent = "✓ Hoàn tất (Live)";
    addApiLog("Zero-Shot Classify", ZEROSHOT_MODEL, "200 OK", "ok", Math.round(performance.now() - t0));
  } catch (err) {
    dom.zeroshotStatus.textContent = "";
    dom.zeroshotError.textContent = err.message;
    dom.zeroshotError.classList.remove("hidden");
    addApiLog("Zero-Shot Classify", ZEROSHOT_MODEL, "ERROR", "err", Math.round(performance.now() - t0));
  } finally {
    dom.runZeroshotBtn.disabled = false;
  }
});

document.querySelectorAll(".zeroshot-sample").forEach((btn) => {
  btn.addEventListener("click", () => {
    dom.zeroshotInput.value = btn.dataset.text;
    dom.zeroshotLabels.value = btn.dataset.labels;
  });
});

// =========================================================
// 7. TAB 3: Text Summarization
// =========================================================
const SUM_MODEL = "facebook/bart-large-cnn";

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
    showToast("Vui lòng nhập đoạn văn dài ít nhất 15 từ để tóm tắt.");
    return;
  }

  const maxLength = parseInt(dom.sumMaxLen.value, 10);
  dom.sumError.classList.add("hidden");
  dom.sumOutput.textContent = "Đang tóm tắt bằng Hugging Face BART-Large-CNN...";
  dom.runSumBtn.disabled = true;
  const t0 = performance.now();

  if (!state.token) {
    await new Promise((r) => setTimeout(r, 450));
    const sentences = text.split(/(?<=[.!?])\s+/);
    const demoSummary = `[Demo Mode] ${sentences[0]} ${sentences[sentences.length - 1] || ""}`.trim();
    const origW = countWords(text);
    const sumW = countWords(demoSummary);
    dom.sumOutput.textContent = demoSummary;
    dom.sumStats.textContent = `Gốc: ${origW} từ → Tóm tắt: ${sumW} từ (Rút gọn ${Math.max(0, Math.round((1 - sumW / origW) * 100))}%)`;
    dom.sumStats.classList.remove("hidden");
    dom.sumRaw.textContent = JSON.stringify([{ summary_text: demoSummary }], null, 2);
    dom.sumRawWrap.classList.remove("hidden");
    addApiLog("Summarization", SUM_MODEL, "DEMO", "demo", Math.round(performance.now() - t0));
    dom.runSumBtn.disabled = false;
    return;
  }

  try {
    const data = await callHfJson(`${HF_ROUTER_BASE}/hf-inference/models/${SUM_MODEL}`, {
      inputs: text,
      parameters: { max_length: maxLength, min_length: 25 },
    });

    const summaryText = data?.[0]?.summary_text || data?.summary_text || "";
    const origW = countWords(text);
    const sumW = countWords(summaryText);

    dom.sumOutput.textContent = summaryText;
    dom.sumStats.textContent = `Gốc: ${origW} từ → Tóm tắt: ${sumW} từ (Rút gọn ${Math.max(0, Math.round((1 - sumW / origW) * 100))}%)`;
    dom.sumStats.classList.remove("hidden");
    dom.sumRaw.textContent = JSON.stringify(data, null, 2);
    dom.sumRawWrap.classList.remove("hidden");
    addApiLog("Summarization", SUM_MODEL, "200 OK", "ok", Math.round(performance.now() - t0));
  } catch (err) {
    dom.sumOutput.innerHTML = `<span class="muted">Không thể tóm tắt.</span>`;
    dom.sumError.textContent = err.message;
    dom.sumError.classList.remove("hidden");
    addApiLog("Summarization", SUM_MODEL, "ERROR", "err", Math.round(performance.now() - t0));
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
// 8. TAB 4: Text-to-Image Studio
// =========================================================
document.querySelectorAll(".img-sample").forEach((btn) => {
  btn.addEventListener("click", () => {
    dom.imagePrompt.value = btn.dataset.prompt;
  });
});

function createDemoSvgDataUrl(promptText) {
  const safePrompt = promptText.slice(0, 75).replace(/[<>&"]/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="440">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0f172a"/>
        <stop offset="50%" stop-color="#1d4ed8"/>
        <stop offset="100%" stop-color="#0ea5e9"/>
      </linearGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <text x="50%" y="42%" text-anchor="middle" fill="#ffffff" font-family="Segoe UI, sans-serif" font-size="28" font-weight="bold">HF AI Studio — Demo Preview</text>
    <text x="50%" y="54%" text-anchor="middle" fill="#e2e8f0" font-family="Segoe UI, sans-serif" font-size="16">Prompt: ${safePrompt}</text>
    <text x="50%" y="66%" text-anchor="middle" fill="#fde68a" font-family="Segoe UI, sans-serif" font-size="15">Nhập Hugging Face Token để tạo ảnh thật bằng FLUX.1-schnell</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

dom.runImageBtn.addEventListener("click", async () => {
  const prompt = dom.imagePrompt.value.trim();
  const model = dom.imageModel.value;
  if (!prompt) {
    showToast("Vui lòng nhập mô tả hình ảnh (Prompt).");
    return;
  }

  dom.imageError.classList.add("hidden");
  dom.imageStatus.textContent = `Đang tạo ảnh bằng ${model} (có thể mất 5–15 giây)...`;
  dom.runImageBtn.disabled = true;
  const t0 = performance.now();

  if (!state.token) {
    await new Promise((r) => setTimeout(r, 450));
    const url = createDemoSvgDataUrl(prompt);
    dom.generatedImg.src = url;
    dom.downloadImgBtn.href = url;
    dom.downloadImgBtn.download = "hf-demo-preview.svg";
    dom.imageMeta.textContent = `Chế độ Demo • Model: ${model}`;
    dom.imageStage.classList.remove("hidden");
    dom.imageStatus.textContent = "✓ Đã hiển thị ảnh minh họa (Demo Mode)";
    addApiLog("Text-to-Image", model, "DEMO", "demo", Math.round(performance.now() - t0));
    dom.runImageBtn.disabled = false;
    return;
  }

  try {
    const response = await fetch(`${HF_ROUTER_BASE}/hf-inference/models/${model}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${state.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ inputs: prompt }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(parseHfError(response.status, errText));
    }

    const blob = await response.blob();
    if (state.lastImageUrl) URL.revokeObjectURL(state.lastImageUrl);
    state.lastImageUrl = URL.createObjectURL(blob);

    const elapsed = Math.round(performance.now() - t0);
    dom.generatedImg.src = state.lastImageUrl;
    dom.downloadImgBtn.href = state.lastImageUrl;
    dom.downloadImgBtn.download = `hf-ai-studio-${Date.now()}.png`;
    dom.imageMeta.textContent = `Model: ${model} • Thời gian tạo: ${(elapsed / 1000).toFixed(1)}s`;
    dom.imageStage.classList.remove("hidden");
    dom.imageStatus.textContent = "✓ Tạo ảnh thành công (Live)";
    addApiLog("Text-to-Image", model, "200 OK", "ok", elapsed);
  } catch (err) {
    dom.imageStatus.textContent = "";
    dom.imageError.textContent = err.message;
    dom.imageError.classList.remove("hidden");
    addApiLog("Text-to-Image", model, "ERROR", "err", Math.round(performance.now() - t0));
  } finally {
    dom.runImageBtn.disabled = false;
  }
});

// =========================================================
// 9. Modal Token & Nhật ký API
// =========================================================
const openTokenModal = () => {
  dom.hfTokenInput.value = state.token;
  dom.tokenModal.classList.remove("hidden");
};
const closeTokenModal = () => dom.tokenModal.classList.add("hidden");

dom.openTokenBtn.addEventListener("click", openTokenModal);
dom.bannerTokenBtn.addEventListener("click", openTokenModal);
dom.closeModalBtn.addEventListener("click", closeTokenModal);

dom.saveTokenBtn.addEventListener("click", () => {
  const val = dom.hfTokenInput.value.trim();
  if (!val.startsWith("hf_")) {
    showToast("Token Hugging Face hợp lệ thường bắt đầu bằng 'hf_'.");
  }
  state.token = val;
  localStorage.setItem(TOKEN_STORAGE_KEY, val);
  updateTokenUI();
  closeTokenModal();
  showToast("Đã lưu Hugging Face Access Token!");
  loadAvailableChatModels(false);
});

dom.refreshModelsBtn.addEventListener("click", () => loadAvailableChatModels(false));

dom.clearTokenBtn.addEventListener("click", () => {
  state.token = "";
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  updateTokenUI();
  closeTokenModal();
  showToast("Đã chuyển sang Chế độ Demo");
});

dom.clearLogsBtn.addEventListener("click", () => {
  state.logs = [];
  localStorage.removeItem(LOG_STORAGE_KEY);
  renderLogs();
  showToast("Đã xóa nhật ký API");
});

// =========================================================
// 10. Khởi chạy ban đầu
// =========================================================
(function init() {
  updateTokenUI();
  renderLogs();
  if (state.token) {
    loadAvailableChatModels(true);
  }
})();
