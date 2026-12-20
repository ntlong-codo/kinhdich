# Kinh Dịch 2027

**Phiên bản:** v2027.8.0 · [GitHub Releases](../../releases)

Bản web tĩnh (GitHub Pages) cho việc luận quẻ, dựng từ hai workbook 2025–2026 và bổ sung những phần còn thiếu: **ngũ hành, hào động, lục thân, lục thú, thế ứng, tuần không, vượng suy, phục thần, quẻ biến**.

- **Dãy số** (tab đầu, mặc định): nhập một dãy rồi luận → **linh số** hiện trước, rồi kết quả của **cả tám cách**; chạm ô một cách để mở khối **“Bốn quẻ cần đọc”** — quẻ chủ, quẻ biến, quẻ đối ứng chủ và quẻ đối ứng của biến (đảo Nội/Ngoại). Chạm lần lượt từng quẻ để đọc trọn nội dung hào động của quẻ đó, rồi xem **Dụng thần** (chọn Thế, Ứng, lục thân) và **sơ đồ ma trận SVG** dựng ngay trong trang (kèm mã Mermaid để sao chép). Bên dưới vẫn có khối “Biến đổi & ảnh hưởng”, thanh đổi hào 1–6, **bảng sáu hào chủ ↔ biến** (lục thân, chi, ngũ hành, tuần không, vượng, thế/ứng) và luận giải đầy đủ; ô đang chọn được tô sáng.
- **Dãy số chuẩn v2** (nút chuyển kế bên bản sim): lập quẻ chỉ từ dãy số, không gieo quẻ/ngẫu nhiên — **Mai Hoa hai nửa** (nửa đầu → Ngoại, nửa sau → Nội), **Mai Hoa một số** (Ngoại = N ÷ 8, Nội = (N + giờ) ÷ 8), **Nhị phân Phục Hy** (N ÷ 64, Khôn 0 … Càn 63). Thời điểm là tùy chọn: bật để cộng giờ chi vào hào động (và mở phép một số), tắt để chỉ dùng dãy; kết quả đi tiếp đúng luồng bốn quẻ, hào động, dụng thần, ma trận.
- **Sáu cách chuẩn theo workbook 2026** (tab đầu, đã đối chiếu dãy mẫu 0336525312): **C6** Hà Lạc (tổng chữ số ÷ 64), **C7** Leibniz (chẵn/lẻ 6 số cuối), **C8** Mai Hoa chia nửa (nguyên số nửa đầu → Ngoại, nửa sau → Nội ÷ 8), **C1** tách đôi (tổng chữ số hai nửa ÷ 8), **C2** nửa số (nguyên số hai nửa ÷ 8, nửa đầu → Nội), **C3** 384 Khổng Minh (nguyên số ÷ 384 tra bảng 384). C4 ÷ 64 và C5 ÷ 128 là bổ sung. “Số riêng ÷ 64” với một dãy trùng C4 nên không hiện trong lưới kết quả; linh số đứng riêng, không lập quẻ.
- Nhập **hai chuỗi** (số điện thoại, năm sinh, họ tên…) → một quẻ, có hào động và quẻ biến.
- **Bàn Lục Hào** cho 64 quẻ: nạp giáp, lục thân, lục thú, thế/ứng, tuần không, vượng suy theo tháng lệnh, phục thần.
- **Sơ đồ quẻ**: mỗi nút đều vẽ hình quẻ — quẻ chủ, quẻ biến, đối ứng (đổi Nội/Ngoại), gương, tổng, **Complement (đảo cả sáu hào), Hỗ, Anti** và **6 phép chu kỳ Evolution +32 → CycleNext +1** của `DM64`; mỗi nút kèm số hào khác và quan hệ ngũ hành, luận hào động theo 7 quy tắc Chu Hy.
- **Quan hệ** (tab mới): nhập họ tên hai người → hai quẻ song song (Nội người này × Ngoại người kia), hào động chung từ tổng hai tên; chọn 4 cách đếm tên của workbook — **Không Dấu**, **Có Dấu**, **Dấu và Nét**, **Thần Số Ai Cập**. Nhập thêm ngày sinh dương lịch (tự đổi âm lịch, can chi, nạp âm) để mở **khối hôn nhân**: **3 đời vợ/chồng** theo nạp âm + giới tính + tháng sinh âm, **tháng phá sự nghiệp bên vợ/chồng**, **Cao Ly Đầu Hình** (can chồng × chi vợ), **Đại Kỵ Hiệp Hôn** từng tuổi, kèm 5 mức **Diễn đàn Tam Thế** để tham khảo. Có chọn chủ đề luận giải chung cho cả hai quẻ. Nút **Lưu cặp này** cất cặp đôi vào trình duyệt (localStorage, tối đa 30 cặp, bấm để mở lại); nút **In / Lưu PDF** in lá số đôi gọn gàng, mở sẵn Đại Kỵ và có tiêu đề kèm ngày in.
- **Tra cứu** (bấm dòng lịch trên header hoặc thẻ “Tra cứu nhanh” ở trang Dãy số): đổi bất kỳ thời điểm dương lịch sang **âm lịch, can chi năm/tháng/ngày/giờ, tiết khí, tuần không**; tra **hoa giáp 60** theo năm (can chi, nạp âm, xung khắc) và tra trực tiếp **linh số 1–81**.
- **Tìm kiếm toàn văn** (tab 64 quẻ): bốn phạm vi — **Theo tên**, **Quẻ** (toàn bộ văn bản 64 quẻ), **Hào 384** (đại ý, dự báo, lời khuyên, linh số, tổng luận… của 384 hào) và **Chủ đề** (43 chủ đề luận giải). Tìm không phân biệt hoa thường, **không cần gõ dấu**; nhiều từ khóa phải cùng có trong một quẻ/hào; kết quả tô sáng từ khóa, bấm vào mở thẳng quẻ (hào thì mở sẵn hào đó).
- Lịch âm, can chi ngày/tháng/năm/giờ, tiết khí (múi giờ 7).
- 384 hào từ, kèm đại ý, dự báo, lời khuyên, nguyên văn · Tượng viết, Hán-Việt · Dịch · Giảng (cột F–J của `DM384`), 43 chủ đề luận giải, 81 linh số, 60 hoa giáp.
- **Linh số**: lấy 4 số cuối của dãy, chia vòng 80 (dư 0 → 80); dãy từ 81 trở lên rơi vào 1 thì dùng lời linh số 81 — linh số 1 chỉ dành riêng cho số 1. Khối kết quả hiện lời ngắn (tên, thơ) trên cùng; phần luận dài nằm sau nút **Mở nội dung luận**.

