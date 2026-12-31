# Changelog

[English](./CHANGELOG.md) · **Tiếng Việt**

Mọi thay đổi đáng chú ý của dự án được ghi lại trong file này.
Định dạng dựa trên [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
và dự án tuân theo [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.154.0] - 2026-12-31

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.603, phiên bản mà `sb_api_find` nay liệt kê trường tùy chọn `refuseCode` khi tải media lên từ URL, dùng để yêu cầu nền tảng không lưu ảnh có phần lớn là mã QR.

## [0.153.0] - 2026-12-31

### Internal
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.586, bổ sung các trường về thẻ quà tặng, giao hàng và thuế trong phản hồi đơn hàng, và không thay đổi kết quả trả về của bất kỳ tool nào.

## [0.152.0] - 2026-12-30

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.576, phiên bản mà `sb_api_find` nay liệt kê các tham số query bắt buộc khi đọc ghi chú bài học (`courseId`, `lessonId`) và câu hỏi về khoá học (`courseId`) của học viên, đồng thời mô tả việc đọc và ghi thành các thao tác riêng.

## [0.151.0] - 2026-12-29

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.574, phiên bản mà việc hỏi trợ lý AI của trình chỉnh sửa qua `sb_api_call` không còn nhận cờ `copyRights`.

## [0.150.1] - 2026-12-29

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.570, phiên bản yêu cầu thêm quyền đọc tương ứng với các sự kiện khi tạo hoặc cập nhật webhook.

## [0.150.0] - 2026-12-29

### Added
- `sb_add` và `sb_set` nay đặt được độ rộng thẻ của hàng vuốt ngang trên phần tử `list-dataset` bằng `config.itemWidth` (từ 80 đến 1200 px, theo từng breakpoint, không bao giờ rộng quá 85% của hàng).
- `sb_add` và `sb_set` nay thêm được nút lùi và tiến bên dưới hàng vuốt ngang trên phần tử `list-dataset` bằng `config.swipeArrows`, theo từng breakpoint và tắt nếu không đặt.

### Changed
- `sb_outline` nay nhận `depth` tối đa 10 cấp của cây thay vì 6.
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.569.

## [0.149.2] - 2026-12-29

### Fixed
- `sb_look` nay chặn ảnh chụp bản xem trước nháp mở các địa chỉ mạng nội bộ, kể cả địa chỉ do script trong khối custom code dẫn tới, trừ khi chính `SB_API` phân giải ra địa chỉ nội bộ.

## [0.149.1] - 2026-12-29

### Changed
- `sb_look` với `url` và `sb_import` nay chỉ nhận địa chỉ `http` hoặc `https` đầy đủ.
- `sb_import` và `sb_import_site` nay chỉ mở địa chỉ công khai, kể cả khi đi qua chuyển hướng, frame và script, ngay cả khi `SB_API` là máy cục bộ.
- `sb_look` với `url` nay chỉ mở địa chỉ mạng nội bộ khi `SB_API` là máy cục bộ, kể cả khi đi qua chuyển hướng, frame và script.

### Fixed
- `sb_import_site` nay áp dụng kiểm tra địa chỉ công khai cho các yêu cầu `robots.txt`, sitemap và các chuyển hướng của chúng.
- `sb_import` và `sb_import_site` nay loại bỏ liên kết trên nút có scheme không an toàn như `javascript:`, và giữ lại nút không kèm liên kết.
- `sb_import` và `sb_import_site` nay chỉ giữ phần nhúng bản đồ hoặc SoundCloud khi địa chỉ thực sự trỏ đến dịch vụ đó.
- `sb_import` và `sb_import_site` không còn import trang lỗi của chính Chrome làm nội dung của site.
- `sb_media_upload` với `url` nay giải nén được file mà máy chủ gửi về ở dạng nén gzip.

## [0.149.0] - 2026-12-29

### Added
- `sb_template_use` nay chèn được `sb_look_carousel`, khối "mua theo set đồ" hiển thị các look đã publish của site, và câu trả lời nêu trong `needs` những gì khối này cần.
- `sb_add` và `sb_set` nay dựng được trang lookbook với phần tử `look-image`, nguồn dữ liệu `look`, hành động "mua cả set đồ" và layout `focus` trên `list-dataset`.
- `sb_api_find` nay liệt kê các thao tác với look và thêm ghi chú `look_traps` vào các lệnh tạo hoặc thay thế một look.
- `sb_review` nay báo các thành phần của look không có look nào để đọc và bảng `focus_panel_dead`, đồng thời cho biết trong `looks` khi site chưa publish đủ look cho trang.
- `sb_review`, `sb_add` và `sb_function` nay cảnh báo khi shop chỉ có địa chỉ miễn phí trên host dùng chung không chạy được custom code, khối app hoặc function.

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.568.

### Fixed
- `sb_publish` với `verify` nay kiểm tra đúng URL của các địa chỉ shop dạng đường dẫn và bỏ qua những dải mà địa chỉ miễn phí không bao giờ render.
- `sb_duplicate` nay trỏ các tham chiếu giữa những node được sao chép, như `targetId` của sự kiện hay `panelId` của dòng menu, vào bản sao thay vì bản gốc.
- `sb_look` không còn báo các thẻ đang chờ trong carousel cuộn ngang là tràn hoặc đè lên nhau, và giữ carousel đứng yên khi chụp ảnh.
- `sb_translate` nay gồm cả nội dung `countFormat`, vốn trước đây bị bỏ sót.

## [0.148.0] - 2026-12-28

### Added
- `sb_add` và `sb_set` nay dùng được `config.offset` (từ 0 đến 24, một giá trị chung cho mọi breakpoint) trên phần tử `list-dataset` để bỏ qua các mục đầu tiên, trừ trường hợp lưới có phân trang.

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.565.

### Fixed
- `sb_add` và `sb_set` nay cảnh báo khi rich text như `specials.textHtml` kết thúc bằng một thẻ chưa đóng, lỗi khiến nền tảng bỏ toàn bộ giá trị có định dạng.

## [0.147.0] - 2026-12-28

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.563.
- Các phần tử `voucher-list` và `my-vouchers` mới nay có `config.columns` mặc định là 1 trên mobile.

## [0.146.0] - 2026-12-28

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.562.
- Các phần tử `free-ship-bar`, `voucher-list`, `my-vouchers`, `my-tickets` và `countdown` mới nay có `fontSize` mặc định là 14px thay vì 13px.
- Tiêu đề bên trong phần tử `popover` mới nay có `fontSize` mặc định là 16px thay vì 15px.

### Fixed
- `sb_set` với `pin_wider` nay ghim một giá trị rỗng ở base thay vì `maxWidth` là `none` trên các phần tử `address-book`, `order-history` và `points-card`, nhờ đó style `maxWidth` riêng của chúng vẫn có hiệu lực.

## [0.145.0] - 2026-12-28

### Added
- `sb_add` và `sb_set` nay dùng được `config.swipeRow` trên phần tử `list-dataset` để hiển thị lưới thành một hàng vuốt ngang theo từng breakpoint.
- Phần tử `list-dataset` ở layout slide nay nhận `config.showArrows`, dùng để ẩn các mũi tên và có thể khác nhau theo từng breakpoint.

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.559, và các list mới, kể cả list trong trang khởi tạo sẵn và khối app, nay có `swipeRow` mặc định là false.

### Fixed
- `sb_set` nay ghim `swipeRow` là false ở base khi bạn đặt giá trị này ở breakpoint hẹp hơn cho một list cũ chưa có giá trị base, nhờ đó hàng vuốt chỉ dành cho điện thoại không lan lên desktop.
- `sb_add` và `sb_set` nay ghi `showArrows` cho desktop của phần tử `list-dataset` vào base, nơi trang đã publish đọc giá trị này.
- `sb_set` với `pin_wider` không còn ghi `maxWidth` là `none` vào base đè lên style riêng của phần tử `list-dataset` và `text-dataset`, mà đưa ra cảnh báo.

## [0.144.0] - 2026-12-27

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.558, và hướng dẫn cho `carousel` nay cho biết `showArrows` và `showDots` có thể khác nhau theo từng breakpoint.

### Fixed
- `sb_add` và `sb_set` nay ghi `showArrows` và `showDots` cho desktop của phần tử `carousel` vào base, nơi trang đã publish đọc các giá trị này, còn giá trị cho tablet và mobile vẫn được giữ theo từng breakpoint.

## [0.143.0] - 2026-12-27

### Added
- `sb_api_find` và `sb_api_call` nay bao phủ route review trang bằng AI, dùng để kiểm tra tài liệu trang nhằm tìm các lỗi mà khách truy cập sẽ thấy.

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.556 và nay có 1062 operation.
- Request shape cho việc cập nhật site và gửi tin nhắn AI nay có thêm `slugFromName`, `copyRights` và `chained`.
- Trang sản phẩm do `sb_page_create` khởi tạo và quick view do `sb_store` tạo ra nay giới hạn khối sản phẩm chính ở `maxWidth` 100%.
- Tài liệu về các tool nay giải thích rằng `name` gửi tới route from-url của media cũng là tên của tệp được lưu trong địa chỉ công khai.

## [0.142.0] - 2026-12-23

### Added
- `sb_review` nay còn gửi tài liệu của trang đang mở tới review của nền tảng và gộp hai kết quả không trùng lặp, gắn cho mỗi finding một `source` là `local`, `server` hoặc `both`, và chỉ dùng các kiểm tra cục bộ kèm ghi chú `server_review` khi review của nền tảng không khả dụng.

## [0.141.2] - 2026-12-18

### Added
- `sb_api_find` và `sb_api_call` nay bao phủ các route chạy AI tách rời, gồm dừng một lần chạy và phát lại hoặc theo dõi các sự kiện của nó.

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.488 và nay có từ 1060 thao tác trở lên.

### Fixed
- Catalog API được xuất theo từng phần để trình biên dịch TypeScript có thể định kiểu khi vượt quá 1060 thao tác.

## [0.141.1] - 2026-12-18

### Internal
- Bổ sung tài liệu hướng dẫn khôi phục một bản phát hành bị lỗi E404 ở bước publish lên npm, nguyên nhân là token truy cập npm không còn hợp lệ.

## [0.141.0] - 2026-12-18

### Added
- `sb_api_find` và `sb_api_call` nay bao phủ các app đồng bộ Pancake POS và CRM, gồm các route webhook URL, xoay khóa và sự kiện đã nhận.
- `sb_api_find` và `sb_api_call` nay bao phủ các route giọng nói AI (danh sách giọng, đọc, chuyển giọng nói thành văn bản và cài đặt giọng nói của admin) cùng tùy chọn nhà cung cấp ảnh chụp `referenceShots`.

### Changed
- Mô tả của mọi tool nay kết thúc bằng một dòng `Example:` hướng dẫn sử dụng và mọi tham số cấp cao nhất đều được mô tả.
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.485, tổng cộng 1059 operation.
- Runtime được nâng lên zod 4 và MCP SDK mới nhất, khắc phục một cảnh báo bảo mật của dependency.

### Fixed
- `sb_add` không còn để hai node được đặt chung một id khi spec lặp lại một child.

## [0.140.0] - 2026-12-13

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.461, nên `sb_api_find` và `sb_api_call` nay bao phủ các route thanh toán gói qua PayPal, xác nhận thanh toán PayPal và danh sách phương thức thanh toán.
- Các request thanh toán gói nay mô tả thêm tham số tùy chọn `method` và `currency`, giúp thanh toán và định giá gói bằng loại tiền khác ngoài tiền gốc.

## [0.133.1] - 2026-12-09

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.432, nên request shape truy cập được qua `sb_api_find` và `sb_api_call` nay có thêm tùy chọn `claimCheck`, giúp loại bỏ các tuyên bố về cửa hàng mà prompt chưa từng nhập khi tạo site do nền tảng chi trả.
- Hướng dẫn `showNav` của carousel nay giải thích rằng thiết lập này áp dụng theo từng breakpoint, nên có thể chỉ ẩn mũi tên trên điện thoại trong khi vuốt và dấu chấm vẫn còn.

## [0.132.0] - 2026-12-04

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.427, nên các element button và icon nay có sự kiện `close_popup`, và `sb_event` vẫn từ chối sự kiện này ngoài pop-up.

## [0.131.0] - 2026-12-03

### Added
- `sb_api_find` và `sb_api_call` nay truy cập được thao tác đọc theme-usage cho biết một màu theme token hoặc look (style preset) được dùng ở đâu, tổng cộng 1035 operation.

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.417, nên operation yêu cầu trả hàng truy cập được qua `sb_api_find` và `sb_api_call` được tách thành thao tác đọc danh sách và thao tác ghi riêng để merchant tạo yêu cầu trả hàng.

## [0.130.0] - 2026-12-02

### Added
- Dry run của `sb_publish` nay hỏi bản xem trước publish của nền tảng và trả về `problems` cùng `problems_total` liệt kê những gì sẽ hỏng, như page bị thiếu, trùng slug, liên kết hoặc mục menu trỏ tới page chưa publish, ảnh trống và SEO trống, còn nền tảng cũ hơn chỉ thêm `problems_note`.
- `sb_api_find` và `sb_api_call` nay truy cập được các operation `/publish/preview` và `/publish/check`, tổng cộng 1034 operation.

## [0.129.0] - 2026-12-02

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.411, nên operation cấu hình AI models truy cập được qua `sb_api_find` và `sb_api_call` nay nhận thêm `escalate` kiểu boolean để chạy lại một lần trên Build khi lượt dùng Edit model thất bại, và PUT bỏ qua trường này sẽ giữ nguyên giá trị đã lưu.

## [0.128.0] - 2026-12-02

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.403, nên tham số tìm kiếm `q` của operation liệt kê page truy cập được qua `sb_api_find` và `sb_api_call` nay khớp theo tên hoặc slug mà không phân biệt hoa thường và dấu, và `q=/` khớp với mọi page.

## [0.127.0] - 2026-12-01

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.401, nên operation liệt kê page truy cập được qua `sb_api_find` và `sb_api_call` nay nhận `q` để tìm page theo tên hoặc slug (không phân biệt hoa thường và dấu), `limit` (tối đa 200) và `offset`.

## [0.126.0] - 2026-12-01

### Added
- Element free-ship-bar có thêm thiết lập `thresholdSource` mặc định là `shipping`, nên ngưỡng của nó theo mức miễn phí thấp nhất trong các phương thức vận chuyển đang bật, còn `manual` giữ giá trị cố định `thresholdCents`.
- `sb_api_find` và `sb_api_call` nay truy cập được `GET /_wb/checkout/free-shipping`, trả về ngưỡng miễn phí vận chuyển của site, tổng cộng 1032 operation.

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.396, nên hướng dẫn cho free-ship-bar nay mô tả ngưỡng theo vận chuyển đang hoạt động thay vì cảnh báo rằng thanh này chưa đọc được.

## [0.125.1] - 2026-12-01

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.394, nên các shape shipping-config truy cập qua `sb_api_find` và `sb_api_call` nay có thêm ngưỡng miễn phí theo phương thức (`freeOverCents`) và phụ phí COD (`codFeeCents`, `codFeeBps`).

## [0.125.0] - 2026-12-01

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.393, bổ sung route snapshot trang (`GET /api/sites/{siteId}/pages/{pageId}/snapshot`) để `sb_api_find` và `sb_api_call` truy cập được, tổng cộng 1031 operation.

## [0.124.0] - 2026-11-30

### Added
- `sb_set` với `stylePreset` nay áp dụng look cho sao đánh giá, thanh tiến trình, đồng hồ đếm ngược, bộ lọc và trình phát video, cũng như lớp phủ menu drawer.
- `sb_theme` `preset_ops` với `from_node` nay ghi lại các look cấu hình của một node, và chuỗi rỗng trong `presets` hoặc `preset_parts` sẽ xóa một khóa.

### Changed
- `sb_theme` nay bàn giao thay đổi hoặc xóa look cho các node đang dùng trên trang đang mở, lưu trang một lần sau khi ghi theme, mặc định `dry_run`, và các node nằm trong app block được liệt kê trong `not_handed_over`.
- Catalog nền tảng đi kèm được tạo lại từ web_builder, bổ sung các họ look mới vào các bảng preset của theme.

## [0.123.0] - 2026-11-30

### Added
- `sb_set` với `stylePreset` nay áp dụng đầy đủ mọi họ look (badge, card, overlay, price, variants và quantity, cùng các phần của chúng), ghi đúng như trình soạn thảo cho việc bàn giao host-seed, row seed, văn bản kế thừa và khôi phục khi rời đi.
- `sb_theme` đọc các look theo từng họ và nhận `preset_ops` (delete, rename, draft, move, duplicate và from_node) chạy theo kiểu tất cả hoặc không có gì, mặc định là dry run, trong đó delete nêu tên các node đang dùng look và from_node biến look của một node, gồm cả form, thành look mới.
- `sb_templates` liệt kê các component đã lưu, và `sb_store` với `template_remove` xóa một component, mặc định là dry run.

### Changed
- `sb_store` với `template_save` nay có thể ghi đè một component đã lưu.
- `sb_theme` nay chờ các lần ghi trang đang chờ xử lý hoàn tất trước khi chạy.
- Catalog nền tảng đi kèm được tạo lại từ web_builder, bổ sung sáu họ look mới vào các bảng preset của theme.

### Fixed
- Xóa một look trên site chưa có theme được lưu nay giữ nguyên trạng thái đã xóa, vì theme khởi tạo ghi lại các starter đã seed.

## [0.122.3] - 2026-11-30

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.388, nên `sb_api_find` mô tả cờ `private` trên các route assistant là giữ thread chỉ cho người hỏi, không bao giờ hiển thị cho người khác.

## [0.122.2] - 2026-11-30

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder, nên phần tử Data list được mô tả là danh sách mọi hàng của một data collection (`datasetSource` `record`, `bind.record`) và tìm được bằng từ khóa "data list" hoặc "records".

## [0.122.1] - 2026-11-30

### Added
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.386, nên `sb_api_find` ghi rõ body request điều chỉnh tồn kho (`productId` cùng `setStock` hoặc `deltaStock`, kèm tùy chọn `locationId`, `variantId`, `reason` và `note`).

## [0.122.0] - 2026-11-30

### Added
- Preset của menu giờ giữ khoảng cách giữa các mục, nên `sb_set` với `stylePreset` chuyển gap seed của node sang từng lane khi preset giữ key đó, giữ nguyên gap do tác giả đặt, và seed cả hai lane cho preset menu mới.
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.384, mở rộng các bảng preset của theme.

### Changed
- `sb_set` với `stylePreset` giờ gỡ các giá trị mà look form hoặc menu cũ dựng sẵn để lại trên node, nên áp dụng preset sẽ thay đổi node một cách rõ ràng.
- `sb_theme` và `sb_set` từ chối preset đang giữ thuộc họ khác trước khi ghi bất cứ thứ gì.

### Fixed
- Xóa preset bằng `sb_set` (unset, `""` hoặc `null`) giờ đặt lại các seed của node, nên rời khỏi một look sẽ khôi phục node.

## [0.121.1] - 2026-11-30

### Added
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.382, nên `sb_api_find` ghi rõ trường request `readData` trên cả hai route của assistant (cuộc hội thoại đã đọc dữ liệu cửa hàng: không có `read_url`).

## [0.121.0] - 2026-11-30

### Added
- `sb_theme` có thêm các action `create_presets` và `preset_parts`, từ chối part không tồn tại, state mà part không có, nhóm key bị cấm hoặc seed sai trước khi ghi bất cứ thứ gì.
- Catalog nền tảng đi kèm được tạo lại từ web_builder, bổ sung chín loại preset mới cùng các bảng part, deny và seed của chúng.
- Các tool template lưu và dùng lại component thông qua `kind: block`.

### Changed
- `sb_set` với `stylePreset` giờ thêm các thao tác xóa của chính editor (ghim fallback của form, seed của nút form, skin của tab, accordion và menu) vào cùng lần lưu, chỉ khi theme đã lưu của site có preset đó, và báo lại trong `preset_apply`.
- Các nhóm look của form và menu đã ngừng dùng được loại khỏi catalog.

## [0.120.0] - 2026-11-29

### Added
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.374, nên `sb_api_find` ghi rõ tham số query `codex` của operation trạng thái agent-bridge, giúp chờ thêm một lúc qua agent không có `--codex` để tìm agent khác có `--codex` trên site Codex.

## [0.119.0] - 2026-11-28

### Added
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.370, nên `sb_api_find` ghi rõ các trường request của editor-agent là `reach` (cung cấp `find_api`/`call_api` trên một stream), `screen` (tên route mà người hỏi đang ở) và `private` (không lưu gì; client giữ lại cuộc hội thoại).

## [0.118.0] - 2026-11-28

### Added
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.368, nên `sb_api_find` liệt kê chiết khấu theo kỳ hạn gói (`GET /api/plans/terms`, `GET` và `PUT /api/admin/plans/terms`) và báo giá thanh toán gói (`GET /api/sites/{id}/plan-checkout/quote`), tính giá kỳ hạn gồm số tiền gốc, khoản tín dụng từ gói hiện tại và số tiền phải trả.

### Changed
- Operation thanh toán gói giờ mô tả và ghi rõ độ dài kỳ hạn `months` trong request body, nên gói được mua theo kỳ hạn thay vì chỉ có `planId`.

## [0.117.2] - 2026-11-27

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.362, nên mọi route đều có summary riêng và `sb_api_find` không còn đánh dấu operation nào dùng chung summary.

### Fixed
- `sb_api_find` không còn hiển thị request body của `/complete` trên `POST /pos/sales/{orderId}/cancel`.

## [0.117.1] - 2026-11-27

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.359, nên 27 operation có lại summary và responses riêng của mình.

### Fixed
- `sb_api_find` không còn hiển thị summary dùng chung cho route refund, và các route domain action và refund có lại request body.

## [0.117.0] - 2026-11-27

### Added
- Các trang product-tag (`/product-tags/{slug}`) và blog-tag (`/blog-tags/{slug}`) mở được như trang thương hiệu, kèm trang cửa hàng seed sẵn cho cả hai loại tag.
- `sb_page_update` đặt được `render_for` và `default_template` trên các trang product-tag và blog-tag.

### Changed
- `sb_add` và `sb_set` từ chối `productTag` và `blogTag` làm `datasetSource` của list-dataset, vì tag là nguồn một mục.
- `sb_review` coi trang tag tự cung cấp tag của nó và báo binding tag ở nơi khác là `no_data_context`.
- Bước xác minh của `sb_publish` đọc các đường dẫn product-tag và article-tag.
- Ghi chú trang tag trống nêu rõ việc thu hẹp bằng `page_tag`.
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.353.

## [0.116.0] - 2026-11-26

### Added
- `sb_form` nhận `requiredText` trên các trường `form-timeslot`, còn `invalidText` vẫn bị từ chối ở đó.

### Changed
- `sb_store` `action: "form"` và bản seed checkout chèn mẫu form tiếng Anh trên site tiếng Anh, còn các ngôn ngữ khác hoặc chưa đặt vẫn giữ văn bản hiện có.
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.344.

## [0.115.0] - 2026-11-26

### Added
- `sb_form` `action: "create"` nhận giới hạn theo từng trường và thông báo lỗi tùy chỉnh: `requiredText` và `invalidText` (trừ `form-timeslot`), `minChecked` và `maxChecked` cho checkbox, `acceptedDates`, `minDate` và `maxDate` cho date, và `maxFileMB` (1-25) cho file, đồng thời từ chối khóa sai kiểu và giá trị không hợp lệ trước khi gửi bất kỳ request nào.

### Changed
- Catalog nền tảng đi kèm được tạo lại từ web_builder v1.0.342.

## [0.114.0] - 2026-11-25

### Added
- `sb_form` liệt kê các form của site, tạo form trống hoặc tùy chỉnh từ danh sách trường trong một lần gọi, gộp cài đặt form kèm báo cáo địa chỉ nhận thông báo, và đọc các submission có phân trang và lọc, trong đó các thao tác ghi mặc định `dry_run: true`.

### Changed
- Lỗi "no field document yet" của `sb_page_open` giờ cũng chỉ tới `sb_form` `action: "create"`.

## [0.113.2] - 2026-11-25

### Fixed
- `sb_duplicate` đối chiếu thao tác dán giữa các site bằng phiên tài khoản thay vì khóa API, nên khóa của site đích không còn mượn quyền của người tạo nó trên site nguồn.

## [0.113.1] - 2026-11-24

### Changed
- `sb_site_list` trả về kết quả nhỏ hơn nhiều nhờ bỏ `effectivePermissions` lặp lại của các site thuộc chủ sở hữu, mốc thời gian, cài đặt chuyển hướng và ảnh chụp màn hình, trong khi người không phải chủ sở hữu vẫn giữ quyền của mình và cờ template, maintenance hoặc building đúng vẫn được giữ.
- `sb_page_list` chỉ nói bảng loại trang và các ghi chú của nó một lần cho mỗi tiến trình, và vẫn giữ `pages` và `usually_also` ở mọi lần gọi.
- Các phát hiện của review nêu câu mô tả vấn đề chung của mọi phát hiện cùng mã một lần dưới `problems[code]` thay vì lặp lại trên từng phát hiện.
- Phản hồi `tools/list` nhỏ hơn vì không còn gửi `$schema` theo từng tool và dấu `execution` mặc định.

### Fixed
- `sb_review` không còn báo lớp ảnh (khối tuyệt đối rỗng tự vẽ ảnh hoặc màu nền) là `empty_container`, nên cách sửa không còn gợi ý xóa ảnh banner.
- `sb_review` không còn báo phần chữ đặt trên một phần tử ảnh tuyệt đối là `invisible_text` so với nền của section.

## [0.113.0] - 2026-11-23

### Added
- `sb_store` `action: "tracking"` với `provider` và `config` ghi các trường bổ sung của tracker (nhãn Google Ads, mã test event, token server-events), trong đó `""` xóa trường và token được che trong bản xem trước và không bao giờ được trả về.
- `sb_store` `action: "tracking"` với `provider` và `test` gửi test event của nền tảng.
- Trạng thái `sb_store` `action: "tracking"` chuyển tiếp lời khuyên về sức khỏe tích hợp của nền tảng, và báo là không khả dụng trên nền tảng cũ thay vì thất bại.
- Danh mục element có thêm kind `sku` của text-dataset và nguồn binding `product.sku`, được tạo lại theo web_builder baea13efb.
- Danh mục API có thêm khóa ChatGPT Ads CAPI, mã test của TikTok và lượt nhấn submit, được tạo lại theo web_builder fa1afd866.

## [0.112.3] - 2026-11-21

### Changed
- `sb_set` nay bật `pin_wider` theo mặc định (truyền `pin_wider: false` để tắt), nên khóa style ghi ở breakpoint hẹp không còn lan sang các breakpoint rộng hơn.

### Fixed
- `sb_set` ghim giá trị rỗng cho breakpoint rộng hơn khi không có giá trị an toàn (preset hoặc stylesheet riêng của element đã đặt khóa đó, hoặc màu không có giá trị trung tính), nên preset và CSS của element không bị ghi đè.

## [0.112.2] - 2026-11-21

### Added
- `sb_store` `action: "tracking"` liệt kê thêm các tracker Google Ads (`google_ads`) và Microsoft Clarity (`microsoft_clarity`) bên cạnh các nhà cung cấp hiện có.
- `sb_store` `action: "tracking"` báo cáo `serverEvents` (`status`, `error`, `at`) cho tracker Meta hoặc TikTok đã lưu token, và không bao giờ trả về token.
- Danh mục element có thêm khóa `config.navPosition` của carousel, được tạo lại theo web_builder 7ca95442e.

## [0.112.1] - 2026-11-21

### Added
- Danh mục API có thêm `GET /api/sites/{siteId}/forms/submissions/channels`, giúp `sb_api_find` và `sb_api_call` đếm lượt gửi biểu mẫu và đơn hàng theo kênh lưu lượng (ChatGPT, Facebook, Google) trong khoảng `from`/`to`.

### Changed
- Endpoint lượt gửi biểu mẫu trong danh mục API nhận thêm tham số truy vấn `orderId` để chỉ trả về phản hồi đã tạo ra đơn hàng đó, và danh mục được tạo lại theo web_builder 72a54e8.

## [0.112.0] - 2026-11-20

### Added
- `sb_store` có thêm `action: "tracking"`, khi không truyền tham số sẽ liệt kê mọi tracker (GA4, GTM, Meta/TikTok Pixel, ChatGPT Ads) cùng ID, trạng thái bật/tắt và vấn đề, kèm khách đến từ đâu trong 30 ngày qua.
- `sb_store` `action: "tracking"` nhận đoạn mã dán vào qua `text`, nhận diện nhà cung cấp, làm sạch ID, rồi cập nhật tracker đã có hoặc tạo mới, mặc định chạy `dry_run`.
- `sb_store` `action: "tracking"` nhận `provider` và `enabled` để bật/tắt một tracker, và lỗi của một nhà cung cấp không chặn các nhà cung cấp khác.

## [0.111.5] - 2026-11-20

### Changed
- Danh mục phần tử được tạo lại theo web_builder v1.0.302, và hướng dẫn về danh sách bộ sưu tập giờ nêu rõ `collectionListType` `page_collections` liệt kê các bộ sưu tập cùng cấp (con của bộ sưu tập cha) khi trang là một bộ sưu tập lá.

## [0.111.4] - 2026-11-20

### Added
- Danh mục API có thêm `POST /api/sites/{siteId}/integrations/detect`, giúp `sb_api_find` và `sb_api_call` nhận diện mã theo dõi trong đoạn snippet, URL hoặc id trần được dán vào qua trường body `text`.

### Changed
- Danh mục API được tạo lại theo web_builder v1.0.301, và danh sách provider của integrations giờ có thêm `openai_pixel` cho ChatGPT Ads.

## [0.111.3] - 2026-11-20

### Added
- Danh mục phần tử có thêm `compareColor` để đổi màu giá so sánh bị gạch ngang, đặt được theo từng breakpoint trên phần tử cha của giá hoặc trên phần tử con `compare_price`.
- Danh mục phần tử có thêm `valueColor` và `valueWeight` để tạo kiểu cho giá trị biến thể đã chọn tách khỏi tên nhãn.

### Changed
- Danh mục phần tử được tạo lại theo web_builder v1.0.299, và nhãn biến thể của dòng giỏ hàng giờ được tính là nguồn binding đang hoạt động.
- Hướng dẫn về icon giờ mô tả `config.iconSize` là kích thước glyph tính bằng px theo từng breakpoint, và `iconSize` của phần tử `icon` được nhận là key đang hoạt động.

## [0.111.2] - 2026-11-20

### Changed
- Danh mục API được tạo lại theo web_builder v1.0.293, nên `sb_api_find` và `sb_api_call` giờ mô tả body của POST và PUT `/api/sites/{siteId}/integrations`, gồm provider hợp lệ, `config.measurementId`, `containerId` và `pixelId`, đoạn mã dán nguyên, kiểm tra bằng `?dryRun=true`, và lỗi `invalid_tracking_id`.

## [0.111.1] - 2026-11-20

### Added
- Phần tử `product-variants` có thêm `maxVisible` để gộp các giá trị màu hoặc ảnh dư thành ô "+N", `preselect` để chọn sẵn giá trị đầu tiên, và `pickAfter` cùng `pickAddedId` để hiện pop-up đã thêm vào giỏ thay cho ngăn kéo giỏ hàng sau khi chọn.

### Changed
- Danh mục phần tử được tạo lại theo web_builder v1.0.292.

## [0.111.0] - 2026-11-20

### Added
- `sb_set` nhận `pin_wider` để ghi giá trị base trong cùng một lần lưu và liệt kê dưới `pinned`, nên giá trị chỉ đặt cho mobile không còn lan lên desktop.
- Danh mục phần tử thêm chế độ ô màu, biến thể dòng giỏ hàng và `show_added`, `toggle_visibility`, `homeDisplay` và `separatorType` của breadcrumb, cùng điều hướng list-dataset, nâng lên 620 điều khiển và 97 nguồn binding.

### Changed
- Cảnh báo cascade tail của responsive nay tính mọi slot breakpoint rộng hơn và các lớp state, đồng thời nêu từng độ rộng mà giá trị lan tới.
- Vấn đề `unknown_key` nêu rõ bản danh mục dùng để đánh giá và khuyên cập nhật sbuilder-mcp khi key mới hơn danh mục.
- Danh mục phần tử được tạo lại theo web_builder v1.0.291.

### Fixed
- `sb_review` không còn báo `static_in_dataset` cho nút chỉ có icon, nhãn chung chung hoặc điều khiển thao tác bản ghi trong thẻ sản phẩm.
- `sb_review` chỉ gắn cờ tiêu đề viết cứng bên trong repeater thật như `list-dataset`, không phải trong khối dataset một bản ghi.

## [0.110.2] - 2026-11-19

### Added
- Phần tử `text-dataset` có thêm chế độ đếm kết quả (`datasetSource` `list`, `kind` `count`) in ra `countFormat` như "24 sản phẩm" từ danh sách sản phẩm của trang.

### Changed
- Danh mục phần tử được tạo lại theo web_builder v1.0.285, và hướng dẫn `hoverSwapImage` nay nêu rõ yêu cầu về thư viện ảnh.

## [0.110.1] - 2026-11-19

### Added
- `sb_add` nhận `menu_item_id` để biến một hàng menu thành mega panel, và `sb_outline` gắn nhãn panel bằng id và nhãn của hàng đó.
- Phần tử `sale-badge` có thêm chế độ `tag` gắn thẻ sản phẩm, và `product-variants` có thêm tùy chọn `showAttributes`.
- Danh mục API tăng lên 1009 thao tác, thêm `POST /api/v1/code-components/preview` và `GET /api/v1/pages/{id}/preview`.

### Changed
- `sb_remove` một mega panel xoá `panelId` của hàng menu tương ứng trong cùng một lần lưu.

### Fixed
- `sb_move` mega panel của menu và `sb_duplicate` nó trong cùng trang bị từ chối kèm gợi ý dùng `sb_remove` hoặc `menu_item_id`, thay vì để lại một hàng trỏ vào chỗ không có gì.
- Mega panel thêm vào menu bằng `menu_item_id` không còn bị cảnh báo là không bao giờ hiển thị.

## [0.110.0] - 2026-11-19

### Added
- `install` chạy bằng một lệnh có hướng dẫn, `npx -y sbuilder-mcp@latest install`, mặc định đăng nhập bằng trình duyệt, chọn cửa hàng bằng số và cài vào mọi agent qua ba bước.
- Chạy `npx sbuilder-mcp` không kèm tham số trong terminal sẽ in ra lệnh cần chạy thay vì đứng im.
- Trình cài đặt nói tiếng Việt khi máy dùng tiếng Việt hoặc khi truyền `--lang vi`.

### Changed
- `install` mặc định dùng nền tảng thật (`https://api.sbuilder.io.vn`), nên chỉ cần `--api` khi dùng nền tảng local.
- Cấu hình client do cài đặt kiểu đăng nhập ghi ra dùng `sbuilder-mcp@latest`, nên bản cũ trong cache npx không thể chạy một phiên bản không đọc được phiên đăng nhập.

## [0.109.1] - 2026-11-19

### Fixed
- `sb_site_use` không còn được đánh dấu chỉ-đọc, nên các client tự động duyệt công cụ chỉ-đọc giờ sẽ hỏi trước khi nó đổi site mà mọi lệnh ghi sau đó rơi vào.

## [0.109.0] - 2026-11-19

### Added
- `sb_login` đăng nhập bằng tài khoản nền tảng qua luồng nhập mã trên trình duyệt ngay trong cuộc chat, lần gọi đầu trả mã, lần sau chờ duyệt, và đăng xuất máy bằng `action:"logout"`.
- `sb_site_use` đổi site mặc định trong các site của tài khoản, và tùy chọn `--site` mới chọn site bắt đầu.
- `install --login` chạy luồng đăng nhập nhập mã ngay trong terminal và ghi cấu hình client không có khoá hay mật khẩu, bỏ qua trình duyệt khi đã đăng nhập.

### Changed
- Phiên đăng nhập được lưu ở `~/.config/sb/credentials.json`, dùng chung với `sb login` cùng giao thức khoá và đọc lại trước khi xoay, nên một lần duyệt đăng nhập cả CLI lẫn mọi cửa sổ agent.
- API key của site chỉ dùng trên site của nó, còn phiên tài khoản dùng ở mọi site khác.

### Fixed
- Các lệnh gọi `/api/v1`, kể cả bước thử lại upload qua `/api/v1/media`, bị từ chối sau khi rời site của khoá, thay vì âm thầm ghi vào cửa hàng của khoá mà vẫn báo thành công.
- Trình duyệt mở khi đăng nhập chỉ nhận URL http và https và được chạy không qua shell.

## [0.108.0] - 2026-11-19

### Added
- `sb_components` liệt kê code component của site ở chế độ chỉ đọc, kèm version mới nhất và `propsSchema` của từng version, dùng được với API key của site hoặc phiên đăng nhập.
- `sb_add` và `sb_set` đặt và cấu hình element `code-component`, kiểm tra component, version và props đã pin theo `propsSchema` của đúng version đó trước khi ghi, kể cả khi `dry_run`.
- `sb_add` và `sb_set` báo các key do máy chủ suy ra như `html`, `clientUrl` và `hydrateProps` trong `derived`, và trả nguyên văn cảnh báo lưu `codeComponentRender` của nền tảng trong `render_warnings`.
- Catalog API bao phủ element `code-component` và các route code-components, nên `sb_traits_for`, `sb_add` và `sb_api_find` nhận ra chúng.

### Changed
- `sb_set` kiểm tra lại pin của code component khi `unset` và gộp mọi chỉnh sửa trên cùng một node trong batch thành một lần kiểm tra trên trạng thái cuối.
- Phần hướng dẫn của máy chủ nhắc đến code component cạnh custom code cho những khoảng trống mà không element gốc nào phủ.

### Fixed
- `sb_add` và `sb_set` từ chối giá trị prop link, image, text, richtext và enum của code component mà nền tảng sẽ loại bỏ khi làm sạch, như link không phải http(s), giá trị quá lớn hoặc UTF-8 không hợp lệ.

## [0.107.1] - 2026-11-18

### Fixed
- `sb_store` `site_template` chạy được chỉ với API key của site, đọc khả năng đánh dấu mẫu và các danh mục đang gán từ route template của chính site thay vì danh sách danh mục chỉ nhận phiên đăng nhập.
- `sb_store` `site_template` quay về danh sách danh mục chung khi máy chủ chưa trả `fileable`, nên không còn báo nhầm site không thuộc tổ chức nền tảng.

## [0.107.0] - 2026-11-18

### Added
- `sb_store` `site_template` với `dry_run: false` chụp khung 1440×1080 của trang chủ đã xuất bản và tải lên làm ảnh xem trước của mẫu trong thư viện, nên mẫu do agent dựng không còn thiếu ảnh.
- `sb_store` `site_template` từ chối tải ảnh xem trước khi trang chủ là 404 hoặc trống, và báo lỗi chụp như một ghi chú trong khi vẫn giữ việc đánh dấu mẫu.
- Bản chạy thử của `sb_store` `site_template` trả về `already_template.categories` với các danh mục đang gán cho site vốn đã là mẫu.

### Changed
- Việc chụp ảnh xem trước của mẫu cho mọi request của trình duyệt đi qua một proxy egress cục bộ tự tra DNS và chỉ nối tới địa chỉ unicast công khai, nên tên miền riêng hay trang do tác giả viết không thể truy cập địa chỉ loopback, mạng nội bộ hay metadata; proxy chỉ cho phép https, chặn service worker, và chỉ được bỏ qua khi API base chính là máy local.

## [0.106.0] - 2026-11-18

### Added
- `sb_store` `site_template` đưa cả site làm mẫu của tổ chức với `name`, `description` và `categories` của thư viện, và gắn site vào `org_id` trước khi đánh dấu nếu site chưa thuộc tổ chức nào.
- `sb_store` `site_template` từ chối danh mục với tổ chức không phải tổ chức nền tảng trước khi ghi gì, và từ chối `dry_run: false` khi thiếu `name`.
- `sb_store` `site_template_remove` gỡ site đã được đưa làm mẫu.
- `sb_store` `template_share` gửi section template đã lưu lên hàng duyệt của tổ chức.
- `sb_store` `template_save` nhận `description` và `categories` (slug hoặc id), và bản chạy thử trả về `categories_available` kèm lời dặn đặt tên, mô tả và xếp mẫu vào một hoặc hai danh mục.

### Changed
- `sb_store` `template_save` với `template_id` nay cập nhật cả tên, mô tả và danh mục chứ không chỉ nội dung, và báo rõ nội dung đã được lưu khi chỉ phần cập nhật metadata bị lỗi.
- `sb_templates` hiện `share` và `shareNote` cho từng mẫu.

## [0.105.0] - 2026-11-13

### Added
- `sb_collection` quản lý trọn vẹn các bảng dữ liệu của site: tạo, sửa và xoá bảng; liệt kê, thêm, sửa, xoá và sắp xếp trường có kiểu; liệt kê, đọc, thêm, sửa, xoá, di chuyển và sắp xếp bản ghi; xuất và nhập CSV; và upsert theo external id. Lệnh ghi, xoá và nhập mặc định `dry_run`.
- `sb_collection` `edit` đọc bản ghi rồi gửi lại nguyên bản kèm `rev`, nên lệnh sửa không bao giờ gỡ đăng bản ghi hay làm mất giá trị không được nhắc tới, và bản ghi bị lưu ở giữa được báo lại thay vì bị ghi đè.
- `sb_collection` từ chối key trường mà nền tảng sẽ từ chối trước khi gửi gì, và nêu tên trang, biểu mẫu hay bảng còn đang dùng một bảng hoặc bản ghi không xoá được.

### Changed
- `sb_translate` từ chối `write` và `auto` với locale là market (mượn chữ của ngôn ngữ khác với tiền tệ riêng) và nêu ngôn ngữ cần dịch thay.
- `sb_function` nói function do platform admin bật chứ không phải do `WB_FUNCTIONS`, và mô tả lượt chạy là tùy theo hạn mức tháng của site chứ không phải tính năng của gói.
- Catalog sinh tự động được sinh lại theo web_builder v1.0.237 và nay gồm 969 operation; element trang liệt kê thêm phần nền video và nền 3D.

## [0.104.0] - 2026-10-30

### Added
- `sb_function` tạo, chạy thử, liệt kê, đọc, xóa, xem nhật ký và lượt dùng của backend functions, đồng thời quản lý secret của chúng, với thao tác ghi mặc định `dry_run` và giá trị secret không bao giờ hiện trong bản xem trước hay kết quả.
- `sb_function` từ chối tại chỗ slug và key không hợp lệ, đặt `compile_error` lên đầu khi bản build hỏng, và nói thẳng khi nền tảng tắt functions hoặc gói không có lượt chạy.

### Changed
- `sb_api_call` che giá trị secret trên các route secret của function, khóa vendor admin và trường mật khẩu của khách, và che toàn bộ nội dung khi chuẩn hóa lỗi.
- Catalog sinh tự động được sinh lại theo web_builder v1.0.201 và nay gồm 949 operation.

## [0.103.0] - 2026-10-30

### Added
- `sb_code` nhận `language` là html, css, javascript, scss, typescript, json hoặc text, tự suy từ đuôi tên file khi bỏ trống và từ chối đuôi lạ cho đến khi truyền `language`.
- `sb_code` nhận `placement` là `none`, đây là giá trị duy nhất mà file json và text chấp nhận.
- `sb_code` trả về `compile_error` khi bản build scss hoặc typescript hỏng, nêu rõ bản build cũ vẫn còn được phục vụ hay chưa có gì được phục vụ.
- `sb_code` trả về `url` dạng `/_wb/code/<name>` cho file site-wide đang bật có `placement` là `none`.

### Changed
- `sb_code` gửi `expectedUpdatedAt` khi cập nhật và xóa, và xung đột `code_file_changed` yêu cầu người gọi chạy lại.
- `sb_code` từ chối nguồn scss và typescript mở đầu bằng thẻ bao, và kiểm tra lại css và javascript được phục vụ nguyên văn khi chuyển ra khỏi `none`.
- Catalog sinh tự động được sinh lại theo web_builder v1.0.199 và nay gồm 923 operation.

## [0.102.1] - 2026-10-30

### Fixed
- `sb_review` không còn báo `tag_filters_share_key` cho các bộ lọc thẻ có cùng giá trị, chẳng hạn sidebar desktop và bản accordion mobile dùng chung một khóa có chủ đích.

## [0.102.0] - 2026-10-30

### Added
- `sb_review` báo finding `tag_filters_share_key` khi hai bộ lọc thẻ trở lên cùng nhắm một danh sách và dùng chung khóa URL `f.tag`, đồng thời gợi ý đặt `filterGroupKey` riêng cho từng bộ lọc cùng `filterMatch` là `any`.

### Changed
- Catalog sinh tự động được sinh lại theo web_builder v1.0.194.

## [0.101.4] - 2026-10-30

### Added
- `sb_review` nhận thêm `page_id` tùy chọn và báo lỗi khi nó không phải trang đang mở, đồng thời kết quả ghi tên trang được review trong `page`.

### Fixed
- `sb_review` chấm nút có nền `transparent` riêng trên nền thật phía sau thay vì màu nền của preset, nên không còn báo sai lỗi tương phản thấp.

## [0.101.3] - 2026-10-29

### Added
- `sb_review` báo finding `filter_no_rows` cho phần tử filter hoặc sắp xếp không có dòng nào được bật, trừ filter giá có khoảng giá hoặc chế độ auto.

### Fixed
- `sb_add` gieo cho select sắp xếp sáu thứ tự sản phẩm (mới nhất, cũ nhất, giá, tên) theo ngôn ngữ của site thay vì xuất bản panel rỗng, trừ khi nó nhắm tới danh sách bản ghi.

## [0.101.2] - 2026-10-29

### Fixed
- Mọi công cụ từ chối tham số không khai báo bằng lỗi nêu tên khóa thay vì lặng lẽ bỏ qua, nên `sb_look` không còn chụp nhầm trang khi nhận `page_id` rồi báo 404.

## [0.101.1] - 2026-10-29

### Changed
- `sb_set` ghi `clampTitle` vào config base ở breakpoint mặc định, nên việc tắt kẹp tiêu đề có hiệu lực trên trang đã xuất bản mà không cần `base: true`.

## [0.101.0] - 2026-10-29

### Added
- `sb_publish` với `dry_run` xem trước các trang sẽ lan tới khi publish dưới dạng `would_cascade`, và liệt kê bản master dùng chung chưa xuất bản trong `shared_unpublished` cùng `shared_warning` ở đầu kết quả.
- Phép đo của `sb_look` báo `low_contrast` cho chữ có tương phản dưới 3:1 so với nền đục gần nhất, và bỏ qua chữ nằm trên ảnh.
- `sb_template_use` trả về bản đồ `ids` dạng `{id: type}` cùng các satellite như `sb_add`, và mang `template_id` trong summary.
- `sb_page_create` trả về `route` của trang mới.
- `sb_review` báo `placeholder_link` cho liên kết có `href` là `#`.
- `sb_event` với `open_page` nhận `pageId` trần và tự dựng liên kết `{linkType, id, label, url}` từ danh sách trang.

### Changed
- `sb_duplicate` sang trang khác trả về cùng bản đồ `copies` như khi nhân bản trên trang đang mở.
- `sb_undo` liệt kê gọn hơn, không lặp `operationId`, `path` và `fields` cho trang đang mở.
- `sb_template_use` và `overlay_attach` ghi chữ seed bằng tiếng Việt trên site tiếng Việt.
- `sb_api_find` cộng điểm cho tài nguyên đầu đường dẫn và ưu tiên đường ngắn hơn khi hòa điểm, nên "list products" ra đúng operation, và `pick` nêu trường mà không bản ghi nào mang.
- `sb_traits_for` giữ các giá trị cho phép khi thu hẹp một control, và gợi ý các khóa config như `triggerType`, `Delay`, `Freq` cho `popup_trigger` thay vì chỉ sang CSS.
- `sb_review` báo finding trong global section với `global: true` và chỉ nói một lần mỗi tiến trình, nên header dùng chung không còn lặp dưới FIX THESE.
- `sb_review` đọc nền preset và coi nền ảnh, scene, video là nền tối, còn `sb_import` đọc độ rộng band từ container của chính section.
- `sb_api_find` và `sb_traits_for` đọc các kiểu chuỗi có tên như `ArticleStatus` và `ProductStatus` thành union các giá trị, kèm vị từ của chúng.
- Catalog được tái sinh theo platform mới nhất, nên tiêu đề của chính trang không còn bị kẹp hai dòng và "Xem tất cả" trên kệ sản phẩm dẫn tới `/search`.

### Fixed
- Trang blog được coi là template thực thể `/blog-categories/{slug}`, nên `sb_review` không còn báo sai SEO hay khả năng truy cập của chúng, và `sb_publish` kiểm một địa chỉ thực thể thật.
- `sb_publish` không còn đổ cho cascade khi live đi trước bản nháp sau một lần publish thường.
- `sb_look` với `url` của trang khác không còn mang findings của trang đang mở.
- `sb_review` không còn báo lỗi cho ô desktop chết có giá trị trùng base khi render cho thấy đang bảo trì.
- Giá trị biến theme như `var(--wb-…)` không còn bị cảnh báo là tách khỏi theme.
- Sửa trong pop-up nói rõ chỉ áp dụng cho các trang được gắn pop-up, không còn bị hiểu là toàn site.
- Tắt hoạt ảnh bằng `{active:false}` không còn bị cảnh báo.
- Bản xem trước cascade của `sb_publish` không còn để lại rejection không xử lý khi thiếu credential.

## [0.100.6] - 2026-10-29

### Added
- `sb_traits_for` và `sb_set` cung cấp các control cấp trang trên ROOT: `font_family`, `bg_color`, `bg_image`, `padding` và `class_css`.
- `sb_import_site` báo `links_unread` cho các trang không đọc được liên kết.

### Changed
- Catalog được tái sinh theo platform mới nhất, nên text style của theme khởi đầu không còn `fontFamily` là "Inter".

### Fixed
- Text style của theme không có font family nay được đọc là `inherit`, nên element kế thừa font của trang hoặc site thay vì "Inter", và `default_font` không còn crash hay báo nhầm khi theme không nêu family.
- `sb_look` và `sb_import` không còn để mồ côi một Chrome khởi động xong sau hạn, và mọi bước evaluate, settle và đóng tab của trang đều có hạn thời gian.
- `sb_import` và `sb_import_site` thay một lần Chrome bị treo giữa chừng khi chụp rồi đọc lại trang đó, và nếu treo lần nữa thì báo lỗi ngay cho các trang còn lại.

## [0.100.5] - 2026-10-29

### Changed
- `sb_bind` trả về `collapsed` cùng các nguồn bị thay và một ghi chú một lần khi thay chuỗi nhiều binding của một field bằng một binding duy nhất.

### Fixed
- Phép đo của `sb_look` báo `off_canvas` cho hộp ẩn dạng absolute, như panel dropdown đang đóng, mà vẫn làm trang rộng ra, và chỉ bỏ qua hộp ẩn nằm trong lớp fixed, như drawer đang đóng.
- `sb_look` không còn coi hộp `aria-hidden` là ẩn, và hộp ẩn vẫn được tính vào bề rộng nhưng không tính vào overlap hay chữ nhỏ.
- `sb_look` tắt CSS transition trước khi đo, nên overlay vừa mở được đo ở vị trí cuối.
- `sb_review` chỉ báo `duplicate_binding_field` khi binding bị che bởi một nguồn luôn có, vì binding đứng trước nguồn present-only như `product.summary`, `rating` hay `record.*` là dự phòng.

## [0.100.4] - 2026-10-29

### Fixed
- `sb_look` và `sb_import` không còn chờ vô hạn một Chrome bị treo: mở trình duyệt hoặc mở tab có hạn 15 giây, Chrome kẹt được thay mới và thử lại một lần trước khi báo lỗi.
- Việc đóng trình duyệt sau `sb_look` hoặc `sb_import` chỉ chờ tối đa 3 giây rồi kết thúc cưỡng bức process group của Chrome, nên máy bận không còn bị chậm thêm 10–24 giây sau khi đã có kết quả.

## [0.100.3] - 2026-10-29

### Changed
- Seed của element, preset theme khởi đầu và seed overlay của `sb_store` nay dùng `var(--wb-ts-<slug>-family, Inter)` thay cho "Inter" cứng, theo platform v1.0.187.
- Seed cart drawer nay đặt `maxWidth: "100%"`, kể cả trong seed overlay giỏ hàng.

### Fixed
- `sb_review` chỉ báo `link_colour` cho button, vì link trong text và heading nay kế thừa màu chữ và có gạch chân.
- `sb_review` báo `default_font` cho node còn giữ font gieo cũ "Inter" làm fallback, so với họ font của text style của chính element, và không bao giờ báo với giá trị `var()`.

## [0.100.2] - 2026-10-29

### Changed
- `sb_look` với `node_id` nằm trong overlay như cart drawer nay đo cây con của overlay ở trạng thái đang mở.

### Fixed
- `sb_look` báo `wider_than_viewport` cho hộp fixed, sticky hoặc absolute tràn khung nhìn quá 1px, nên cart drawer 400px trên điện thoại 390px không còn bị bỏ sót.
- `sb_review` báo `duplicate_binding_field` khi hai binding cùng trỏ vào một field, kèm binding đang được hiển thị.
- `sb_bind` trên field có binding trùng sẽ thay binding đầu và bỏ các binding trùng phía sau.

## [0.100.1] - 2026-10-29

### Changed
- `sb_outline` chỉ thu gọn header, footer dùng chung và overlay, không thu gọn global custom section, và dòng thu gọn mang `collapsed: true`.
- `sb_duplicate` liệt kê tối đa 40 node trong `copies`, quá giới hạn thì trả bản sao cấp trên cùng với `copied` và `copies_truncated`.
- `sb_publish` chỉ hiện `cascade_note` một lần mỗi process, ở lần xuất hiện đầu tiên khi chạy thử hoặc publish thật.
- Lỗi khi không tìm thấy nguồn trang nay ghi "page <id> not found on site <site> (deleted, or not this site/key)".

### Fixed
- `sb_store` với `action: "form"` và `node_id` đặt form giống `sb_add` và kiểm tra vị trí có lưu được trước, nên vị trí bị từ chối không còn để lại form thừa.
- `sb_review` không còn báo `default_font` khi `responsive[bp].style.fontFamily` đã được đặt.
- `sb_review` không còn tính `background-color` hay `border-color` là `color` khi xét `link_colour`.

## [0.100.0] - 2026-10-29

### Added
- Button và icon nhận click action `clear_cart` để xoá toàn bộ giỏ hàng, và `sb_event` đưa action này cho button.
- `product` có thêm trường dịch `summary`.

### Changed
- `sb_add` và `sb_set` seed text dataset có `kind: "summary"` bind vào `product.summary` thay vì `product.title`.
- Catalog liệt kê thêm `product.summary` trong các nguồn binding.

## [0.99.0] - 2026-10-29

### Added
- `sb_outline` thu header, footer dùng chung và overlay về một dòng mỗi mục, và `chrome: true` để mở ra.
- `sb_add` trả `added` và `satellites` dạng `{id: type}`, còn `sb_duplicate` trả `copies` dạng `{old: [new, type]}`.
- `sb_outline` hiện label của accordion và tab.
- `sb_store` với `action: "form"` và `node_id` đặt form vào node của trang đang mở.
- `sb_set` báo lại các key đã xoá (`unset`) và các key không có (`absent`), và `edits[].keys` không còn bắt buộc khi có `unset`.
- `sb_review` và `sb_set` cảnh báo `link_colour` khi thẻ `<a>` trong `textHtml` không có `color`, vì trình duyệt tô màu xanh.
- `sb_review` báo `default_font` khi node vẫn giữ font cứng của element trên site có theme dùng font text khác.
- Mục của `sb_undo` mang tên tool và phần tóm tắt, mặc định chỉ liệt kê trang đang mở, và dùng `all: true` để liệt kê mọi trang.
- `sb_traits_for` với `control: "layout"` nêu key, các giá trị và fallback thay vì trả `writes: null`.

### Changed
- `sb_add` dịch nội dung seed của element mới, như empty state "No products yet", khi locale của site là `vi` hoặc chưa đọc được, giống `sb_page_create`.
- Media dataset không có con trong dataset block hoặc cart item được gieo `layout: "single"`, khớp với preset card của editor.
- `sb_review` xét `pageSeo` và `unreachablePage` cả trên trang đang mở khi trang còn là bản nháp.
- `sb_traits_for` nói hints, animation và notes một lần mỗi process, và `sb_node_read` bỏ `backgroundScene*` khi không có scene.
- `sb_api_find` khớp đầu từ, nên "list" không còn trả về "wishlist".
- Dry run của `sb_publish` nêu quy tắc cascade, vì nền tảng không có preview.
- Ghi chú recovery của `sb_page_state` nói rằng autosave gộp mỗi 5 phút mỗi tác giả.

### Fixed
- Trang có `settings.noIndex` không còn bị báo `unreachablePage`, và finding chỉ cách gỡ bằng `seo.noIndex`.
- Trang đã xoá giờ báo "page … no longer exists — sb_page_open another" thay vì 404 trơn.

## [0.98.9] - 2026-10-29

### Fixed
- `sb_set` và `sb_add` không còn lỗi "Cannot read properties of undefined (reading 'responsive')", kể cả khi dùng `dry_run`, khi `data.parent` của node bị ẩn trỏ vào node đã không còn tồn tại.
- `sb_set` xét `hidden_band` trên chuỗi node cha sau khi áp toàn bộ `edits[]`, nên batch ẩn node cha ở các dải hẹp và ẩn node con ở base không còn cảnh báo, còn batch bỏ ẩn node cha thì có.
- Ô số điện thoại trông như ô xác nhận (như "SĐT nhận mã xác nhận" hoặc `confirmed_phone`) chỉ được coi là ô nhập lại khi form còn một ô số điện thoại khác, nên ô số điện thoại duy nhất của form được báo là trường phone.

## [0.98.8] - 2026-10-29

### Added
- `sb_review` báo `hidden_desktop_dead` với node có slot `responsive.desktop.config.hidden` chết và nêu cách sửa.

### Changed
- Catalog được tái sinh để `POST /_wb/account/register` nhận thêm `phone`, `form` và `answers`, trong đó `form` và `answers` chỉ để platform kiểm luật của form và không được lưu.

### Fixed
- `sb_set` xoá slot `hidden` chết ở desktop khi ghi hoặc unset `hidden` ở desktop hoặc base.
- `sb_add` và `sb_set` không còn báo `hidden_band` là còn hiện ở dải mà node cha đã bị ẩn.
- Ô nhập lại số điện thoại do builder tự dựng không còn bị coi là trường phone của form đăng ký.
- `sb_publish`, `sb_page_state` và lần `sb_publish` kế tiếp chỉ dùng trạng thái cascade đã nhớ khi `publishedAt` của trang vẫn là mốc cascade đã ghi, nên trang được publish qua editor hoặc `sb_api_call`, hoặc bị gỡ publish, không còn bị coi là đã cascade.

## [0.98.7] - 2026-10-29

### Fixed
- `sb_publish` xoá khỏi bộ nhớ cascade các page id đã nhớ mà không còn trong danh sách trang thay vì gửi đi, nên một id lạ không còn làm platform từ chối cả lô.
- `sb_page_state` báo `draft_ahead` với trang có bản nháp bị cascade che, khớp với `unpublished_drafts`.
- Request đang xếp hàng mà bị huỷ trước khi tới đầu hàng không còn chạy, nên `sb_add` không còn lưu một section hai lần.

## [0.98.6] - 2026-10-29

### Added
- `sb_add` và `sb_set` báo check `hidden_band` (một lần mỗi process) khi node bị ẩn ở base, vì cách đó chỉ ẩn từ 1440px trở lên, và nêu các cách ghi theo từng breakpoint để ẩn ở mọi độ rộng.
- `sb_add`, `sb_set` và `sb_review` báo `form_register_phone` với form đăng ký có trường số điện thoại không tên `phone`.

### Fixed
- `sb_set` và `sb_add` ghi `config.hidden` đặt ở desktop vào base, vì renderer chỉ đọc base cho desktop và không bao giờ đọc slot desktop mà giá trị này từng được ghi vào.

## [0.98.5] - 2026-10-29

### Added
- Hộp trong `sb_look` có thêm trường `layer`, và hộp nằm trong lớp fixed, sticky hoặc absolute chỉ được so overlap với hộp cùng lớp.
- `sb_traits_for` liệt kê các bảng skin như `pay_card_skin` mà catalog sinh ra cho các control của field.

### Changed
- Mọi tool chạm vào tài liệu đang mở chạy theo đúng thứ tự request tới, nên các lời gọi đồng thời không còn xen kẽ nhau.
- `sb_page_open` giờ là điều kiện trước của các lệnh đọc trên trang đang mở, và các lệnh đó chờ nó hoàn tất.

### Fixed
- `sb_publish` báo các trang chỉ được publish lại qua cascade trong `cascaded` và giữ bản nháp của chúng trong `unpublished_drafts` cho tới khi publish đích danh, vì cascade không còn che bản nháp chưa lên live.
- `sb_set` và `sb_add` không còn coi tên control của bộ chọn icon là config key, và báo `unknown_key` cho `config.icon` trên phần tử icon kèm gợi ý dùng `specials.name`.
- `seed_override` cho `mobile.flexDirection: column` trên flex-block lật hàng đang ghi ở base, và ghi chú hàng packed của importer nói rõ hàng mobile.
- `sb_review` không còn báo trang `/account` gộp đăng nhập và đăng ký là trang auth trùng lặp.

## [0.98.4] - 2026-10-29

### Fixed
- `sb_review` và `sb_add` báo `rich_dropped` cho liên kết trong `specials.textHtml` có `href` giấu `javascript:` hoặc `data:` sau tham chiếu ký tự số hoặc tên, và không còn báo nhầm các tham chiếu sai cú pháp như `javascript&colonalert(1)`.
- `sb_review` và `sb_add` không còn báo `rich_dropped` cho chuỗi `<!` nằm trong giá trị thuộc tính có ngoặc hoặc cho thuộc tính trên thẻ đóng, và coi `</` theo sau bởi ký tự không phải chữ là comment.
- `sb_review` không còn coi `product.priceCents` là key được dòng giỏ hàng điền, vì mỗi dòng hiển thị giá trị placeholder cho key này.

## [0.98.3] - 2026-10-28

### Fixed
- `sb_review` chỉ báo `no_data_context` cho cart-item khi nó nằm ngoài cart-order hoặc gắn các key mà dòng giỏ hàng không điền, vì dòng giỏ hàng chỉ cung cấp `product.title`, `product.image`, `product.price` và `product.priceCents`.
- `sb_review` không còn báo `no_data_context` cho các key seed của pricing hoặc media trong dòng giỏ hàng có gắn thêm một key mà dòng đó điền.
- `sb_review` và `sb_add` báo `rich_dropped` cho `specials.textHtml` chứa URL `javascript:` hoặc `data:` không phải ảnh, dấu `:` mã hóa thực thể, comment và doctype, cùng thẻ ẩn sau `>` trong giá trị thuộc tính có ngoặc.

## [0.98.2] - 2026-10-28

### Added
- `sb_review` và `sb_add` báo `rich_dropped` khi `specials.textHtml` chứa thẻ hoặc thuộc tính ngoài allowlist inline của nền tảng, vì nền tảng bỏ nguyên giá trị và hiển thị `text` thường đã escape.

### Changed
- `sb_add` và `sb_set` giải thích `base_only` một lần và liệt kê các key bị ảnh hưởng thay vì lặp lại lời giải thích cho từng key.

### Fixed
- `sb_review` không còn báo `no_data_context` cho binding `product.*` trong cart-item, vì mỗi dòng giỏ hàng tự cung cấp các key product.
- `sb_add` không còn hiện gợi ý inert phụ thuộc vị trí (accordion-content, menu-drawer, satellite) khi cha đã là node chủ.

## [0.98.1] - 2026-10-28

### Fixed
- `sb_set` đổi được nguồn của element có `kind` lưu là chuỗi rỗng, vì `kind` rỗng giờ được đọc như kind mặc định của element thay vì kind lạ.

## [0.98.0] - 2026-10-28

### Added
- `sb_theme` vá được `presets` kiểu dáng và `text_styles` theo từng breakpoint (mobile, tablet, laptop), và báo `presets_pin_font` cùng `responsive_larger` khi thay đổi làm preset hoặc override breakpoint lệch nhau.
- `sb_media_upload` nhận `paths` để tải nhiều file cục bộ trong một lần gọi, báo lỗi theo từng đường dẫn và vẫn chạy tiếp cả lô.
- `pick` của `sb_api_call` nhận đường dẫn có dấu chấm như `variants.id` và `product.id`, dùng được cho cả danh sách lẫn câu trả lời ghi một đối tượng.
- `sb_add` tạo sẵn các dòng tuỳ chọn của filter vào `specials.filterValues`, và `sb_set` suy ra lại chúng khi filter đổi nguồn.
- `sb_page_create` với `type` là `account` mở trang với heading, account-info, order-history và address-book.
- `sb_review` và `sb_add` báo `text_markup` khi thẻ HTML nằm trong `specials.text` thường, và `cascade_tail` theo từng node khi key style ở breakpoint hẹp lên tới desktop.

### Changed
- `sb_publish` với `publish_drafts` gồm cả trang chưa từng publish, được liệt kê ở `first_publish`.
- `sb_bind` thay binding sẵn có trên cùng field và giữ nguyên id thay vì thêm binding thứ hai.
- `sb_set` nói về global section hoặc overlay một lần cho mỗi master trong mỗi process, kèm số node, thay vì một lần cho mỗi node.
- Phần chrome của `sb_store` cho header tên site liên kết tới `/` cùng ô tìm kiếm, và trả `brand_missing` khi API key không đọc được tên site.
- Hàng menu danh mục và sản phẩm giữ nguyên tên đầy đủ, và danh mục được sắp theo vị trí rồi đến tên.
- `sb_product_shelf` dựng pricing-dataset cha cùng hai lá giá và giá so sánh.
- Binding mặc định dùng mọi kind mà factory của nền tảng định nghĩa, như `tags`, và kind lạ bị từ chối kèm danh sách kind đã biết.
- Catalog API được tạo lại theo web_builder mới nhất.

### Fixed
- `sb_add` filter không còn render rỗng vì các dòng tuỳ chọn nay đã được ghi.
- `sb_set` không còn báo `textHtml` là `unknown_key`.
- `sb_review` không còn báo `empty_text` cho chữ nằm trong `<key>Html` hay `linkText` của form-link, không còn coi seed của form-link là `placeholder_content`, và không còn báo `no_h1` trong form document.

## [0.97.0] - 2026-10-28

### Added
- `sb_event` cho thẻ của danh sách không phải sản phẩm một cú click thật nhờ các sự kiện `open_page` và `go_to_url` mới cùng nhóm Action được khai báo trên dataset-block.

### Changed
- Catalog API được đồng bộ với web_builder v1.0.178, gồm gợi ý "convert to action" trong editor cho thẻ chỉ có `specials.href`.

## [0.96.0] - 2026-10-27

### Added
- `sb_bind` nhận `record.gallery.<fid>` để bind field gallery của record vào `specials.boundImages` của media-dataset không có con, và từ chối nó ở mọi đích khác.
- `sb_review` báo `card_source_unset` cho thẻ của repeater không khai `datasetSource` trong danh sách không phải sản phẩm, kèm cách sửa bằng `sb_set`.
- `sb_review` báo `record_field_unset` cho media-dataset của record có phần tử con, field không phải field thường hoặc `recordFieldType` không phải gallery hay image.

### Changed
- `sb_add` suy ra binding ảnh của media-dataset record từ `recordFieldType`, dùng `record.gallery.<fid>` cho gallery và `record.<fid>` cho image.
- Catalog API được đồng bộ với web_builder v1.0.177, gồm giá trị liên kết `saved` của favorites để mở danh sách đã lưu.

## [0.95.4] - 2026-10-27

### Fixed
- `sb_add` cho thẻ được tạo trong danh sách record hoặc category kế thừa `datasetSource` không phải product của danh sách, nên thẻ gắn đúng thực thể của nó và xuất bản liên kết thẻ thay vì gắn `product.url`.
- `sb_add` gắn danh sách và thẻ brand, review với đúng thực thể của chúng thay vì lặp lại sản phẩm, vì catalog binding mặc định nay đọc nguồn từ các dataset entity của nền tảng.
- `sb_review` không còn báo thiếu checkout, thanh toán, vận chuyển và danh mục sản phẩm cho site có danh sách trên `record` và không có sản phẩm nào.

## [0.95.3] - 2026-10-27

### Fixed
- `sb_add` giữ lại style và config `responsive` theo từng breakpoint (desktop, laptop, tablet, mobile) thay vì âm thầm bỏ đi, chuyển key config chỉ áp dụng ở base về base và báo `base_only`, và từ chối các key không áp dụng được như `events` và `states` kèm thông báo chỉ tới `sb_event`, `sb_bind` hoặc `sb_set`.

## [0.95.2] - 2026-10-27

### Fixed
- `sb_page_open` review trang chi tiết record theo đúng loại trang, nên các tile gắn record và danh sách quan hệ của chính trang không còn bị báo `no_data_context` hay `record_relation_orphan`.

## [0.95.1] - 2026-10-27

### Fixed
- `sb_review` không còn báo `empty_container` cho `dropdown-trigger` và `dropdown-panel` rỗng của `select` hoặc dropdown `selectMode: "select"`, vì host tự điền các vùng này, còn vùng rỗng của dropdown ở chế độ panel vẫn được báo.

## [0.95.0] - 2026-10-27

### Changed
- `sb_review` chấp nhận khoá lọc danh sách record dạng `f.record.fld_<16 hex>[~<node>]` làm tên `hrefParams`, để thẻ trong một danh sách record liên kết tới danh sách khác đã lọc theo record của nó, và tên dành riêng chỉ áp dụng cho tên thường.
- Catalog API được đồng bộ với web_builder v1.0.175.

## [0.94.0] - 2026-10-27

### Added
- `sb_bind` nhận `record.ref.<a>.<b>` và `record.money.ref.<a>.<b>` để bind field của record mà một reference trỏ tới, đọc field của collection được tham chiếu để kiểm tra đích, và tile text-dataset có `recordField: "ref.<a>.<b>"` suy ra binding giống nền tảng.
- `sb_review` báo `href_params_invalid`, `href_params_unresolved` và `href_params_stranded` cho tham số liên kết (`hrefParams`) sai định dạng, không có record để đọc, hoặc nằm trên button không có đúng một hành động click.
- `sb_review` báo `record_favorite_invalid` cho nút tim hoặc tab yêu thích nối sai, và `show_record_favorites` yêu cầu `targetId`.
- Button thêm hai hành động `toggle_record_favorite` và `show_record_favorites`, và catalog element thêm loại field `tags`.

### Changed
- `hrefParams` được coi là khoá không dịch, và `filterMatch: "all"` hợp lệ trên nguồn record.
- Catalog API được đồng bộ với web_builder v1.0.174.

## [0.93.0] - 2026-10-26

### Added
- `sb_bind` nhận `record.agg.<key>` và `record.money.agg.<key>`, và tile text-dataset có `recordField: "agg.<key>"` suy ra binding giống nền tảng.
- `sb_review` báo `record_aggregate_invalid` cho `recordAggregates` sai định dạng (làm danh sách publish rỗng) hoặc dùng `whenNone: "hide"` mà thiếu trạng thái rỗng.
- `sb_review` báo `estimate_invalid` khi form-estimate không có đúng một term record, hoặc term/rule trỏ vào node sai loại.
- Catalog element thêm `form-estimate` và khoá base-only `recordAggregates`.

### Changed
- `sb_review` chấp nhận axis `agg.<key>` và `param.<name>` trong `record_filter_invalid` khi danh sách đích có định nghĩa, từ chối param có nhiều hơn một giá trị, và chấp nhận giá trị sort `agg.<key>_asc|desc`.
- `sb_review` báo `record_field_unset` cho tile bind `agg.<key>` mà danh sách của nó không định nghĩa.
- Catalog API được đồng bộ với web_builder v1.0.173 và nay gồm 124 element và 95 nguồn binding.

## [0.92.0] - 2026-10-26

### Added
- `sb_bind` nhận `record.url` và, trên trang loại `record`, đọc collection gắn qua page-links để bind `record.*` ngoài mọi danh sách, đồng thời từ chối `record.url` khi collection chưa có trang chi tiết.
- `sb_review` báo `record_option_invalid` cho control form-select, radio và checkbox có `optionSource: "record"` thiếu collection, dùng nhãn không phải ID field, hoặc có cha không phải form-select lấy từ record.
- Các control form nhận `optionSource: "record"` để lấy option từ collection, và form-select hỗ trợ điền sẵn qua `specials.urlParam` như `?hotel=rec_…&room=rec_…`.

### Changed
- `sb_review` không còn báo `no_data_context` hay `record_relation_orphan` cho node nằm ngoài danh sách trên trang record.
- `sb_set` không còn ghi `optionSource`, `recordLabelField`, `recordParentField` hay `recordParentNode` theo breakpoint, vì chúng nay là khoá config base-only.
- Catalog API được đồng bộ với web_builder v1.0.172 và thêm loại trang `record`, phục vụ tại `/records/<id>`.

## [0.91.0] - 2026-10-23

### Added
- `sb_bind` nhận `record.money.<fid>` cho field number và integer của Collections, hiển thị giá trị đã lưu (đơn vị nguyên) thành tiền theo tiền tệ gốc của site (1850000 hiện là 1.850.000 ₫).
- `sb_review` báo `record_filter_invalid` cho control lọc và sắp xếp nhắm vào danh sách record mà axis không phải ID field, target không phải danh sách record của collection hoặc là relation list, behaviour khác `filter`, hay giá trị sort không theo `<fieldId>_asc|desc`.
- Các control lọc nhận `filterSource: "record"` để lọc và sắp xếp danh sách record qua hợp đồng URL `?f.record.<fld>~<list>=…&s.<list>=<fld>_desc&p.<list>=2`.

### Changed
- `sb_set` suy lại binding của tile text record khi `recordFormat`, `recordField` hoặc `recordFieldType` đổi, nên chọn `recordFormat: "money"` chuyển binding sang `record.money.<fid>`.
- Catalog API được đồng bộ với web_builder v1.0.171, và `recordFormat` nay là khoá config base-only.

## [0.90.0] - 2026-10-22

### Added
- `sb_review` báo `record_relation_unset`, `record_relation_orphan` và `record_relation_no_empty` cho danh sách quan hệ (relation list), và `hardcoded_dataset` cho script custom-code nhúng bảng dữ liệu.
- `sb_page_state` trả `data.record_lists`, nên sửa một bản ghi không đổi bản nháp và trang không cần publish.
- Call sheet của Collections ghi rõ `rev` và `stale_record`, tiền dạng số nguyên theo đơn vị nguyên (khác `priceCents`), upsert theo `externalId`, `in_use`, phân trang và cache 60 giây.
- Catalog API được làm mới lên 919 operation, và `/api/plans`, `/api/locales` nay nằm trong catalog.

### Changed
- `sb_bind` nhận `record.id` và dựng được danh sách quan hệ (relation list).
- `sb_bind` đọc field thật của mọi collection mà dòng đó thấy, kể cả dòng cha của relation list, trước khi ghi, và từ chối ID field không tồn tại, field gallery, sai dạng richtext, hoặc node nằm ngoài mọi dòng bản ghi.
- `sb_bind` báo nguyên văn phản hồi 401, 403 và 404 khi tra field, và `force` vượt được các lần từ chối như mọi soft guard khác.
- Request shape hiển thị kiểu chuỗi Go có validator dưới dạng union các giá trị cho phép, như `"text" | … | "gallery"`, thay vì tên kiểu.

## [0.89.0] - 2026-10-14

### Added
- `sb_add` dựng được danh sách bản ghi (record list) từ một collection trong Collections, dùng `list-dataset` với `datasetSource: "record"` và `recordCollectionId`, trong đó các ô text và media hiển thị mỗi ô một field qua `recordField` và `recordFieldType`.
- `sb_bind` nhận `record.<fid>` và `record.html.<fid>` làm nguồn binding cho một field của Collections.
- `sb_review` báo `record_list_unsourced`, `record_field_unset` và `no_data_context` cho record list thiếu collection hoặc field, và cho binding `record.*` dùng ngoài record list.
- Catalog API được làm mới lên 892 operation, thêm collections, fields, records với nhập và xuất CSV, `/api/v1/collections`, form lưu vào bảng dữ liệu, GrabFood và MISA.

### Changed
- `sb_set` suy lại binding của element khi `recordField` hoặc `recordFieldType` thay đổi, và các key config `record*` chỉ được ghi ở base.
- `sb_bind` từ chối nguồn `record.*` không chỉ ra ID của field, `record.<fid>` vào `specials.boundHtml`, và `record.html.<fid>` vào `specials.boundText`.
- `sb_traits_for` trả `{group, same_as}` cho nhóm control lặp lại nhóm trước, giúp kết quả nằm trong ngân sách token.

## [0.88.1] - 2026-10-12

### Added
- Catalog API được làm mới lên 853 operation, gồm đăng nhập bằng thiết bị cho CLI; operation duyệt thiết bị không gọi được bằng phiên đăng nhập.

### Fixed
- Mọi lời gọi tool tiếp tục chạy sau khi access token hết hạn, vì token phiên bị từ chối sẽ được làm mới một lần và lời gọi được thử lại một lần; API key không bao giờ bị làm mới.
- Các lần bị từ chối đồng thời dùng chung một lượt làm mới token, và việc đăng xuất hoặc đăng nhập lại trong lúc làm mới không còn bị ghi đè.
- `sb_media_upload` và việc kết nối lại của `sb_live_join` làm mới token trước khi hết hạn, nên upload và phiên live vẫn chạy được sau thời hạn của token.

## [0.88.0] - 2026-10-12

### Added
- `sb_review` báo `default_seed_copy` cho trang dựng trước đó còn mang chữ mẫu tiếng Anh, như "Add To Cart", trên site tiếng Việt, kèm bản tiếng Việt nên dùng.

### Changed
- `sb_page_create` viết seed trang cửa hàng bằng tiếng Việt cho site tiếng Việt, lấy locale từ cài đặt của site khi không truyền.
- `sb_page_create` dùng câu cảm ơn tiếng Anh cho trang hoàn tất đơn hàng của site `en-US`.
- `sb_review` sửa câu báo `categoryImages`: ô danh mục thiếu ảnh giờ hiện placeholder thay vì ảnh vỡ.

## [0.87.0] - 2026-10-12

### Added
- `sb_review` báo `example_copy` cho chữ, nhãn và alt còn mang nội dung mẫu của layout dựng sẵn, như "Tiêu đề chính", số liệu, lời hứa và lời khen khách hàng bịa.
- `sb_review` báo `invisible_text` cho chữ có màu trùng với nền.
- `sb_review` báo `demo_variant_options` cho bộ chọn biến thể hiện tuỳ chọn giả thay vì tuỳ chọn của chính sản phẩm.
- `sb_review` báo `empty_page` cho trang chỉ có header và footer.
- `sb_review` đánh dấu danh mục sản phẩm chưa có ảnh là thiếu sót `categoryImages` khi trang hiển thị ô danh mục.
- `sb_template_use` cho biết còn bao nhiêu phần tử mang nội dung mẫu của layout.
- `sb_page_create` cho biết khung layout vừa tạo đã có bao nhiêu phát hiện, để điền chữ giữ chỗ và các ô trống.

### Changed
- `sb_api_find` và `sb_api_call` nhận id operation không phân biệt hoa thường, nên `{siteID}` và `{siteId}` cùng tới một route khi khớp là duy nhất.
- `sb_import` chỉ đọc token của trang từ các dải có nền sáng, nên dải đảo màu như call-to-action không còn quyết định màu nền nút của trang.

### Fixed
- `sb_add` vào gốc trang khi không có `index` đặt section mới trước footer thay vì sau footer, vị trí mà kiểm tra thứ tự dải từng từ chối lưu.
- `sb_review` không còn báo `off_canvas` cho menu di động đang đóng trong header.

## [0.86.0] - 2026-10-12

### Added
- `sb_api_find` và `sb_api_call` truy cập được 849 operation của platform, gồm app giao hàng GrabFood: kết nối site, liệt kê đơn hàng được đẩy về, và nhận hoặc từ chối đơn.

## [0.85.0] - 2026-10-11

### Added
- `sb_api_find` và `sb_api_call` truy cập được 843 operation của platform, gồm đọc, sửa và xoá site (tên, slug, chuyển hướng subdomain, `maintenanceMode`), thành viên site và xuất site.
- `sb_review` gợi ý bật lại shop đang bảo trì bằng `sb_api_call` trên `patch:/api/sites/{siteId}`.

### Fixed
- `sb_api_call` ghi "the handler's body" thay vì "(inline)" trong ghi chú `unknown_keys` khi handler không có struct body được đặt tên.
- Phát vé qua `tickets/issued` không còn yêu cầu `eventId`.

## [0.84.0] - 2026-10-11

### Added
- `sb_api_call` báo `unknown_keys` cho các key trong body mà struct Go của handler không có, vì platform vốn bỏ chúng lặng lẽ (ví dụ `price` trên phương thức giao hàng lưu `feeCents` bằng 0 mà vẫn trả 201).
- `sb_review` báo binding `cartLine.*` dùng ngoài ngữ cảnh cart-order là `no_data_context`.

### Fixed
- Hoàn tác một `sb_move` chỉ ghi lại node đã thay đổi thay vì cả năm node của trang, vì việc so sánh tài liệu không còn phụ thuộc thứ tự key mà platform trả về.
- Shape request của operation `/refund` và `/refund-via-gateway` giờ là `refundRequest` với `note`, nên `sb_api_call` không còn kiểm tra chúng theo shape của charge.

## [0.83.3] - 2026-10-11

### Fixed
- `sb_page_create` từ chối `type` trang không tồn tại và liệt kê các loại hợp lệ, thay vì để platform lặng lẽ lưu thành `page`; type `home` được chỉ sang `is_homepage: true`.
- `sb_page_state` và `sb_page_version` lấy site của trang đang mở khi không có `SB_SITE`, thay vì từ chối với lỗi "no site".

## [0.83.2] - 2026-10-11

### Added
- `sb_api_find` và `sb_api_call` truy cập được 833 operation của platform.

### Fixed
- Server đăng xuất phiên thiết bị khi tiến trình thoát (stdin đóng, SIGTERM, SIGINT) và trước khi `sb_connect` đăng nhập lại, nên phiên MCP bỏ lại không còn chiếm giới hạn 10 thiết bị của platform và đẩy merchant ra khỏi editor.
- Việc đóng Chrome sau khi chụp ảnh không còn giết tiến trình trước khi kịp đăng xuất.

## [0.83.1] - 2026-10-11

### Added
- `sb_bind` nhận nguồn binding `brand.*` và `blogCategory.*`, nâng số nguồn binding được biết từ 82 lên 94.

### Changed
- `sb_page_create` với loại trang `brand` hoặc `course`, hoặc với `seed: false`, trả gợi ý `next` nêu cách dựng trang, vì publish trang rỗng khiến mọi URL thực thể trả 500.

### Fixed
- `sb_review` không còn báo `dead_binding_source` cho binding `blogCategory.*` hợp lệ.

## [0.83.0] - 2026-10-11

### Added
- `sb_api_find` và `sb_api_call` truy cập được 830 operation của platform, gồm thương hiệu sản phẩm, tag blog, hoá đơn điện tử (nhà cung cấp, hàng đợi phát hành, cài đặt bên bán) và app giao hàng.
- `sb_page_create` và `sb_page_update` nhận loại trang `brand`, phục vụ `/brands/{slug}`.

### Changed
- `sb_review` báo thiếu `brandPage` khi site có thương hiệu sản phẩm mà chưa có trang brand đã publish, vì mọi URL `/brands/{slug}` trả 404 cho đến khi có trang đó.

## [0.82.7] - 2026-10-11

### Fixed
- `sb_template_use` chèn template của chính site vào trang đang mở, thay vì báo thành công mà trang vẫn trống; `dry_run` không gửi request nào.
- `sb_page_update` nhận `default_template` và `render_for` trên trang template brand.

## [0.82.6] - 2026-10-10

### Fixed
- `sb_store` với `action: "app"` báo đúng thành công khi cài app, đọc `appKey` mà platform trả về thay vì `key` không tồn tại, nên cài app như courses giờ tạo đủ các trang.

## [0.82.5] - 2026-10-10

### Fixed
- `sb_api_call` nhận `site_id` như mọi tool khác và dùng nó để điền `{siteId}`, nên lệnh gọi không còn đòi `path_params` khi chưa đặt `SB_SITE`.

## [0.82.4] - 2026-10-10

### Fixed
- `sb_media_upload` với `url` áp dụng hạn chót tổng cho cả lần tải, nên server nhỏ giọt từng byte không còn làm treo lệnh gọi.
- `sb_media_upload` với `url` từ chối bản tải chuyển giao thức, đóng kết nối mà không trả lời hoặc trả status ngoài 200–599, thay vì treo hay làm sập process MCP.
- `sb_media_upload` với `url` từ chối file lớn hơn giới hạn upload 100 MiB của platform, ngay từ `content-length` và cả khi nội dung đang về.
- `sb_media_upload` với `url` tôn trọng họ địa chỉ IP được yêu cầu và từ chối địa chỉ phân giải không hợp lệ trong bước kiểm tra địa chỉ.

## [0.82.3] - 2026-10-10

### Fixed
- `sb_media_upload` với `url` ghim bước kiểm tra địa chỉ vào chính kết nối, nên câu trả lời DNS thay đổi giữa lúc kiểm tra và lúc kết nối (DNS rebinding) không còn dẫn tới host riêng hoặc loopback.
- `sb_media_upload` với `url` gửi header user-agent khi tải file, nên các CDN trả 403 khi thiếu header này giờ cho tải bình thường.

## [0.82.2] - 2026-10-10

### Fixed
- `sb_media_upload` với `url` phân giải DNS của host và từ chối tải nếu bất kỳ địa chỉ nào thuộc mạng riêng, loopback, link-local, metadata cloud hoặc dải đặc biệt khác (IPv4 và IPv6, gồm `::ffff:127.0.0.1`, 6to4 và Teredo).
- `sb_media_upload` với `url` đi theo redirect từng bước, kiểm tra lại mỗi bước theo cùng quy tắc địa chỉ và dừng sau bốn lần.
- `sb_media_upload` với `path` giới hạn file `.pdf` trong các thư mục được phép theo tên file thật chứ không theo tên được truyền vào.

## [0.82.1] - 2026-10-10

### Fixed
- `sb_api_call` với `file` từ chối đọc hoặc ghi mọi thứ ngoài bảng tính catalogue (`.xlsx`, `.xls`, `.csv` khi upload; `.xlsx`, `.csv`, `.pdf` khi tải về), kiểm tra trên file thật sau khi giải symlink, chỉ trong thư mục làm việc hoặc thư mục tạm, và không bao giờ nhận file hay thư mục bắt đầu bằng dấu chấm.
- `sb_media_upload` với `path` chỉ nhận file media, xét trên file thật chứ không theo tham số `name`, và chỉ cho `.pdf` từ hai thư mục trên, nên file bí mật đổi tên thành `x.png` không còn lên được CDN công khai.
- `sb_media_upload` với `url` chỉ tải các địa chỉ http(s) công khai khi platform không tự tải được, từ chối loopback, mạng riêng, link-local và metadata cloud, và không còn lấy kiểu file từ `name`.

## [0.82.0] - 2026-10-10

### Added
- `sb_api_call` nhận `merge` trên PUT để trộn sâu `body` lên bản ghi hiện tại trước khi gửi, nên PUT thay cả bản ghi (settings, đơn hàng, cổng thanh toán) giữ lại các field người gọi bỏ qua.
- `sb_api_call` nhận `file` để gửi file cục bộ dạng multipart (ví dụ bảng tính import sản phẩm), và GET với `file` lưu bytes phản hồi ra đường dẫn mới mà không ghi đè file đã có.
- `sb_api_call` nhận `if_match` và tự đọc version trên các route yêu cầu `If-Match`, như PATCH shipping-config, và xung đột `shipping_config_moved` chỉ ra route cần đọc lại.
- Form field trong catalog element có thêm thiết lập `urlParam` và `hideOnPage`.

### Changed
- `sb_api_call` trên PUT không có `merge` trả về `replace_warning` liệt kê các field lần ghi sẽ xoá, và bản xem trước `dry_run` chỉ in body của người gọi, không in dữ liệu đọc từ GET.
- Kiểm tra readiness của shipping trỏ sang route shipping-config, vì route v1 trả 409 trên site đã lưu rules.

## [0.81.1] - 2026-10-10

### Fixed
- `sb_set` và `sb_add` gợi ý đúng icon cho tên gõ sai, ưu tiên tên chứa nguyên từ đã gõ, rồi đến lỗi gõ gần theo khoảng cách sửa, và tôn trọng đuôi `Fill` hoặc `Line` do người gọi viết.
- `sb_duplicate` với `to_page_id` báo `parent_id` không có trên trang đích và hướng dẫn bỏ qua nó hoặc đọc id bằng `sb_outline`.
- `sb_media_upload` với file font hướng dẫn cách tạo họ font thay vì gợi ý `sb_set` với `src`.

## [0.81.0] - 2026-10-10

### Added
- `sb_set` và `sb_add` cảnh báo `unknown_icon` kèm tên hợp lệ gần nhất khi khoá icon không có trong danh sách icon của editor, và `sb_review` báo cùng phát hiện đó.
- `sb_catalog_search` tìm icon bằng truy vấn `icon:<từ>`, và `sb_traits_for` trả về `icon_keys` cho các element nhận icon.
- `sb_duplicate` nhận `to_page_id` và `to_site_id` để dán section sang trang hoặc site khác, chạy mọi kiểm tra trước khi đổi trang đích.
- `sb_store` với `action:"template_save"` nhận `template_id` để ghi đè nội dung template có sẵn, có rào theo rev.
- `sb_media_upload` nhận file font (woff2, woff, ttf, otf).

## [0.80.0] - 2026-10-10

### Added
- `sb_translate` bật ngôn ngữ, liệt kê chuỗi dịch được của trang theo trạng thái missing, done hoặc outdated, ghi bản dịch, dịch tự động và duyệt.
- `sb_code` đọc và ghi file mã tuỳ chỉnh của site và trang, gộp bản cập nhật vào file đang lưu vì PUT của nền tảng thay cả bản ghi.
- `sb_page_version` liệt kê, chụp và khôi phục phiên bản và lịch sử của trang, rồi đọc lại trang đang mở.
- `sb_page_update` nhận `default_template`, `render_for` và `render_default` để gán template cho trang.
- `sb_page_update` sửa SEO và metadata của trang, gộp `settings` thay vì ghi đè.
- `sb_store` với `action:"global_promote"` biến một section trên trang đang mở thành section dùng chung mới, còn `action:"template_save"` lưu section thành template, cả hai đều xem trước kế hoạch khi `dry_run`.

### Fixed
- `sb_store` với `action:"global_promote"` kiểm tra lần lưu trước khi tạo master, xoá master nếu lưu bị từ chối, và từ chối cây con mang con dấu global, overlay hoặc app block.

## [0.79.0] - 2026-10-08

### Added
- `sb_traits_for` và `sb_set` hiển thị action `scroll_to` trên element button, icon và image.
- `sb_traits_for` và `sb_set` hiển thị `specials.step` của field `form-number`, trong đó `1` chỉ nhận số nguyên, cùng control `number_step` của form skin và gợi ý khi nào nên dùng.

### Changed
- Catalog được sinh lại từ nền tảng mới nhất, và mặc định của `form-number` giờ có `maxValue` và `step` riêng cho từng field.

## [0.78.0] - 2026-10-08

### Added
- `sb_store` với `action:"form"` nhận `settings` (tuỳ chọn đặt lịch như `maxPerSlot` và `minStayNights`), kiểm tra theo shape `forms.Settings` của nền tảng, và báo `booking_app_required` khi thiếu app booking.
- `sb_review` báo thêm các finding `form_options_empty`, `form_timeslot_dead` và `form_booking_dates` cho form dạng đặt lịch, còn `sb_add` và `sb_set` cảnh báo lỗi `form_field`.
- Tìm kiếm catalog coi `đ` là `d`, mặc định nội dung tiếng Việt, và xếp mẫu form (ví dụ "đặt lịch" ra booking) trước các kết quả khớp tiêu đề.

### Changed
- Catalog được sinh lại từ nền tảng mới nhất, gồm 123 element và 814 operation.
- `order_goes_nowhere` trong `sb_review` tôn trọng `afterSubmit` redirect của bản ghi form.

### Fixed
- `sb_add` giờ thêm được field vào gốc `form` của form document, chèn field mới trên nút gửi hoặc thanh bước như editor, và từ chối field trên gốc của form chia bước.
- Trùng `specials.name` và `mapTo` trên form bị từ chối trước khi lưu thay vì lỗi 409 từ nền tảng.

## [0.77.0] - 2026-10-08

### Added
- `sb_catalog_search` xếp các kết quả trùng type và tên lên đầu, rồi đến từ nguyên vẹn, rồi key và giá trị từ vựng của element, nên tìm pagination, sort hay load_more ra đúng element.
- `sb_traits_for` trả thêm `base_only`, `preconditions`, `events`, `binding_events` và `bindable` của element, và đánh dấu `responsive:false` trên control ghi key chỉ-base.
- `sb_add` và `sb_set` trả danh sách `checks` (`unknown_key`, `unknown_value`, `form_rule` và các loại khác) thay cho `value`.
- `sb_review` báo thêm các finding `invalid_action`, `action_missing_target`, `no_data_context` và `unread_value`, đồng thời trả gợi ý bảo trì `custom_code_native` riêng trong `advice`.
- `sb_page_open` với `form_id` sửa các field document của form, gồm trường, giá trị mặc định và rule field phụ thuộc, dùng từ vựng rule sinh từ nền tảng.
- `sb_undo` hoàn tác và làm lại các thao tác trên trang, và từ chối khi việc hoàn tác sẽ xoá các sửa đổi live.

### Changed
- `sb_bind` từ chối field không bind được, và `sb_event` từ chối action thiếu đích (url, id popup hoặc `targetId`) trừ khi đặt `force`.
- `dry_run` của tám tool ghi chạy đúng bước validate của lần lưu thật và trả `would_refuse`, không tiêu cảnh báo, và `sb_template_use` ở chế độ dry run không còn đổi trang đang mở.
- `scroll_to` chiếu `href` dạng `#id` và kiểm tra `targetId`, chờ nền tảng phát hành thay đổi tương ứng.

## [0.76.4] - 2026-10-08

### Added
- `sb_look` báo thêm hai finding bố cục `title_bar_stranded` và `title_bar_offcenter` khi một hàng tiêu đề kèm nút được dựng tay để nút lệch khỏi mép phải hoặc lệch tâm dọc so với tiêu đề, và bỏ qua các hàng khai báo bố cục căn giữa.

### Fixed
- `sb_import` và `sb_import_site` giờ ánh xạ một tiêu đề đi kèm một nút duy nhất như "Xem tất cả" thành hàng space-between căn giữa theo chiều dọc, nên nút nằm sát mép phải, cùng tâm dọc với tiêu đề và xếp dọc căn trái trên mobile.

## [0.76.3] - 2026-09-28

### Fixed
- Gap readiness `catalogue` của `sb_review` giờ hiển thị "1 product" thay vì "1 products" khi store chỉ có đúng một sản phẩm inactive và không cái nào active.

## [0.76.2] - 2026-09-28

### Fixed
- Gap `productImages` của `sb_review` giờ hiển thị "1 active product has no image" thay vì "1 active product have no image" khi chỉ có một sản phẩm active thiếu `images`.

## [0.76.1] - 2026-09-28

### Fixed
- Gap `unreachablePage` của `sb_review` giờ đọc response `/source` của trang theo đúng envelope `source.document` thay vì `document` trần trụi, nên một link tìm thấy trong thân một trang khác giờ được tính đúng; trước đó mọi trang đều bị coi là không mang link nào và mọi trang ứng viên đều bị báo là không thể tới được.
- Finding `no_h1` của `sb_review` không còn trỏ vào dòng thương hiệu của header dùng chung khi header đó được dựng vào mọi trang; giờ nhận diện một section dùng chung qua cả stamp `globalRef` đã lưu lẫn stamp `globalId` được dựng, và chỉ báo trên heading của chính trang đó, im lặng khi trang không có heading riêng nào.
- Gap `pageSeo` của `sb_review` giờ hiển thị "1 page carries" thay vì "1 page carry" khi chỉ có một trang thiếu `settings.title` hoặc `settings.description`.

## [0.76.0] - 2026-09-28

### Added
- `sb_review` có thêm gap readiness `siteFooter`: vì `sb_store` action `chrome` dựng header dùng chung còn footer là một cờ tùy chọn ở một lệnh riêng, một site dựng theo cách này có thể khiến mọi trang kết thúc ở section cuối cùng, không có link chính sách, không có liên hệ, không có dòng bản quyền; gap báo khi site đã có ít nhất một global section và từ hai trang trở lên nhưng không trang nào có footer, trỏ tới `sb_store` action `chrome` với `footer:true`.

## [0.75.0] - 2026-09-28

### Added
- `sb_review` có thêm gap readiness `productImages`: vì renderer dùng `ImagePlaceholder` màu xám mặc định bất cứ khi nào một node không có `src`, một sản phẩm active được tạo mà không có `images` sẽ hiện cùng ô xám đó trên mọi thẻ, mọi dòng giỏ hàng và trên chính trang sản phẩm mà không lỗi ở đâu cả; gap đếm số sản phẩm active không có mục `images` nào khác rỗng và báo sau các gap về giá, trỏ tới `sb_media_upload` (hoặc `POST /api/media/{siteId}/from-url`) rồi `PUT` lại sản phẩm với `images: [url, …]`.

## [0.74.1] - 2026-09-28

### Fixed
- Gap `unreachablePage` của `sb_review` không còn báo sai với trang chỉ được liên kết từ thân nội dung của một trang khác, ví dụ nút "đọc câu chuyện" trên trang chủ; khi tìm thấy một trang mồ côi ứng viên, gap giờ đọc thêm thân các trang đã publish khác (tối đa 40 trang) và tính mọi href tìm thấy ở đó là đã tới được trang này.

## [0.74.0] - 2026-09-28

### Added
- `sb_review` có thêm gap readiness `unreachablePage`: vì menu là một bản ghi riêng biệt với trang mà nó trỏ tới, một site có thể publish một trang mà không mục menu nào và không href nào trong header/footer dùng chung hay trên trang đang mở trỏ tới, nên địa chỉ vẫn vào được và sitemap vẫn liệt kê trong khi không khách nào tới được; gap này chỉ xét các trang nội dung đã publish (không tính trang chủ) và im lặng cho tới khi cả menu lẫn các section dùng chung đều đã đọc được.

## [0.73.0] - 2026-09-28

### Added
- `sb_review` có thêm finding `no_h1`: mọi heading trên trang đều được dựng thành h2 (giá trị mặc định `htmlTag` của renderer, dùng chung với `text` và `text-dataset`), nên một trang có heading mà không có h1 thì không có tiêu đề chính cho máy tìm kiếm hay trình đọc màn hình, và điều này vô hình trên canvas; finding báo trên heading đầu tiên trong band của chính trang đó, bỏ qua overlay.
- `sb_review` có thêm gap readiness `homepage`: site phân giải "/" bằng cờ `isHomepage`, nên một site mà mọi trang đều có slug sẽ trả 404 ngay tại trang chủ dù mọi trang khác review sạch; gap báo riêng trường hợp trang chủ tồn tại nhưng chưa publish với trường hợp không trang nào là trang chủ, và im lặng khi danh sách trang không mang cờ này.

## [0.72.0] - 2026-09-28

### Added
- `sb_review` có thêm gap readiness `pageSeo`: liệt kê các trang page, about, contact, policy, faq và blog đã publish nhưng thiếu `settings.title` hoặc `settings.description`, vì storefront sẽ dùng tên site làm `<title>` và bỏ hẳn meta description khi thiếu một trong hai — khiến các trang này không thể phân biệt trên kết quả tìm kiếm dù canvas hay screenshot đều không cho thấy điều đó.

## [0.71.0] - 2026-09-28

### Added
- Gap readiness `catalogue` của `sb_review` giờ báo riêng "có N sản phẩm, không cái nào active" thay vì gộp chung với catalogue rỗng, dành cho store có toàn bộ sản phẩm được tạo mà không kèm `status` nên bị lưu thành draft.
- `product_traps` của `sb_api_find` có thêm bẫy `status`: một sản phẩm tạo không kèm `status` sẽ bị lưu thành "draft" — storefront không liệt kê và checkout từ chối nó như một dòng hàng — dù request ghi vẫn trả về 201.
- Call sheet bản dịch (qua `sb_api_find`) có thêm `review_gate`, giải thích rằng `PUT /api/v1/translations` mặc định `source` của một dòng là "machine", dòng này được lưu và tính vào tiến độ nhưng không hiện ở storefront, trong tìm kiếm, trong slug routing hay trong mail gửi khách cho tới khi `POST /api/sites/{siteId}/translations/review` (hoặc bản `/bulk`) duyệt nó.

### Changed
- Catalog được sinh ra đã được làm mới dựa trên nền tảng (`web_builder` `84f1f10bc`): các operation liệt kê flash sale campaign có thêm tham số truy vấn `q`, `status`, `limit`, `offset`; request shape của order/checkout giờ catalog thêm field `locale` lưu lại ngôn ngữ storefront của khách tại thời điểm checkout; `slug` giờ được catalog là field dịch được trên product, category, article, blog category, course và page; và `review` không còn là một entity type dịch được nữa.

## [0.70.0] - 2026-09-26

### Added
- `sb_review` cảnh báo một lần cho mỗi site (`cartDrawerThumbnail`) khi cart drawer được gieo trước khi nền tảng sửa lại seed hiện thumbnail của một line dưới dạng gallery (ảnh chính cộng dải ảnh thu nhỏ) bị nhồi vào một line cao 64px, và action `cart` của `sb_store` với `relocalize: true` giờ cũng sửa luôn, đặt thumbnail đó thành một ảnh duy nhất thông qua lần lưu của trang đang mở.

### Changed
- `relocalize` của action `cart` trong `sb_store` không còn yêu cầu `settings.locale` phải được đặt khi thứ duy nhất cần sửa là thumbnail dạng gallery; nó vẫn từ chối khi không có cả từ ngôn ngữ lẫn thumbnail nào cần relocalize.

## [0.69.0] - 2026-09-26

### Added
- `sb_store` có thêm action `checkout_sync`, đọc lại các cổng thanh toán và phương thức giao hàng hiện tại của store rồi ghi vào mọi order form đang có (giữ nguyên label riêng của từng phương thức) và republish lại các trang checkout, dùng cho trường hợp một gateway hay phương thức giao hàng được thêm sau khi checkout đã được dựng, khiến select trong form vẫn trỏ vào các tùy chọn cũ.

### Changed
- Catalog được sinh ra đã được làm mới dựa trên nền tảng (`web_builder` `a3a735283`): ảnh của cart line giờ được catalog là một thumbnail duy nhất thay vì một dải ảnh phía dưới, và `slug` suy ra của category giờ cũng được catalog.

### Fixed
- Bộ sinh catalog trước đây bỏ rơi mọi field Go có comment cuối dòng, âm thầm làm mất `slug`, `parentId`, `position` của category và `description`, `images`, `attributes`, `variants[].priceCents` của product khỏi catalog; `sb_api_find` giờ cũng báo body của `POST /api/sites` là "described" thay vì "undescribed".
- `sb_media_upload` và đường upload riêng của store giờ đọc URL của file đã tải lên từ trường `url` ở cấp cao nhất của response khi bản thân asset không mang URL, thay vì báo mọi lần upload thành công là không có URL.
- Action `chrome` của `sb_store` giờ dựng footer bất cứ khi nào tổng số link trên các cột đạt từ hai trở lên, thay vì bỏ qua khi mỗi cột riêng lẻ có ít hơn hai link — một footer có hai cột mỗi cột một link trước đây bị dựng trống.

## [0.68.0] - 2026-09-25

### Changed
- Catalog được sinh ra đã được làm mới dựa trên nền tảng: thêm hai element dataset mới, `flash-sale-price` (giá sản phẩm tự chuyển sang giá sale khi sản phẩm nằm trong một flash sale) và `flash-sale-progress` (thanh thể hiện tình trạng bán/cháy hàng của một flash sale đang chạy), và element `countdown` có thêm tùy chọn `sourceFlashSale` để đếm ngược theo flash sale đang chạy thay vì phải nhập sẵn thời điểm kết thúc.
- Catalog giờ mang thêm 6 operation flash-sale mới (liệt kê flash sale đang chạy, và liệt kê/tạo/lấy/cập nhật/xóa flash sale của site), có thể tìm thấy qua `sb_api_find` và gọi qua `sb_api_call`.
- Giá trị mặc định của thẻ và chip trên khắp catalog — element tài khoản, voucher, countdown, tab, accordion, biến thể và bộ lọc — giờ đọc theo token `var(--wb-sc-*)` của theme thay vì màu cố định, nên một site theme tối không còn hiện chữ tối đè lên nền sáng cố định ở những element này.

## [0.67.0] - 2026-09-25

### Added
- `sb_review` cảnh báo một lần cho mỗi site (`cartDrawerLanguage`) khi cart drawer của site vẫn còn mang từ seed của một locale khác, và `sb_store` action `cart` có thêm tham số `relocalize` để viết lại đúng những từ đó thành seed của locale site, giữ nguyên text đã được merchant chỉnh sửa; một lần chạy thật cần có một trang của site đang mở, vì drawer được ghi thông qua lần lưu trang.

### Changed
- Catalog được sinh ra đã được làm mới dựa trên nền tảng: repeater media-dataset trên thẻ category/search giờ hiện một thumbnail duy nhất thay vì một dải ảnh, và một số giá trị mặc định (hover của form/menu, badge cart-count) giờ đọc theo token `var(--wb-sc-*)` của theme thay vì màu cố định.

### Fixed
- Một lần ghi không phải GET vào một global section dùng chung, hoặc một frame global/overlay từ phòng live, giờ đánh dấu bản sao của trang đang mở là cũ khi nó compose từ master đó, để lần lưu tiếp theo đọc lại trang thay vì decompose header, footer hay cart drawer cũ đè lên thay đổi của merchant.
- Dry run của action `cart` trong `sb_store` giờ giải thích lý do vì sao một drawer mới tạo sẽ ra tiếng Anh — không đọc được settings của site, `settings.locale` chưa được đặt, hoặc một locale không có seed — thay vì im lặng về việc rơi về tiếng Anh.

## [0.66.1] - 2026-09-25

### Fixed
- Tiêu đề và text hướng dẫn ở trạng thái rỗng của cart drawer giờ cũng được dịch theo ngôn ngữ của site cùng với phần còn lại của seed, nên site không còn hiện lại tiếng Anh "Your cart is empty" và "Add something you like and it will show up here." khi giỏ hàng trống.

## [0.66.0] - 2026-09-25

### Added
- `sb_add` giờ có thể tạo một satellite trên host của nó — ví dụ badge `cart-count` trên icon giỏ hàng — thay vì từ chối vì host không phải container, và `sb_remove` xoá satellite đó và dọn tham chiếu trên host; remedy `cartCount` của readiness giờ chỉ đích danh `sb_add`.
- Action `cart` của `sb_store` giờ gieo cart drawer của site bằng đúng ngôn ngữ của site, đọc từ `settings.locale`, thay vì luôn gieo bằng tiếng Anh, và rơi về tiếng Anh khi không có seed theo locale.
- Action `chrome` của `sb_store` giờ tạo một site menu thật và nối header vào đó — menu desktop kiểu hover/dropdown ẩn trên mobile, một hamburger drawer chứa menu dọc riêng trên mobile, icon tài khoản trỏ tới `/account`, và icon giỏ hàng mang `open_cart` kèm badge `cart-count` — thay cho hàng nút bấm mà chính `sb_review` từng gắn cờ `handbuilt_menu`; nó cũng tạo cart drawer cho site khi icon giỏ hàng trên header sẽ mở ra không gì cả.
- `sb_review` cảnh báo một lần cho mỗi site (`site_language`) khi nội dung trang không khớp `settings.locale` của site, và `sb_theme` có thêm tham số `locale` để đặt nó.
- `sb_publish` liệt kê các trang khác đang có draft chưa publish dưới `unpublished_drafts`, và `publish_drafts: true` sẽ publish luôn các trang đó trong cùng lệnh gọi.
- Một lần lưu trang giờ gửi revision của draft dưới dạng `baseRev` và nhường bước — đọc lại và rebase — khi nền tảng báo draft đã thay đổi bên dưới nó (`source_stale`) hoặc phát ra một revision mới hơn; nó chỉ đích danh live peer khi lưu (`X-WB-Live-Peer`) khi mọi patch trong lần lưu đó đã được phòng xác nhận, để một tab editor còn thay đổi chưa lưu có thể nhận lấy lần lưu này thay vì âm thầm mất nó sau đó.

### Changed
- Một lần ghi tài liệu trang không đi qua `sb_set` — một PUT thô qua `sb_api_call`, `sb_page_repair`, khôi phục version hoặc history, hay một flow của `sb_store` — giờ đến được với editor đang xem trang đó dưới dạng ops và đánh dấu bản sao của session này là cũ, thay vì bên này âm thầm ghi đè bên kia.
- Catalog được sinh ra đã được làm mới dựa trên nền tảng: 120 element và cart drawer seed theo từng locale.

### Fixed
- Đã đóng một số race trong luồng lưu-và-rebase có thể làm mất một thay đổi khi truy cập đồng thời: một rebase sau lỗi 409 không còn gửi lại các ops đã gửi lên phòng, một lần lưu vừa hoàn tất không còn xoá slot in-flight của một lần lưu khác, một chỉnh sửa của peer đến giữa lúc đang lưu không còn bị lần lưu đó xoá mất, một source frame đến trong lúc đang đọc lại được xét đúng theo revision mà nó thực sự báo, và thay đổi của chính editor không còn bị nhầm là thay đổi cục bộ chưa lưu của session này.
- Rejoin vào một phòng live không còn vouch cho các ops mà phòng cũ chưa từng ack, và frame auth/session không bao giờ bị báo là nơi cung cấp snapshot (`noSnapshot`), đóng lại hai cách một lần lưu cũ có thể bị phát lại dưới tên một peer.
- Lần ghi locale của `sb_theme` không còn áp dụng nửa chừng: nó kiểm tra language tag và đọc settings trước khi PUT theme, thử toàn bộ settings body với từng credential trước khi rơi về body chỉ có locale, và chỉ ghi locale sau khi lần lưu theme và mọi kiểm tra khác thành công.
- Action `chrome` của `sb_store` không còn ghi đè menu đã liên kết đầy đủ của merchant khi một lỗi lookup tạm thời khiến nó trông như chưa được liên kết, và giờ điền các liên kết thật vào một menu placeholder được dùng lại (bốn dòng `type:none`) thay vì để trống; dry run của nó giờ tóm tắt cart drawer sẽ tạo thay vì nhúng nguyên tài liệu seed.
- Ảnh trên thẻ sản phẩm giờ hiển thị một thumbnail vuông duy nhất thay vì một dải ba ảnh trống, và ô category giờ bind `category.image` thay vì binding ảnh sản phẩm mà nó thừa hưởng từ pattern media chung.
- Gap `categoryScope` của `sb_review` giờ chỉ nổ ra khi trang đang mở là category template dùng chung với mọi product repeater được ghim vào một collection có tên, không còn nổ ra trên mọi site có hơn một category.
- Gap `order_goes_nowhere` của `sb_review` giờ chỉ xét form checkout, không còn gắn cờ mọi trang login, register, quên mật khẩu và đặt lại mật khẩu chỉ vì cart drawer được compose lên các trang đó cũng có cart total.
- Một satellite lồng bên trong một node spec giờ được seed và gắn đúng cách thay vì sinh ra trống trơn hoặc bị từ chối vì host không phải container.
- Mỗi lần tạo trang qua `sb_page_create` và `sb_store` giờ sinh id node mới thay vì dùng nguyên id placeholder từ codegen, nên hai trang cùng loại không còn trùng id.
- `sb_page_state` giờ báo `canvas.minted_root` khi node root của một trang không mang tên `ROOT`, cảnh báo rằng một editor cũ hơn có thể vẽ trang đó trắng trơn và autosave đè lên nó.
- Trang mà flow `form` của `sb_store` tạo ra giờ mang header và footer chung của site, khớp với các trang do `sb_page_create` tạo.

## [0.65.0] - 2026-09-25

### Added
- `sb_page_create` giờ tự suy ra type của trang từ tên (about, contact, policy, faq) khi không truyền tham số `type`, và mở trang đó với layout đúng với mục đích của nó.
- `sb_page_repair` là một tool mới, đổi tên node root của trang thành `ROOT` trên một trang, hoặc trên mọi trang của một site, khi một seed cũ hơn đã sinh ra một id khác (`sppro_1`, `rt_<hex>`); tool mặc định `dry_run` là true và liệt kê các trang sẽ bị ảnh hưởng trước khi ghi bất cứ thứ gì.
- `sb_page_open` giờ báo cáo `minted_root` khi node root của trang đang mở không mang tên `ROOT`, cảnh báo rằng một editor được build trước web_builder `7322af49a` sẽ render trang đó thành một canvas trắng và có thể autosave một tài liệu rỗng đè lên nó.
- Action `form` của `sb_store` giờ tạo trang login, register, hoặc contact đúng theo type mục đích của nó (`login`, `register`, `contact`) thay vì một `page` chung chung, khớp với các page type đã được nền tảng định tuyến sẵn.

### Changed
- Mọi tài liệu trang mà server này ghi ra — seed của `sb_page_create`, các lệnh tạo checkout và app-scaffold của `sb_store`, và bất kỳ `sb_api_call` thô nào mang theo tài liệu trang — giờ đều rời khỏi tiến trình với root là `ROOT`, được chữa ở tầng transport bất kể tool nào tạo ra nó.
- Một session mà lệnh lưu bị từ chối vì trang đã thay đổi bên dưới nó giờ sẽ tự động đọc lại tài liệu mới nhất và áp lại các patch đang chờ một lần, thay vì luôn bắt caller phải đọc lại và làm lại thay đổi; session vẫn báo lỗi rõ ràng khi bên kia đã sửa đúng những node này hoặc khi còn thay đổi cục bộ chưa lưu.
- `page_types_note` của `sb_page_list` giờ giải thích rằng about, contact, policy, faq, login và register đặt tên cho mục đích của một trang nội dung với type và icon riêng của nó, và `sb_page_create` tự chọn type đó từ tên trang.
- Catalog được sinh ra đã được làm mới dựa trên nền tảng: 119 element và 568 operation, bao gồm 18 page type và độ phủ cho các key field-skin `FormKnobs`, `TextFieldKnobs`, và `SearchPanelKnobs`.
- Bộ đọc token trang của `sb_import_site` giờ chỉ đọc các band thuộc về chính trang khi lấy style heading, text và button, bỏ qua một header hoặc footer dùng chung đã compose, để một band mới chèn vào không còn bị kế thừa kiểu chữ trắng-trên-nền-tối của header.

### Fixed
- Một element `countdown` mới được thêm giờ được đánh dấu là inert khi thêm, vì nó được gieo sẵn không có thời gian kết thúc và vẽ ra bốn ô đếm ngược về không cho đến khi `specials.endsAt` hoặc `specials.sourceCode` được thiết lập.

## [0.64.0] - 2026-09-24

### Added
- `sb_templates` / `sb_template_use` có thêm bốn layout dựng sẵn — cảm nhận khách hàng, các bước đánh số, ảnh kèm nội dung, và bảng giá — bên cạnh các band hero, lợi ích, số liệu, kêu gọi hành động, thư viện ảnh và FAQ đã có.
- Node spec của `sb_add` (và node được capture bởi bộ mapper nhập trang) giờ nhận `states`, để có thể gieo sẵn một trạng thái tương tác như hover ngay trên node mới thay vì phải gọi thêm một lần nữa.

### Changed
- Các layout dựng sẵn không còn phẳng: các hàng lợi ích, cảm nhận khách hàng và bảng giá giờ render thành thẻ (card) trên nền có tông màu nhấn nhạt, band CTA trở thành một khối màu nhấn, tiêu đề có nhãn nhỏ phía trên, và hero có thêm nút thứ hai (dạng viền) cùng bề rộng chữ hẹp hơn.
- Các layout dựng sẵn giờ có chuyển động: chữ ở màn hình đầu hiện dần khi tải trang theo từng dòng, các band phía dưới hiện dần khi cuộn tới theo thứ tự vị trí, thẻ nổi lên khi rê chuột, và nút bấm có hiệu ứng hover riêng qua đúng nơi nó thuộc về — `config.stateHover`.
- Các layout dựng sẵn giờ mang màu nhấn và màu tiêu đề của chính trang đích khi được ghép vào một trang đã có nội dung, chỉ dùng lại theme của site khi trang đó chưa có gì.

### Fixed
- Một trang được server này tạo hoặc chỉnh sửa trên site chưa từng lưu theme giờ sẽ được lưu theme khởi đầu (starter theme) lên nền tảng ngay ở lần ghi đầu tiên, để trang đã publish có nút và tiêu đề đúng như những gì canvas của editor hiển thị, thay vì publish ra trang không có style (`var(--wb-color-primary)` trỏ tới một biến chưa được khai báo ở đâu cả).

## [0.63.2] - 2026-09-24

### Fixed
- Socket live-edit giờ giữ lại các frame được gửi trước khi server chào (welcome) thay vì loại bỏ chúng, để một section được thêm ngay sau `sb_page_open` đến được với editor đang xem trang thay vì để trang đó hiển thị "This page is empty" và có nguy cơ trạng thái rỗng đó bị autosave đè lên công việc của agent; hàng đợi giữ frame bị giới hạn ở 500 frame để một vòng lặp reconnect kéo dài không thể làm bộ nhớ tăng vô hạn.

## [0.63.1] - 2026-09-24

### Fixed
- Các frame live-edit giờ mang theo id của trang đang mở ngay từ lúc vào phòng và mỗi khi một trang mới được mở sau đó, để bộ lọc theo từng trang của chính editor không còn loại bỏ mọi frame ops, cursor và select mà server này gửi đi.
- Gọi `sb_live_join` lần thứ hai, hoặc mở một trang thuộc site khác trong khi đang ở trong một phòng, giờ sẽ rời phòng cũ thay vì để socket của nó tiếp tục kết nối và tự reconnect trong suốt phần đời còn lại của tiến trình.
- Mở một trang thuộc site khác với site của phòng live hiện tại giờ sẽ rời phòng đó trước, để một lần join thất bại không còn có thể khiến session bị mắc kẹt trong phòng của site sai.
- Tiến trình server giờ thoát khi client MCP đóng stdin, thay vì bị giữ sống vô thời hạn bởi socket của phòng live và timer reconnect của nó.

## [0.63.0] - 2026-09-21

### Added
- `sb_store` có thêm hai action `global_attach` và `global_detach` để đặt một header hoặc footer dùng chung đã tồn tại lên trang đang mở, hoặc gỡ nó ra, mà không cần tự tay viết stamp đã compose.
- `sb_page_state` là một tool mới, báo cáo xem bản draft của editor, trang đã publish, và bản sao của session này có khớp nhau hay không, đồng thời liệt kê các điểm khôi phục thật sự (checkpoint autosave và version có nhãn) khi chúng không khớp.
- `sb_publish` giờ báo cáo `id` của bản ghi đã publish, `publishedAt`, và version draft mà nó được biên dịch từ đó, đồng thời nhận tham số `verify` để lấy trang storefront trực tiếp và xác nhận origin có đang phục vụ đúng bản đó không.

### Fixed
- `sb_event` giờ ghi `<a href>` mà renderer thực sự đọc cùng lúc với một click điều hướng, vì `node.events` không bao giờ được đọc cho một click `go_to_url`/`open_page` đơn lẻ; mọi điều hướng được tạo trước bản sửa này render, lưu và publish thành một control không làm gì khi khách bấm vào.
- `sb_review` không còn ném lỗi khi tài liệu của trang trỏ tới một node con mà nó không có; giờ báo cáo lỗi này dưới dạng `missing_node`.
- `sb_review` báo cáo `dead_nav` cho một click điều hướng đến được tài liệu mà không có phép chiếu href của nó.
- Kiểm tra chồng lấp của `sb_look` và việc khung hình theo `node_id` giờ nhận diện một overlay (như cart drawer) dựa trên cách nó thực sự render ngoài màn hình, chứ không chỉ dựa vào stamp compose, loại bỏ hàng chục phát hiện off-canvas giả trên mỗi trang và cho phép khung hình một drawer được tạo thẳng vào tài liệu trang.
- Lỗi API do một tool ném ra giờ mang theo `code` lỗi và mã trạng thái HTTP của nền tảng trong message, để một lỗi như bị từ chối do sai thứ tự band có thể được đối chiếu với mã đã tài liệu hóa thay vì chỉ dựa vào câu chữ.
- Action `chrome` của `sb_store` và `sb_page_create` giờ đọc lại và lưu lại trang ngay sau khi gắn một global section, để số lượt sử dụng và danh sách trang tham chiếu của nền tảng phản ánh việc gắn kết ngay lập tức thay vì chỉ sau một lần lưu sau đó.

## [0.62.0] - 2026-09-20

### Added
- `sb_api_call` giờ có thể gọi tới một route mà catalog được sinh ra hoàn toàn không mang, bằng cách truyền thẳng `method` và `path`, dưới cùng quy tắc chọn credential theo path, mặc định `dry_run`, và fallback `SB_SITE` như một lệnh gọi có trong catalog; một `method` + `path` trỏ đến route mà catalog đã có thì được gập ngược lại thành chính operation đó, khớp theo từng đoạn path nên một path viết bằng id literal (ví dụ `/api/sites/abc123/menus/m1`) vẫn được nhận diện và có đầy đủ shape cùng hỗ trợ `sb_undo`.
- Tham số `item_offset` của `sb_api_call` cho phép lật qua các item trong một danh sách trả về sau khi đã áp dụng phân trang của chính nền tảng, dành cho rất nhiều operation liệt kê vốn không có phân trang riêng.
- `sb_api_find` giờ nêu tên dạng gọi thô và ba route chỉ tồn tại trên router (`/api/permissions`, `/api/plans`, `/api/locales`) khi một tìm kiếm không khớp gì cả.
- `sb_add`, `sb_set`, `sb_move`, `sb_remove`, `sb_duplicate`, `sb_bind`, và `sb_event` giờ nhận tham số `force` để ghi đè một guard "mềm" — loại chỉ khẳng định điều mà catalog tin là renderer sẽ làm, có thể đã lỗi thời so với bản triển khai mới hơn — và trả về thông điệp bị ghi đè dưới `forced` thay vì ném lỗi; một guard "cứng" bảo vệ bất biến của nền tảng không có đường quay lại (thứ tự band, một stamp đã compose, ROOT, overlay root, di chuyển một node vào chính subtree của nó, `specials` kèm state) vẫn từ chối bất kể `force`.
- `sb_store` có thêm ba action: `menu` gắn một node menu trên trang đang mở vào menu của site và resolve các liên kết của nó giống hệt editor; `overlay_attach` đặt một pop-up lên trang đang mở hoặc trỏ một `list-dataset` vào panel quick-view, sau đó đọc lại trang như editor bắt buộc phải làm; `app` cài một app dựng sẵn của nền tảng và tạo các trang scaffold mà nó cần.

### Changed
- Dạng gọi thô (chưa có trong catalog) của `sb_api_call` giờ nêu rõ những gì nó không thể cung cấp — không call sheet, không body shape, không `sb_undo` — ngay trên dry run chứ không chỉ khi gửi thật, vì `dry_run` mặc định là true và đó là lúc phần lớn người gọi gặp nó lần đầu.
- `sb_api_call` giờ từ chối một `path` mang query string, fragment, hoặc dấu gạch chéo ngược, vì query thuộc về tham số `query`, còn dấu gạch chéo ngược có thể khiến request bị chuyển hướng khỏi host API của chính bản cài đặt này.
- Catalog được sinh ra đã được làm mới dựa trên nền tảng: 560 operation API (tăng từ 531), 193 trong 251 lệnh ghi giờ mang hình dạng body đã được ghi lại (tăng từ 179 trong 238), bao gồm ba hình dạng body của domain-action (`menu`, `overlay_attach`, `app`) được khôi phục nhờ một bộ đọc segment-arm mới.

### Fixed
- Action `menu` của `sb_store` giờ resolve được liên kết sản phẩm, giữ nguyên id cục bộ của một panel listing qua một lần rebuild, và plan của dry run nêu tên đầy đủ từng bước sẽ thực hiện.
- Action `overlay_attach` của `sb_store` giờ không làm gì khi overlay đã được gắn sẵn, từ chối gắn vào một site khác với site của trang đang mở, và từ chối một popup mang `list_id` (giá trị này chỉ có ý nghĩa với quickview).
- Plan dry run của action `menu` trong `sb_store` giờ đi qua cùng bước redact như plan của mọi flow khác, thay vì được dựng tay.
- Tham số `force` không còn gợi ý "pass force:true" trên một tool mà schema của nó không nhận tham số này, và `force:true` không kèm mảng `forced` không còn làm mất bản ghi ghi đè một cách âm thầm.

## [0.61.1] - 2026-09-17

### Added
- `sb_connect` giờ báo cáo kiến thức nền tảng của catalog được sinh ra đã cũ đến mức nào, bằng lời (ví dụ "45 days old"), cùng với commit web_builder mà nó được sinh ra từ đó, để một bản cài đặt lỗi thời được đọc đúng là lỗi thời thay vì bị hiểu nhầm là thiếu element hay key.
- Cảnh báo tiền điều kiện của `sb_set` giờ bao phủ thêm `filterMatch: "all"` trên các element bộ lọc, giá trị này chỉ có tác dụng ở nơi một sản phẩm có thể mang nhiều giá trị của một nguồn.

### Fixed
- Cảnh báo tiền điều kiện của `sb_set` không còn báo sai (false positive) khi một key `specials` liền kề đơn giản là chưa được thiết lập, vì một clause `null` giờ được hiểu đúng là "chưa thiết lập" thay vì bị so sánh như một giá trị literal.

## [0.61.0] - 2026-09-16

### Added
- `sb_set` giờ cảnh báo khi một lệnh ghi lên key `specials` tự nó hợp lệ nhưng không làm gì cả vì một key liền kề mà nó phụ thuộc vào đang thiếu hoặc sai giá trị — nêu rõ cả hai key, node sẽ render ra sao trong lúc đó, và giá trị nào sẽ khắc phục, được đọc từ chính khai báo tiền điều kiện của nền tảng thay vì một danh sách tự giữ trong repo này.
- `sb_set` giờ cảnh báo riêng khi một key `specials` hoàn toàn không được renderer của element đích đọc tới, nêu rõ những element type nào thực sự đọc key đó, để tránh bị nhầm thành trường hợp thiếu key liền kề có thể sửa được.

### Internal
- Catalog được sinh ra giờ được làm mới dựa trên một bản checkout hiện tại của nền tảng (route API tool-results mới); số operation tăng từ 530 lên 531 (179 trong 238 lệnh ghi giờ mang hình dạng body đọc thẳng từ handler).

## [0.60.4] - 2026-09-16

### Internal
- Catalog được sinh ra giờ được làm mới dựa trên một bản checkout hiện tại của nền tảng (một field `linkKind` mới trên registry filter source); không có vocabulary hay kết quả tool nào thay đổi, chỉ có số đếm của bước quét dead-key và shape.

## [0.60.3] - 2026-09-16

### Added
- `sb_traits_for` và `sb_set` giờ nhận diện `filterShowAll` và `filterAllLabel` trên bốn element bộ lọc dạng danh sách tùy chọn (`filter-checkbox`, `filter-radio`, `filter-color`, `filter-tag`) — dòng dẫn đầu "tất cả trong danh mục này" mà một bộ lọc kiểu navigate có thể mang, cùng nhãn nó hiển thị.
- `sb_traits_for` và `sb_set` giờ nhận diện `filterMaxDepth` và `filterMaxValues` trên cùng bốn element bộ lọc đó — hai giới hạn mà cây duyệt của một bộ lọc danh mục có thể mang, được gieo sẵn giá trị 0 để khớp với những gì cả hai renderer vốn đã suy ra khi thiếu key này.
- `filterAllLabel` giờ là một special có thể dịch trên bốn element bộ lọc, vì đây là nội dung mà khách mua hàng đọc được.

## [0.60.2] - 2026-09-16

### Added
- `sb_traits_for` và `sb_set` giờ liệt kê `navigate` là giá trị hợp lệ của `filterBehavior` trên bốn element bộ lọc dạng danh sách tùy chọn (`filter-checkbox`, `filter-radio`, `filter-color`, `filter-tag`) — biến một bộ lọc thành một liên kết thay vì cập nhật query — chỉ giới hạn ở bốn element đó vì renderer của `select` chỉ đọc `event`, nếu ghi `navigate` vào đó thì lệnh vẫn được chấp nhận nhưng không làm gì cả.
- `sb_traits_for` và `sb_set` giờ liệt kê `auto` là giá trị hợp lệ của `filterValueMode` trên mọi element bộ lọc, một bộ lọc danh mục đi theo đúng trang đang hiển thị.
- `sb_api_find` và `sb_api_call` giờ với tới được lịch sử hội thoại của trợ lý biên tập: liệt kê các hội thoại đã lưu của một site, đọc một hội thoại theo id, và liệt kê các model mà một nhà cung cấp sẽ chạy cho key của site đó.
- Bảng mô tả endpoint gửi tin nhắn của trợ lý giờ ghi thêm bốn trường body: `conversationId` để tiếp tục một luồng hội thoại đã có, `images` là các URL ảnh mà model cần xem, `clientTools` là các hàm phía trình duyệt mà model có thể gọi, và `verifies` cho biết client này có trả lời vòng xác minh (verify) hay không.

## [0.60.1] - 2026-09-16

### Fixed
- Bảng `page_types` của `sb_page_list` giờ kèm `page_types_note` nói rõ mười hai loại trang là các địa chỉ cố định mà storefront định tuyến tới, không phải danh sách các trang một site cần có, vì login, register, contact, about, các trang chính sách và bất cứ điều gì shop cần nói đều là các dòng `page` thông thường, không giới hạn số lượng.

## [0.60.0] - 2026-09-16

### Added
- `sb_page_list` giờ trả về bảng `page_types` nêu tên cả mười hai loại trang của nền tảng cùng địa chỉ hoặc vai trò mà mỗi loại được phục vụ, sinh ra từ chính metadata loại trang của nền tảng, vì trước đó `sb_page_create` chỉ mô tả sáu trong số đó (page, checkout, product, category, post, course) trong phần mô tả tham số, khiến các trang search, account, blog, complete, error và maintain không thể được khám phá bởi một agent chỉ đọc mô tả của tool.

### Changed
- Tham số `type` của `sb_page_create` giờ trỏ tới `sb_page_list` để xem đầy đủ các loại trang thay vì liệt kê một danh sách không đầy đủ ngay trong mô tả.

## [0.59.3] - 2026-09-15

### Changed
- Call sheet cho `POST /api/sites/{siteId}/ai/messages` giờ mô tả trường `context` trong body — gồm outline của trang cùng danh sách trait, kiểu giá trị và giá trị hiện tại của phần tử đang chọn — nhờ đó một lệnh gọi qua `sb_api_call` có thể gửi đúng danh sách năng lực của editor thay vì phải đoán hình dạng của nó.

## [0.59.2] - 2026-09-15

### Fixed
- Call sheet để tạo hoặc thay thế sản phẩm giờ nêu rõ, ngay tại thời điểm giá được ghi, rằng `priceCents`, `compareAtCents`, `costCents` và `feeCents` của một shipping method đều là đơn vị nhỏ nhất, được chia cho 100 trên storefront, thay vì chỉ xuất hiện như hướng khắc phục cho một lỗi sẵn sàng vốn biến mất ngay khi có sản phẩm.
- Call sheet giờ nêu rõ bộ chọn variant hiển thị từ `product.attributes`, không phải chỉ từ `variants[].options`, nhờ đó một sản phẩm có variant nhưng chưa khai báo attributes sẽ không còn âm thầm hiển thị các tuỳ chọn gieo sẵn của phần tử ("Color: Red / Green / Blue") trên trang đã publish.

## [0.59.1] - 2026-09-15

### Added
- `sb_api_find` và `sb_api_call` giờ với tới được `POST /api/sites/{siteId}/ai/messages`, trợ lý AI của chính editor dành cho một sản phẩm, cùng hình dạng request của nó (`question` và một `history` gồm các lượt hỏi đáp trước đó).
- `sb_traits_for` giờ liệt kê `articleSourceType` và `relationSlotKey` là control trên các repeater danh sách bài viết, và cả nó lẫn `sb_set` đều nhận `page_category` là giá trị hợp lệ của `articleSourceType` và `page_collections` là giá trị hợp lệ của `collectionListType`, nhờ đó một template blog hoặc collection duy nhất có thể hiển thị đúng danh mục hoặc collection mà trang đó đại diện.
- Bảng trạng thái rỗng sinh sẵn của `list-dataset` giờ gieo thêm nguồn `review` ("No reviews yet"), nên một repeater danh sách đánh giá có trạng thái rỗng được thiết kế riêng thay vì không có gì.

### Changed
- `sb_page_create` và `sb_template_use` giờ gieo các trang danh sách collection mới với `collectionListType: "page_collections"` thay vì `all_collections`, nên lưới sub-collection của một template collection sẽ theo đúng trang nó đang nằm trên đó thay vì liệt kê mọi collection của site.
- Nội dung trạng thái rỗng sinh sẵn cho collection, chủ đề blog và khoá học giờ đọc là "New … will show up here. Check back soon." thay vì "… you create will show up here."

## [0.59.0] - 2026-09-15

### Added
- `sb_review` giờ báo lỗi sẵn sàng `maintenancePage` khi site đã bật chế độ bảo trì nhưng chưa có trang loại `maintain` nào được publish, vì khi đó mọi địa chỉ công khai sẽ chỉ trả về một câu 503 trơn, không header, không logo, không một dòng nào báo khi nào shop mở lại; việc kiểm tra đọc thẳng cờ bảo trì của site và im lặng nếu site hiện không ở chế độ bảo trì.

## [0.58.0] - 2026-09-15

### Added
- `sb_review` giờ báo lỗi sẵn sàng `blogCategoryPage` và `coursePage` khi site có danh mục blog hoặc khoá học nhưng chưa có trang loại `blog` hoặc `course` nào được publish, vì `/blog-categories/{slug}` và `/courses/{slug}` sẽ dùng các template đó, và mọi liên kết sẽ trả về 404 nếu thiếu — hoàn tất việc kiểm tra cho cả năm tiền tố thực thể mà storefront đăng ký.

## [0.57.0] - 2026-09-15

### Added
- `sb_review` giờ báo lỗi sẵn sàng `categoryPage` khi store có danh mục sản phẩm nhưng chưa có trang loại `category` nào được publish, vì `/collections/{slug}` sẽ dùng template đó, và mọi liên kết danh mục — kể cả những liên kết trong menu của chính site — sẽ trả về 404 nếu thiếu.
- `sb_review` giờ báo lỗi sẵn sàng `articleTemplate` khi site đã viết bài blog nhưng chưa có trang loại `post` nào được publish, vì `/blog/{slug}` sẽ dùng template đó, và mọi liên kết bài viết — kể cả những liên kết trong trang danh sách bài viết — sẽ trả về 404 nếu thiếu.

## [0.56.0] - 2026-09-15

### Added
- `sb_page_create` giờ mở trang danh sách bài viết (khớp theo tên, giống các layout trang thường dùng khác) với một tiêu đề trên một repeater đã gắn sẵn với `article.url`, `article.title`, `article.summary` và `article.date`, kèm trạng thái rỗng, thay vì một canvas trống; gợi ý `usually_also` khi thiếu trang danh sách blog giờ nêu đích danh đây là cách khắc phục.

## [0.55.0] - 2026-09-15

### Added
- `sb_page_create` giờ mở trang Giới thiệu, chính sách hoặc FAQ với một layout thực sự thay vì canvas trống, được xác định bằng cách so khớp `name` của trang với đúng bảng từ khoá mà `sb_page_list` đã dùng để báo thiếu trang; kết quả trả về `would_open_as` (khi dry run) hoặc `seeded: { layout, nodes }` (khi chạy thật) trong trường hợp này, và `seed:false` vẫn dùng để bỏ qua tính năng này.

## [0.54.0] - 2026-09-15

### Added
- `sb_review` giờ báo cáo lỗi sẵn sàng `mergedAuthPage` khi một trang duy nhất chứa từ hai form tài khoản trở lên (đăng nhập, đăng ký, quên mật khẩu, đặt lại, hoặc xác thực), vì khi đó không form nào có địa chỉ riêng để header liên kết tới hay để email đặt lại mật khẩu trỏ đến; hướng khắc phục nêu tên `sb_store action:"form"` kèm `page_name` để tách mỗi form ra trang riêng của nó.

## [0.53.0] - 2026-09-15

### Added
- `sb_store action:"form"` giờ nhận thêm `page_name` (và `headline` tuỳ chọn) để dựng luôn một trang và đặt form vừa tạo lên đó trong cùng một lần gọi, thay vì để người gọi phải tự tạo trang, `sb_add` phần tử form rồi `sb_set` `formId` của nó.
- Gợi ý của `sb_page_list` khi thiếu trang đăng nhập, đăng ký, quên mật khẩu hoặc liên hệ giờ nêu đích danh một lệnh gọi duy nhất `sb_store action:"form" template:"..." page_name:"..."` để dựng cả form lẫn trang chứa nó, thay vì chỉ trỏ tới mỗi template của form.

### Changed
- Trang được tạo cho một form vừa dựng là một lần ghi riêng và không bao giờ huỷ lần ghi trước đó; nếu việc tạo trang bị từ chối, `sb_store` vẫn báo cáo form đã tạo thành công, kèm trường `page_failed`, thay vì xoá form đó đi.

## [0.52.0] - 2026-09-15

### Added
- Gợi ý `usually_also` của `sb_page_list` giờ nêu tên trang `faq` nếu site còn thiếu.
- Gợi ý `usually_also` của `sb_page_list` giờ nêu tên trang danh sách blog nếu site còn thiếu, nhưng chỉ khi site đã có template bài viết (`post`) để liệt kê — site chưa có bài viết nào thì không còn bị nhắc xây trang này.

### Changed
- Gợi ý `usually_also` của `sb_page_list` tách mục `policy` duy nhất thành `policy-delivery` (giao hàng và đổi trả) và `policy-privacy` (bảo mật và điều khoản sử dụng), để một site chỉ có một trong hai trang không còn bị đọc nhầm là đã có đủ cả hai.

## [0.51.0] - 2026-09-15

### Added
- `sb_page_list` giờ báo cáo site này có vẻ đang thiếu những trang mà hầu hết các site thường có — đăng nhập, đăng ký, quên mật khẩu, liên hệ, giới thiệu và các trang chính sách — bằng cách so khớp theo tên với các trang loại `page` không có kiểu riêng, kèm ghi chú nói rõ đây là gợi ý chứ không phải lỗi.

## [0.50.0] - 2026-09-15

### Changed
- `sb_catalog_search` nâng trần `limit` từ 30 lên 60 để có thể đọc trọn một category; riêng category `basic` đã có 39 loại phần tử, và mức trần 30 âm thầm bỏ sót chín phần tử mà agent chưa từng dùng đến — đúng lỗi mà tính năng duyệt catalog vốn sinh ra để khắc phục.
- Ghi chú duyệt catalog của `sb_catalog_search` giờ hướng dẫn người gọi truyền tên một category cùng `limit` 60 để đọc toàn bộ mô tả của nhóm đó một lần, bên cạnh việc truyền một loại phần tử để xem các trường lựa chọn của nó.

## [0.49.0] - 2026-09-15

### Added
- `sb_catalog_search` giờ trả về mọi loại phần tử, nhóm theo category, khi bỏ trống `query`, nhờ đó agent có thể duyệt qua toàn bộ catalog thay vì chỉ tìm kiếm theo tên đã biết trước.
- `sb_review` giờ báo lỗi `handbuilt_menu` khi một header chứa từ ba nút button anh em trở lên và không có gì khác, vì một hàng button không thể thay thế drawer cho điện thoại, dropdown cho cấp con, hay trạng thái active cho trang khách đang xem — những thứ mà phần tử `menu` của nền tảng mang lại.
- Việc mở một trang giờ tự động tham gia phòng live-edit, qua cả `sb_page_open`, `sb_page_create` lẫn `sb_template_use`, thay vì phải gọi riêng `sb_live_join` mà agent phải tự nhớ; một lần ghi sẽ thử tham gia lại nếu lần trước thất bại, và `sb_page_open` báo cáo khi nó vừa tham gia phòng thành công hay không thể.
- `sb_connect` giờ nhắc đến phòng live-edit trong ghi chú kết nối, ngay tại nơi chắc chắn agent sẽ đọc khi mới vào.

### Fixed
- Một lần đọc trang trả về rỗng vì việc fetch thất bại theo kiểu "mở" giờ không còn nguy cơ âm thầm xoá sạch trang khi lưu; `sb_page_open` giờ báo cảnh báo `seeded_empty` trên trang đó, và `PageSession.save` kiểm tra lại với server trước khi ghi, từ chối lưu nếu server thực sự đang giữ nội dung, và yêu cầu người gọi mở lại trang rồi áp dụng lại thay đổi.

## [0.48.1] - 2026-09-14

### Fixed
- Lỗi thiếu `accountPage` mà `sb_review` báo giờ không còn bảo agent đặt trực tiếp các form đăng nhập và đăng ký phía sau phần "guests" của member-gate trên `/account`; nội dung hướng dẫn giờ yêu cầu đặt ở đó một lời nhắc đăng nhập ngắn gọn, dẫn liên kết tới một trang đăng nhập riêng, còn đăng nhập, đăng ký và quên mật khẩu được dựng thành các trang riêng qua `sb_store action:"form"`, nhờ đó khách chưa đăng nhập có một trang để lưu lại và header có `/login` để liên kết tới, thay vì dồn hết mọi form vào một trang duy nhất.

## [0.48.0] - 2026-09-14

### Added
- `sb_review` giờ báo lỗi thiếu `errorPage` trên mọi site có từ hai trang trở lên mà chưa có trang loại `error` được publish, vì cách nền tảng tự xử lý khi gặp URL gõ sai chỉ là một trang "404 page not found" trần trụi, không kiểu dáng, không mang theo header, footer hay đường quay lại cửa hàng của site; lỗi này nêu rõ liệu đã có sẵn một bản nháp chưa publish hay chưa.

## [0.47.2] - 2026-09-14

### Fixed
- `sb_page_create` không còn lưu nguyên một HTML entity trong tên trang; một tên như `Chính sách giao hàng &amp; đổi trả`, lấy chưa giải mã từ chính nguồn của một trang, giờ được giải mã một lần trước khi gửi đi, trên cả đường tạo trang lẫn đường đổi tên khi nhận lại trang chủ.

## [0.47.1] - 2026-09-14

### Fixed
- `sb_page_create` với `is_homepage` được bật trên một site đã có sẵn trang chủ giờ không còn tạo ra một trang trùng lặp cướp mất ngôi sao và khiến trang chủ gốc của nền tảng trở nên không thể truy cập ở bất kỳ địa chỉ nào; giờ nó nhận lại trang chủ hiện có, đổi tên nếu người gọi đặt tên khác, và báo cáo việc đã làm thay vì tạo trang mới.

## [0.47.0] - 2026-09-14

### Added
- Call sheet của `sb_api_find` giờ nêu danh sách `summary_covers` mỗi khi nền tảng viết chung một câu mô tả cho nhiều route, nhờ đó một call sheet không còn bị đọc như thể câu mô tả đó chỉ dành riêng cho route ấy; `sb_api_find` thêm một chỉ dẫn phát một lần trỏ đến trường hợp gay gắt nhất, `/refund` so với `/refund-via-gateway`, nơi đọc theo câu mô tả dùng chung sẽ ghi nhận một khoản hoàn tiền mà không ai thực sự nhận được.
- `sb_api_find` và `sb_api_call` không còn chèn nguyên định nghĩa request body cho một operation GET hoặc DELETE mỗi khi body được khai báo trong tài liệu là bản sao y nguyên của một operation ghi dữ liệu, mà thay vào đó nêu tên route đã bị sao chép từ đó thay vì mô tả một body mà route này không thể nhận.
- `sb_api_find` và `sb_api_call` giờ liệt kê đầy đủ mọi path parameter mà một route thực sự cần, kể cả khi danh sách `@Param` của tài liệu bỏ sót nó, nhờ đó người gọi không còn phải thử gọi thất bại trước mới phát hiện ra một đối số mà call sheet chưa từng nhắc tới.
- Bảng giá trị hợp lệ của catalog mở rộng để bao phủ thêm 18 phần tử, đọc trực tiếp từ các khai báo của chính nền tảng, gồm tần suất kích hoạt và vị trí nút đóng của `popup`, căn chỉnh của `tab`, kiểu mở rộng và kiểu submenu của `menu`, biến thể của `theme-switcher` và `locale-switcher`, góc đặt của `chat-widget`, cạnh trượt ra của `cart-drawer` và `hamburger-menu`, cùng một chế độ mới "Product viewer" trên `spline-scene` cho phép kéo để xoay, chụm để phóng to khi xem một mô hình 3D.

### Fixed
- Các mục `@Param` bị trùng do một đoạn chú thích tài liệu dùng chung sao chép vào một operation giờ không còn xuất hiện nhiều lần trong call sheet của `sb_api_find`.
- Config key `splitDirection` của `image-comparison` không còn bị báo là dead key, vì chính nền tảng đã bỏ luôn giá trị seed đó thay vì để nó không ai đọc tới.
- Ghi chú fallback của catalog cho một giá trị config hoặc specials giờ ghi công cho đúng renderer thực sự chuẩn hóa một giá trị không nhận diện được, thay vì ghi công cho một khai báo bảng giá trị của nền tảng — vốn chỉ định nghĩa các từ hợp lệ chứ không nói gì về việc điều gì xảy ra với một từ khác.

## [0.46.3] - 2026-09-14

### Fixed
- Kiểm tra chồng lấn bố cục giờ đọc thuộc tính position đã tính toán của từng phần tử trước khi báo va chạm, nên một chi tiết trang trí đặt ở vị trí absolute, fixed hoặc sticky đè lên một khối — huy hiệu quickview, ruy băng khuyến mãi, trái tim yêu thích — không còn bị báo là lỗi; một phần tử relative đè lên phần tử anh em bên cạnh thì vẫn bị báo, vì nó vẫn chiếm chỗ trong luồng bố cục.

## [0.46.2] - 2026-09-14

### Fixed
- Một lần lưu trang bị từ chối vì lý do nó không gây ra trước đây vẫn áp dụng và publish các patch cục bộ trước khi việc từ chối được báo, nên lần lưu thành công tiếp theo trên trang đó âm thầm gộp luôn cả chỉnh sửa đã bị từ chối trước đó; giờ đây việc lưu bị từ chối trước khi áp dụng bất cứ gì mỗi khi nó khiến trang vẫn không thể lưu được, còn một lần lưu khắc phục được vấn đề đã tồn tại sẵn của trang thì vẫn được thực hiện bình thường.

## [0.46.1] - 2026-09-14

### Fixed
- Dry run của sb_remove giờ báo removing là số node thực sự thay vì tổng số patch, vốn bị lệch một do việc xoá một subtree còn phát sinh thêm một patch để gỡ nó khỏi danh sách con của node cha; tổng số patch thô vẫn có sẵn qua trường patches mới.

## [0.46.0] - 2026-09-14

### Added
- Codegen giờ quét thêm một dạng khai báo thứ hai — một mảng có kiểu gồm các thành viên từ const-object, ví dụ `OPTION_SOURCES: OptionSource[] = [...]` — chứ không chỉ mảng `as-const` thuần như trước, nâng số khai báo được quét từ 23 lên 57 và bảng giá trị hợp lệ của catalog từ 61 lên 64 mục; form-select, form-radio và form-checkbox giờ có bảng giá trị cho optionSource, tra được qua specials_values của sb_traits_for và cảnh báo giá trị nằm ngoài bảng của sb_set.

### Fixed
- Một module vocabulary dùng chung giờ chỉ được nối với một key config hoặc specials khi chính tên của module đó nêu tên key ấy, khép lại nguy cơ nối sai mà việc quét rộng hơn lẽ ra sẽ mở lại (một giá trị seed như "category" hay "text" là từ tiếng Anh thông dụng, tình cờ trùng với các danh sách dùng chung không liên quan); được xác minh trên chính bản quét đã mở rộng, vốn nếu không sẽ nối sai giá trị "category" của filterSource vào một danh sách option-source không liên quan.

## [0.45.0] - 2026-09-14

### Added
- Codegen giờ quét trực tiếp mọi bảng giá trị `as-const` mà nền tảng khai báo, thay vì chỉ dựa vào hai reader viết tay cho giá trị nền cảnh 3D và filter, nhờ đó một khai báo mới đến được catalog mà không cần viết thêm reader riêng ở đây.
- Bảng giá trị hợp lệ của catalog tăng từ 57 lên 61 mục: key format của form-date (date-time/day-month-year/time), cùng các key defaultMode, acceptedDates và picker của form-calendar, đều tra được qua specials_values của sb_traits_for và cảnh báo giá trị nằm ngoài bảng của sb_set.

## [0.44.0] - 2026-09-14

### Changed
- Frame xác thực của socket live-edit giờ nêu rõ harness đang gọi (client, clientVersion), nhờ đó thanh presence và con trỏ của editor có thể phân biệt Claude Code, Cursor hay một agent khác thay vì vẽ chung một biểu tượng robot cho tất cả; các trường này bị bỏ qua hoàn toàn khi không có gì tự nhận diện, nên một client chưa từng tự nhận diện vẫn gửi đúng frame như trước.

### Fixed
- Bảng giá trị config của codegen giờ chứng minh được là ưu tiên một khai báo của nền tảng hơn danh sách tự thân (vốn luôn chỉ là một phần) của renderer bất cứ khi nào cả hai cùng tồn tại cho một key, khép lại một thứ tự ưu tiên trước đây chỉ đúng nhờ tình cờ của thứ tự vòng lặp và có thể âm thầm đảo ngược ở lần sắp xếp lại kế tiếp; được ghim bằng một test mới thay vì một kiểm tra lúc chạy, vì việc báo thiếu từ một key chỉ có nguồn renderer là không thể phát hiện được về mặt cấu trúc.

## [0.43.0] - 2026-09-14

### Added
- Bảng giá trị hợp lệ của catalog (config_values / specials_values của sb_traits_for, và cảnh báo giá trị nằm ngoài bảng của sb_set) tăng từ 3 lên 57 mục.
- spline-scene và các config key nền cảnh 3D dùng chung trên flex-section, flex-block và dataset-block giờ có đầy đủ bảng giá trị: source/effect/gallery/speed/intensity/effectColors, bao gồm cả các id shader 3D và tên cảnh dựng sẵn đọc ra từ runtime island.
- filter-checkbox, filter-radio, filter-color, filter-tag, select và filter-slider giờ có bảng giá trị cho filterSource (13 giá trị) cùng các key dẫn xuất filterValueMode, filterMatch, filterArity và filterBehavior; filter-slider được giới hạn đúng còn mỗi price, vì một control dạng khoảng không thể diễn đạt một phép sắp xếp.
- Codegen giờ đọc thêm thư mục nguồn thứ năm, runtime/src, nhờ đó một bảng giá trị 3D chỉ tồn tại trong browser island không còn vô hình với catalog; các kiểm tra checkout-bẩn và commit-chưa-publish giờ cũng bao phủ thư mục này.

### Fixed
- Bảng giá trị của backgroundSceneSource không còn thiếu hai giá trị "model" và "spline"; bản phát hành trước đã đọc một switch Go dạng guard như thể một bảng giá trị đầy đủ và chỉ công bố hai trong năm giá trị hợp lệ của key này, khiến một agent tưởng rằng đặt cảnh spline là không hợp lệ.
- Codegen giờ phân biệt được một switch chuẩn hóa (liệt kê đầy đủ mọi giá trị hợp lệ) với một switch dạng guard (chỉ kiểm tra một tập con rồi rơi qua nhánh mặc định cho mọi trường hợp còn lại), nhờ đó một switch dạng lọc không còn bị đọc nhầm thành một bảng giá trị đầy đủ.

## [0.42.0] - 2026-09-14

### Added
- sb_traits_for giờ trả thêm specials_values bên cạnh config_values, mở rộng bảng giá trị hợp lệ từ 3 khóa dùng chung toàn cục lên 26 khóa gắn theo từng phần tử (part của cart-total, source của breadcrumb, contentType/contentPosition/orientation của divider, panelAlign/placement của dropdown/popover, layout của media-dataset, triggerType của popup, tabPosition của tab, mainImageSource của product-image-feature, loadingMode của list-dataset, labelMode của locale-switcher, field của member-field, cùng backgroundSceneSource dùng chung), nhờ đó một control có tên khác với key nó ghi vẫn tra đúng bảng giá trị. sb_set giờ cảnh báo khi giá trị được ghi nằm ngoài bảng giá trị của phần tử đó, nêu rõ những giá trị thật sự có tác dụng.
- sb_set giờ cảnh báo khi một lệnh ghi config hoặc specials nhắm vào một key mà không renderer, không editor, không runtime nào trong nền tảng đọc tới, thay vì âm thầm lưu lại mà không có tác dụng gì; lượt quét đầu tiên đối chiếu mọi key được seed với chính mã nguồn nền tảng tìm ra đúng một trường hợp, config.splitDirection trên image-comparison.
- npm run codegen và npm run codegen:check giờ cảnh báo khi mô tả AI hint của một phần tử dùng ngôn ngữ kiểu "chỉ render qua/bên trong" nhưng phần tử đó lại vắng mặt trong bảng phần tử "inert" lẫn sổ loại trừ của nó, bắt được các trường hợp trôi dạt như phần tử quickview từng lên hàng mà không ai để ý.
- Catalog giờ bao phủ tính năng nền cảnh 3D của nền tảng trên flex-section, flex-block và dataset-block (các config key backgroundSceneSource, effect, gallery, model, veil và màu sắc), có thể tra qua sb_traits_for và dùng qua sb_add.
- Shape của sản phẩm (sb_api_find / sb_api_call) giờ có thêm modelUrl, URL mô hình 3D tùy chọn của sản phẩm, và số nguồn binding tăng từ 78 lên 79 để bao phủ nó.
- Chữ trên nút mở chat của chat-widget giờ dịch được qua field translatable của sb_traits_for, cùng với title vốn đã có.

## [0.41.0] - 2026-09-13

### Added
- `sb_templates` / `sb_template_use` có thêm bốn layout dựng sẵn — `sb_product_shelf` và `sb_category_strip` là repeater `list-dataset` thật, gắn vào catalogue thay vì các ô tĩnh; `sb_brand_wall` đóng khung logo lấy từ thư viện bằng `contain` thay vì crop theo tỉ lệ trung vị của ảnh chụp; `sb_trust_band` ghép các dòng cam kết icon-kèm-chữ từ đúng các id icon của nền tảng.
- `sb_api_find` và `sb_api_call` giờ đính kèm ghi chú `product_traps` vào bốn operation tạo hoặc thay thế toàn bộ một sản phẩm, nêu rõ ba điều mà body `ProductInput` không tự nói lên được: giá nằm ở variant chứ không phải ở product, một slug trùng bị đổi tên âm thầm chứ không bị từ chối, và có thể nạp ảnh thẳng từ URL trong một bước thay vì hai.
- Bảng phần tử "inert" tăng từ 3 lên 20 mục sau khi rà soát toàn bộ 113 phần tử trong catalog, thêm `quickview`, `bundle-items`, `chat-widget`, `currency-switcher`, `theme-switcher`, `form-step-count`, `form-step-button`, `order-receipt`, `payment-status`, `points-card`, `points-prompt`, `list-empty`, `list-loading`, `rating-stars`, `accordion-content`, `menu-drawer` và `menu-panel` — những phần tử trông có vẻ hoàn chỉnh ngay ở lần ghi đầu tiên nhưng không làm được gì cả, nên `sb_add` giờ có thể cảnh báo về chúng trước khi publish.
- `sb_import_site` giờ đọc tên file của từng sitemap con trong một sitemap index để phân biệt trang dữ liệu (sản phẩm, danh mục, thương hiệu, tag) với trang nội dung thông thường, và mặc định loại các trang dữ liệu khỏi kế hoạch import thay vì chọn đại URL nào thắng giới hạn số trang.

### Fixed
- `sb_import` và `sb_import_site` không còn biến class wrapper hay class tiện ích của một `<svg>` thành một icon sai nhưng trông chắc chắn đúng; một class chỉ được xét khi mang tiền tố mà một bộ icon thật sự dùng, và chỉ xếp hạng theo độ dài như một cách phân định giữa các ứng viên đó.
- `sb_import` và `sb_import_site` giờ dựng một danh sách đã capture thành `list` thật gồm các `list-item`, mang icon đánh dấu riêng của nền tảng, thay vì một cột các node văn bản mỗi cái gắn cứng một ký tự bullet.
- Điểm `structure` trong đo lường fidelity không còn báo mất cấu trúc trên các trang có danh sách; phép so sánh hình dạng giờ tính các dòng của một danh sách đã capture là con thật thay vì tính danh sách đó như một lá rỗng.
- Bản ghi theme của `sb_import_site` và việc gán màu/cỡ chữ literal lên từng node không còn triệt tiêu lẫn nhau; bốn field token mà một style preset mặc định vốn đã phân giải qua theme sẽ bị bỏ khỏi các literal được gán ngay khi bản ghi theme thực sự có hiệu lực, nhờ đó màu sắc của trang được import vẫn do theme kiểm soát thay vì một literal âm thầm đè lên nó mãi mãi.
- Điểm `coverage` mà `sb_import` và `sb_import_site` báo cáo không còn tính phần chữ mà importer chủ động bỏ qua (chrome, phần tử ẩn, control của form, nội dung trang trí) là nội dung bị mất, và không còn bỏ sót chữ nằm trong một `<nav>` cấp cao nhất hay một `<select>` ẩn mà lượt duyệt theo section chưa bao giờ chạm tới.

## [0.40.0] - 2026-09-13

### Added
- sb_import_site giờ đọc màu sắc và thang kiểu chữ (text style) của chính trang entry rồi ghi chúng vào theme của site (năm vai trò màu cộng với thang kiểu chữ cho heading/text), nhờ đó trang được import giữ được diện mạo của nguồn trong khi các node vẫn có thể đổi theme lại thay vì mang màu literal cố định. Bản ghi chỉ chạm vào các field được đặt tên, không bao giờ thay thế toàn bộ theme, và bỏ qua hoàn toàn — báo `theme.failed` — nếu không đọc được theme hiện có của site, thay vì rơi về theme mặc định của nền tảng đè lên theme đã lưu của merchant. Tham số mới `theme` (mặc định true) cho phép tắt bản ghi ảnh hưởng toàn site này, dry run báo `theme_note` vì giá trị thật cần một lần capture trình duyệt thực sự, còn lần chạy thật báo `theme.changed` cùng mọi token `theme.unmatched` mà theme của site không có.
- Kết quả của sb_import và sb_import_site (dry run, lần chạy thật, và từng trang khi import cả site) giờ báo thêm `coverage`, phần trăm nội dung chữ của trang nguồn — không tính phần chrome — còn sống sót sau khi import, nhờ đó một trang bị đọc trước khi tải xong sẽ lộ ra thay vì trông nhỏ gọn và đúng một cách âm thầm.

### Changed
- sb_import và sb_import_site không còn giới hạn số node mà một trang capture được đóng góp theo mặc định; toàn bộ nội dung của trang được import trừ khi caller truyền `max_nodes` một cách tường minh (`max_images` và `max_sections` giữ nguyên).

### Fixed
- Bản ghi của sb_theme giờ xóa cache theme trong tiến trình ngay sau đó, để một lần gọi sb_node_read tiếp theo trong cùng phiên báo đúng màu vừa được ghi thay vì màu đã bị thay thế.

## [0.39.0] - 2026-09-11

### Added
- Catalog tăng từ 508 lên 524 operation API (175 trong 234 lệnh ghi có shape, tăng từ 170 trong 223), khép lại mười sáu route đã sống trên nền tảng nhưng chưa từng có annotation `@Router`, nên trình duyệt chạm tới được còn server này thì không.
- sb_api_find giờ bao phủ toàn bộ bề mặt hội thoại của trợ lý chat AI: hộp thư đến, tin nhắn của một luồng, gửi phản hồi của con người, đánh dấu một hội thoại là bot hoặc đã đóng, huy hiệu tin chưa đọc, số liệu worklist, cùng các operation test/models/usage của chat-settings.
- sb_api_find giờ bao phủ cả hai đường hoàn tiền — ghi nhận một khoản hoàn tiền đã thực hiện ở nơi khác, và yêu cầu cổng thanh toán gửi trả tiền với bản ghi chỉ chuyển trạng thái khi cổng xác nhận — cùng việc mở link thanh toán cho một đơn hàng đã có.
- sb_api_find giờ bao phủ ba operation quản lý domain: domain chính thức (www hay không www), redirect của nó, và mã redirect (301 hay 302).

### Changed
- README.md và README.vi.md giờ báo đúng quy mô hiện tại của catalog, 524 operation API (175 trong 234 lệnh ghi có shape), thay vì con số 508 còn sót lại trước lần regen này.

## [0.38.3] - 2026-09-11

### Fixed
- README.md và README.vi.md giờ báo đúng quy mô thật của catalog, 508 operation API (170 trong 223 lệnh ghi có shape) và 112 element, thay vì con số cũ 495 và 111 còn sót lại từ lần regen trước.
- Dòng của sb_undo trong cả hai README và mục của nó trong cả hai tài liệu tool không còn khẳng định nền tảng không có lịch sử trang hay restore; giờ chúng trỏ tới bề mặt page versions/history/restore (`sb_api_find` "page versions") như nơi cần tìm trước tiên khi một trang bị hỏng, còn sb_undo là đường về thứ hai cho mọi PUT có shape khác.

## [0.38.2] - 2026-09-11

### Added
- config_values của sb_traits_for dành cho list-dataset giờ liệt kê thêm giá trị thứ sáu của config.collectionType, page_collection, giá trị này render đúng collection mà trang tự phân giải tới (collection được đặt tên bởi một URL /collections/{slug}), nhờ đó một collection template có thể phục vụ mọi collection một cách tường minh thay vì dựa vào all_products tự thu hẹp phạm vi.

## [0.38.1] - 2026-09-11

### Fixed
- sb_look không còn chụp một band hiệu ứng xuất hiện khi cuộn (config.animation trigger:"view") thành ảnh trống nữa; mọi animation giờ được dừng lại trước khi chụp, vì bước quét ảnh lazy-load quay về đầu trang và trước đây sẽ bắt band đó đứng yên ở keyframe khởi đầu opacity:0.
- sb_import và sb_import_site không còn bỏ sót phần tử `<video>` có ảnh poster nhưng không khai báo width/height tường minh, trước đây phần tử này đo được kích thước bằng 0 nên bị bỏ qua như một phần tử thực sự ẩn.

## [0.38.0] - 2026-09-11

### Added
- Catalog có thêm element thứ 112, spline-scene: một cảnh 3D tương tác được nhúng từ link viewer của Spline, mặc định được gán sẵn một cảnh thật từ project demo của chính Spline, kèm cảnh báo ngay lúc tạo yêu cầu caller thay bằng file export của merchant trước khi publish.
- config.animation tăng từ năm key lên mười key (intensity, trigger, range, repeat và alternate được thêm bên cạnh active, type, easing, delay và duration), trong đó có `trigger: "view"` mới cho hiệu ứng xuất hiện khi cuộn trang, được biên dịch thành một override CSS thuần bằng animation-timeline, không cần thêm script.
- sb_traits_for giờ trả về thêm trường animation_values liệt kê mọi giá trị hợp lệ cho từng key của config.animation (đủ 46 type, 7 easing, mọi intensity và trigger) với bất kỳ element nào có control animation.
- sb_set giờ cảnh báo khi config.animation kết hợp alternate:true với một số lần repeat hữu hạn, vì tổ hợp này publish một node kết thúc ở keyframe opacity:0 và không visitor nào nhìn thấy được, cũng như khi intensity hoặc trigger được đặt một giá trị mà nền tảng không nhận ra.

### Changed
- config.animation không còn base-only nữa: sb_set giờ ghi giá trị này theo từng breakpoint như mọi config key khác, thay vì luôn dồn về base, nên giờ có thể tắt animation riêng trên mobile.

## [0.37.0] - 2026-09-11

### Added
- sb_import và sb_import_site giờ nhận thêm tham số `nav_timeout_ms` (5.000-120.000ms, mặc định 30.000) để tăng thời gian chờ trang trả lời khi nguồn phản hồi chậm.

### Fixed
- Lỗi timeout của sb_import_site giờ báo đúng số giây trang thực sự đã chờ và gợi ý tăng `nav_timeout_ms`, thay vì luôn nêu giá trị mặc định chưa đổi ngay cả khi caller đã tự tăng nó.

## [0.36.0] - 2026-09-11

### Added
- Call sheet của `/apps` giờ giải thích việc cài một app từ marketplace như hai câu hỏi tách biệt: gợi ý một app luôn khả thi với bất kỳ credential nào (`GET /api/sites/{siteId}/apps` cùng `GET /oauth/authorize-info` để lấy nhà phát hành, chính sách riêng tư, scope và giá của app), còn cài đặt thì cần một session (`POST /oauth/authorize`) vì agent key không phải access token và nền tảng cố tình từ chối nó. Call sheet cũng ghi rõ một app trả phí sẽ bị từ chối nếu thiếu `acceptedPrice` tường minh, nên server này không bao giờ tự ý khiến merchant phải trả tiền cho một gói đăng ký.
- Catalog giờ mang theo hai operation `/oauth` phía sau luồng đó, `GET /oauth/authorize-info` và `POST /oauth/authorize`, kèm request shape cho operation thứ hai.

### Changed
- Call sheet của `builtin-apps` không còn nói với caller rằng một app marketplace "không thể cài từ đây được"; câu đó khắt khe hơn mức nền tảng thực sự yêu cầu.

## [0.35.0] - 2026-09-11

### Added
- Catalog giờ mang theo năm operation lịch sử trang từng có mặt trên trình duyệt của nền tảng và trong swagger.json nhưng chưa từng được gắn annotation `@Router`, nên trước đây server này không thể thấy chúng: `GET`/`POST .../pages/{pageId}/versions` (liệt kê và gắn nhãn một bản chụp của bản nháp hiện tại), `POST .../pages/{pageId}/versions/{versionId}/restore`, `GET .../pages/{pageId}/history` (các checkpoint autosave được ghi ở mỗi lần lưu bản nháp), và `POST .../pages/{pageId}/history/{historyId}/restore`.

### Changed
- Mô tả của sb_undo giờ trỏ tới bề mặt lịch sử và khôi phục trang này như cách tốt hơn để phục hồi một trang, vì nó tồn tại qua cả khi tiến trình thoát, trong khi ngăn xếp undo của chính sb_undo chỉ nằm trong tiến trình, có giới hạn, và mất đi khi thoát; nó không còn khẳng định nền tảng hoàn toàn không có lịch sử trang.

## [0.34.0] - 2026-09-11

### Added
- Hành động mới `action: "chrome"` của sb_store dựng một header dùng chung (hoặc, với `footer: true`, một footer dùng chung) từ các trang site đã có sẵn, khép lại khoảng trống `siteChrome` mà sb_review đã báo cáo kể từ khi biết hỏi câu này: nhãn và liên kết của menu lấy từ chính các trang của site (trang chủ trước tiên), giao diện được đọc từ trang chủ, và master được gán cho mọi trang dưới dạng tham chiếu thay vì sao chép riêng vào từng trang. Lệnh này bỏ qua nếu site đã có sẵn header hoặc footer dùng chung, và nếu site có ít hơn hai trang. dry_run (mặc định bật) trả về menu dự kiến và các trang sẽ bị tác động mà không ghi gì cả.

### Fixed
- Menu được dựng cho header hoặc footer dùng chung (bởi `action: "chrome"` mới của sb_store, và bởi sb_import_site — vốn đã dựng sẵn menu này) giờ xếp các liên kết sát nhau theo đúng chiều rộng nội dung của chúng thay vì chia hàng thành các cột bằng nhau, nên ba liên kết không còn bị dàn trải ra ba phần bằng nhau của một header rộng với khoảng trống lớn giữa chúng.

## [0.33.0] - 2026-09-11

### Added
- Catalog giờ khai báo bảy config key mà renderer của nền tảng luôn đọc nhưng chưa từng được liệt kê ở đâu cả: `imageEager` của `image` (giá trị ghi đè cho ảnh hero không phải ảnh đầu tiên, quyết định đích `<link rel=preload>` của trang), `activeColor` của `menu`, `contentWidthCustom` của `dataset-block`, `currentColor` và `maxItems` của `breadcrumb`, `optionGap` của `product-variants`, và `articleSourceType` của `list-dataset`. sb_add, sb_set và sb_traits_for giờ đọc và ghi được cả bảy key này.
- Bảng từ vựng `config_values` của sb_traits_for cho `articleSourceType` thuộc `list-dataset` giờ có thể truy cập được: từ vựng giá trị này đã tồn tại từ trước nhưng element chưa từng liệt kê key này, nên không lệnh gọi nào chạm tới được nó.

## [0.32.2] - 2026-09-11

### Fixed
- Một section được căn giữa do sb_import, sb_import_site, hoặc các layout pattern có sẵn được sb_template_use áp dụng giờ không còn hiển thị nửa căn trái nữa: preset heading của theme ghi đè cách căn chữ được kế thừa, nên heading và đoạn văn giờ mang `textAlign` trực tiếp trên node khi trang nguồn (hoặc pattern) căn giữa hay căn phải chúng.
- Layout pattern dạng tường ảnh do sb_template_use áp dụng giờ đóng khung mọi ảnh theo một tỉ lệ khung hình chung, tính bằng trung vị của các ảnh thực sự được chọn, thay vì để mỗi ô giữ nguyên hình dạng riêng, nên một tường ảnh chân dung hay ảnh ngang không còn hiển thị với chiều cao các hàng lệch nhau.

## [0.32.1] - 2026-09-11

### Fixed
- sb_import, sb_import_site, và các layout pattern có sẵn được sb_template_use áp dụng giờ giới hạn chiều rộng mỗi section ở 1200px thay vì để không giới hạn, nên một band được nhập hoặc dựng sẵn không còn đặt đoạn văn trên một dòng dài 1392px.
- Một hàng bị wrap gồm hai cột trở lên (một dải ảnh, một kệ thẻ sản phẩm) giờ được dựng bằng CSS grid thay vì hàng flex, nên mọi ô đều có cùng kích thước thay vì dòng cuối ngắn hơn bị kéo giãn để lấp đầy hàng.
- Các heading do sb_import, sb_import_site, và các layout pattern có sẵn dựng ra giờ mang text style của theme site (heading-1 đến heading-6, theo tham chiếu) thay vì cỡ 48px cố định, nên một h2 và một h3 không còn hiển thị cùng một cỡ chữ.
- Một hàng gồm hai cột có trọng số khác nhau (phần chữ của hero cạnh ảnh của nó) giờ giữ nguyên cách căn theo trục ngang của trang nguồn, ví dụ căn giữa, thay vì luôn căn lên trên và để lại khoảng trống bên dưới cột ngắn hơn.
- Id của node được tạo trong lúc dựng trang (sb_add, sb_import, sb_import_site) giờ không thể trùng nhau nữa: mỗi tiến trình ghi nhớ mọi id đã cấp và tạo lại nếu bị trùng thay vì để một node âm thầm ghi đè lên node khác.

## [0.32.0] - 2026-09-11

### Added
- Call sheet của sb_api_find cho mọi operation `/apps` hoặc `/builtin-apps` giờ giải thích cách đặt block của một app đã cài lên trang: dựng `specials.appBlockRef` dạng `"<installId>/<blockKey>"` từ một dòng của `GET /api/sites/{siteId}/apps/blocks` rồi thêm bằng sb_add — điều trước đây chỉ có thể biết được qua mã nguồn Go của nền tảng.
- Cùng call sheet đó nêu rõ hai cái bẫy âm thầm quanh một block đã đặt: không bao giờ tự viết `specials.appBlockId` hay `appBlockHash` (đây là các dấu server tự gắn khi compose), và một chỉnh sửa bên trong subtree đã compose sẽ không được lưu ở đâu cả.
- Call sheet cũng giải thích cách cài app: một app tích hợp sẵn cài bằng `POST /api/sites/{siteId}/builtin-apps/{key}`, còn một app từ marketplace cần merchant tự duyệt màn hình xác nhận OAuth và không thể cài qua server này.

### Fixed
- Tham số `key` trên các operation cài và liệt kê app tích hợp sẵn giờ ghi đủ tám key có thể cài (mail, multilingual, agent, chat, booking, loyalty, payments, courses) thay vì chỉ hai key đầu tiên từng có.

## [0.31.0] - 2026-09-11

### Added
- sb_import và sb_import_site giờ biến một bộ panel có hàng nút thành một element `tab` thật thay vì làm phẳng nó, miễn là nhãn của mọi panel đọc được trên trang (qua `aria-controls`, một cặp giá trị `data-*` chung, hoặc theo vị trí khi số phần tử bấm được trong hàng nút khớp với số panel); một bộ panel có nhãn do script điền vào chứ không có sẵn trong DOM sẽ được báo là `panel-set-without-labels` và giữ nguyên dạng làm phẳng thay vì bị đoán mò.

## [0.30.1] - 2026-09-11

### Changed
- Giá trị mặc định `max_images` và `max_nodes` của sb_import và sb_import_site tăng từ 24/300 lên 60/900, nên toàn bộ catalogue trên trang chủ một shop thật không còn bị cắt cụt giữa chừng một band.
- Một container flex hoặc grid có wrap giờ được giới hạn 60 cột mỗi hàng thay vì 12, nên một kệ sản phẩm rộng được chụp lại đúng thành một hàng thay vì bị ép thành một cột dọc.

### Fixed
- sb_import và sb_import_site không còn chỉ đọc ảnh từ `src`: một ảnh lazy-load qua `data-src`/`data-original`/`data-lazy-src`/`srcset` (chọn ứng viên rộng nhất) giờ được đọc như ảnh thật, nên một thư viện ảnh sản phẩm lazy-load không còn bị nhập vào với vài tấm còn lại bị báo là thiếu.
- Nội dung ẩn trong một tab panel, slide carousel hay lưới lọc (`display:none` cạnh một anh em cùng loại đang hiển thị) giờ được hiện ra và chụp lại, nên một trang chủ trình bày catalogue theo dạng tab không còn mất hết các tab trừ tab đang mở lúc tải.
- Phần tử `<button>` không còn bị bỏ qua như một control của form: một button có chữ bên trong giờ được chụp lại như một nút kêu gọi hành động hoặc liên kết, giống cách một `<a>` được xử lý, nên các nút kiểu "Thêm vào giỏ" không còn bị rớt khỏi bản nhập.
- Cơ chế dự phòng chọn section giờ kích hoạt bất cứ khi nào các section được chọn chỉ phủ dưới một nửa nội dung chữ không phải chrome của trang, chứ không chỉ khi chúng không chụp được gì cả, nên một trang mà các phần tử `<section>` duy nhất là một breadcrumb sẽ không còn bị nhập vào chỉ như breadcrumb đó.

## [0.30.0] - 2026-09-10

### Added
- Một tool mới, sb_theme, đọc bảng màu và text style của site và giờ có thể ghi chúng: `colors` và `text_styles` patch vào theme document đã lưu, giữ nguyên mọi trường không được nêu tên, còn một token id hay style slug không tồn tại sẽ bị từ chối kèm danh sách các id thật. Một site chưa từng lưu theme sẽ đọc lại theme mặc định (starter) thay vì một document rỗng.
- sb_traits_for giờ mô tả `config.animation` trên mọi element có cung cấp nó (73 trong 111 element), nêu rõ bốn cách khiến việc ghi âm thầm không tạo ra hiệu ứng nào: nó phải là một object thay vì một chuỗi đơn thuần, `active: true` là bắt buộc, giá trị `type` được viết bằng dấu gạch dưới, và việc ghi chỉ áp dụng ở base breakpoint.
- sb_set giờ cảnh báo khi một lệnh ghi `config.animation` sẽ không tạo hiệu ứng: giá trị không phải object, thiếu `active: true`, `type` không nhận diện được, hoặc `easing` không nhận diện được (sẽ rơi về một đường cong bạn không hề chọn) — mỗi trường hợp được nêu tên riêng.

### Fixed
- sb_set giờ định tuyến lệnh ghi `config.animation` vào breakpoint base thay vì một vị trí theo từng breakpoint mà renderer không bao giờ đọc tới, khép lại cách thứ tư khiến hiệu ứng bị mất một cách âm thầm.

## [0.29.0] - 2026-09-10

### Added
- Tham số `pick` của sb_media_upload giờ nhận nhiều id cùng lúc, nên việc lấp đầy thư viện trống của một site mới từ một lần tìm kiếm chỉ cần một lệnh upload thay vì một lệnh cho mỗi ảnh; một id được chọn mà kết quả tìm kiếm không trả về sẽ từ chối toàn bộ lệnh thay vì chỉ upload một phần.
- Một layout dựng sẵn giờ khai báo số ô chứa ảnh nó có, và sb_template_use báo lại thư viện của site lấp được bao nhiêu ô cùng tên các lệnh sb_media_upload (query, rồi pick với nhiều id) để lấp phần còn lại.

### Changed
- Trường kết quả của sb_template_use khi thư viện thiếu ảnh giờ là `pictures`, nêu đúng phần còn thiếu (số ô cần vs. số ảnh có) thay cho trường `images` cũ, vốn chỉ báo khi thư viện hoàn toàn trống.

## [0.28.0] - 2026-09-10

### Added
- Catalog API có thêm route tìm ảnh của chính nền tảng, `GET /api/sites/{siteId}/images/search`, gọi được qua sb_api_call cũng như qua sb_media_upload.
- Catalog API có thêm cặp quản lý pool key phía admin, `GET/POST /api/admin/image-keys`, để quản lý key Pexels của nền tảng.

### Changed
- Chỉ dẫn "chưa cấu hình tìm ảnh" của sb_media_upload giờ nêu tên màn Cài đặt phía admin (khoá Pexels) như một cách bật tìm ảnh, bên cạnh biến môi trường PEXELS_API_KEYS trên server, và ghi chú rằng nhiều khoá được xoay vòng vì nhà cung cấp giới hạn theo từng khoá.

## [0.27.0] - 2026-09-10

### Changed
- Phần tìm ảnh của sb_media_upload giờ chạy qua platform (`GET /api/sites/{siteId}/images/search`) thay vì gọi thẳng Pexels hay một proxy chung, nên key của nhà cung cấp nằm ở một nơi duy nhất và không bản cài nào phải chia sẻ quota với sản phẩm khác.

### Removed
- sb_media_upload không còn đọc `PEXELS_API_KEY` hay proxy base từ biến môi trường; client này không giữ key ảnh stock nào của riêng nó nữa.

### Added
- sb_media_upload giờ trả về `search_unavailable` kèm bước tiếp theo rõ ràng (truyền URL cho sb_media_upload thay vì tìm) khi platform chưa cấu hình tìm ảnh, thay vì báo lỗi.

## [0.26.0] - 2026-09-10

### Added
- sb_media_upload giờ có thể tìm ảnh chụp thật: `query` trả về ảnh chụp thật kèm mô tả do chính người chụp viết, và `pick` upload đúng tấm được chọn vào thư viện của site thay vì hotlink.
- Phần tìm ảnh của sb_media_upload nhận `orientation` (landscape, portrait, square) để hỏi thẳng bộ tìm kiếm về hình dạng phù hợp thay vì cắt ảnh lại sau đó.
- Kết quả tìm ảnh của sb_media_upload mang theo thông tin ghi công (tên người chụp, trang cá nhân, trang ảnh), và tên của asset sau khi upload mặc định lấy theo mô tả của bức ảnh để thư viện tìm được theo nội dung ảnh.
- `PEXELS_API_KEY` là tuỳ chọn, dùng để gọi thẳng Pexels cho phần tìm ảnh; không có key thì dùng một proxy chung, nên một bản cài `npx` không cấu hình gì vẫn tìm được ảnh thật.

## [0.25.0] - 2026-09-10

### Added
- sb_page_create giờ mặc định gắn header và footer của chính site vào trang mới tạo, đọc từ trang chủ của site, nên một trang được dựng bằng các tool này mang cùng menu điều hướng và footer với phần còn lại của site thay vì trống trơn; truyền chrome:false để bỏ qua.

## [0.24.0] - 2026-09-10

### Added
- sb_template_use giờ lấp ô chứa ảnh trong một layout dựng sẵn bằng ảnh thật từ thư viện media của chính site, ưu tiên ảnh nằm ngang khi layout cần, thay vì để lại một ghi chú yêu cầu người gọi tự thêm ảnh.
- sb_templates có thêm một layout dựng sẵn mới, sb_gallery, một hàng tối đa sáu ảnh lấy từ thư viện media của site.
- Catalog API có thêm ba operation: `POST /api/media/{siteId}/from-url` (gọi được qua sb_api_call cũng như qua sb_media_upload), `GET /api/sites/{siteId}/forms/submissions`, và `POST /api/sites/{siteId}/translations/review/bulk`.

### Changed
- sb_template_use giờ không còn lặp lại một ảnh đã đặt trên trang: mỗi ô chứa ảnh nó lấp chỉ lấy từ những ảnh trang chưa hiển thị, nên một hero thêm trước và một dải ảnh thêm sau không còn hiện cùng một ảnh hai lần.
- sb_template_use giờ báo `images_available` (số ảnh chưa dùng trong thư viện site) trong bản xem trước dry-run, và nêu tên sb_media_upload trong kết quả khi thư viện site không có ảnh nào để lấy.

## [0.23.1] - 2026-09-10

### Added
- sb_media_upload giờ yêu cầu chính nền tảng tải nguồn URL trước (`POST /api/media/{siteId}/from-url`) rồi mới lùi về cách cũ là tải xuống rồi upload lại, nên file chỉ đi một chặng mạng thay vì hai, và content type được lấy từ câu trả lời của chính nguồn thay vì đoán từ header hay phần mở rộng.

### Changed
- sb_media_upload giờ báo lỗi thay vì tìm cách lách khi nền tảng từ chối một nguồn URL với mã `remote_blocked` (địa chỉ không thuộc internet công khai, như dải private hoặc endpoint metadata của cloud), vì việc tự tải URL đó từ máy chạy server này sẽ phá vỡ lớp bảo vệ của nền tảng thay vì tuân theo nó.

### Fixed
- sb_media_upload giờ báo đúng lý do của chính nền tảng khi không tải được một nguồn URL (ví dụ "www.blender.org answered 404") thay vì thông báo chung "the platform could not read it".

## [0.23.0] - 2026-09-10

### Added
- sb_templates giờ liệt kê sáu layout dựng sẵn (hai kiểu hero, ba lợi ích, dải số liệu, dải kêu gọi hành động và FAQ) trong `built_in`, cùng với các section template đã lưu của chính site, để một trang có thể bắt đầu từ một bố cục được thiết kế thay vì tự bịa ra.
- sb_template_use giờ có thể thả một layout dựng sẵn theo id: section được soạn theo token của chính trang đích (màu chữ tiêu đề, nền nút, padding section) thay vì được copy nguyên văn, và lấy theo token theme của site, mang dạng `var(--wb-color-…)`, khi trang chưa có phong cách riêng.

## [0.22.1] - 2026-09-10

### Fixed
- sb_import và sb_import_site giờ không còn định kích thước các cột đã xếp chồng của một row đã import theo chiều cao ở mobile: basis `flex: 1 1 280px` của mỗi cột được reset về `0 1 auto` chỉ ở breakpoint mobile, nên một đoạn văn ngắn không còn bị nằm trong một khung cao cố định 280px trong khi phần còn lại của trang là khoảng trống.

## [0.22.0] - 2026-09-10

### Added
- sb_import_site giờ dựng một global section `header` dùng chung từ các trang nó đã tạo và cho mỗi trang một tham chiếu tới đó, nên sửa menu một lần là đổi trên mọi trang thay vì mỗi trang tự mang một bản riêng.
- sb_import_site nhận tham số `nav` (mặc định true) để bỏ qua header dùng chung, và báo kết quả qua `shared_header` trong output.

## [0.21.1] - 2026-09-10

### Fixed
- sb_import_site giờ giữ lại fragment (ví dụ `#community`) khi viết lại một link trỏ tới section trong cùng trang đã import, thay vì bỏ mất nó và khiến mọi link kiểu này đều trỏ về đầu trang.

## [0.21.0] - 2026-09-10

### Added
- sb_import và sb_import_site giờ phát hiện `<form>` trên trang nguồn và báo cáo qua `forms_found` (số field và nhãn) thay vì âm thầm bỏ qua, đồng thời chỉ người gọi tới `sb_store action:"form"` để dựng lại form với vocabulary field hợp lệ.

### Fixed
- sb_import_site giờ viết lại các link giữa các trang mà nó import, để menu của site mới trỏ về chính nó thay vì trỏ ngược về site nguồn đã copy, và báo cáo các link cùng origin còn trỏ ra ngoài qua `links.still_off_site` để người gọi biết cần tăng `max_pages`.

## [0.20.0] - 2026-09-10

### Added
- sb_review giờ báo gap `siteChrome` khi một site có từ hai trang trở lên mà không có global section nào, nghĩa là mỗi trang đang tự mang header và footer riêng, không có cách nào đổi menu ở một chỗ duy nhất.
- sb_review giờ báo gap `cartCount` khi có thứ mở được giỏ hàng nhưng không có element `cart-count` nào cho thấy trong giỏ có gì, vì khách thêm hàng vào giỏ chỉ thấy một toast tắt đi mà không còn dấu hiệu lâu dài nào cho thấy giỏ không rỗng.

## [0.19.0] - 2026-09-10

### Added
- sb_import và sb_import_site giờ có thể biến một `<svg>` trên trang nguồn thành element `icon`, bằng cách tra cứu tên mà trang tự sử dụng (một sprite reference, một `aria-label`, một `<title>`, một class của icon set) đối chiếu với vocabulary 3.227 icon của chính nền tảng, và bỏ qua thay vì đoán khi không có tên nào khớp.
- sb_import và sb_import_site giờ có thể biến một hoặc nhiều `<details>` liên tiếp thành một `accordion` duy nhất, mỗi `<details>` trở thành một item `accordion-content` được gắn nhãn từ `<summary>` của nó.

### Fixed
- sb_import và sb_import_site giờ không còn bỏ lỡ mọi icon `<svg>` trên trang: `tagName` báo `"svg"` bằng chữ thường, nên trước đây không bao giờ khớp với ignore list của bước capture, và việc đọc thuộc tính `class` của một element SVG qua `.className` trả về đúng chuỗi ký tự `"[object SVGAnimatedString]"` thay vì danh sách class.
- sb_import và sb_import_site giờ mở một `<details>` đang thu gọn trước khi đo, để một mục FAQ không còn bị import thành danh sách câu hỏi mà không có câu trả lời.

### Internal
- Catalog được sinh ra giờ có thêm bảng tên icon (`icons.generated.ts`, 3.227 id RemixIcon đọc từ manifest của chính nền tảng), dùng để đối chiếu với bước tra cứu icon của importer.

## [0.18.0] - 2026-09-10

### Added
- sb_import và sb_import_site giờ có thể mang theo một element `<video>`, một player nhúng YouTube, Vimeo, Google Map hoặc SoundCloud, và một divider `<hr>`, thay vì âm thầm bỏ qua mọi iframe vì không hỗ trợ.

### Fixed
- sb_import và sb_import_site giờ không còn lấy nhầm header hoặc footer điều hướng của chính site nguồn khi nó nằm trong một element bọc ngoài thay vì là con trực tiếp của `<body>`, và không còn nhầm một footer chỉ được đánh dấu bằng class CSS (không có thẻ `<footer>`) là nội dung trang.
- sb_import_site giờ không còn import cùng một trang hai lần dưới hai slug khác nhau khi trang nguồn khai báo `<link rel="canonical">` trỏ tới một URL đã có trong kế hoạch, hoặc khi sitemap/crawl liệt kê các bản dịch theo ngôn ngữ của cùng một trang (`/about`, `/en/about`, `/vi/about`); ngôn ngữ của trang nhập vào được giữ lại.
- sb_import_site giờ không còn import các trang phân trang như `/blog/page/2` thành các trang riêng.
- sb_import_site giờ tuân theo các quy tắc Disallow trong robots.txt của site khi crawl hoặc đọc sitemap, trừ URL mà người gọi đã chỉ định rõ ràng.
- sb_import và sb_import_site giờ không còn nhân đôi các mục của một list lồng nhau: một `<ul>` bên trong `<li>` trước đây bị lấy một lần trong text của mục cha và lấy lại lần nữa như một mục list riêng.
- sb_import và sb_import_site giờ bỏ qua mọi element được đánh dấu `aria-hidden="true"`, để các bản sao carousel và bản sao ẩn của menu mobile không còn bị lấy thành nội dung trùng lặp.

## [0.17.1] - 2026-09-10

### Fixed
- sb_add và sb_import giờ không còn lưu nhân đôi các con của một node lồng nhau: một batch patch bị áp dụng nhiều hơn một lần (như mọi lần ghi vẫn vậy, để kiểm tra trước khi áp thật) trước đây tự làm thay đổi chính nó ngay ở lượt đầu vì mang theo một node vừa thêm bằng tham chiếu, khiến lượt thứ hai chèn lại các con vào một node đã sẵn có chúng.
- sb_import và sb_import_site giờ giới hạn một row được làm phẳng ở tối đa 12 cột và coi container dạng grid là tự xuống dòng thay vì nằm trên một hàng, để một trang có content wrapper là CSS grid (chẳng hạn một trang tài liệu kỹ thuật) không còn bị import thành một row hàng trăm cột mỏng dính.
- sb_import và sb_import_site giờ lấy một khối `<pre>`/`<code>` thành một node duy nhất thay vì một node cho mỗi `<span>` tô cú pháp, để một đoạn code không còn bị vỡ thành hàng chục mảnh một-token-một-node.

## [0.17.0] - 2026-09-10

### Added
- sb_import_site giờ đọc toàn bộ một site từ một URL — ưu tiên sitemap của chính nhà xuất bản, chỉ crawl link có giới hạn khi không có sitemap — rồi tạo và điền một draft page ở đây cho từng trang tìm được, thay cho vòng lặp thủ công gọi sb_import từng trang một.
- sb_import_site giờ báo cáo mọi tiền tố đường dẫn lặp lại (như `/products/{slug}`) là một template gắn với nền tảng trước khi tạo bất cứ gì, vì import các URL đó thành trang tĩnh sẽ tạo ra một catalogue mà không gì có thể mua được.
- sb_import_site giờ xem trước từng trang sẽ nằm ở đâu, gồm cả URL nào sẽ gộp vào trang chủ hiện có của site và slug nào đã bị chiếm, rồi bỏ qua trang có slug trùng thay vì để nền tảng âm thầm đổi tên nó.

### Fixed
- sb_import và sb_import_site giờ chèn nội dung import vào giữa các band, trước global footer đầu tiên, thay vì nối vào cuối trang, vì việc nối vào cuối trước đây phá vỡ quy tắc thứ tự band của nền tảng trên mọi trang có global footer.

## [0.16.1] - 2026-09-10

### Fixed
- sb_add, sb_set, sb_move, sb_remove, sb_duplicate, sb_event và sb_bind giờ đánh giá một lần ghi trên một bản sao tạm của trang trước khi áp dụng thật, để một lần save bị nền tảng từ chối không bao giờ được áp vào draft hay phát ra cho một phiên live đang xem; trước đây node bị từ chối vẫn ở lại trong document và mọi lệnh sau đó đều bị kiểm tra dựa trên một tree mà người gọi chưa từng yêu cầu, lặp lại cùng một lời phàn nàn về một id mà họ chưa từng gõ. Một lần ghi vẫn chỉ bị từ chối vì vấn đề do chính nó gây ra, không phải vì hư hỏng trang đã có sẵn từ trước khi phiên làm việc mở nó.
- sb_import_page giờ dựng toàn bộ các section trong một lượt import trên một bản sao và commit chúng trong một lần save duy nhất, để một lần từ chối giữa chừng không còn để lại một trang import dở dang mà không cách nào biết những section nào đã vào được.

## [0.16.0] - 2026-09-10

### Added
- sb_traits_for giờ trả về một khối `translatable` nêu tên những special nào của element có thể an toàn để một bản dịch ghi đè, và những special riêng của nó không bao giờ được dịch, vì dịch một special không phải nội dung (một `name` icon lucide, một URL `src`, một id registry `filterSource`) không làm trang xấu đi, mà làm hỏng hẳn phần render.
- sb_api_find và sb_api_call giờ đính kèm một call sheet `translation_fields` vào mọi operation `/translations`, liệt kê các cột có thể dịch cho từng loại entity và trỏ tới sb_traits_for để lấy vocabulary riêng theo từng element cho entity `node`, vì trước đây mọi route translations đều đã gọi được mà không có cách nào biết field nào an toàn để gửi.
- sb_set giờ cảnh báo một lần cho mỗi loại node khi một config key thuộc field-skin (`payCardBg`, `choice*`, `slot*`, `file*`, và phần còn lại trong vocabulary 55 key) được ghi trên một form node mà renderer của nó không đọc key đó, nêu tên field node thực sự render nó, vì việc ghi này vẫn được lưu, save và publish nhưng không được render ở đâu cả.

### Internal
- Catalog được sinh ra giờ có thêm bảng translations (`translations.generated.ts`, 141 special có thể dịch trên 58 element, 156 key được phân loại không bao giờ dịch, 12 loại entity cùng các cột của chúng) và bảng field-skin (`fieldskin.generated.ts`), cả hai đều được đối chiếu chéo lúc codegen với chính các registry của nền tảng thay vì giữ thủ công.

## [0.15.0] - 2026-09-10

### Added
- sb_set giờ ghi một config key mà renderer `html.go` của trang chỉ đọc ở base (13 key, gồm cả trục dữ liệu của repeater `datasetSource`, `kind`, `collectionId`, `collectionType`) xuống base thay vì breakpoint hiện tại, và báo cáo việc chuyển này là `base_only`, vì trước đây ghi theo breakpoint lên một trong các key này chỉ cập nhật canvas của editor rồi âm thầm biến mất khi publish.
- sb_traits_for giờ trả về `config_values` cho các config key mà renderer của nền tảng coi một giá trị không nhận diện được là một cách viết khác (alias) thay vì báo lỗi, liệt kê các giá trị hợp lệ và alias của chúng (`category` là một cách viết khác của `collection`, chẳng hạn), vì trước đây một repeater đặt giá trị nghe hợp lý như "bestseller" sẽ publish và render toàn bộ catalogue dưới một tiêu đề sai mà không báo lỗi ở đâu cả.
- sb_set giờ cảnh báo một lần cho mỗi cặp config key/giá trị khi một lần ghi đặt một trong các giá trị config này thành thứ mà renderer không nhận diện được.
- sb_node_read giờ trả về một khối `preset` nêu tên theme preset mà một node dùng để vẽ, các giá trị màu và thuộc tính khác của nó với mọi chuỗi var() đã được làm phẳng, cùng những key mà node đã override, khép lại khoảng trống ở chín loại element (gồm icon, button, heading, text, image) mà giao diện mặc định của chúng giờ nằm trong một theme preset của site chứ không phải trong style riêng của node, và trước đây đọc lại không thấy màu nào trên một trang rõ ràng đang tô màu đó.
- sb_set giờ cảnh báo một lần cho mỗi theme preset khi một lần ghi style thuần sắp làm một node tách khỏi preset đó vĩnh viễn, vì giá trị riêng của node từ đó sẽ luôn thắng preset ở mọi lần đổi bảng màu sau này.
- sb_add giờ trả về một ghi chú `inert` khi một subtree chứa locale-switcher (vẽ ra một chip ngôn ngữ giả và không chuyển đổi gì cả khi site có dưới hai locale được cấu hình) hoặc breadcrumb (nhãn "Home" ở gốc có thể chỉnh sửa và mặc định là tiếng Anh), vì cả hai element đều hiển thị thuyết phục trong khi không được nối với gì cả, theo cách mà cả sb_review lẫn sb_look đều không thể phát hiện sau khi đã thêm.
- sb_page_create giờ gieo sẵn nội dung cho một loại trang store (product, category, search, blog, post, complete) bằng đúng document mà editor của nền tảng đưa cho merchant — một trang product sẽ có sẵn cả buy box, bao gồm cả binding `add_to_cart` — thay vì một trang trống; truyền `seed:false` để có trang trống, và `locale`/`headline` để chọn câu cảm ơn của trang hoàn tất đơn hàng.
- npm run codegen và npm run codegen:check giờ cảnh báo (không làm fail) khi một route được annotate trong code server của nền tảng nhưng lại vắng mặt trong swagger.json, nêu tên các route còn thiếu, vì khoảng trống này không thể khắc phục bằng cách regenerate bất cứ thứ gì trong repo này.

### Fixed
- Catalog element và operation được làm mới theo đúng bản `8e40bbab` của nền tảng: năm relation-slot operation (tạo/sửa/xoá kệ hàng tuyển chọn và cả hai endpoint picks) trước đây có thể gọi được nhưng dùng chung một annotation với endpoint danh sách, giờ được ghi tài liệu riêng; và toàn bộ bề mặt cấu hình của trợ lý chat AI (`GET /api/chat-providers`, `GET/PUT/DELETE /api/sites/{siteId}/chat-settings`) lần đầu tiên được ghi tài liệu; catalog giờ bao phủ 495 operation, 166 trong số 216 write operation có shape body request.

### Internal
- Catalog được sinh ra giờ có thêm bảng seed trang store (`storepages.generated.ts`) và bảng theme preset (`theme.generated.ts`), cả hai được tạo ra bằng cách gọi trực tiếp các hàm dựng seed và theme preset của chính nền tảng thay vì sao chép kết quả của chúng, để lần platform thay đổi tiếp theo ở một trong hai chỗ đó tự động được phản ánh vào lần codegen kế tiếp của server này.

## [0.14.1] - 2026-09-09

### Added
- Catalog element được làm mới lên 111 element, thêm `rating-stars` (vẽ điểm số dạng năm ngôi sao bằng icon) và `chat-widget` (một trợ lý AI mà merchant tự cấu hình bằng key của họ), cả hai đều dùng được ngay qua sb_catalog_search, sb_traits_for và sb_add mà không cần thêm code nào ở đây.

### Fixed
- npm run codegen:check giờ cũng từ chối một checkout web_builder mà HEAD của nó không nằm trong bất kỳ remote branch nào, vì một worktree tách rời trỏ tới một commit local chưa từng push trước đây đã vượt qua mọi kiểm tra trước đó và tạo ra một catalog mô tả một element mà không deployment nào thực sự có; một repo không có remote nào thì không báo gì thay vì từ chối, vì không có gì để đo containment.

## [0.14.0] - 2026-09-09

### Added
- sb_review giờ báo cáo `categoryScope` khi một store có nhiều hơn một product category mà không category nào được link tới một page riêng, vì khi đó `/collections/{slug}` sẽ rơi về default template của loại category cho mọi category, và không có gì trên template dùng chung đó thu hẹp product feed theo category trong URL, nên khách hàng sẽ thấy toàn bộ catalogue (hoặc sản phẩm của category khác) dù mở category nào; finding nêu rõ cách khắc phục — mỗi category một page riêng với repeater đặt `{ "collectionType": "collection", "collectionId": "<id category>" }`, liên kết bằng `sb_api_call post:/api/sites/{siteId}/page-links/bulk`.

## [0.13.1] - 2026-09-09

### Fixed
- Việc dựng checkout của sb_store giờ tự gieo một event `form:success` đưa khách hàng tới `/checkout/complete`, vì `settings.afterSubmit.action = "redirect"` của chính form record được API lưu lại nhưng nền tảng không mang nó đi đâu cả, khiến một đơn hàng đã hoàn tất vẫn ở lại trang checkout với mọi tổng giỏ hàng hiện 0.
- sb_review giờ báo cáo `order_goes_nowhere` cho một trang có dáng checkout (có form và có cart total) mà form của nó không có event `form:success` nào điều hướng đi, nêu rõ lệnh sb_event để khắc phục.

## [0.13.0] - 2026-09-09

### Added
- sb_set giờ hỗ trợ `specials.hoverHostDepth` khi ghi `state:"parentHover"`, cho phép một rule hover-cha hangs off bất kỳ ancestor box nào (đánh số từ 1, gần nhất trước) thay vì luôn luôn là parent trực tiếp của node, và trả về box mà nó thực sự hangs off, các ancestor rộng hơn đang có sẵn, cùng thông báo khi một depth vượt quá độ dài chuỗi bị clamp về box ngoài cùng.
- Catalog element được làm mới lên 109 element, thêm `cart-count` và tùy chọn `hoverSwapImage` trên `product-image-feature` (hiện ảnh gallery kế tiếp khi trỏ chuột vào, mặc định tắt).

## [0.12.0] - 2026-09-09

### Added
- npm run codegen:check giờ cũng từ chối một checkout mà HEAD của nó mang các commit chạm vào những thư mục mà nó đọc (schema/src, editor/src, server/render, server/docs) mà nhánh upstream không có, nêu tên các commit đó; việc chỉ kiểm tra thay đổi chưa commit từng bị qua mặt một lần, bởi một tính năng đã được commit ở local nhưng chưa từng push, khiến working tree trông sạch trong khi catalog mà nó tạo ra lại đi trước mọi nền tảng đã triển khai. Một worktree tách rời checkout tại origin/main không có upstream nên được miễn kiểm tra này, đúng như cách mà chính kiểm tra này khuyến nghị; `--dirty` vẫn cho phép ghi đè.

### Fixed
- Catalog request-shape được sinh ra giờ bao phủ thêm ba write operation mà trình phân tích handler trước đây bỏ sót hoặc gán sai: `roles/{roleId}` (một case arm liệt kê nhiều phương thức HTTP cùng lúc), `products/{productId}/categories` (một dispatcher định tuyến theo một đoạn path cố định thay vì theo method), và `sites/{siteId}/org` (một khối doc comment dùng chung cho hai handler liền kề được khai báo theo thứ tự ngược lại, giờ được gán theo đúng tên mà nó mở đầu). 162 trong số 276 write operation giờ đã có shape, tăng từ 157, nhờ đó sb_api_call và sb_undo có thể thao tác trên cả ba mà không cần đoán body.

## [0.11.3] - 2026-09-09

### Fixed
- sb_set giờ chỉ nói ghi chú định tuyến hover một lần cho mỗi loại element trong mỗi tiến trình thay vì một lần cho mỗi node, vì việc sửa mọi nút button trên một trang trong cùng một batch trước đây trả về mười bản sao của cùng một đoạn văn 300 ký tự; một loại element khác vẫn nhận được ghi chú riêng của nó, vì nó nói một điều khác.

## [0.11.2] - 2026-09-09

### Fixed
- Khi sb_set định tuyến một lần ghi hover tới nơi lưu cũ của element (ví dụ `button`), giờ nó cũng xoá luôn mọi giá trị còn sót trong slot `states.hover` không ai đọc, ngay trong cùng một lệnh — thay vì để lại chúng cho sb_review tiếp tục báo là `hover_dead`; thông báo của chính finding này trước đây nêu `unset` là cách xoá, nhưng `unset` cũng không thể chạm tới nơi lưu cũ đó, khiến cách sửa được ghi ra là không thể thực hiện được.

## [0.11.1] - 2026-09-09

### Added
- sb_review giờ báo cáo `hover_dead` cho một node mà element của nó lưu hover state ở nơi cũ mà chính renderer của nó đọc, thay vì slot `states.hover` phổ quát — ví dụ như `button` — và nêu rõ lệnh sb_set để chuyển giá trị tới đúng nơi sẽ thực sự hiển thị.
- npm run codegen giờ từ chối chạy trên một checkout web_builder có thay đổi chưa commit trong các thư mục mà nó đọc (schema/src, editor/src, server/render, server/docs), nêu tên các file bẩn thay vì âm thầm đưa công việc dở dang của một phiên làm việc đồng thời vào catalog đã commit; `--dirty` cho phép ghi đè khi bạn tự tạo ra thay đổi đang dở dang đó.

### Fixed
- Catalog element được sinh lại từ một ref đã commit, loại bỏ một element `cart-count` và chủ sở hữu satellite của nó vốn đã lọt vào từ thay đổi nền tảng chưa commit của một phiên làm việc khác; catalog trở lại 108 element.

## [0.11.0] - 2026-09-09

### Added
- `state:"hover"` của sb_set giờ định tuyến mỗi lần ghi tới đúng nơi mà renderer của element đó thực sự đọc, vì bộ biên dịch hover phổ quát của nền tảng chủ động đứng ngoài đối với mười hai loại element tự khai báo biến thể Hover riêng; một lần ghi trên `button` giờ vào `config.stateHover` (dạng phẳng, chỉ ở base) thay vì slot `states.hover` không ai đọc, và kết quả trả về cho biết giá trị đã đi vào đâu để người gọi đọc lại node không bị bất ngờ.
- sb_set từ chối ghi `state:"parentHover"` trên một node không có "hộp" nào để dựa vào — một satellite, một con trực tiếp của root trang, hoặc một node mồ côi — nêu rõ lý do thay vì lưu một rule mà nền tảng sẽ không bao giờ khớp.
- sb_set từ chối `config.revealOnHover` trên một node không có hộp như vậy vì cùng lý do, vì nền tảng sẽ không phát ra cả hai nửa của hiệu ứng reveal nếu thiếu nó, khiến phần tử đơn giản là luôn hiển thị.
- sb_set giờ dịch `hidden: true` dưới một hover state thành `display: none`, và từ chối mọi config key khác hoặc giá trị `false`, khớp với đúng quy tắc đã áp dụng cho trạng thái `stuck`.
- sb_set cảnh báo khi một lần ghi nhắm vào hover state của `product-image-list`: meta của nó hứa hẹn `states.hover`, nhưng đo được vào ngày 2026-09-09 thì chưa có gì trong nền tảng biên dịch nó cả, nên override vẫn được lưu đúng chỗ meta quy định và sẽ bắt đầu hiển thị khi nền tảng khắc phục xong khoảng trống này.

## [0.10.0] - 2026-09-09

### Added
- sb_set giờ nhận `unset`, một mảng tên key cần xoá khỏi đúng slot mà một lần ghi sẽ nhắm tới — base, một breakpoint, hoặc một trong hai nơi lưu của một state — nhờ đó mọi finding nêu "xoá override đi" làm cách sửa giờ có công cụ để thực sự làm điều đó. `keys` giờ có thể bỏ qua khi `unset` đã làm phần việc, và một lần xoá thuần tuý được miễn khỏi kiểm tra sticky-host để nó có thể sửa một finding `stuck_no_host` thay vì bị chính kiểm tra đó từ chối.

### Fixed
- Kiểm tra `stuck_no_host` của sb_review giờ đếm số key bên trong slot trạng thái stuck thay vì chỉ kiểm tra slot có tồn tại hay không, khớp với `HasStuckOverrides` của chính nền tảng; một slot rỗng (trạng thái mà một lần sửa bằng `unset` để lại) không còn tiếp tục báo cáo finding mà nó vừa được dùng để khắc phục.

## [0.9.2] - 2026-09-09

### Added
- sb_look giờ báo cáo `stuck_note` một lần mỗi tiến trình khi trang có ghim một phần tử (`position: sticky` hoặc `fixed`), giải thích rằng một ảnh chụp màn hình không thể cho biết phần tử đó có thực sự bị "stuck" hay không, và chỉ ra một trình duyệt server (Playwright MCP hoặc Chrome DevTools MCP) để cuộn trang và kiểm tra class `wb-stuck`.

### Internal
- docs/tools.md và skill sbuilder-site-design giờ ghi lại server MCP nào (Figma, Google Stitch, Chrome DevTools, Playwright) trả lời câu hỏi nào, bên cạnh sb_look, bao quát sáu trường hợp mà chỉ riêng ảnh chụp màn hình không thể trả lời: một header sticky có thực sự ghim hay không, một style "không được áp dụng", nút bấm mở giỏ hàng, việc submit checkout, xem trước một template entity với dữ liệu thật, và độ ổn định bố cục (CLS).

## [0.9.1] - 2026-09-09

### Fixed
- sb_set giờ từ chối ghi `config.stuckAfter` nếu giá trị sẽ bị renderer âm thầm bỏ qua — số âm, không hữu hạn, rỗng, hoặc được đặt trên một node không thể ghim — thay vì lưu, save rồi publish một ngưỡng mà runtime island không bao giờ đọc và lặng lẽ quay về đáp án tự động của nó.

## [0.9.0] - 2026-09-08

### Added
- Tham số `state` của sb_set giờ nhận `"stuck"`, trạng thái mà một phần tử được ghim (`position: sticky` hoặc `fixed`) mang khi runtime island của nền tảng đánh dấu nó là stuck; sb_set sẽ từ chối ghi khi không có node nào — bản thân node hay bất kỳ tổ tiên nào — có thể ghim được, vì khi đó renderer sẽ không biên dịch rule nào cả và override sẽ bị lưu, publish rồi không bao giờ được vẽ ra.
- sb_set giờ tự gieo `top`/`zIndex` khi ghi `position: sticky`, khớp với những gì editor của chính nền tảng gieo sẵn, vì một header được ghim mà không có z-index sẽ bị nội dung phía sau vẽ đè lên ngay khi cuộn qua.
- sb_set giờ cảnh báo (cả ở dry_run lẫn lần ghi thật) khi một node sticky nằm trong một tổ tiên có overflow cắt nó, vì sticky phân giải theo tổ tiên có thể cuộn gần nhất, và một tổ tiên cắt nội dung sẽ âm thầm vô hiệu hóa việc ghim.
- sb_review giờ báo cáo `stuck_no_host` cho một override trạng thái `stuck` mà không có node ghim nào ở chính nó hay tổ tiên, và `sticky_blocked` cho một node sticky bị tổ tiên có overflow vô hiệu hóa, để một document đi đến một trong hai trạng thái này qua import, template, hoặc một chỉnh sửa sau đó vẫn bị phát hiện dù đã bỏ qua được các kiểm tra lúc ghi của sb_set.
- sb_import giờ mang theo thuộc tính ghim `sticky`/`fixed` của một section nguồn sang node được import, kèm theo đúng các giá trị gieo về offset và thứ tự layer mà sb_set ghi, vì một section được ghim để luôn hiển thị là một quyết định bố cục khác với một section cuộn trôi đi.

### Fixed
- sb_media_upload từ `url` không còn thất bại với mọi loại ảnh và video; trước đây lần upload được gửi đi mà không khai báo content type, khiến nền tảng coi đó không phải ảnh cũng không phải video, nên nó từ chối cả một file PNG bình thường với thông báo nêu sai nguyên nhân. Giờ đây content-type khai báo của nguồn được dùng khi nó xác định đúng loại file, và phần mở rộng của tên file được dùng khi không xác định được.
- sb_import không còn làm mất chữ của một liên kết khi liên kết đó bọc markup (như `<a><span>Docs</span></a>`) mà nội dung bên trong không import được gì; giờ nó giữ lại chính chữ của liên kết thay vì import ra không có gì cho nó.

### Internal
- Catalog element được tạo lại dựa trên một bản checkout hiện tại của nền tảng: `dataset-block` và `list-dataset` giờ mang một content tip cảnh báo rằng một node dataset bên trong repeater phải bind theo đúng `config.datasetSource` của chính nó, chứ không phải theo mặc định của element.

## [0.8.0] - 2026-09-08

### Added
- Tham số `spec` của sb_add giờ nhận `responsive` trên bất kỳ node nào, cho phép gieo các override style và config theo từng breakpoint ngay lúc tạo node, thay vì phải gọi thêm sb_set cho mỗi giá trị responsive; nó merge đè lên các giá trị responsive mặc định mà chính element đã gieo sẵn theo từng namespace, nên việc gieo một style cho mobile sẽ không làm mất config mobile riêng của element.
- sb_import nhận max_nodes (mặc định 300), một giới hạn duy nhất cho toàn bộ lần import; nó thay thế giới hạn theo từng section cũ, vốn âm thầm trở thành giới hạn thực tế trên một trang mà `<body>` chỉ có một phần tử con cấp cao nhất, và số lượng bị bỏ qua giờ được báo cáo cả ở lần chạy thật, không chỉ ở dry run.
- sb_import giờ giữ lại cách bố trí của trang nguồn: một container thực sự sắp xếp các phần tử con bằng flex hoặc grid sẽ trở thành một row thật, tự động xếp chồng ở mobile, thay vì mọi section đều bị làm phẳng thành một cột dọc.

### Fixed
- sb_import giờ lấy text từ bất kỳ phần tử nào chứa nó, không chỉ `<p>` và `<blockquote>`, vì phần lớn nội dung trên web không dùng thẻ paragraph; một trang dùng layout bảng hoặc trang dùng utility-CSS trước đây bị import mà không lấy được chữ nào.
- Cơ chế fallback khi không có kết quả của sb_import giờ thử lại với `<main>` của trang bất cứ khi nào các section tìm được không tạo ra nội dung nào, thay vì chỉ thử lại khi không tìm được section ứng viên nào ngay từ đầu.
- sb_import giờ giữ lại một liên kết nội dung không được "tô" thay vì bỏ nó đi, lấy nó thành một button kiểu link phẳng thay vì chỉ lấy những liên kết đã trông giống một call-to-action; một button được "tô" vẫn cần có màu nền hoặc viền có độ dày thật, nên các viền reset độ dày bằng 0 của một trang dùng Tailwind không còn bị nhầm là một call-to-action nữa.
- sb_import không còn import header và footer cấp trang của trang nguồn, vì trang đích đã có sẵn header/footer riêng dưới dạng global dùng chung; một `<header>` nằm lồng bên trong một section (dạng hero) vẫn được giữ lại.

## [0.7.2] - 2026-09-08

### Fixed
- sb_import không còn xếp một liên kết block-level ngắn vào loại button; trước đây rule chỉ dừng ở "không phải inline", nên danh sách liên kết điều hướng trong sidebar tài liệu bị trả về thành hàng chục button. Giờ một call-to-action thật phải được "tô" bằng màu nền hoặc viền, và viền chỉ được tính khi có độ dày, vì một trang dựng bằng Tailwind đặt `border-style: solid; border-width: 0` trên mọi phần tử.
- Bước capture trang của sb_import không còn chờ cố định 600ms trước khi đọc trang; giờ nó dùng lại chính cơ chế chờ ổn định (settle) của sb_look, chờ đến khi trang thực sự ngừng thay đổi thay vì một khoảng chờ cố định vừa quá dài với trang tĩnh vừa quá ngắn với trang tự dựng bằng script.

## [0.7.1] - 2026-09-08

### Added
- sb_import nhận max_images (mặc định 24), giới hạn số ảnh nó tải lên từ trang được import, vì mỗi ảnh là một lần upload thật và một dạng trang như tường tài trợ có thể chứa hàng chục ảnh trong một lần gọi tool.

### Fixed
- sb_import không còn nhân đôi nội dung nằm trong một section lồng nhau; trước đây nó khớp với mọi `<section>` trên trang, nên một band bên ngoài và các band lồng bên trong nó đều bị lấy, khiến nội dung bên trong xuất hiện hai lần. Giờ chỉ section trong cùng khớp được giữ lại, vì section ngoài cùng cũng là một ứng viên và giữ nó sẽ làm cả trang chỉ còn một band.

## [0.7.0] - 2026-09-08

### Added
- sb_import đọc bất kỳ URL công khai nào và thêm cấu trúc, nội dung của nó vào trang đang mở dưới dạng các element thật — section, heading, text, image, button, list — được khoác token của chính trang đó (màu và độ đậm lấy từ heading đầu tiên, màu và cỡ chữ lấy từ dòng văn bản đầu tiên, màu nền và bo góc lấy từ nút không trong suốt đầu tiên) thay vì nhúng nguyên markup của nguồn. Một ảnh được giới hạn kích thước ở cả hai chiều thay vì chỉ giới hạn chiều rộng, vì một SVG không có kích thước pixel nội tại nên nếu không sẽ kéo dài cả một section thành hàng nghìn pixel khoảng trắng; mỗi ảnh được tải lên thư viện media của chính site, giữ nguyên URL gốc nếu upload thất bại, và một lỗi upload được báo cáo theo nhóm và đếm theo lý do thay vì chỉ là một con số trần trụi. dry_run (mặc định) trả về những gì tìm thấy trước khi thêm bất cứ thứ gì.
- npm run codegen:check chạy trình sinh catalog dựa trên một ref đã commit của nền tảng và không ghi gì cả, thoát với mã 1 và nêu tên mọi file sẽ thay đổi, để một catalog cũ được phát hiện trước khi một tool bắt đầu mô tả một element hay operation mà nền tảng không còn nữa.

### Changed
- Catalog element và API được tạo lại: thêm element bundle-items cùng các trường kind, bundlePricing, bundleValue và bundleItems trên một sản phẩm, cùng một loạt operation cho relation-slot và lệnh làm phẳng chuỗi storefront; trần token budget của sb_api_find được nâng lên 3.500 để chứa call sheet sản phẩm lớn hơn.

### Fixed
- sb_look giờ có thể chụp được một node có box nằm dưới khoảng 900px đầu tiên của trang; trước đây một yêu cầu clip chỉ chạy trên viewport và thất bại với lỗi "Clipped area is either empty or outside the resulting image" của Playwright với bất kỳ node nào nằm xa hơn, và giờ nó chụp toàn trang trước để tọa độ clip khớp bất kể node nằm ở đâu.

## [0.6.0] - 2026-09-08

### Added
- sb_store giờ nhận action:"form" bên cạnh action:"checkout", gieo bất kỳ template nào trong 17 template form của nền tảng (contact, subscribe, order, address, consult, booking, stay, feedback, event, quote, apply, và năm form xác thực login, register, forgot, verify, reset) cùng field document riêng của nó, thay vì trước đây server này chỉ dựng được đúng order form của checkout; nó tạo form, PUT lại nguyên vẹn (nếu không thì một lần tạo đơn thuần sẽ bị âm thầm đổi tên và chuyển thành custom), rồi lưu field document của template, và xoá lại form nếu một trong hai lệnh ghi đó thất bại. Nó không tạo trang, vì đặt form login ở đâu là quyết định thiết kế — hãy đặt form bằng sb_add rồi trỏ specials.formId vào id được trả về.

### Fixed
- sb_review không còn báo cáo empty_container trên node tham chiếu của một global section hay app block, vì một trang lưu header hoặc footer dùng chung dưới dạng node rỗng gắn cờ globalRef hoặc appBlockRef mà nền tảng sẽ ghép bản gốc vào khi đọc; cách sửa mà finding này từng nêu ra — thêm gì đó vào bên trong — sẽ bị lần lưu kế tiếp phân rã mất ngay.

## [0.5.0] - 2026-09-08

### Added
- sb_review giờ báo cáo default_seed_copy khi một node vệ tinh ở trạng thái rỗng vẫn còn mang seed text tiếng Anh của nền tảng, chẳng hạn trạng thái rỗng của một repeater ghi "No products yet" — trước đây không khớp với rule nào nên review vẫn báo sạch.
- sb_review giờ báo cáo form_fields_flush khi một form, form-segment hoặc form-step-nav xếp các field mà không có gap, khiến mỗi label đọc như thể thuộc về control phía trên nó.
- CLI cài đặt giờ nhận --site-name, khớp với flag mà dòng lệnh cài đặt của chính Agent app trên nền tảng đã thêm vào; giá trị này đi kèm dưới dạng SB_SITE_NAME cùng với site id, và sb_connect báo cáo lại giá trị này để một session có thể hiển thị tên cửa hàng thay vì id.
- Một dry run của CLI cài đặt giờ báo cáo kết quả xem trước và exit code riêng, thay vì dùng chung dấu hiệu thất bại và exit code của một lần cài đặt thật.
- sb_api_call giờ fallback các path parameter {siteId} và {siteID} về SB_SITE trên toàn bộ 289 operation có tên site, khớp với cách fallback mà mọi tool khác đã áp dụng qua siteFor(); một tham số được truyền rõ ràng vẫn được ưu tiên.

### Fixed
- Tham số state của sb_set giờ ghi đúng vào vị trí mà cascade của nền tảng thực sự đọc: node.states[state] ở base, node.responsive[breakpoint].states[state] theo từng breakpoint. Trước đây nó ghi vào một đường dẫn không ai đọc, và base:true kết hợp với state:"hover" ghi thẳng giá trị hover vào style thường, khiến node mang màu hover vĩnh viễn mà không hề có trạng thái hover.
- sb_set giờ từ chối tham số state trên specials thay vì âm thầm bỏ qua, vì nội dung và identity không thay đổi theo trạng thái tương tác.
- sb_review giờ đi vào cả các node vệ tinh (trạng thái rỗng của repeater, skin của một variant option, các nút của quantity stepper, skin của một mục menu hoặc tab), nên các finding bên trong chúng được báo cáo thay vì vô hình với mọi check.
- sb_review và sb_set giờ báo cáo một chỉnh sửa có phạm vi toàn site đúng như bản chất của nó: thay đổi một node bên trong phần thân của một global section, hoặc bên trong một overlay của site như cart drawer, giờ được gắn cờ thay vì đọc như một chỉnh sửa cục bộ trên trang.
- sb_look giờ mở một overlay đang đóng (như cart drawer) trước khi đo, nên một node_id nằm bên trong overlay đó giờ có thể được chụp ảnh, thay vì thất bại với lỗi clip không nêu rõ overlay hay lý do.
- preview_note của sb_look không còn khẳng định rằng bản xem trước bản nháp render trạng thái rỗng của mọi repeater; bản xem trước bản nháp truyền dữ liệu cửa hàng thật giống như một trang đã publish, và ghi chú giờ mô tả đúng lưu ý thực sự — đó là một entity template xem trước sẽ không có gì được bind.

## [0.4.4] - 2026-09-08

### Added
- sb_api_find giờ trả về body_shape cho 158 trong tổng số 212 write operation của nền tảng, đọc trực tiếp từ handler Go giải mã từng body thay vì chỉ 46 operation mà swagger.json mô tả, và mở rộng thêm một cấp cho struct lồng nhau (như variants của một sản phẩm, nơi giá thực sự nằm ở đó) thay vì dừng lại ở tên kiểu.
- sb_store chạy bốn lượt ghi theo đúng thứ tự cố định mà một checkout hoạt động cần — tạo order form, lưu lại nguyên vẹn với giỏ hàng làm nguồn, điền các phương thức thanh toán và tùy chọn giao hàng thật của cửa hàng, rồi tạo và publish một trang kiểu checkout — vì tự dựng bằng tay mà bỏ sót một bước sẽ cho ra nút Checkout luôn trả về 404. dry_run (mặc định) trả về plan theo đúng thứ tự cùng payment_methods/delivery_options mà form sẽ mang; khi thực thi sẽ trả về form_id, page_id, slug và published.
- sb_undo khôi phục lại thứ mà một PUT qua sb_api_call vừa ghi đè, vì nền tảng không có lịch sử, phiên bản hay khôi phục cho trang, form hay settings; sb_api_call giờ đọc đối tượng của một PUT qua GET tương ứng trước khi ghi, để có thứ mà khôi phục lại.

### Fixed
- Gap checkoutPage của sb_review giờ trỏ tới action checkout của sb_store thay vì một cách sửa chỉ tạo trang kiểu checkout, vốn không có order form gắn với giỏ hàng nên không nhận được đơn hàng nào.
- Việc redact một bản xem trước request (dùng bởi sb_api_call và sb_undo) giờ khớp với các tên trường credential có nguồn gốc từ nền tảng như accessKey, apiKey, clientSecret, hashSecret, webhookSecret, orderToken và signature, chứ không chỉ khớp chính xác "secret", vì body mà sb_undo phản chiếu lại đến từ vocabulary của nền tảng chứ không phải của caller.

## [0.4.3] - 2026-09-08

### Changed
- sb_look và mọi lần lưu khác giờ không còn ghi lại một document không đổi lên nền tảng, vì một vòng lặp thị giác thường "xem" nhiều hơn hẳn số lần "sửa", và một lần lưu không thay đổi gì vẫn tốn một round trip và làm tăng revision của mọi bản gốc dùng chung mà trang đó mang theo; lần lưu giờ sẽ dừng sớm khi revision của document khớp với revision đã lưu gần nhất.
- sb_look bỏ qua bước duyệt cuộn để chờ ảnh lazy khi trang không có phần tử nào mang loading="lazy", thay vì luôn tốn ~60ms cuộn dù trang không có gì bên dưới màn hình cần ổn định.
- Catalog API được tạo lại: 481 operation (tăng từ 456), khôi phục 25 route merchant trước đây chỉ được ghi trong comment route-map và không thể gọi qua sb_api_call, bao gồm các route chi tiết của article và blog-category, các phần section/lesson/product-link/lượt đăng ký của một khóa học, một integration, và các site template.
- Một số nhãn trait của order-receipt được rút gọn (receipt_number_label, receipt_placed_label, receipt_status_label, receipt_items_label, receipt_total_label, receipt_due_label, receipt_unavailable_text), ví dụ "Order number label" thành "Order number".

## [0.4.2] - 2026-09-08

### Changed
- sb_look giờ chờ trang ngừng thay đổi (dùng MutationObserver, 250 ms yên tĩnh / giới hạn 2000 ms) thay vì chờ timeout networkidle mà cart island liên tục polling và các kiểm tra session của storefront không bao giờ thỏa mãn được, rút ngắn một lần chụp điển hình từ ~3.2s xuống dưới 1s, đồng thời vẫn chụp ảnh một trang không bao giờ ổn định thay vì giữ mãi không chụp.

## [0.4.1] - 2026-09-08

### Fixed
- sb_review giờ báo cáo các finding bên trong cart drawer và các overlay khác của site, gắn cờ overlay: true, thay vì âm thầm bỏ qua chúng vì cho rằng một overlay không phải trách nhiệm của trang; thông báo review giải thích rằng một finding có overlay: true được sửa theo cùng cách nhưng có phạm vi toàn site, nên chỉ cần sửa một lần.
- path_params của sb_api_call giờ khớp tên tham số không phân biệt hoa thường như một phương án dự phòng, nên một lời gọi dùng cách viết phổ biến siteId không còn thất bại với 8 operation viết là siteID; một khớp chính xác vẫn được ưu tiên và một tham số thực sự thiếu vẫn bị từ chối.

## [0.4.0] - 2026-09-08

### Added
- sb_review giờ báo cáo gap catalogue khi site chưa có sản phẩm active nào, vì mọi repeater trên site sẽ render trạng thái rỗng và product template không bind vào đâu cả trên một cửa hàng vốn báo cáo là đã sẵn sàng.
- sb_review giờ báo cáo cùng gap catalogue khi mọi sản phẩm active đều có giá bằng không, vì một sản phẩm giá 0 vẫn render, vẫn thêm được vào giỏ hàng và tổng đơn hàng bằng không.

## [0.3.0] - 2026-09-08

### Added
- sb_event giờ có thể gán một click action lên bất kỳ node nào (như open_cart), với danh sách hành động hợp lệ cho từng element đọc từ catalog; một hành động mua hàng bị từ chối ở đây và được chỉ sang sb_bind thay vì âm thầm chấp nhận mà không làm gì.
- sb_bind nhận tham số action, nên giờ đã có thể tạo được nút mua hàng: binding ghi id cố định bind-product-action và lưu buy_now dưới dạng dynamic_checkout của chính document — đây là thứ mà renderer đọc để quyết định một nút có phải nút mua hàng hay không.
- sb_outline giờ liệt kê các node vệ tinh (skin của một mục accordion, nút dùng chung của tab, các nút và ô nhập của quantity stepper, trạng thái rỗng của một repeater) dưới owner của chúng dưới dạng satellite: "<config key>" — một loại node trước đây vô hình với mọi tool giờ đã có mặt trên bản đồ; nó không được tính vào children.
- sb_review giờ báo cáo gap accountPage và searchPage khi cửa hàng chưa có trang cho đường dẫn cố định /account hoặc /search, bên cạnh các gap checkout/gateway/product/shipping/cartTrigger đã có.
- CLI cài đặt giờ nhận --site (và từ chối mọi flag không nhận diện được thay vì âm thầm bỏ qua), ghi SB_SITE để mọi tham số site_id fallback về giá trị này qua siteFor().
- Một response 204 (như xóa trang) giờ báo cáo đã làm gì thay vì trả về null.

### Changed
- sb_look giờ duyệt qua toàn bộ trang trước khi chụp ảnh fullPage, nên một ảnh lazy-load dưới màn hình không còn bị chụp thành hộp trống.
- sb_review không còn báo cáo empty_container cho một media-dataset đã bind, vì element này tự vẽ record và không cần child; cũng không còn báo off_canvas cho các node bên trong cart drawer, vốn nằm ngoài màn hình cho tới khi shopper mở nó ra.
- Các dataset element của sb_add (list-dataset, dataset-block, media-dataset, collection-media, product-variants, quantity-dataset, và các loại khác) giờ tính binding dựa trên config.datasetSource được truyền trong cùng lời gọi, thay vì luôn seed theo nguồn mặc định của element; sb_set sửa một binding sai lệch theo cùng cách.
- Thông báo lỗi của sb_site_list không còn bảo một cài đặt chỉ dùng key phải gọi sb_connect trước, vì liệt kê site là một lời gọi cấp tài khoản mà key không thể thực hiện được.
- Lỗi của sb_api_call khi thiếu path parameter giờ nói rõ tham số đó thuộc path_params thay vì chỉ nêu tên tham số mà không nói nó nằm ở đâu.
- sb_media_upload giờ thử lại trên endpoint upload phía đối tác trước khi báo lỗi do quyền của key, vì một bản triển khai chưa bật upload bằng key trên endpoint chính trước đây sẽ đổ lỗi sai cho một key hợp lệ.
- Catalog API được tạo lại: 456 operation và 99 definition (tăng từ 412 và 97), khôi phục 44 operation trước đây chưa được ghi nhận, bao gồm các endpoint đọc/ghi payment-gateway; catalog element tăng lên 107 với việc bổ sung order-receipt.

### Fixed
- Lưu một chỉnh sửa vào global section dùng chung hoặc một overlay (cart drawer, header hoặc footer dùng chung) không còn âm thầm làm mất mọi chỉnh sửa sau lần đầu tiên trong một phiên; lần lưu giờ cập nhật lại revision của từng bản gốc từ response của nền tảng thay vì gửi lại một revision cũ mà nền tảng từ chối kèm mã 200.

## [0.2.2] - 2026-09-07

### Fixed
- sb_live_join giờ chấp nhận API key (SB_TOKEN) để vào phòng live-edit, thay vì từ chối và bắt buộc dùng session; nền tảng giờ kiểm soát socket dựa trên quyền member được ủy quyền qua key và site của chính key đó, nên một cài đặt chỉ dùng key có thể tham gia như mọi tool khác.
- sb_media_upload giờ chấp nhận API key, thay vì từ chối và bắt buộc dùng session; endpoint upload của nền tảng giờ nằm sau cùng một cổng chặn với sb_sites, và lỗi 401 khi có key giờ báo rằng key thiếu quyền media hoặc thuộc site khác, thay vì bảo caller đổi sang loại credential khác.

## [0.2.1] - 2026-09-07

### Added
- sb_add và sb_move giờ seed đúng nội dung mà editor gán cho một element lúc kéo-thả: các node vệ tinh như skin của từng mục accordion hay nút dùng chung của tab, và các subtree được seed sẵn cho trạng thái rỗng của list cũng như cho dropdown, select và popover — vốn render thành hộp trống nếu thiếu chúng.
- sb_page_open giờ báo cáo compose_warnings từ nền tảng, bao gồm globalMissing — nghĩa là server không tìm thấy bản gốc của một shared section và đã xóa node tham chiếu khỏi document trả về; lưu từ đây sẽ khiến việc mất đó thành vĩnh viễn.
- sb_page_create giờ báo cáo slug_renamed khi slug yêu cầu đã bị chiếm; nền tảng âm thầm lưu một slug có hậu tố khác và trả về thành công, nên mọi link được gán theo slug yêu cầu ban đầu sẽ chết nếu không có cảnh báo này.
- sb_publish giờ báo cáo not_published khi một trang chưa có draft đã lưu, vì nền tảng bỏ qua trang đó và vẫn trả về thành công kèm những trang khác đã publish được.
- sb_review giờ báo cáo unlinked_form khi một form element không trỏ tới form nào, vì nó không compose được gì và publish thành một hộp trống mà nền tảng không hề cảnh báo.
- sb_review giờ báo cáo dead_menu_link khi một menu không có entry nào hoặc một entry không có href, vì renderer chỉ đọc specials.menuItems chứ không đọc menuId.
- sb_review giờ báo cáo extra_repeater_child khi một repeater element (như list-dataset) có nhiều hơn một child, vì chỉ child đầu tiên được render cho mỗi record.

### Changed
- sb_add và sb_move giờ từ chối thêm hoặc di chuyển child thứ hai vào một repeater element, vì chỉ child đầu tiên được render; việc sắp xếp lại thứ tự trong cùng một parent vẫn được cho phép.
- sb_duplicate giờ cũng từ chối nhân bản vào một repeater element vì lý do tương tự, và deep-copy các node vệ tinh (như skin của accordion) kèm việc ghi lại con trỏ về đúng owner mới, thay vì để bản sao trỏ vào vệ tinh của bản gốc.
- sb_duplicate giờ loại bỏ các stamp composition (globalId, globalRef, globalKind, globalRev) khỏi node được nhân bản thay vì sao chép nguyên trạng, vì hai node dùng chung một stamp sẽ bị nền tảng từ chối ở lần lưu kế tiếp.
- sb_publish giờ chỉ trả về các trường mà caller thực sự dùng đến (pageId, slug, isHomepage) cho mỗi trang đã publish, thay vì toàn bộ document, html và css đã render của mọi trang mà cascade chạm tới.
- Bản xem trước dry_run và phản hồi thật của sb_page_create giờ redact settings giống cách sb_api_call làm, vì đây là một object tự do mà caller có thể lỡ truyền credential vào.
- Lượt duyệt cây nội bộ dùng bởi sb_remove, sb_duplicate và kiểm tra khi lưu giờ đi theo cả các node vệ tinh (gắn qua config, không qua child list) bên cạnh child list, nên việc xóa hoặc nhân bản một node giờ xử lý đúng cả các vệ tinh của nó.
- Kiểm tra khi lưu giờ từ chối một document có stamp composition (globalId, overlayId) nằm trên node không phải con trực tiếp của ROOT, hoặc bị lặp trên hai node, vì nền tảng cũng từ chối cả hai trường hợp này nhưng báo lỗi mơ hồ ở bước sau.

### Fixed
- Sắp xếp lại một node trong cùng parent của repeater không còn bị chặn nhầm bởi guard child thứ hai mới thêm.

## [0.2.0] - 2026-09-07

### Added
- sb_review giờ báo cáo static_in_dataset khi một element bên trong repeater (như một image thường trong thẻ sản phẩm) chỉ có thể render một giá trị đã gán cho mọi record, đồng thời chỉ ra element có thể hiển thị record để thay thế.
- sb_review giờ báo cáo unbound_dataset_element khi một dataset element có khả năng hiển thị record nhưng không mang binding nào, thay vì âm thầm render cùng một nội dung đã gán cho mọi dòng.
- sb_page_open giờ báo cáo blank_page_repair khi document lưu trữ của trang đặt tên root là rootId thay vì root_node_id — alias khiến trang render rỗng.

### Fixed
- Mở một trang có document đặt tên root là rootId không còn bị từ chối như document hỏng; document giờ tự nhận alias này để lần lưu kế tiếp ghi đúng khóa chuẩn và trang không còn render rỗng.

## [0.1.5] - 2026-09-07

### Added
- sb_review giờ báo cáo store_gaps: các quy tắc sẵn sàng bán hàng của chính nền tảng — chưa có trang checkout đã publish, chưa có cổng thanh toán live, chưa có trang product đã publish, chưa có phương thức vận chuyển, không có gì mở lại giỏ hàng — không API nào lộ ra các quy tắc này và tất cả đều sống sót qua publish một cách âm thầm.
- sb_page_create nhận type, slug và is_homepage, để agent tạo được trang checkout và product mà /checkout và /products/{slug} phân giải theo type chứ không theo slug.
- sb_look nhận url để chụp một địa chỉ cho trước (thường là storefront đã publish) thay vì bản xem trước dạng draft, vốn không truyền dữ liệu cửa hàng và khiến mọi repeater render trạng thái rỗng.

### Changed
- sb_set giờ tính lại binding của một dataset element khi config.datasetSource hoặc config.kind thay đổi, thay vì để binding tiếp tục trỏ vào entity cũ.
- sb_add và sb_set giờ từ chối khi caller ghi specials.globalId, specials.appBlockId hoặc specials.appBlockHash — đây là các stamp do server ghi khi compose; tự ghi một trong số đó sẽ khiến lần lưu kế tiếp decompose node đó đè lên bản gốc chung.
- Số nguồn binding cho sb_bind và sb_review tăng từ 26 lên 77 nhờ đọc thêm context binding của editor, nên một binding do nền tảng tự seed như price không còn bị báo là dead.
- Tham số source của sb_bind không còn liệt kê toàn bộ nguồn binding trong schema; một nguồn không hợp lệ vẫn bị từ chối kèm danh sách đầy đủ.

### Fixed
- Các dataset element mới thêm (text-dataset, pricing-dataset, list-dataset, và các loại khác) giờ mang đúng binding mà editor sẽ gán lúc kéo-thả, thay vì lưu, publish và render mãi ở trạng thái placeholder.
- Xóa một node giờ cũng xóa các node vệ tinh của nó (list-empty, list-loading, các node quantity và product-variant-label), vốn chỉ gắn qua con trỏ parent và trước đây sống sót qua việc xóa rồi làm lần lưu kế tiếp bị từ chối vì id không xác định.
- sb_publish giờ gọi endpoint publish cấp site với pageIds, thay vì một route publish theo từng trang mà nền tảng trả về 404.
- Một kết quả tool được dựng từ response rỗng (như 204 khi xóa) không còn bị client từ chối do lỗi validate.
- sb_page_open, sb_set và sb_look không còn từ chối các node vệ tinh của một trang thật (list-empty, list-loading, các node quantity và product-variant-label) như thể chúng là orphan; kiểm tra khi lưu giờ xác minh sự gắn kết vào cây thay vì yêu cầu parent và child-list khớp chính xác.
- sb_media_upload giờ báo rõ rằng một cài đặt chỉ dùng API key không thể upload media, vì /api/media chỉ chấp nhận xác thực bằng session, thay vì trả về lỗi unauthorized trần trụi.

## [0.1.4] - 2026-09-07

### Added
- sb_set nhận một mảng edits[] để ghi nhiều node trong một lần gọi, thay vì lưu và publish riêng cho từng node.
- sb_api_call định dạng lại kết quả dạng danh sách bằng pick và max_items, và cắt bớt danh sách quá lớn để vừa giới hạn kết quả, kèm thông báo đã hiển thị bao nhiêu mục và cách thu hẹp lời gọi.
- Cả 25 tool đều mang chú thích MCP (readOnlyHint, destructiveHint, idempotentHint, openWorldHint), giúp các client tuân thủ chuẩn không còn hỏi xác nhận cho thao tác chỉ đọc.
- Bẫy thứ 5 giờ được chặn bằng code: một chỉnh sửa bên trong app block bị từ chối thay vì âm thầm mất khi lưu.
- Catalog được tạo lại từ nền tảng: 106 element, 412 API operation, và 26 nguồn binding.

### Changed
- sb_look giữ Chrome mở giữa các lần gọi, khởi chạy lười và tái sử dụng khi còn kết nối, đồng thời chụp nhiều chiều rộng song song thay vì lần lượt.
- Ảnh chụp của sb_look mặc định là JPEG (vẫn có thể chọn format: "png"), giúp giảm dung lượng ảnh và chi phí mà không đổi số token.
- Các box theo node_id của sb_look giờ tính độ sâu từ node được khung và chỉ bao phủ subtree của nó.
- sb_page_list, sb_templates và sb_media_list trả về tập trường được lọc sẵn nhỏ hơn, thay vì cả document hay cả khối settings.
- Các box đo layout của sb_look giờ trả về dạng tuple gọn ([id, type, x, y, w, h]) thay vì object in đẹp, với box_depth điều khiển độ sâu duyệt cây.
- Mô tả của các tool sb_bind, sb_look, sb_live_join, sb_review và sb_api_find được rút gọn; sb_bind không còn chèn cả 26 nguồn binding vào schema.
- Hướng dẫn bắt tay của server ngắn hơn, lấy số lượng tool/element/operation từ dữ liệu sinh tự động, và không còn nói sai rằng giá trị style ở base biến mất khi publish.
- Các finding từ sb_page_open, sb_review và sb_look dùng chung một mẫu fix cho mỗi loại lỗi, và các chỉ dẫn như FIX THESE chỉ được nói một lần cho mỗi tiến trình thay vì lặp lại ở mọi lần gọi.
- Mọi kết quả trả về của tool giờ là JSON rút gọn.

### Fixed
- sb_live_join báo rõ lý do một API key không thể tham gia phiên live, thay vì âm thầm tham gia vào một socket không bao giờ mở, vì nền tảng từ chối key dạng wbk_.
- Upload dạng multipart giờ trả về đúng lỗi kiểm tra theo từng trường của nền tảng thay vì một lỗi chung chung.
- Nhân bản một subtree chứa app block bị từ chối thay vì bị âm thầm rút gọn.
- fill() báo lỗi khi một code không có template thay vì trả về một fix rỗng.
- Bước publish của sb_api_call chia nhỏ batch ops để nằm dưới giới hạn khung 4 MiB của socket live, thay vì có nguy cơ làm rớt kết nối.
- Kết quả không phải danh sách không còn bị cắt âm thầm, và việc dùng max_items trên một kết quả không phải danh sách giờ được báo thay vì bị bỏ qua.
- Trường truncated do nền tảng trả về không còn bị logic định dạng kết quả ghi đè.
- Mỗi trang chụp ảnh giờ đóng trong khối finally riêng, nên một tab bị lỗi lần đầu không còn rò rỉ suốt vòng đời tiến trình.

## [0.1.2] - 2026-08-29

### Added
- Server báo cho nền tảng biết nó đang chạy trên máy nào và trong client nào, để app Agent của cửa hàng hiển thị được mọi agent đang kết nối.
- sb_look đo kết quả render: nội dung tràn khỏi viewport, các phần tử anh em chồng lên nhau, và chữ quá nhỏ để đọc được báo cáo kèm chiều rộng mà lỗi xảy ra.

## [0.1.1] - 2026-08-28

Sửa lỗi, thêm tool, và vòng lặp nhìn.

## [0.1.0]

Bản phát hành đầu tiên.
