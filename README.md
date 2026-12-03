# HF AI Studio — Lab 08 (Hugging Face API)

- **Sinh viên thực hiện:** Phạm Thành Lâm
- **MSSV:** 25127086
- **GitHub:** https://github.com/thanhlampro1012/Lab08

## Giới thiệu
**HF AI Studio** là ứng dụng web tích hợp **Hugging Face Inference Router API** cho phép người dùng trải nghiệm 4 tác vụ AI mã nguồn mở ngay trên trình duyệt:
1. **AI Chat Assistant (LLM):** Gọi `https://router.huggingface.co/v1/chat/completions` (hỗ trợ Qwen 2.5, Llama 3.1, Mistral, Gemma 2).
2. **Phân tích Cảm xúc (Sentiment Analysis):** Gọi `distilbert/distilbert-base-uncased-finetuned-sst-2-english` và hiển thị biểu đồ xác suất.
3. **Phân loại Chủ đề Tự do (Zero-Shot Classification):** Gọi `facebook/bart-large-mnli` với danh sách nhãn tùy chỉnh.
4. **Tóm tắt Văn bản (Summarization):** Gọi `facebook/bart-large-cnn` kèm thống kê tỷ lệ rút gọn.
5. **Tạo Ảnh AI (Text-to-Image):** Gọi `black-forest-labs/FLUX.1-schnell` hoặc `stabilityai/stable-diffusion-xl-base-1.0` và tải ảnh PNG trực tiếp.

## Cách chạy qua VS Code Live Server
1. Giải nén và mở thư mục `Lab08_HF_AI_Studio` trong **Visual Studio Code**.
2. Mở file `index.html` và bấm **Go Live** ở góc dưới bên phải.
3. Tạo Access Token miễn phí tại [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens) (bật quyền **Make calls to Inference Providers**), bấm **🔑 Cấu hình HF Token** trên giao diện và dán chuỗi `hf_...` vào để chạy Live API.
