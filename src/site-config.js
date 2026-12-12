// Điền thông tin sinh viên tại đây — toàn bộ 9 trang tự động đồng bộ.
export const STUDENT_INFO = {
  hoTen: "[Điền họ và tên sinh viên]",
  maSV: "[Điền mã sinh viên]",
  lop: "[Điền lớp]",
  khoa: "[Điền khoa]",
  nganhHoc: "[Điền ngành học]",
  soThich: "[Điền sở thích cá nhân, ví dụ: Vẽ minh họa, nhiếp ảnh, thiết kế đồ họa]",
  giangVien: "[Điền họ tên giảng viên]",
  hocPhan: "Nhập môn Công nghệ số và ứng dụng trí tuệ nhân tạo (INF2501)",
};

export function hydrateStudentInfo() {
  for (const el of document.querySelectorAll("[data-student]")) {
    const key = el.getAttribute("data-student");
    if (key && STUDENT_INFO[key]) {
      el.textContent = STUDENT_INFO[key];
    }
  }
}
