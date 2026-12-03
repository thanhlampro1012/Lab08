# Lab 08: Hugging Face API Integration — HF AI Studio

**Họ và tên:** Phạm Thành Lâm  
**MSSV:** 25127086  
**Lớp:** 25C05 
**Repository GitHub:** https://github.com/thanhlampro1012/Lab08  

---

## 1. Explanation (Mô tả ứng dụng & Cách tích hợp Hugging Face API)

### 1.1. Tổng quan ứng dụng
**HF AI Studio** là ứng dụng web tích hợp hệ sinh thái **Hugging Face**, cho phép người dùng khám phá kho mô hình AI mã nguồn mở và thực thi trực tiếp các tác vụ Xử lý Ngôn ngữ Tự nhiên (NLP) ngay trên trình duyệt mà không cần máy chủ backend phức tạp.

### 1.2. Lý do kỹ thuật lựa chọn kiến trúc (Hugging Face Hub REST API + Transformers.js)
Trong quá trình phát triển ban đầu với **Hugging Face Inference Router** (`https://router.huggingface.co/v1/chat/completions`), tài khoản miễn phí gặp giới hạn hạn mức tín dụng hàng tháng và máy chủ trả về lỗi **`HTTP 402: Purchase pre-paid credits to continue using Inference Providers`**.

Để giải quyết triệt để rào cản chi phí và đảm bảo ứng dụng luôn hoạt động ổn định, không gián đoạn khi chấm bài hoặc trình diễn, hệ thống được tái cấu trúc kết hợp hai thành phần chính chủ miễn phí từ Hugging Face:
1. **Hugging Face Hub REST API (`https://huggingface.co/api/models`):** Truy vấn trực tiếp dữ liệu thời gian thực về hàng trăm nghìn mô hình AI (lượt tải, lượt thích, thư viện, tác vụ).
2. **Hugging Face Transformers.js (`@huggingface/transformers`):** Thư viện chính thức của Hugging Face cho phép tải trực tiếp trọng số mô hình (ONNX/WASM) từ máy chủ `https://huggingface.co` về trình duyệt và thực thi suy luận cục bộ (client-side inference) với chi phí 0 credit.

### 1.3. Các chức năng chính & Endpoint tích hợp

| Tab / Chức năng | API / Mô hình Hugging Face sử dụng | Mô tả hoạt động |
| :--- | :--- | :--- |
| **1. Khám phá Model** | `GET https://huggingface.co/api/models?search=...&pipeline_tag=...&sort=...` | Tìm kiếm, lọc theo tác vụ AI (LLM, NLP, Summarization, Text-to-Image...), sắp xếp theo lượt tải/lượt thích và hiển thị Raw JSON. |
| **2. Phân tích Cảm xúc** | `Xenova/distilbert-base-uncased-finetuned-sst-2-english` | Phân loại câu tiếng Anh thành `POSITIVE` / `NEGATIVE`, vẽ thanh phần trăm xác suất và hiển thị kết quả JSON. |
| **3. Phân loại Chủ đề (Zero-Shot)** | `Xenova/mobilebert-uncased-mnli` | Phân loại văn bản theo danh sách nhãn chủ đề tự nhập (ngăn cách bằng dấu phẩy) không cần huấn luyện lại. |
| **4. Tóm tắt Văn bản** | `Xenova/distilbart-cnn-6-6` | Tóm tắt tự động đoạn văn tiếng Anh dài, thống kê số từ gốc, số từ sau tóm tắt và tỷ lệ rút gọn (%). |
| **5. Nhật ký hoạt động** | `localStorage` + Performance Timing | Ghi nhận lịch sử gọi API/mô hình kèm thời gian phản hồi (`ms`) và trạng thái (`200 OK` / `ERROR`). |

---

## 2. Source Code (Mã nguồn)

### 2.1. Cấu trúc thư mục
```text
25127086_W08_01/
├── index.html       # Giao diện 4 tab chức năng, khung Raw JSON và Nhật ký API
├── styles.css       # Định dạng giao diện responsive hiện đại (Grid/Flexbox)
├── app.js           # Logic gọi HF Hub REST API và nạp pipeline @huggingface/transformers
├── README.md        # Hướng dẫn cài đặt và chạy qua VS Code Live Server
├── .gitignore       # Danh sách tệp bỏ qua khi commit Git
├── Lab08_Report.md  # Báo cáo thuyết minh định dạng Markdown
└── Lab08_Report.pdf # Báo cáo thuyết minh định dạng PDF
```

### 2.2. Liên kết mã nguồn đầy đủ
* **GitHub Repository:** https://github.com/thanhlampro1012/Lab08

---

## 3. Video Demonstration (Video minh họa)

