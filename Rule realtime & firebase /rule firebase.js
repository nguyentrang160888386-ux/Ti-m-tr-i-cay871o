rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    // Mặc định chặn toàn bộ đọc/ghi ở mọi đường dẫn chưa khai báo
    match /{document=**} {
      allow read, write: if false;
    }

    function isSignedIn() {
      return request.auth != null;
    }

    function isValidId(id) {
      return id is string && id.size() >= 1 && id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\-]+$');
    }

    // Dữ liệu tài khoản & bản lưu Đám mây (/accounts/{userId}):
    // - Người chơi chỉ được đọc đúng bản lưu của chính mình.
    // - Toàn bộ thao tác tạo/cập nhật bản lưu đi qua Cloudflare Worker (/api/save/commit)
    //   để kiểm toán chống hack tổng tài sản, ngân hàng & Vé Fruit phía máy chủ.
    // LƯU Ý: Hãy deploy cloudflare-worker/worker.js TRƯỚC khi dán rule này lên Firebase Console!
    match /accounts/{userId} {
      allow get: if isSignedIn() && isValidId(userId) && request.auth.uid == userId;
      allow list: if false;

      allow create: if false;
      allow update: if false;
      allow delete: if false;
    }

    // Bảng xếp hạng chung (/leaderboards/{boardId}):
    // - Toàn bộ cập nhật/xóa BXH đi qua Cloudflare Worker (/api/lb/*).
    // - Khóa tuyệt đối quyền ghi trực tiếp từ client để chặn phá hoại hoặc bơm điểm BXH.
    match /leaderboards/{boardId} {
      allow get: if isValidId(boardId) && (boardId == 'global' || boardId == 'days' || boardId == 'top100');
      allow list: if false;

      allow create: if false;
      allow update: if false;
      allow delete: if false;
    }

    // Báo cáo tự động phát hiện sao chép tên miền trái phép (src/domainLock.ts):
    // - Chỉ cho phép tạo mới đúng cấu trúc 7 trường hợp lệ, cấm đọc/sửa/xóa từ client.
    match /copy_reports/{reportId} {
      allow read, update, delete: if false;
      allow create: if isValidId(reportId)
        && request.resource.data.keys().hasAll(['host', 'top', 'referrer', 'isIframe', 'url', 'ua', 'createdAt'])
        && request.resource.data.keys().hasOnly(['host', 'top', 'referrer', 'isIframe', 'url', 'ua', 'createdAt'])
        && request.resource.data.host is string && request.resource.data.host.size() <= 120
        && request.resource.data.top is string && request.resource.data.top.size() <= 200
        && request.resource.data.referrer is string && request.resource.data.referrer.size() <= 200
        && request.resource.data.isIframe is bool
        && request.resource.data.url is string && request.resource.data.url.size() <= 240
        && request.resource.data.ua is string && request.resource.data.ua.size() <= 180
        && request.resource.data.createdAt == request.time;
    }
  }
}