Không cần build, không thư viện ngoài. Chạy được cả trên GitHub Pages, máy local, và nối trực tiếp Sheet 2027 qua Apps Script.

- **Nạp nhanh**: JSON được giữ trong IndexedDB (`kd-json`, khóa kèm phiên bản web). Mở lại trang đọc ngay từ máy — lần hai không tải lại dữ liệu; sau 10 phút app tự hỏi ETag máy chủ và chỉ tải lại khi file đổi (304 gần như 0 byte). Các module JS có `modulepreload`. Trình duyệt chặn IndexedDB (chế độ riêng tư) thì tự quay về tải mạng như cũ.
- **Sáng / Tối**: mặc định nền sáng cho dễ đọc; nút ☾/☀ trên header đổi chế độ, lựa chọn được nhớ trong trình duyệt. Hai bảng màu cùng hệ token (nền giấy ấm · mực đậm · vàng son) nên hình quẻ, hào động, bảng Lục Hào đều cân màu ở cả hai chế độ.

## Chạy thử tại máy

```bash
node tools/serve.mjs 5173
# mở http://localhost:5173
```

Không mở bằng `file://` — trình duyệt sẽ chặn tải JSON. Hoặc dùng `npx serve`.

## Cấu trúc

```
index.html
assets/css/app.css
assets/js/
  core.js        hằng số Kinh Dịch, bát cung, nạp giáp, lục thân, ngũ hành
  calendar.js    lịch âm, can chi, tiết khí, tuần không
  data.js        kho dữ liệu + nạp từ API/JSON + cache IndexedDB
  liuyao.js      bàn Lục Hào (hào động, phục thần, quẻ biến)
  sodo.js        sơ đồ quẻ (biến, đối ứng, gương, tổng) và quy tắc luận hào động
  numerology.js  15 phép số học, 2 chuỗi → quẻ
  compare.js     quan hệ giữa hai quẻ, biến đổi quẻ
  relation.js    quan hệ hai người: đếm tên, cặp quẻ, tra bảng hôn nhân, lưu cặp đôi
  search.js      tìm kiếm toàn văn: bỏ dấu, cắt đoạn trích, tô sáng từ khóa
  render.js      dựng HTML
  app.js         định tuyến, sự kiện
apps-script/
  Code.gs        Web App API đọc Sheet 2027 (chỉ tab Kinh Dịch)
  Mermaid.gs     sinh mã Mermaid cho tab Ma_Tran
data/            64 quẻ, văn bản, chủ đề, 384 hào, linh số, hoa giáp, quan hệ, chỉ mục tìm kiếm
tests/           node:test (engine + hợp đồng dữ liệu)
tools/           serve.mjs, build-data.mjs, build-relation.mjs, build-search.mjs, export-sheet.mjs,
                 ui-shot.mjs, release.mjs, rollback.mjs, backup.mjs
```

