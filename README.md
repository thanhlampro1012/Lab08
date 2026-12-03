# HF AI Studio — Lab 08 (Hugging Face Hub API & Transformers.js)

- **Sinh viên thực hiện:** Phạm Thành Lâm
- **MSSV:** 25127086
- **GitHub:** https://github.com/thanhlampro1012/Lab08

## Giới thiệu
**HF AI Studio** tích hợp hệ sinh thái **Hugging Face** hoàn toàn miễn phí (không tốn credit, không dính lỗi `HTTP 402`):
1. **Hugging Face Hub REST API (`https://huggingface.co/api/models`):** Tìm kiếm, lọc theo tác vụ AI và sắp xếp theo lượt tải / lượt thích hàng trăm nghìn mô hình trực tiếp từ Hugging Face Hub kèm Raw JSON.
2. **Hugging Face Transformers.js (`@huggingface/transformers`):** Tải trực tiếp trọng số mô hình từ `huggingface.co` về trình duyệt để chạy 3 tác vụ NLP thực tế:
   - **Phân tích cảm xúc (Sentiment Analysis):** `Xenova/distilbert-base-uncased-finetuned-sst-2-english`
   - **Phân loại chủ đề (Zero-Shot Classification):** `Xenova/mobilebert-uncased-mnli`
   - **Tóm tắt văn bản (Summarization):** `Xenova/distilbart-cnn-6-6`

## Cách chạy qua VS Code Live Server
1. Mở thư mục `Lab08_HF_AI_Studio` bằng **Visual Studio Code**.
2. Mở file `index.html` và bấm nút **Go Live** ở góc dưới bên phải.
3. Không cần nhập Token hay Credit — toàn bộ 4 tab đều hoạt động trực tiếp ngay lập tức.