* **Link Video Demo:** `https://drive.google.com/file/d/1Ea2NbrgAWyd-1YekkbhGzeFUkyUbz-QH/view?usp=sharing`
* **Thời lượng:** ~2–3 phút
* **Nội dung trình diễn trong video:**
  1. Mở ứng dụng qua VS Code Live Server (`http://127.0.0.1:5500/index.html`) cùng tab **Network (Fetch/XHR)** trong DevTools.
  2. Thử nghiệm Tab 1 (**Khám phá Model**): tìm kiếm và lọc mô hình, chứng minh request tới `https://huggingface.co/api/models` trả về `HTTP 200 OK` và mở xem Raw JSON.
  3. Thử nghiệm Tab 2 (**Phân tích Cảm xúc**), Tab 3 (**Phân loại Chủ đề Zero-Shot**) và Tab 4 (**Tóm tắt Văn bản**) bằng các câu mẫu để minh họa quá trình tải/suy luận mô hình Hugging Face ngay trên trình duyệt.
  4. Kiểm tra bảng **Nhật ký hoạt động Hugging Face API** hiển thị đầy đủ các lượt gọi thành công.

---

## 4. AI Usage Declaration (Tuyên bố sử dụng công cụ AI)

Trong quá trình thực hiện bài Lab 08, tôi có sử dụng công cụ AI (Google Gemini) với mục đích hỗ trợ học tập và phát triển phần mềm như sau:

* **Phạm vi sử dụng:**
  * Gợi ý kiến trúc chuyển đổi từ Hugging Face Inference Router sang kết hợp **Hugging Face Hub REST API** và **Transformers.js** sau khi gặp giới hạn hạn mức miễn phí (`HTTP 402`).
  * Hỗ trợ xây dựng khung giao diện 4 tab (`index.html`, `styles.css`), hàm gọi API bất đồng bộ và thanh tiến trình tải mô hình trong `app.js`.
* **Phần tự thực hiện và kiểm chứng:**
  * Tự tạo tài khoản, kiểm thử token/provider trên Hugging Face và xác nhận lỗi `HTTP 402` thực tế trên DevTools.
  * Tự triển khai chạy dự án bằng VS Code Live Server, kiểm thử tất cả 4 tab chức năng với dữ liệu mẫu và văn bản tự nhập.
  * Tự quản lý mã nguồn bằng Git, đẩy các commit lên GitHub và quay video trình diễn sản phẩm thực tế.
  * Rà soát bố cục toàn dự án và báo cáo.

Tôi cam đoan đã đọc hiểu toàn bộ mã nguồn đã nộp và chịu hoàn toàn trách nhiệm về bài làm của mình.

---

## 5. Git Commit History (Lịch sử Commit Git)

```text
cc4c29a - Phạm Thành Lâm (2026-12-03): docs: fix typo and sync folder name in report and README
 Lab08_Report.md | 4 ++--
 README.md       | 2 +-
 2 files changed, 3 insertions(+), 3 deletions(-)

870ff7f - Phạm Thành Lâm (2026-12-03): docs: update Git commit history in Lab 08 report
 Lab08_Report.md | 33 ++++++++++++++++++++++++++++++++-
 1 file changed, 32 insertions(+), 1 deletion(-)

2083f8c - Phạm Thành Lâm (2026-12-03): docs: add Lab 08 report
 Lab08_Report.md | 86 +++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 1 file changed, 86 insertions(+)

3deff4f - Phạm Thành Lâm (2026-12-03): feat: switch to Hugging Face Hub REST API and Transformers.js for free client-side inference
 README.md  |  20 +-
 app.js     | 774 +++++++++++++++++++------------------------------------------
 index.html | 421 ++++++++++++++-------------------
 styles.css | 323 +++++++++-----------------
 4 files changed, 532 insertions(+), 1006 deletions(-)

c4cb44b - Phạm Thành Lâm (2026-12-03): fix: fetch live supported models from Hugging Face Router /v1/models
 index.html | 11 ++++++++---
 1 file changed, 8 insertions(+), 3 deletions(-)

ec19aa8 - Phạm Thành Lâm (2026-12-03): fix: fetch live supported chat models from Hugging Face Router /v1/models
 app.js | 83 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 1 file changed, 83 insertions(+)

e734b2c - Phạm Thành Lâm (2026-12-03): feat: integrate Hugging Face Router API for LLM chat, NLP, summarization, and text-to-image
 app.js | 703 +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 1 file changed, 703 insertions(+)

d8673c5 - Phạm Thành Lâm (2026-12-03): feat: build multi-tab AI studio UI, token modal, and API log panel
 index.html | 380 ++++++++++++++++++++++++++++++++++
 styles.css | 676 +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 2 files changed, 1056 insertions(+)

3dd748b - Phạm Thành Lâm (2026-12-03): chore: initialize HF AI Studio project structure for Lab 08
 .gitignore |  4 ++++
 README.md  | 18 ++++++++++++++++++
 2 files changed, 22 insertions(+)
```