## Dữ liệu

`data/` đã có sẵn bản dựng từ `2026.xlsx` + `2025.xlsx`. Khi workbook thay đổi, dựng lại:

```bash
node tools/build-data.mjs ../2026.xlsx ../2025.xlsx
```

Chỉ đọc các tab Kinh Dịch (`DM64`, `YNghia`, `DM384`, `DM81`, `60-LTHG`, `KMQUE`). **Không** đọc `Note`/`Ghi_Chu`. Workbook gốc không được đưa lên GitHub (`.gitignore` đã chặn `*.xlsx`).

Đóng gói workbook sạch để import vào Sheet 2027 (8 tab: dữ liệu + `Ma_Tran` + hướng dẫn):

```bash
node tools/export-sheet.mjs ../2026.xlsx ../2025.xlsx ../KinhDich-2027-Data.xlsx
```

Lỗi nguồn đã biết: **quẻ 56 (Hỏa Sơn Lữ)** sai cột D/B trong sheet gốc — xem `data/BUILD_WARNINGS.txt`.

Bảng hôn nhân của tab Quan hệ dựng riêng từ 2 tab `60-LTHG` + `Cao-Ly` của `2025.xlsx` (không đọc tab ghi chú):

```bash
node tools/build-relation.mjs ../2025.xlsx
```

Chỉ mục tìm kiếm toàn văn (`data/search.json` cho quẻ + chủ đề, `data/search-lines-1.json` + `data/search-lines-2.json` cho 384 hào) dựng lại từ các JSON trên (không cần workbook):

```bash
node tools/build-search.mjs
```

## Đưa lên GitHub Pages

1. Tạo repo mới và đẩy toàn bộ thư mục này lên (không gồm `*.xlsx`, `.shots/`).
2. Repo → **Settings → Pages** → Source: *Deploy from a branch* → branch `main`, thư mục `/ (root)`.
3. Mở `https://<tài-khoản>.github.io/<repo>/`.

Trang web dùng hash route nên không cần cấu hình rewrite.

## Nối Sheet 2027 bằng Apps Script

### 1. Chuẩn bị Sheet

Sheet 2027 cần các tab (giữ đúng tên cột như bản 2026):

| Tab | Nội dung | Bắt buộc |
| --- | --- | --- |
| `DM64` | STT, tên quẻ, Nội/Ngoại (cột G/H), biến 1–6 (J–O), 6 phép đổi quẻ (Q–V), 6 phép chu kỳ (X–AC), đối ứng (T) | có |
| `YNghia` | 64 dòng: HEX + các cột văn bản/chủ đề (như bản 2026) | có |
| `DM384` | 384 hào: Hex (B), Line (C), ảnh, **đại ý/dự báo/lời khuyên (F–J)**, giới thiệu, linh số hào (L–U) | có |
| `DM81` | 81 linh số: stt, cát hung, tên, thơ, ý nghĩa | có |
| `60-LTHG` | 60 hoa giáp | không (site dùng JSON tĩnh) |
| `KMQUE` | cảm nhận Khổng Minh cho hào | không |

Riêng cột **T** của `DM64` là quẻ đối ứng dùng cho ma trận Mermaid.

### Dọn tab Sheet 2027

Chỉ giữ đúng các tab mà API và hướng dẫn dùng: `DM64`, `YNghia`, `DM384`, `DM81`, `60-LTHG`, `KMQUE`, `Ma_Tran`, `HUONG_DAN`.

- Ẩn hoặc xoá tab nháp, tab trùng, bản sao năm cũ (2025/2026) khỏi Sheet 2027.
- Không đặt `Note`/`Ghi_Chu` (ghi chú khách hàng) trong workbook import; nếu cần thì để file riêng ngoài repo.
- **Không xoá hay đảo cột** trong 8 tab: `Code.gs` đọc theo chỉ số cột cố định (Q–AC của `DM64`, F–J của `DM384`). Cột mới chỉ được thêm ở cuối.
- Sau khi dọn, chạy `selfTest()` trong Apps Script, rồi **Deploy → Manage deployments → Edit → New version**.

### 2. Tạo Apps Script

