// Cấu hình kết nối Google Sheet 2027 qua Apps Script.
// Để trống API_URL nếu chỉ dùng dữ liệu JSON trong repo.
// Lưu ý: file này nằm trên GitHub Pages công khai — chỉ đặt API_TOKEN nếu
// chấp nhận việc token bị nhìn thấy; dữ liệu API chỉ là văn bản Kinh Dịch.
window.KD_CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbxbv9MJq_kk48dk9CdKgj09tw8nMU4evBNRGaylH-JNFp_oIJykaJ1orj_I79Gl8nYw/exec',      // ví dụ: 'https://script.google.com/macros/s/AKfycbx_3PSMgVSGgHb_N4lOYaPXHcNMLiyeNc4wtmvRQUxPfMI4zbrtzmdWv12ojkeu-UdF/exec'
  API_TOKEN: '',    // khớp Script Properties API_TOKEN của Apps Script (nếu đặt)
};