Trong Sheet: **Extensions → Apps Script**, thêm 2 file:

- `Code.gs` ← dán nội dung `apps-script/Code.gs`
- `Mermaid.gs` ← dán nội dung `apps-script/Mermaid.gs`

Chạy hàm `selfTest()` một lần để kiểm tra: log phải báo `OK: 64 quẻ, … chủ đề, 81 linh số, 6 hào quẻ 37.`

### 3. Deploy Web App

**Deploy → New deployment → Web app**

- Execute as: **Me**
- Who has access: **Anyone**
- Copy URL dạng `https://script.google.com/macros/s/…/exec`.

Kiểm tra: mở `<URL>?action=ping` phải trả `{"ok":true,...}`; `<URL>?action=all` trả 64 quẻ + văn bản + chủ đề.

### 4. Trỏ website vào API

Sửa `assets/js/config.js`:

```js
window.KD_CONFIG = {
  API_URL: 'https://script.google.com/macros/s/…/exec',
  API_TOKEN: '',
};
```

Khi có `API_URL`, site ưu tiên dữ liệu Sheet cho 64 quẻ, văn bản, chủ đề, linh số và **hào** (`action=lines&hex=…`); mất mạng/lỗi API thì tự quay về JSON trong repo. Mỗi lời gọi Sheet chờ tối đa 4 giây, quá hạn cũng dùng JSON để không chặn giao diện. Huy hiệu nguồn ở header hiện `Sheet 2027` hoặc `JSON`.

Sau mỗi lần sửa code `.gs`, phải **Deploy → Manage deployments → Edit → New version** thì URL mới cập nhật. `Code.gs` không nhúng số phiên bản web, nên các bản chỉ sửa giao diện/logic phía web không cần deploy lại Apps Script.

### Token (tùy chọn)

API chỉ trả văn bản Kinh Dịch công khai, không có dữ liệu khách hàng. Nếu muốn chặn người lạ quét:

1. Apps Script → **Project Settings → Script properties** → thêm `API_TOKEN = <chuỗi ngẫu nhiên>`.
2. Đặt cùng giá trị vào `API_TOKEN` trong `config.js`.

Lưu ý: `config.js` nằm trên GitHub Pages công khai, nên token chỉ có tác dụng hạn chế tình cờ, không phải bí mật thật. Đừng đặt bất kỳ khóa nào khác (API ngân hàng, mật khẩu…) trong repo.

## Ma trận Mermaid (tab `Ma_Tran`)

1. `B1` = STT quẻ chính **1–64**.
2. Tích `G1` = TRUE.
3. Mã Mermaid ghi vào `I1`, trạng thái ở `H1`, `G1` tự bỏ tích.
4. Dán `I1` vào [mermaid.live](https://mermaid.live) (flowchart, dark mode).

Bản 2027 sửa hai lỗi của bản 2026:

- **Chỉ số `linkStyle` được tính tự động** theo từng cạnh, không còn danh sách số cứng dễ lệch khi thêm/bớt cạnh.
- **STT hợp lệ 1–64** (bản cũ chặn nhầm quẻ 64 và nhận 0).

Màu: tím = cạnh hào Nội (x), vàng = hào Ngoại (y), xanh lá = cặp đối ứng, đỏ/xanh dương = từ quẻ chính (lẻ/chẵn), cam/cyan = về quẻ đối ứng (lẻ/chẵn).

## Phiên bản, sao lưu và phục hồi

Mỗi lần sửa xong, phát hành một phiên bản. Số phiên bản có dạng `2027.LỚN.NHỎ`:

| Lệnh | Dùng khi | Ví dụ |
| --- | --- | --- |
| `--small` (mặc định) | sửa nhỏ, vá lỗi | 2027.1.0 → 2027.1.1 |
| `--big` | thêm tính năng / thay đổi lớn, reset số nhỏ | 2027.1.1 → 2027.2.0 |
| `--edition` | sang năm mới | 2027.x.y → 2028.0.0 |

Phát hành (sau khi đã sửa và thử xong):

```bash
npm run release -- --small "sửa lỗi hiển thị hào động"
npm run release -- --big "thêm trang sơ đồ quẻ"
npm run release -- --edition "bản 2028"
```

Script `tools/release.mjs` sẽ:

1. Tăng version đồng bộ trong `package.json`, `assets/js/version.js`, `README.md` (không đụng `apps-script/Code.gs`).
2. Chạy `npm test`; test không qua thì dừng, chưa commit.
3. Commit toàn bộ thay đổi và tạo tag annotated `v2027.x.y`.
4. Xuất bản dự phòng `../backups/kinhdich-2027.x.y.zip`.
5. Push `main` + tag; workflow `.github/workflows/release.yml` tạo GitHub Release kèm zip mã nguồn.

**`assets/js/config.js` luôn bị loại khỏi commit** vì có thể chứa API URL/Token cục bộ. Bản công khai dùng `config.js` đã commit (API trống) và tự quay về JSON.

Xem/xuất lại bản dự phòng:

```bash
git tag -n                              # danh sách phiên bản
npm run backup -- v2027.2.0            # xuất zip bất kỳ tag nào
```

Phục hồi khi bản mới bị lỗi:

```bash
npm run rollback -- v2027.2.0 --dry-run   # xem trước
npm run rollback -- v2027.2.0 "hoàn tác bản 2027.2.1"
```

Rollback tạo **commit revert** về đúng mã nguồn của tag, chạy test, rồi phát hành một phiên bản nhỏ mới (ví dụ 2027.2.2) và push. Tag cũ và GitHub Release cũ vẫn còn nguyên để quay lại lần nữa. Không xóa tag, không force-push `main`.

Nếu GitHub Actions bị tắt: vào **Settings → Actions → General** bật lại, hoặc tạo Release thủ công cho tag vừa đẩy. Bản cũ vẫn tải được từ tab **Releases** hoặc file zip trong `../backups`.

## Kiểm thử

```bash
npm test
# hoặc
node --test tests/engine.test.mjs tests/data.test.mjs tests/mermaid.test.mjs tests/matrix.test.mjs tests/numerology2.test.mjs tests/sodo.test.mjs tests/relation.test.mjs tests/search.test.mjs tests/version.test.mjs
```

- `engine.test.mjs`: 64 quẻ/bát cung, nạp giáp, lục thân, ngũ hành, lịch âm (Tết 2024/2025), can chi, tuần không, bàn Lục Hào, 15 phép số học, quan hệ quẻ.
- `data.test.mjs`: hợp đồng dữ liệu (64 quẻ, 64 văn bản, 43 chủ đề, 384 hào, 81 linh số, 60 hoa giáp).
- `sodo.test.mjs`: toán biến đổi quẻ (biến, đối ứng, gương, tổng, 6 phép chu kỳ) và 7 quy tắc Chu Hy trên mọi tổ hợp quẻ × kiểu hào động; kiểm tra mỗi nút sơ đồ đều có hình quẻ và bảng sáu hào chủ ↔ biến.
- `mermaid.test.mjs`: ma trận Mermaid sinh đúng 37 cạnh, 33 cạnh tô màu, chỉ số `linkStyle` khớp nhóm màu.
- `matrix.test.mjs`: mã Mermaid của web trùng byte với `Mermaid.gs`; dựng ma trận (End, End2, quẻ B đối ứng) và SVG có đủ nhãn quẻ chủ/đối ứng, cặp hào, hào đang xét.
- `numerology2.test.mjs`: bản chuẩn v2 — Mai Hoa hai nửa (có/không giờ), Mai Hoa một số bắt buộc thời điểm, nhị phân Phục Hy (Khôn 0, Càn 63), và điều kiện sẵn dùng của từng phép.
- `relation.test.mjs`: hợp đồng bảng hôn nhân, bốn cách đếm tên, ma trận 8×8, cặp quẻ, Cao Ly, hoa giáp và lưu cặp đôi (chống trùng, giới hạn 30, làm sạch dữ liệu).
- `search.test.mjs`: chỉ mục tìm kiếm (64 quẻ, 384 hào, chủ đề), tìm không dấu, nhiều từ khóa, đoạn trích và tô sáng.
- `version.test.mjs`: version đồng bộ giữa package, web, README; `Code.gs` không nhúng số phiên bản.

## Quyền riêng tư

- API và dữ liệu repo **chỉ chứa văn bản Kinh Dịch**; không xuất cột ghi chú, số điện thoại, CCCD hay thông tin khách hàng.
- Không thêm tab `Note`/`Ghi_Chu` vào `API_CFG.SHEETS`.
- Không commit `*.xlsx`, ảnh chụp `.shots/`.
- Tab Quan hệ chỉ lưu cặp đôi trong localStorage của chính trình duyệt người dùng (`kd-rel-saved-v1`), không gửi lên máy chủ hay GitHub; dữ liệu tìm kiếm chỉ là văn bản Kinh Dịch công khai.

Kết quả luận quẻ mang tính tham khảo văn hóa, không thay thế quyết định thực tế.