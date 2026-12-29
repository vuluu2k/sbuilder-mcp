# Bộ tool

Bốn tool với tới 923 operation của nền tảng, và 346 trong 431 lệnh ghi trong số đó mang theo
hình dạng body đọc thẳng từ handler decode chúng. `sb_api_find` là một chỉ mục, không phải mỗi
endpoint một tool — [lý do](../README.vi.md#bộ-tool).

Mọi kết quả đều là **JSON nén** — không thụt lề, vì người đọc là model và khoảng trắng chiếm
15 % mỗi câu trả lời. Một directive (`findings_notice`, `layout_notice`, `note`,
`boxes_format`) chỉ nói **một lần mỗi process**, sau đó trường ấy đơn giản là vắng mặt: một
chỉ dẫn lặp lại ở mọi lần gọi thì tới lần thứ ba là bị đọc lướt. Mọi tool đều mang MCP
annotation — `readOnlyHint` trên mười hai tool chỉ đọc, `destructiveHint` trên `sb_remove`,
`sb_api_call` và `sb_publish` — nên client nào tôn trọng chúng sẽ thôi hỏi người dùng xác
nhận một lần đọc.

`sb_page_create` nhận `name` cùng `type`, `slug`, `is_homepage` và `settings`. **TYPE CHÍNH LÀ
ĐƯỜNG ĐI** với vài loại trang: `checkout`, `product`, `category`, `post` và `course` được
định tuyến theo type chứ không theo slug, nên `/checkout` và `/products/{slug}` trả 404 cho
tới khi có một trang loại đó ĐƯỢC PUBLISH. Bỏ trống thì đọc từ tên — "Giới thiệu", "Liên hệ", chính sách, hỏi đáp thành `about`, `contact`, `policy`, `faq` (icon riêng, slug riêng, mở sẵn layout cùng tên) — còn lại là `page`. Loại mà nền tảng không biết bị TỪ CHỐI kèm danh sách: nền tảng sẽ lặng lẽ lưu nó thành `page` (`type:"home"` tạo một trang thường ở `/home`; trang chủ là `is_homepage:true`). Thiếu tham số này thì agent có
thể dựng một cửa hàng không ai mua được — đúng khoảng trống đầu tiên mà `sb_review` báo.

Mô tả của mỗi tool kết thúc bằng ĐÚNG MỘT dòng `Example:` — object tham số ngắn nhất mà thực tế
sẽ gửi, viết dạng JSON nén — và mọi tham số cấp cao nhất đều có vài chữ nói nó là gì cùng giá trị
mặc định mà schema không thể hiện (`dry_run` → "default true: preview only", `site_id` →
"default: current site", tức `SB_SITE` hoặc site `sb_site_use` đã chọn). Lý do đằng sau mỗi tool
nằm ở trang này chứ không nằm trong tools/list của mọi phiên; `test/token-budget.test.ts` cân cả
hai và kiểm tra mỗi example chỉ dùng tham số và giá trị enum có thật.

---

## `sb_connect`

Đăng nhập và báo cáo server này với tới được gì. **Gọi cái này trước tiên.**

| Tham số | Kiểu | Ghi chú |
| --- | --- | --- |
| `email` | string? | Mặc định lấy `SB_EMAIL` |
| `password` | string? | Mặc định lấy `SB_PASSWORD` |

Trả về `{ user, sites: [{id, name}], api_key: "present"|"missing", operations, note? }`.

Thiếu `SB_TOKEN` thì **báo chứ không ném lỗi**: nửa bề mặt dùng phiên vẫn chạy được, và
làm hỏng cả lệnh connect sẽ che mất điều đó với người không hề đụng `/api/v1`. Mật khẩu
không bao giờ được lặp lại trong kết quả.

## `sb_site_list`

Liệt kê các site tài khoản vận hành được. Không có tham số.

## `sb_api_find`

Tìm operation theo ý định, rồi đọc call sheet của một operation. Hai chế độ trên cùng một
tool, chọn bằng tham số — truyền `query` hoặc `id`.

| Tham số | Kiểu | Ghi chú |
| --- | --- | --- |
| `query` | string? | Bạn muốn làm gì, viết bằng lời — **tìm kiếm** |
| `id` | string? | Một id từ lần tìm trước — **call sheet** của nó |
| `tag` | string? | Thu hẹp lần tìm theo một tag: `menus`, `products`, `theme`, … |
| `limit` | number? | Mặc định 8, tối đa 50 |

**Tìm kiếm** trả về `{ matches, next }`, mỗi kết quả một dòng:
`{ id, method, path, summary, credential, params, body?, summary_shared? }`. `params` liệt kê
tên các tham số không phải body, tham số tuỳ chọn có tiền tố `?` (`["siteID", "?limit"]`);
`body` là một từ — `described`, `undescribed` hoặc `none_declared` — và vắng mặt với
operation đọc. `summary_shared` đánh dấu một summary mà nền tảng viết cho nhiều route cùng
lúc: hãy đọc path, đừng tin câu chữ. Không có tag, không có schema: mười hai kết quả kèm
schema inline từng đo được 44 KB, cho một danh sách mà agent chỉ gọi đúng một mục. `next`
nhắc truyền một id lại để lấy call sheet.

**Call sheet** (`id`) trả về operation đầy đủ — `params` có kiểu, `tags`, `credential` — kèm
**một** kết luận về body:

| Trường | Nghĩa |
| --- | --- |
| `body_shape` | Các trường handler thật sự decode, đọc từ mã nguồn Go của nền tảng: `{ fields: [{ name, type, note? }], readOnly?, goType, source: "go" }`. Phủ 158 trong 212 write operation |
| `body_schema` | Swagger giải được `$ref` và không tìm thấy shape từ handler |
| `body_warning` | Có khai báo body nhưng không gì mô tả hình dạng. Hãy đọc GET tương ứng rồi sửa một bản sao |
| `body_note` | Hoặc một operation ghi mà **không** khai báo body nào — đôi khi đúng (`POST /orgs/{id}/leave` là một hành động thuần), đôi khi chỉ là thiếu annotation — hoặc một operation ĐỌC mà body khai báo là bản sao nguyên văn của một write bên cạnh, và nó gọi tên route nguồn đó |

Không bao giờ có quá một trong bốn, và `body_shape` được ưu tiên trước. Ưu tiên vì handler là
mã thật sự chạy: `swagger.json` mô tả 46 trong 212 write body, và nó gắn `@Param body` của
một khối doc comment cho **mọi** dòng `@Router` bên dưới, nên một GET danh sách có thể nhận
là có body mà nó không nhận. Điểm decode thì nằm gọn trong đúng một `case http.Method*`.

Chính kiểu chồng khối doc đó cũng sao chép **câu chữ** và **tham số**, và call sheet giờ sửa
cả hai:

- `summary_covers` gọi tên những route khác mà một summary dùng chung được viết cho. 302
  trong 524 operation dùng chung summary; phần lớn là câu bao trùm và đúng với từng thành
  viên ("List, create, update or delete a course's lessons"), nên chỉ 41 operation có đoạn
  path cuối KHÁC nhau mới bị đánh dấu — một câu chỉ có thể mô tả nhiều nhất một trong số đó.
  Tốn kém nhất là tiền: `/payment-transactions/{id}/refund` chỉ GHI NHẬN một khoản hoàn đã
  trả ở nơi khác, còn `/refund-via-gateway` mới là cái yêu cầu cổng thanh toán chuyển tiền
  về, mà tài liệu cho cả hai cùng một câu.
- Một operation đọc khai báo body **giống hệt từng byte** với một write nào đó sẽ được báo là
  bản sao thay vì inline schema — đo được ~83 KB schema body trên 90 call sheet GET và
  DELETE, cho những body mà chính route đó không nhận.
- `params` liệt kê mỗi tham số **một lần** (29 operation từng lặp lại), và bao gồm mọi
  `{param}` mà path khai báo — 30 operation có tham số nằm trong path nhưng không có `@Param`
  nào, nên call sheet đòi ít hơn thứ lệnh gọi thật sự cần.

`note` của một trường là doc comment của chính trường đó, cắt còn câu đầu cộng mọi câu viết
hoa nhấn mạnh — chỗ nền tảng này cất thứ quyết định một body. `shipping.Method` ghi
`freeOverCents` là *"ZERO MEANS 'never free', not 'always free'"*, và một shape thiếu câu đó
tạo ra cửa hàng giao mọi thứ miễn phí. `readOnly` liệt kê những trường nền tảng sở hữu, đọc
từ chính các type `Omit<…>` của editor, để lệnh create không cố gửi `id`.

Phân biệt giữa hai mục cuối vẫn chịu lực: coi `body_note` là "không nhận body" sẽ gửi một
PUT rỗng và xoá trắng một trang.

Cách chấm điểm là đếm từ khoá có trọng số theo trường (tag 5, path 3, tóm tắt 2), hoà thì
xếp theo id. Từ khoá khớp ĐẦU một từ, không bao giờ giữa từ — "list" nằm trong "wishlist" từng
đưa `wishlist-demand` lên đầu cho "list categories" — còn tiền tố vẫn tìm được dạng dài hơn. Cố ý không dùng fuzzy — một danh sách rỗng thì dễ chữa, còn một operation sai
mà trông chắc chắn thì không.

### Lấp đầy một catalogue

Bốn operation tạo hoặc thay toàn bộ một product mang thêm ghi chú `product_traps` — bốn sự
thật một body shape không nói được. **Gửi `status: "active"`**: product tạo mà không kèm
status được lưu là `draft`, storefront không bao giờ liệt kê và checkout từ chối, còn lệnh ghi
vẫn trả 201. **Giá nằm ở variant**: `products.Product` không có cột
giá, nên một product gửi lên không kèm `variants[]` là một mục catalogue không ai mua được.
**Slug trùng bị ĐỔI TÊN, không bị từ chối** — lệnh ghi vẫn trả 200/201, nên chạy lại một lần
import không báo lỗi mà nhân đôi catalogue trong im lặng. **Ảnh có thể lấy trực tiếp từ
URL**: `POST /api/media/{siteId}/from-url` chạy đúng luồng ingest mà cửa upload dùng, đi một
chặng thay vì tải xuống rồi upload lại. `name` trong body cũng là tên tệp được lưu nên hiện trong
địa chỉ công khai; phần đuôi lấy từ tệp tải về.

### Tạo look (mua theo set đồ)

Look là một set đồ do merchant phối: một tấm ảnh có ghim đánh số, các sản phẩm trong ảnh, và một
`discountPercent` cho ai mua cả set. Hai lệnh ghi look (`POST …/looks` và `PUT …/looks/{id}`) mang
ghi chú `look_traps`. **Ghim tính theo phần nghìn của ảnh**: `pinX` / `pinY` chạy từ 0 tới 1000,
nên giữa ảnh là 500, còn 50 vẫn được nhận và rơi vào vị trí 5%. Gửi cả hai, hoặc bỏ cả hai với món
không có trong ảnh. **`status: "published"` cần có ảnh và ít nhất một món**, và chỉ look đã publish
mới lên trang. **PUT thay toàn bộ look**, nên phải gửi lại đủ mọi món. Gửi `imageWidth` và
`imageHeight` kèm ảnh để ảnh giữ đúng chỗ trong lúc tải.

Làm theo thứ tự: sản phẩm, rồi look, rồi trang. Look gọi sản phẩm bằng id, và danh sách look khi
chưa có look nào được publish thì chỉ hiện trạng thái rỗng. `sb_look_carousel` (xem "Layout dựng
sẵn") là khối để hiển thị chúng.

### Bán vé sự kiện

*Các bước 1–9 đã chạy trọn vẹn trên platform local ngày 2026-10-11: trang sản phẩm hiển thị
đủ hai trục và giá.*

Sự kiện **không** phải là product do bạn tạo. App `tickets` sở hữu sự kiện, suất và loại vé.
Khi **xuất bản**, sự kiện được chiếu thành MỘT product do server sở hữu (`kind: "ticket"`, mỗi
cặp suất × loại vé là một variant), và trang sản phẩm, giỏ, checkout thông thường bán nó. Các
id dưới đây là operation id của `sb_api_call`; mọi lệnh ghi cần `dry_run: false` mới chạy thật.

| # | Lệnh | Body tối thiểu | Trả về | Hoàn tác |
| --- | --- | --- | --- | --- |
| 1 | `sb_store action:"app" app_key:"tickets"` | — | Bật app, không dựng trang nào. Trước bước này, mọi route `/events`, `/tickets`, `/gate` chỉ trả **404 "not found"** | `delete:/api/sites/{siteId}/builtin-apps/{key}`: gỡ bán mọi sự kiện trước, không xoá gì |
| 2 | `put:/api/sites/{siteId}/settings` với `merge: true` | `{"settings":{"timezone":"Asia/Ho_Chi_Minh"}}` | Múi giờ IANA của shop; thiếu nó thì xuất bản bị từ chối. PUT này **thay cả tài liệu settings**, nên luôn gửi kèm `merge` | Có |
| 3 | `post:/api/sites/{siteId}/events` | `{"name":"…","venueName":"…","venueAddress":"…"}` | `201 {event}` ở trạng thái `draft`. Tuỳ chọn: `summary`, `holdMinutes` (10–1440, mặc định 30), `checkinOpensMin`, `checkinClosesMin` | `delete:/api/sites/{siteId}/events/{id}`, khi chưa bán được gì |
| 4 | `post:/api/sites/{siteId}/events/{id}/sessions` | `{"label":"Tối 20/12","startsAt":"2026-12-20T19:00:00+07:00","endsAt":"2026-12-20T22:00:00+07:00"}` | `201 {session}`. Bắt buộc cả hai mốc, `endsAt` sau `startsAt`, cách nhau tối đa 14 ngày | `delete:…/sessions/{sid}` khi chưa bán; đã bán thì `post:…/sessions/{sid}/cancel` với `mode` BẮT BUỘC (`void_refund` hoặc `keep`) |
| 5 | `post:/api/sites/{siteId}/events/{id}/types` | `{"name":"GA","priceCents":20000000,"defaultCapacity":200}` | `201 {type}`. Bắt buộc `priceCents` và `defaultCapacity`. `perOrderMax` mặc định 10, `active` mặc định true. Tuỳ chọn `saleStartsAt`/`saleEndsAt` | `delete:…/types/{tid}` khi chưa bán; đã bán thì `put:…/types/{tid}` `{"active":false}` để đóng bán |
| 6 | `put:/api/sites/{siteId}/events/{id}/offerings/{sid}/{tid}` (tuỳ chọn) | `{"capacity":50}` | Sức chứa của một ô, áp dạng delta lên tồn kho; thấp hơn số đã bán + đang giữ thì bị từ chối | Có |
| 7 | `get:/api/sites/{siteId}/events/{id}` | — | `{event, sessions, types, cells}`. Hãy đọc: `cells` phải có một hàng cho mỗi suất × loại đang bật | — |
| 8 | `post:/api/sites/{siteId}/events/{id}/publish` | — | `{event}` với `status:"published"` và một `productId`. Idempotent | `post:…/unpublish` đưa product về draft, vé đã bán vẫn hợp lệ. **`post:…/cancel` là vĩnh viễn**: chỉ sự kiện draft mới xuất bản được, nên sự kiện đã huỷ không bao giờ bán lại |
| 9 | `get:/api/sites/{siteId}/products/{id}` với `productId` đó | — | `slug` của product; trang của nó là `/products/{slug}` | — |

Bước 4 và 5 làm theo thứ tự nào cũng được: suất sinh một ô cho mỗi loại đang bật, loại sinh một
ô cho mỗi suất đã lên lịch. Suất hoặc loại thêm **sau** khi xuất bản được chiếu vào product
ngay.

**Tiền tính theo phần trăm đơn vị với mọi loại tiền, kể cả VND.** `200.000 ₫` là
`"priceCents": 20000000`. Gửi `200000` thì vé bán giá 2.000 ₫, và không gì từ chối nó.

**Đưa sự kiện lên trang.** Product vé là một product bình thường. Mọi danh sách và thẻ product
đều hiện nó, và một trang đã xuất bản thuộc type `product` (`sb_page_create`, seed có sẵn
`product-variants`) bán nó ở `/products/{slug}`. Bộ chọn có hai trục: **`Suất`** (nhãn suất,
hoặc giờ bắt đầu theo múi giờ shop) và **`Loại vé`** (tên loại). Tên hai trục cố định bằng
tiếng Việt, dù shop dùng ngôn ngữ gì. Ảnh, mô tả, SEO, tag và slug đổi được qua
`put:/api/sites/{siteId}/products/{id}` với `merge: true`. Mọi thay đổi tên, trạng thái,
variant, giá, option hay trục đều bị từ chối **409 `ticket_product_managed`**; đếm tồn kho và
xoá cũng vậy. Những thứ đó sửa trên sự kiện. `summary` bị viết lại thành `địa điểm · ngày đầu`
mỗi lần sự kiện được chiếu lại, nên sửa nó cũng không giữ được.

**Người mua thanh toán thế nào.** Người mua chọn suất và loại, thêm vào giỏ, rồi vào
`/checkout` (`sb_store action:"checkout"`). Server kiểm từng dòng vé lúc tạo đơn và từ chối
bằng **422** kèm một `code`, được island của form diễn đạt bằng ngôn ngữ của trang. Các bước
kiểm chạy theo thứ tự sau:

| Code | Nghĩa |
| --- | --- |
| `event_not_on_sale` | Sự kiện chưa xuất bản, suất đã huỷ hoặc đã kết thúc, hoặc loại vé đã tắt |
| `ticket_sale_not_open` / `ticket_sale_closed` | Ngoài khoảng `saleStartsAt`/`saleEndsAt` (`details.opensAt`) |
| `ticket_per_order_limit` | Mua quá `perOrderMax` của một loại (`details.max`) |
| `ticket_email_required` | Không có email hợp lệ. Form đặt hàng cần một ô map vào `customer.email`. Form checkout được sinh ra có sẵn ô này (mặc định không bắt buộc), và trang sẽ bắt buộc nó khi giỏ có vé |
| `free_ticket_mixed_cart` | Vé 0 ₫ nằm chung giỏ với dòng không phải vé cũng 0 ₫ |
| `ticket_requires_prepay` | Phương thức thanh toán loại tiền mặt. Chỉ `bank_transfer`, `card`, `vnpay`, `momo`, `payos`, `zalopay`, `stripe`, `paypal`, `sepay` được tính là trả trước; mọi thứ khác, kể cả COD, bị từ chối. Giỏ toàn vé miễn phí không cần phương thức thanh toán |
| `ticket_signing_disabled` | Secret ký của nền tảng chưa đặt. Chỉ người vận hành sửa được |

Đơn vé chưa trả giữ chỗ trong `holdMinutes`, sau đó **tự bị huỷ**. Tiền về sau mốc đó không
phát vé; đơn nằm chờ ở `get:/api/sites/{siteId}/tickets/late-payments` để người quyết định.
Khi đơn chuyển `paid` (webhook cổng thanh toán, hoặc chủ shop đánh dấu đã trả:
`put:/api/sites/{siteId}/orders/{id}` với `body:{payment:"paid"}` và **`merge:true`** — PUT thay
cả đơn, thiếu nó là mất dòng hàng và thông tin khách; dùng API key thì
`patch:/api/v1/orders/{id}` `{payment:"paid"}` chỉ đụng trường đó), mỗi đơn vị
được phát một vé, và người mua nhận email có QR cùng link `/_wb/t/<token>`. Giỏ toàn vé miễn
phí được tính là đã trả ngay lúc tạo đơn. Khách đã đăng nhập xem vé qua element `my-tickets`
trên trang tài khoản; các hàng vé chỉ hiện ở trang đã xuất bản. Khách vãng lai dùng
`/_wb/t/lookup`. Danh sách người tham dự ở `get:/api/sites/{siteId}/tickets/issued` với
**`query:{eventId}` — thực tế là bắt buộc**: thiếu nó danh sách luôn rỗng, dù spec ghi là tuỳ
chọn. Đo ngày 2026-10-11: đánh dấu đã trả một đơn 2 vé thì phát đúng 2 vé và gửi email đơn
hàng, xác nhận thanh toán và vé.

**Lỗi khi quản lý** (`code` trong lỗi): `invalid_event_request` (400, trường ngoài khoảng
hoặc thao tác sai trạng thái), `timezone_required` (409, thiếu bước 2), `event_incomplete`
(409, `details.missing`: `sessions` | `types`), `event_has_sales`, `session_has_tickets`
(`details.count`), `ticket_type_has_tickets`, `ticket_type_name_taken`, `capacity_below_sold`
(`details.sold`, `details.held`), `session_has_admissions`, và `event_changed`
(`expectedUpdatedAt` đã cũ).

**Credential.** Các route này là site-scoped, nên session dùng được. API key chỉ dùng được khi
được cấp đích danh `tickets.read`/`tickets.write`; soát vé ở cổng là quyền riêng
`gate.read`/`gate.write`. Editor và viewer không có quyền nào trong số đó.

Form template `event` (`sb_store action:"form"`) là một form `contact`. Nó thu tên và không
bán gì: không chỗ ngồi, không thanh toán, không QR.

**Xếp hạng (TTG gap #81).** Một động từ trong truy vấn chỉ phương thức (`list`/`get` → GET,
`create`/`add` → POST, `update` → PUT/PATCH, `delete`/`remove` → DELETE), và tài nguyên mà đường
dẫn CHÍNH LÀ (đoạn đầu sau `/api/sites/{siteId}` hoặc `/api/v1`) đứng trên một route chỉ kết thúc
bằng cùng từ — nên "list products" trả `GET …/products` trước `…/product-categories/{id}/products`.

**Kiểu chuỗi có tên (TTG gap #72).** Trường mang kiểu chuỗi Go mà gói của nó suy xét từng thành
viên (một vị từ bool như `StorefrontVisible`) in các hằng đã khai báo thành union, kèm vị từ trong
`note`: `status` của bài viết là `"draft" | "published" | "archived"` với `StorefrontVisible() is
true only for "published"`, `bodyType` là `"richtext" | "page"` với `BodyTypeRenders() is true only
for "richtext"` — thân `page` được lưu nhưng không bao giờ được render. Kiểu có hằng mà không có vị
từ (`site.Role`, `Permission`) vẫn chỉ là tên: hằng của nó là một tập con.

## `sb_api_call`

Chạy một operation tìm được bằng `sb_api_find`.

| Tham số | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | string? | Operation id lấy từ `sb_api_find`. Bỏ trống để gọi bằng `method` + `path` |
| `method` | string? | Cùng với `path`, khi không có `id`: `GET`, `HEAD`, `POST`, `PUT`, `PATCH` hoặc `DELETE` |
| `path` | string? | Một path trần của platform, bắt đầu bằng `/`, ví dụ `/api/sites/{siteId}/published`; `{siteId}` mặc định lấy từ `SB_SITE` |
| `path_params` | object? | Mọi `{name}` trong path; thiếu một cái là bị từ chối, giá trị được URL-encode |
| `query` | object? | Query string; giá trị `undefined` bị bỏ |
| `body` | any? | Thân yêu cầu |
| `dry_run` | boolean? | **Mặc định `true`** — không gửi gì, trả về bản xem trước đã che bí mật |
| `pick` | string[]? | Các field giữ lại trên mỗi item của câu trả lời dạng danh sách — trần hoặc nằm dưới key bao (`{ products: […], total }`) — hoặc trên object duy nhất của câu trả lời ghi (`{ product: {…} }`). Đường dẫn có dấu chấm giữ một phần object lồng hoặc mọi phần tử của danh sách lồng: `variants.id`, `product.id` |
| `max_items` | number? | Trần số item của một danh sách, áp sau phân trang của chính nền tảng |
| `item_offset` | integer? | Bỏ qua số item này trong danh sách trả về (mặc định 0); giá trị dương chỉ dùng với GET/HEAD |
| `site_id` | string? | Điền `{siteId}` giống `site_id` của mọi tool khác (mặc định lấy `SB_SITE`); `path_params.siteId` truyền rõ thì được ưu tiên |
| `if_match` | string \| number? | Gửi thành `If-Match: "<version>"`. Bỏ trống trên PATCH shipping-config hoặc khôi phục một version của shipping-config thì tự đọc từ `GET …/shipping-config` trước |
| `merge` | boolean? | Chỉ cho PUT: gộp sâu `body` lên bản ghi mà PUT thay thế (object gộp theo khoá, mảng thay nguyên) |
| `file` | `{path, field?}`? | Một file cục bộ. Với phương thức khác GET, gửi multipart dưới `field` (mặc định `file`), các field vô hướng của `body` thành field của form; với GET, lưu byte của câu trả lời vào `path` |

Credential chọn theo path chứ không theo tham số: `/api/v1/…` dùng `SB_TOKEN`, còn lại
dùng phiên. Thiếu `SB_TOKEN` thì báo đích danh tên biến, thay vì để nền tảng trả
`401 api_key_required` — cái đó đọc lên giống lỗi phân quyền.

**Route không có trong catalog vẫn gọi được.** Catalog là một danh sách đóng đọc từ một tài
liệu swagger, còn platform phục vụ cả những route tài liệu đó không mô tả — 20 route chưa
từng được annotate, một route đăng ký thẳng trên router (`/api/permissions`), và mọi thứ mới hơn lần regen gần nhất. `method` + `path` gọi tới chúng theo
đúng các quy tắc cũ: credential theo tiền tố path, `dry_run` mặc định `true`, `{siteId}` lấy
từ `SB_SITE`, và `pick` / `max_items` / `item_offset` vẫn áp dụng. Một cặp `method` + `path`
gọi trúng route đã có trong catalog thì được trả lời như một operation trong catalog, kèm
shape và undo, và không bị bọc lại. Việc khớp đó làm theo từng đoạn path, nên một path mang
id thật (`/api/sites/abc123/menus/m1`) cũng khớp được như path viết tham số — các id thật
trở thành giá trị cho tham số mà route trong catalog đặt tên. Route nói rõ về chính nó hơn
sẽ thắng (`…/pages/locate-nodes` hơn `…/pages/{pageId}`), và hai route cùng mức cụ thể thì
không khớp vào đâu cả và vẫn là raw, thay vì bị đoán bừa.
Thứ một raw call KHÔNG có được nói một lần mỗi process — là `directive` khi dry run, là
`note` khi gửi thật: không call sheet, không body shape, không cảnh báo body và không
`sb_undo`.
Kết quả được bọc thành `{ uncatalogued: true, data }` để không nhầm với kết quả có trong
catalog. Một path không phải path trần của platform bị từ chối, vì base URL là `SB_API` của
bản cài này và một path mang host sẽ gửi credential đi nơi khác. Một path mang query string
hoặc fragment cũng bị từ chối — query thuộc về `query`, không phải `path`. Khi
`sb_api_find` không khớp gì, câu trả lời liệt kê route chỉ-có-trên-router dưới
`outside_catalog`.

Một lệnh gọi thất bại mang đúng một hình dạng lỗi của nền tảng, `{ error, code }`, và — khi
nền tảng gửi kèm — `details` và `fields`. Lỗi `validation` nêu đích danh trường sai trong
thông điệp, nên một 400 nói rõ *trường nào* chứ không chỉ nói là có một trường sai.

**Định hình kết quả.** Một danh sách sản phẩm là năm mươi object 2 KB chỉ để lấy id và tên.
Câu trả lời dạng danh sách của nền tảng (`{ <tên>: [...], total }`, hoặc một mảng trần) được
định hình cho người đọc: `pick` giữ các field được nêu trên mỗi item, `max_items` cắt danh
sách, và danh sách vẫn quá **60.000 ký tự** thì bị cắt cho vừa. Mọi lần cắt đều được nói ra —
`truncated: { shown, of, hint }` cho biết trả về bao nhiêu, có tất cả bao nhiêu, và cách thu
hẹp lệnh gọi (`pick`, `max_items`, hoặc query `limit`/`offset` của chính operation). Câu trả
lời không phải danh sách thì không bao giờ bị cắt: không có chỗ nào trung thực để dừng giữa
một object.

Kết quả bị cắt còn có `offset` và `next_item_offset` nếu có thể đọc tiếp. Truyền giá trị
sau vào `item_offset`, giữ nguyên GET và query để đọc phần kế tiếp, kể cả khi API không hỗ
trợ phân trang. Mỗi lần gọi tải lại danh sách, không giữ snapshot: dữ liệu thay đổi đồng
thời có thể làm vị trí item dịch chuyển. Ưu tiên phân trang của API nếu có; tham số này
không lấy được bản ghi ngoài trang hiện tại của API. Không gọi lại thao tác ghi chỉ để
đọc tiếp kết quả; offset dương trên thao tác ghi bị từ chối. Nếu riêng một item đã vượt
trần, thu hẹp `pick` trước; không trả con trỏ khiến việc đọc tiếp lặp mãi tại chỗ.

Nếu `pick` không khớp field nào trong danh sách, giữ field gốc và báo `shaping_note`,
vẫn áp phân trang và giới hạn dung lượng thay vì trả toàn `{}`.

Ba luật lặng lẽ hơn, mỗi luật tồn tại vì phương án còn lại làm mất dữ liệu mà không nói. Một
câu trả lời **không có danh sách duy nhất** — ví dụ hai mảng — được trả về nguyên vẹn kèm
`shaping_note`, thay vì bị định hình thành thứ nền tảng chưa từng gửi; `pick` không khớp
trường nào cũng vậy, vì `{}` đọc lên như "nền tảng không trả gì". Nếu chính câu trả lời của
nền tảng đã có trường `truncated`, thông tin cắt sẽ nằm ở `_truncated` chứ không ghi đè. Và
khi riêng phần không phải danh sách đã vượt trần, không cắt thêm vì dung lượng — bỏ bớt
item cũng không giúp — và ghi chú nói rõ vì sao.

**PUT thay cả bản ghi — `merge` giữ lại những gì bạn không nhắc tới.** `PUT /settings`,
`/orders/{id}`, `/payment-gateways/{provider}`, `/discounts/{id}`, `/customers/{id}`,
`/articles/{id}` và `/loyalty` giải mã body vào một bản ghi mới, nên body thiếu là XOÁ: PUT cổng
thanh toán không có `enabled` sẽ tắt cổng đó, PUT settings thiếu các khoá khác chỉ lưu đúng
những gì đã gửi. Mọi PUT có shape body và có GET tương ứng đều đọc bản ghi trước (đó cũng là
bản mà `sb_undo` khôi phục). Với `merge: true`, body được gộp sâu lên bản ghi đó — object theo
từng khoá, mảng thay nguyên — rồi gửi đúng dạng PUT nhận (`{settings: …}` cho settings, bản ghi
trần ở các route khác; field lấy theo call sheet). Kết quả có `merge: {changed}`, các đường dẫn
lá đã đổi. Không có `merge`, PUT nào có body thiếu field mà bản ghi đang giữ sẽ kèm
`replace_warning` liệt kê chúng — ở dry run là "sẽ bị xoá; truyền merge:true", khi gửi thật là
"đã bị xoá; sb_undo trả lại". Khoá nào trong body mà struct Go của handler không có field tương ứng sẽ được liệt kê trong
`unknown_keys` (cả dry run lẫn gửi thật, mọi method có shape body): `encoding/json` bỏ nó đi
không một lời, nên `price` thay cho `feeCents` ở phương thức giao hàng đã lưu phí bằng 0. So
khớp không phân biệt hoa thường, như Go. Vì vậy dry run của PUT có thực hiện đúng một GET; nó không ghi
gì và không ghi nhận gì để hoàn tác. Bản xem trước chỉ hiện body CỦA BẠN cùng `merge.changed`,
không bao giờ hiện bản ghi đã gộp, vì việc gộp lấy cả những gì GET trả về mà `redact()` chỉ che
được các khoá có tên trông như bí mật. `null` trong body đặt field đó thành null, tức là xoá nó
trong struct mới của Go, chứ không quay về giá trị đang lưu. Field do server quản lý (`id`,
`siteId`, `createdAt`, `updatedAt`, `number`, danh sách read-only trong shape) không bao giờ bị
báo là bị xoá. Body settings đúng dạng `{settings: {locale}}` cũng không bị báo gì, vì platform
gộp riêng dạng đó. `merge` từ chối khoá nằm ngoài lớp bọc mà PUT nhận (`{locale}` thay cho
`{settings: {locale}}`), vì nếu gộp thì sẽ báo một thay đổi mà server bỏ qua.

**Phí vận chuyển trên rules engine: `If-Match`.** `PATCH /api/sites/{siteId}/shipping-config`
và `POST …/shipping-config/versions/{id}/restore` từ chối ghi khi thiếu
`If-Match: "<version>"` (428 `if_match_required`); version cũ là 409 `config_conflict`. Không
truyền `if_match` thì lúc gửi sẽ đọc `GET …/shipping-config` và gửi `config.version` của nó —
editor cũng làm vậy (`features/shipping/config.ts`) — và kết quả ghi rõ bằng
`if_match: {sent, read_from}`; version mới nằm ở `config.version` của câu trả lời. Dry run không
đọc gì, chỉ nói version sẽ lấy từ đâu. Khi bảng phí được soạn trong trình chỉnh sửa phí
(`GET …/shipping-config` → `config.source: "stored"`), mọi route ghi v1 (`shipping-methods`,
`shipping-zones` POST/PUT/DELETE) trả 409 `shipping_config_moved`; lỗi đó chỉ đích danh route
shipping-config là cách sửa. Site có bảng phí vẫn là dạng suy ra thì route ghi v1 vẫn chạy.

Quy trình: `GET …/shipping-config` (phương thức, rule, vùng và version) → `PATCH` nó — theo
SỰ CÓ MẶT, khoá bỏ trống giữ giá trị đã lưu; phần tử `methods[]` không có `id` được tạo mới,
`rules` của một phương thức thay cả bộ, `deleteMethods`/`deleteZones` để xoá, còn
`confirm: {freeship, zoneInUse}` xác nhận hai lời từ chối đó → `POST …/shipping-config/preview`
với `{ask: {provinceCode, wardCode, subtotalCents, weightGrams, qty, categoryIds, payment}, draft?}` để
tính phí một đơn thử (`payment` là `"cod"` hoặc `"prepaid"`; ask hoặc đơn chưa chọn thanh toán
được tính là COD, form không có câu hỏi thanh toán cũng vậy; `draft` là body PATCH chỉ áp trong bộ nhớ) → `POST …/check` (`{draft?}`)
để tìm vùng chưa phủ, miễn phí ship ngoài ý muốn và rule chết hoặc trùng. Hoàn tác là
`GET …/versions` → `POST …/versions/{id}/restore`, tạo ra một version MỚI.

**Ngưỡng miễn phí và phụ phí COD của phương thức.** Một method trong body `PATCH` có
`freeOverCents` (đơn có tiền hàng đạt ngưỡng thì miễn phí ship; áp SAU khi chọn rule thắng,
không bao giờ áp lên kết quả unsupported/contact, `0` = tắt) và phụ phí COD `codFeeCents`
(cố định, ≥ 0) + `codFeeBps` (phần trăm tiền hàng, tính bằng basis point, 0–10000 = 100%; ngoài
khoảng đó là 400) — chỉ tính cho đơn COD, đơn miễn phí ship vẫn tính, và không bao giờ cộng vào
kết quả unsupported/contact.

**Nguồn ngưỡng của `free-ship-bar`.** `specials.thresholdSource` là `'shipping'` (mặc định cho
thanh MỚI: ngưỡng là `freeOverCents` dương thấp nhất trong các phương thức đang bật của site, đọc
TRỰC TIẾP lúc xem trang từ `GET /_wb/checkout/free-shipping`, nên đổi cài đặt vận chuyển không cần
publish lại; thanh ẩn cho tới khi có đáp án dương) hoặc `'manual'` (dùng `thresholdCents`). Thanh
không có khóa này là `'manual'`; không migrate thanh cũ.

**Multipart: `file`.** `POST /api/sites/{siteId}/products/import` nhận một file xlsx hoặc csv dưới
field `file` và không đọc JSON. Nạp catalogue: `GET …/products/import-template` với `file: {path}` để
lưu workbook mẫu (dòng ví dụ và hướng dẫn cột; cột khớp theo tên tiêu đề, bắt buộc có cột `Slug`
hoặc `Name`, các dòng liền nhau cùng slug là biến thể của một sản phẩm) → điền vào →
`POST …/products/import` với `file: {path}`. Nó upsert theo slug, rồi theo SKU, và trả
`{result: {created, updated, errors: [{row, message}], stockRecounted, costIgnored}}` với HTTP 200
kể cả khi có dòng lỗi — hãy đọc `errors`, mỗi lỗi ghi số dòng như Excel hiển thị. **File không theo mẫu:** các khóa
scalar trong `body` được gửi thành form field cạnh `file` — `mapping` (một CHUỖI JSON
`{"<tiêu đề trong file>": "<cột mẫu>" | "option:<trục>"}`), `dryRun: true` (SERVER không ghi gì và
trả `{result: {headers, sample, groups, wouldCreate, wouldUpdate, preview, ignored, errors,
missing}}` — `missing` liệt kê cột bắt buộc mà mapping còn thiếu), `offset` + `limit` (một cửa sổ
nhóm sản phẩm, `limit` 1–100, để file lớn đi từng đợt chạy lại được) và `currency` (mã ISO; khi có
mapping nó quyết định `2.500` có phải hàng nghìn không). Có `mapping`, `offset` hoặc `limit` thì
kết quả có thêm `groups`, `rows: [{row, id, action, error}]` và các tiêu đề `ignored`, và sản phẩm
không có slug được tạo slug từ tên để chạy lại một đợt sẽ cập nhật chứ không nhân đôi. Dry run
của chính tool (`dry_run`, không phải `dryRun`) không gửi gì và báo kích thước file. Tải về không bao giờ ghi đè file đã có: hãy đặt tên đường dẫn
mới. `file` chỉ dùng được cho file bảng tính catalogue: upload phải là `.xlsx`, `.xls` hoặc `.csv`
còn tải về phải là `.xlsx`, `.csv` hoặc `.pdf`, xét trên file THẬT sau khi đã giải symlink. Cả hai
phải nằm trong thư mục làm việc hoặc thư mục tạm của hệ điều hành (không dùng thư mục làm việc
nếu đó chính là thư mục home), và không bao giờ là file chấm hay nằm trong thư mục chấm. Agent có
thể bị dẫn dụ đưa ra một đường dẫn bất kỳ, nên `.claude/`, `.mcp.json` và
`~/Downloads/passwords.csv` đều nằm ngoài tầm với. `path` của `sb_media_upload` chỉ nhận loại media,
xét trên file thật chứ không theo `name`. File `.pdf` chỉ được lấy từ hai thư mục đó. Khi platform
không tự tải được một `url`, máy này sẽ tải, nên chỉ chấp nhận địa chỉ http(s) công khai: không
dùng loopback, dải mạng riêng, link-local hay metadata của cloud. Mọi địa chỉ mà host phân giải ra
đều được kiểm tra, và redirect được đi theo từng bước, bước nào cũng kiểm tra lại. `if_match` nhận một version (`7` hoặc `"7"`), giá trị khác bị từ chối trước khi gửi.

---

# Bộ tool cho trang

Chín tool nữa để thiết kế chính trang đó. `sb_page_open` phải gọi trước; các tool còn lại
thao tác trên đúng một tài liệu đang mở.

Một `pick` nêu trường mà không bản ghi nào mang sẽ được nói ra: `shaping_note: "not on these
records: categoryIds"` (TTG gap #81), thay vì bản ghi lặng lẽ thiếu nó.

## `sb_page_open`

| Tham số | Kiểu | Ghi chú |
| --- | --- | --- |
| `site_id` | string? | Mặc định lấy `SB_SITE` |
| `page_id` | string? | Một trong `page_id` / `form_id` |
| `form_id` | string? | Mở tài liệu trường của một biểu mẫu thay cho trang |

**Các lệnh lên tài liệu đang mở chạy theo thứ tự đến.** Client gửi `sb_page_open` cùng một
lượt với `sb_outline` / `sb_node_read` / `sb_set` sẽ được trả lời từ trang vừa mở, không phải
trang mở trước đó — mọi tool có thể chạm tài liệu đang mở đều chờ tới lượt, tính từ lúc request
tới. Catalog (`sb_catalog_search`, `sb_traits_for`, `sb_templates`), `sb_page_list`, thư viện
media và các tool không bao giờ chạm trang vẫn chạy song song.
Lệnh mà client huỷ (hoặc hết giờ chờ) khi còn đang xếp hàng sẽ không bao giờ chạy — nếu không,
một `sb_add` được gửi lại sẽ lưu section hai lần.

Mọi tool nhận `site_id` đều coi nó là tuỳ chọn và lùi về `SB_SITE` — một khoá chỉ thuộc
một site, nên bản cài đã biết sẵn. Tham số truyền tay luôn thắng.

Nạp tài liệu **bản nháp** của trang và trả về outline. Thứ nhận được đã *ghép sẵn*: global
section, site overlay và app block đã được gộp lên ROOT. Findings đi kèm, đúng hình dạng
`sb_review` trả về — xem bên dưới.

**`form_id` mở TÀI LIỆU TRƯỜNG của biểu mẫu** (`GET/PUT /api/sites/{siteId}/forms/{id}/document`)
trong cùng phiên, để `sb_outline`, `sb_add`, `sb_set`, `sb_remove`, `sb_review` và `sb_undo`
sửa trường, giá trị mặc định và quy tắc trường phụ thuộc. Quy tắc nằm ở `specials.formRules`
trên gốc biểu mẫu: một mảng JSON `{ id, name?, join: and|or, conditions: [{ field, op, value }],
targets: [{ field, action }] }`, `op` là một trong is, isNot, filled, empty, contains,
notContains, `action` là một trong hidden, shown, optional, required — từ vựng được sinh từ nền
tảng. `field` là `specials.name` của trường (chỉ dùng id node khi trường không có tên). `sb_set`
cảnh báo (`form_rule`) khi JSON sai, join/op/action lạ, trường không có trong biểu mẫu, hoặc quy
tắc nhắm vào chính trường điều kiện của nó — nền tảng lặng lẽ bỏ từng quy tắc như vậy. Tài liệu
biểu mẫu không có phòng live, bản xem trước hay `sb_look`; thay đổi lưu vào biểu mẫu, và trang
chứa nó hiện ra sau khi xuất bản lại.

Trong tài liệu form, `sb_add` không có `index` đặt trường mới lên trên nút gửi hoặc thanh bước,
giống editor. Với form chia bước, nền tảng chỉ đọc các `form-segment`, nên trường thêm (hoặc
chuyển) lên node gốc bên cạnh chúng bị từ chối, kèm tên segment nên dùng. Lần lưu nào khiến hai trường trả lời trùng `specials.name` (đã cắt khoảng trắng,
phân biệt hoa thường; rỗng thì dùng id node) hoặc trùng `mapTo` bị từ chối trước khi gửi lên nền
tảng (nền tảng cũng sẽ từ chối với 409); dry run báo `would_refuse`. `sb_add`/`sb_set` cảnh báo
(`form_field`) khi trường lựa chọn không có options, khung giờ không tạo ra slot nào, có ngày thứ
ba trên form loại booking, trường số điện thoại trên form loại register không tên `phone` (lúc
đăng ký nền tảng chỉ lưu số điện thoại từ control tên đúng `phone` — dòng contact-phone của
palette; ô `tel` có tên hoặc nhãn kiểu nhập lại — `confirm…`, `xac_nhan…`, "Nhập lại…" — không bị
coi là số điện thoại khi form còn một trường số điện thoại khác; ô số điện thoại DUY NHẤT chính là
số điện thoại, dù tên gì), hoặc trường mới không có `specials.name`; `sb_review` báo bốn trường hợp đầu là
`form_options_empty`, `form_timeslot_dead`, `form_booking_dates`, `form_register_phone`.

**SATELLITE CÓ TRÊN BẢN ĐỒ.** Tám kiểu element sở hữu node treo ở `config[<key>]` chứ không
ở `data.nodes` — ô chọn biến thể, hai nút của bộ đếm số lượng, trạng thái rỗng của repeater —
và chúng giữ toàn bộ diện mạo của element. Chúng được liệt kê dưới chủ sở hữu kèm
`satellite: "<khoá config>"`, đứng trước các con thật, và **không** được tính vào `children`:
con số đó vẫn là `data.nodes.length`, thứ mà mọi lệnh nhận index được viết theo. Style chúng
bằng `sb_set` như node bình thường; chúng nhận cả `state`, nên hover và ô đang chọn là của bạn.

**`blank_page_repair`** xuất hiện khi tài liệu đã lưu đặt tên gốc là `rootId` (tên mà app
block và section template dùng cho cùng ý niệm) thay vì `root_node_id`. Bộ render trang
không tìm thấy gốc, không duyệt gì cả và xuất bản một trang trả 200 với `<body>` rỗng — gặp
thật trên trang hoàn tất đơn của một storefront đang chạy, khách vừa trả tiền xong thì thấy
màn hình trắng. Tài liệu được nhận vào chứ không bị từ chối, nên lần lưu kế tiếp ghi đúng
khoá chuẩn và trang hiện lại.

**`compose_warnings`** trả về khi platform báo có thứ nó không compose được.
`globalMissing` là trường hợp phá hoại: server không tìm thấy master nên đã XOÁ
node tham chiếu khỏi cây vừa trao cho bạn — trang mở ra đã mất sẵn section đó, và
lưu lại sẽ khiến mất vĩnh viễn. Các mã còn lại (`globalStale`, `overlayStale`,
`appBlockMissing`, `appBlockEdited`, `formMissing`) cho biết thứ gì bị từ chối hoặc
bị rút gọn. Response vẫn luôn mang theo chúng; trước nay không ai đọc.

## `sb_outline`

`depth` (1–10, mặc định 1). Mỗi node một dòng: `id`, `type`, `name`, `children`, kèm `band`
(`header`/`middle`/`footer`), `global: true` nếu là master dùng chung, `overlay: true` nếu
là site overlay, và `app: true` nếu là gốc của một app block đã ghép — không sửa được gì
bên dưới nó. **Không bao giờ trả tài liệu thô** — một trang thật nặng hàng trăm KB.

Header/footer dùng chung hoặc overlay chỉ là **một dòng** (không có `kids`, đánh dấu
`collapsed: true`) trừ khi `chrome: true` — chúng giống nhau trên mọi trang và từng chiếm ~70% một
outline thường ngày. Global `custom` là nội dung dải giữa nên vẫn được mở ra.
Dòng `accordion-content` / `tab-content` hiện `label` của nó, nên bốn dòng FAQ không còn là bốn
dòng giống hệt nhau. Một mega `menu-panel` hiện `menu_item` (id dòng có dropdown là panel này) và `label` của
dòng đó.

## `sb_node_read`

`id`. Một node đầy đủ. Kèm `warning` nếu node đó là global dùng chung. Khi
`config.backgroundSceneSource` rỗng (không có scene), 13 key `backgroundScene*` được gieo sẵn
bị bỏ khỏi câu trả lời — chúng không có tác dụng và từng chiếm ~40% một lần đọc section. Bản
thân node không đổi.

**Nhiều node một lần.** Việc làm sau một lần look là "nâng heading này, mở rộng card kia, đổi
màu nút" — đưa chúng vào `edits` thì chỉ còn một batch patch, một lần lưu và một frame live
thay vì mỗi node một bộ. Mọi edit được kiểm tra trước khi phát ra bất kỳ patch nào, nên một
id sai ở edit thứ tư từ chối cả batch. Kết quả khi đó là `{ set: [{ id, keys, unset?, absent? }], rev,
warnings? }` với `warnings` khoá theo id node. `unset` liệt kê các key thật sự có và nay đã
xoá; `absent` các key được nêu mà slot đó không có (thường là sai slot — breakpoint so với
base). Lời gọi một-node mang cùng hai trường đó bên cạnh `set`.

## `sb_catalog_search`

| Tham số | Kiểu | Ghi chú |
| --- | --- | --- |
| `query` | string | Element cần làm gì |
| `limit` | number? | Mặc định 8, tối đa 60 |
| `detail` | boolean? | Thêm `useWhen`, `avoidWhen`, `contentTips` vào mọi kết quả |

Tìm trong chính AI hints của nền tảng trên cả 126 element. Mỗi kết quả là
`{ type, label, category, description }`, kèm `isContainer: true` / `isRootOnly: true` chỉ
khi đúng — bốn trường để **chọn**. Bản thân các hint, do đội nền tảng viết đúng cho mục đích
này, đi kèm `sb_traits_for` của element đã chọn, hoặc kèm mọi kết quả khi `detail: true`;
hint của mười kết quả từng tốn 7 KB cho một lựa chọn vốn chỉ dựa vào description.

Bỏ trống `query` thì duyệt mọi type, nhóm theo đúng palette của editor — cách duy nhất để gặp
một element mà bạn sẽ không nghĩ ra để tìm.

Kết quả được xếp hạng theo tầng: trùng khớp type, rồi trùng khớp nhãn (không phân biệt hoa
thường và dấu), rồi type bắt đầu bằng từ khoá, rồi từ nguyên vẹn trong type, nhãn,
`semantics`/`useWhen`, mô tả, và cuối cùng là các key config/specials của chính element cùng
các giá trị mà từ vựng của chúng cho phép — nhờ đó `pagination`, `load_more`, `sort` tìm ra
element làm việc đó. Khớp chuỗi con là tín hiệu yếu nhất. Truy vấn tiếng Việt còn khớp nội dung mặc định tiếng Việt
của element (`đ` quy về `d`), và truy vấn nêu tên một mẫu form ("booking", "đặt lịch", "ngày
nhận phòng") trả thêm `{ template, form_type, title, use }` bên cạnh các element, trong đó `use`
là lệnh `sb_store` để tạo mẫu đó.

Truy vấn bắt đầu bằng `icon:` thì tìm trong 3.227 tên RemixIcon và trả `{ icons: [...] }`
(`limit` mặc định 30): `icon:cart` → `ShoppingCartFill`, … So khớp theo gốc tên, không phân
biệt hoa thường và dấu nối: trùng khớp trước, rồi tiền tố, rồi chuỗi con. `sb_traits_for` liệt
kê các key chứa tên icon trong `icon_keys` (`button` → `specials.icon`).

## `sb_traits_for`

`type`, `control?`. Không có `control`: AI hints của element, inspector của nó dưới dạng tên
tab → nhóm → control, mọi control có đích ghi khai báo sẵn ở dạng đầy đủ, default được gieo
sẵn và luật chứa con — hình dạng ở mục [Thiết kế như người thật](#sb_traits_for--inspector-không-phải-bản-tóm-tắt).
Có `control`: đúng một control đó, đầy đủ.

Ngoài ra trả về, mỗi trường chỉ khi không rỗng: `base_only` (các key config của element mà
renderer chỉ đọc ở base; `sb_set` tự ghi chúng vào base dù bạn chỉ định breakpoint nào),
`preconditions` (thiết lập không có tác dụng trừ khi một key bên cạnh mang giá trị nhất định,
kèm điều sẽ hiển thị nếu không thoả), `events` (các hành động click/form theo từng trigger) và
`binding_events` (danh sách thay thế khi node mang binding mua hàng), và `bindable` (đúng các
specials mà `sb_bind` chấp nhận, kể cả field binding được sinh như `boundProductId`). Control khai báo nào ghi vào key chỉ-base
được đánh dấu `responsive: false`.

Nói **một lần mỗi process**: hint của element (cũng được `sb_catalog_search` với
`detail: true` dùng mất), `animation` / `animation_values`, `undeclared_note` và
`style_is_open_css` thành `"said earlier in this session"` ở các lần gọi sau — list-dataset từ
~15,8 KB xuống ~8 KB ở lần đọc thứ hai.

Với `control`, một control nền tảng không khai báo nhưng MANG TÊN một key config mà element
gieo sẵn hoặc có từ vựng sẽ trả về key đó: `media-dataset` `layout` →
`writes: [{ target: "config", writeKey: "layout" }]`, `values`, `fallback` và
`responsive: false`. Trước đây nó trả `writes: null`.

**Thu hẹp còn một control, câu trả lời vẫn giữ những gì bản đầy đủ biết (TTG gap #73).** `values`
cho phép đi cùng control (`control:"articleSourceType"` → `category | page_category | slot`). Một
control KHÔNG khai báo không bị coi là CSS: `likely_keys` liệt kê khóa đã seed của chính element có
chung từ — `popup_trigger` → `config.triggerType`, `config.triggerDelay`, `config.triggerFreq`. Hai
câu trả lời nên biết sẵn:

- **Kích hoạt pop-up** là `config.triggerType` — `delay` (sau `triggerDelay` giây), `scroll`, hoặc
  `guest` — và `config.triggerFreq` `once` | `always`. `triggerType` rỗng thì không bao giờ mở.
- **Ảnh nền của section** là CSS mở trên section: `style.backgroundImage` (`url(…)`, gradient,
  hoặc cả hai cách nhau dấu phẩy — gradient đứng trước là lớp phủ giữ chữ đọc được), cùng
  `backgroundSize: "cover"` và `backgroundPosition`. Nền ảnh khiến `sb_template_use` không đọc gì từ
  band đó và `sb_review` không chấm tương phản trên nó; `sb_look` nói chữ trên ảnh không được kiểm.

## `sb_add`

| Tham số | Kiểu | Ghi chú |
| --- | --- | --- |
| `parent_id` | string | |
| `spec` | object | `{ type, name?, style?, config?, specials?, responsive?, children? }` — **lồng nhau**; `responsive` là `{ desktop|laptop|tablet|mobile: { style?, config? } }` (key config chỉ-base được chuyển về base, như `sb_set`). Key khác bị từ chối — click dùng `sb_event`, dữ liệu `sb_bind`, hover `sb_set` với `state` |
| `index` | number? | Mặc định nối vào cuối — trừ khi thêm vào ROOT của trang có footer dùng chung: khi đó mặc định là cuối band GIỮA (nối sau footer thì bước kiểm tra thứ tự band chặn lần lưu) |
| `menu_item_id` | string? | Chỉ cho mega menu: với cha là `menu` và `spec.type: "menu-panel"`, đây là id dòng trong `specials.menuItems` mà dropdown của nó trở thành panel. Bị từ chối với mọi cặp cha/con khác |
| `dry_run` | boolean? | Mặc định true |
| `force` | boolean? | Bỏ qua một guard mềm; thông điệp được trả về trong `forced[]` thay vì ném lỗi. Guard cứng bỏ qua tham số này — xem "Mỗi lần ghi kiểm tra gì" |

**Một dòng menu thành MEGA PANEL** đúng như nút "Edit dropdown" của editor:
`sb_add { parent_id: <menu>, menu_item_id: <id dòng>, spec: { type: "menu-panel", children? } }`
nối panel vào cuối danh sách con của menu và ghi `panelId` cho dòng đó (khớp theo `id` ở mọi độ
sâu) trong cùng một lần lưu. Các link của dòng vẫn nằm trong snapshot. Ngoài trường hợp này menu
không phải container, nên `menu-panel` thiếu `menu_item_id` — hoặc lồng trong spec dưới một menu
mới — bị từ chối và được chỉ tên tham số; id dòng không tồn tại bị từ chối kèm danh sách id thật;
dòng có `panelId` đang trỏ tới một panel còn sống bị từ chối (thêm nội dung vào panel đó, hoặc
`sb_remove` nó trước). `panelId` không trỏ tới node nào được coi là chưa có panel, giống cả hai
renderer. `sb_remove` panel sẽ xoá `panelId` của dòng trong cùng lần lưu, và `sb_store
action:"menu"` giữ nguyên `panelId` của mọi dòng khi bind lại. `sb_move` panel bị từ chối (dòng sẽ trỏ tới node menu không
còn giữ — hãy `sb_remove` nó), `sb_duplicate` trong cùng trang cũng vậy (bản sao không dòng nào trỏ
tới — hãy tạo panel riêng cho dòng khác). Thêm đúng cách thì không có ghi chú `inert`.

Truyền `children` để dựng nguyên một section trong một lần gọi. Từ chối element root-only
đặt trong section, con nằm ngoài whitelist của cha, và mọi lần thêm vào node không phải
container.

**Kết quả ánh xạ id → type.** `added: { "<id>": "<type>", … }` chứa các node của spec (và nội
dung seed con nếu có) theo thứ tự dựng; `satellites: { "<id>": "<type>" }` chứa những gì treo
trên config của node chủ — một empty state cùng heading/text bên trong, skin item của accordion —
nên id satellite không bao giờ bị nhầm với con của bạn. Trước đây đó là một danh sách id phẳng.

**Nội dung seed nói ngôn ngữ của site.** Empty state được tạo ở đây ("No products yet",
"This item is unavailable", …) được viết lại qua đúng bảng `SEED_COPY_VI` mà `sb_page_create`
dùng khi `settings.locale` của site là `vi` — hoặc không đọc được, cùng mặc định. Settings chỉ
được đọc khi lần thêm tạo ra nội dung như vậy.

**`media-dataset` trong một card là một ảnh.** Thêm không có con dưới `dataset-block` (card
của list) hoặc `cart-item` mà không tự đặt `config.layout`, nó được gieo `layout: "single"` —
đúng như preset card và dòng giỏ hàng của editor. Mặc định `bottom` vẽ ảnh chính cộng một dải
thumbnail dưới mỗi card.

`inert` nêu element render được nhưng không nối vào đâu; gợi ý về vị trí (`accordion-content`,
`menu-drawer`, một satellite) im lặng khi cha của nó — `parent_id` với gốc spec, node spec bao
ngoài với con — là đúng node chủ mà nó render dưới. `base_only` (ở đây và ở `sb_set`) giải thích
một lần và liệt kê mọi key config đã chuyển về base.

**SATELLITE cũng thêm theo cách đó.** Khi `spec.type` là một satellite mà cha khai báo —
`icon` → `cart-count` (huy hiệu giỏ hàng), `tab` → `tab-item`, … — nó được gắn đúng như
`addDetachedNode` của editor: `data.parent` là node chủ, KHÔNG nằm trong danh sách con của chủ,
và `config[<key>]` ở base của chủ trỏ tới nó (`cartCountId` cho huy hiệu). `index` bị bỏ qua;
chủ đã có một cái còn sống thì bị từ chối. `sb_remove` một satellite cũng xoá key đó.
Satellite mà editor sinh ra thành cả cây con (`list-empty` của một list: glyph, tiêu đề, dòng mô tả)
đến kèm cây seed đó trừ khi bạn truyền children — ở cấp ngoài cùng hay LỒNG trong một spec, khi đó
nó thay chỗ cái mà node chủ lẽ ra tự tạo.


Phần tử vừa tạo mang sẵn BINDINGS mà kiểu của nó cần: `text-dataset` đã đọc `product.title`,
`pricing-dataset` có đủ sáu khoá giá, `list-dataset` có target repeater. Editor suy chúng lúc
kéo thả và defaults của element không mang, nên trước đây mọi phần tử dữ liệu server này tạo
ra đều lưu được, publish được và render mãi placeholder. Binding của tile record lấy từ
`recordField` — xem "Danh sách record" bên dưới.

**Các kind lấy từ chính factory, và kind lạ thì BỊ TỪ CHỐI.** Mọi `case '<kind>':` trong
`datasetBindings.ts` của nền tảng (cộng `BINDING_KIND`) được liệt kê lúc codegen, nên `tags`,
`rating`, `rating_count` và các kind khoá học (`level`, `lessons`, `students`, `duration`,
`instructorTitle`, `instructorBio`) đều bind đúng trường của nó. Danh sách viết tay từng thiếu
`tags`, và `{datasetSource:"product", kind:"tags"}` rơi về dòng product đầu tiên — `product.title`
— nên dòng "tag thông số" hiện tên sản phẩm. Với element có các dòng khác nhau theo kind
(`text-dataset`, `pricing-dataset`), kind mà catalog không biết giờ bị từ chối kèm danh sách kind
hợp lệ; element không có trục kind vẫn rơi về theo nguồn. `summary` trên `text-dataset` của
product bind `product.summary` — mô tả ngắn một dòng, chữ thường, đúng dòng mà THẺ sản phẩm cần
(web_builder 69a6becbb; trước đó kind này rơi về tiêu đề). `description` vẫn là phần thân
rich-text.

**Khối giá là một cha `prices` chứa hai lá**, đúng hình picker của editor thả ra và seed trang
product dùng: một `pricing-dataset` trần sinh ra kèm lá `kind:"price"` và lá `kind:"compare_price"`,
mỗi lá giữ typography riêng — nên giá gạch ngang được style trên lá của nó. Meta của element ghi
`isContainer:false` (người dùng không THẢ vào được), và `sb_add` / `sb_move` chỉ có đúng một ngoại
lệ: lá `price` / `compare_price` dưới cha `prices`. Node thêm với kind khác sinh ra trần.

**Một FILTER được tạo ra kèm sẵn các DÒNG mà nó render.** Renderer Go chỉ đọc
`specials.filterValues`; hộp thoại filter của editor ghi các dòng đó lúc lưu, lấy từ
`GET /api/sites/{siteId}/filter-facets`, nên `filter-checkbox` / `filter-radio` / `filter-tag` /
`filter-color` / `select` thêm từ đây trước kia không render gì. Khi thêm một filter với
`filterValueMode` `all` (mặc định) và chưa có `filterValues`, các dòng được dựng như hộp thoại:
`category` theo thứ tự cây kèm `depth` và `slug`, `brand`, `tag`, và `attribute` (cần
`specials.filterAxis` = tên trục tuỳ chọn); `availability` là cặp cố định `in_stock` /
`out_of_stock`, nhãn theo ngôn ngữ của site (vi "Còn hàng"/"Hết hàng", en "In stock"/"Out of
stock"); `price` dựng một dòng cho mỗi mục `specials.filterRanges` (`[{ fromCents, toCents|null }]`,
đơn vị nhỏ nhất) với giá trị `<fromCents>-<toCents>` (đầu mở `<fromCents>-`, đúng ngữ pháp
storefront lọc theo) và nhãn theo tiền tệ của site. Dòng trong `filterExcluded` được ghi ở trạng
thái tắt, `filterColors` được tô vào. Kết quả liệt kê `filters: [{ id, source, rows }]`, hoặc
`{ id, source, note }` khi không dựng được — filter giá thiếu khoảng, filter thuộc tính thiếu trục,
đọc facets lỗi (không bao giờ làm hỏng lệnh thêm). `sort` và các nguồn blog/khoá học không được
dựng. `sb_set` dựng lại các dòng khi `filterSource`, `filterAxis` hay `filterRanges` đổi (trừ khi
cùng lần gọi đó ghi `filterValues`); dry run của nó báo số dòng, không in các dòng.

## `sb_set`

| Tham số | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | string | |
| `namespace` | `style` \| `config` \| `specials` | |
| `keys` | object | Có thể bỏ khi `unset` đã làm phần việc |
| `unset` | string[]? | Các key cần XOÁ khỏi đúng slot đó — cách duy nhất để hoàn tác một lần ghi. Đặt `null` không tương đương: null là một giá trị được lưu, nên override vẫn bị tính là đang tồn tại |
| `breakpoint` | `desktop` \| `laptop` \| `tablet` \| `mobile` | Mặc định `desktop` |
| `base` | boolean? | Ghi ở base thay vì theo breakpoint |
| `edits` | array? | Nhiều node trong một lần gọi: `[{ id, namespace, keys?, breakpoint?, base?, state?, unset? }]` (`keys` có thể bỏ khi có `unset`); các tham số một-node ở trên khi đó bị bỏ qua |
| `dry_run` | boolean? | Mặc định true |
| `force` | boolean? | Bỏ qua một guard mềm; thông điệp được trả về trong `forced[]` thay vì ném lỗi. Guard cứng bỏ qua tham số này — xem "Mỗi lần ghi kiểm tra gì" |

**Base và breakpoint.** `sb_set` mặc định ghi theo breakpoint, vì một thiết kế nên đáp ứng. Base cũng hợp lệ — cascade giải một khoá theo thứ tự *slot hiện tại → rộng hơn → base → hẹp hơn*, nên base là lớp dự phòng, và là chỗ default của chính mỗi element được gieo vào. Dùng base cho giá trị thật sự không nên thay đổi.

`specials` luôn ở base: nội dung không phải đại lượng.

Chạy khô trả về `patches` và, lần đầu trong một process, một `note` nhắc lại luật base và
breakpoint ở trên. Ghi thật trả về các khoá đã set và `rev` mới, kèm `shared` ở lần đầu trong
một process lệnh sửa node bên trong một global section hay overlay dùng chung — một câu cho mỗi
master, nêu tên nó và số node của nó mà lệnh đã sửa.


**Phần tử dữ liệu đi theo dữ liệu của nó.** Ghi `config.kind` hoặc `config.datasetSource` sẽ
suy lại luôn bindings của phần tử đó, vì bindings CHÍNH LÀ hàm của hai khoá này. Để nguyên
thì một text-dataset chuyển từ tên sản phẩm sang tên bộ sưu tập vẫn đọc `product.title`, mà
ngoài trang sản phẩm thì khoá đó không giải ra gì: nó render rỗng và không nói gì. Cặp giá
trị mà bảng sinh sẵn không biết thì giữ nguyên bindings chứ không xoá — bind sai đã tệ, không
bind còn tệ hơn.

**`globalId`, `appBlockId` và `appBlockHash` bị từ chối.** Đó là dấu MÁY CHỦ đóng khi nó ghép
một cây con dùng chung lên trang; tài liệu THAM CHIẾU tới nó bằng `globalRef` / `appBlockRef`.
Tự viết dấu đã-ghép thì lần lưu kế tiếp sẽ rã node của bạn đè lên master, làm trống nó cho
mọi trang mang nó. Không phải giả định: một lần chạy đã làm trắng bốn trang. Cả `sb_add` lẫn
`sb_set` đều từ chối và nêu đúng khoá cần dùng.

- **Biến theme không phải là tách khỏi theme (TTG gap #78).** `color: "var(--wb-color-primary)"`
  theo mọi lần đổi palette, nên ghi chú tách preset chỉ báo cho giá trị literal.
- **`config.animation: {active:false}` là đủ (TTG gap #70)** — cách tắt hiệu ứng ở một breakpoint.
  Không còn cảnh báo "active:true is missing".
- **Pop-up không phải toàn site (TTG gap #74).** Ghi chú master dùng chung nói sửa cart drawer rơi
  xuống mọi trang; sửa pop-up rơi xuống các trang pop-up được gắn
  (`GET /api/sites/{siteId}/overlays/{id}/pages`, hoặc tất cả khi `allPages`).

## Global Styles: kiểu dáng, phần (part) và thành phần đã lưu

Một **kiểu dáng** (look) là một style preset trong theme của site. `sb_theme create_presets`
tạo mới, `presets` sửa khai báo của chính preset, `preset_parts` sửa các phần tại chỗ (khóa
không nêu thì giữ nguyên), còn `preset_ops` xoá, đổi tên, ẩn nháp, đổi thứ tự, nhân bản và lưu
kiểu của một node thành kiểu dáng mới (xem bên dưới). Sổ `seededStarters` không bao giờ bị server này sửa; nó được gửi lại đúng như đã đọc.

**Theme đọc về luôn có đủ mọi họ.** Nền tảng thêm mọi kiểu dáng KHỞI ĐẦU còn thiếu vào theme
lúc đọc (web_builder 2cfb280a9, ghép lúc đọc của `sitetheme`) và ghi chúng vào `seededStarters`
— trên API, khi xuất bản và ở đây — mà không ghi gì xuống. Nên một site mà editor chưa mở lại
từ khi một họ ra đời vẫn liệt kê các kiểu khởi đầu của họ đó, kiểu khởi đầu tác giả đã xoá vẫn
bị xoá, và server này không bao giờ tự gieo kiểu nào. Một lần ghi gửi lại nguyên tài liệu đã
đọc, kể cả các kiểu khởi đầu được ghép, đúng như lần lưu kế tiếp của editor sẽ lưu.

```json
{ "create_presets": [{ "id": "tab-pill", "name": "Pill", "kind": "tab",
    "parts": { "button": { "base": { "borderRadius": "999px" },
                           "states": { "active": { "backgroundColor": "#171717" } } } },
    "seed": { "config": { "tabPosition": "left" } } }], "dry_run": false }
```

**Kind** là `PRESET_KINDS`. Các kind có phần (`parts`):

| kind | phần (trạng thái) | họ khóa bị chặn |
| --- | --- | --- |
| tab | button (hover, active) | — |
| accordion | header (hover, active), body | body: `display` |
| menu | item (hover, active), sub | sub: `display`, `position`, `top/right/bottom/left`, `inset`, `z-index` |
| list | item (hover), icon | — |
| content-list | item (hover), arrow (hover), dot (active) | — |
| countdown | box, digit, label | — |
| carousel | arrow (hover), dot (active) | arrow: `background`, `color`, `--*`; dot: `background`, `--*` |
| form | submit (hover), next (hover), back (hover) | tất cả: `display` |
| filter | option (hover, active), box (hover, active), track, range, handle | option: `color`, `border`, `--*`; box: `background`, `border`, `outline`, `--*`; track: `height`, `background`, `--*`; range: `background`; handle: `width`, `height`, `border`, `background` |
| price | compare, percent | compare: `color`, `display`, `--*`; percent: `display` |
| variants | option (hover, active), label | option: `opacity`, `display`, `cursor` |
| quantity | button (hover) | button: `--*` |

Một họ chặn chính nó và mọi khóa con (`border` chặn `borderTopColor`). Nền tảng vẫn LƯU một
phần lạ, một trạng thái không có hoặc một khóa bị chặn mà không tô gì, nên `sb_theme` từ chối
cả ba trước khi ghi. Tạo một kind có phần mà không kèm `parts` vẫn được: editor tự điền từng
phần từ seed của skin khi mở site. **Seed:** chỉ `tab` có, `config.tabPosition` (`top`,
`bottom`, `left`, `right`). Seed được chép lên tab một lần, lúc thả.

**Các họ**, với tên mà Global Styles hiển thị (vi / en). Lần đọc `sb_theme` đầu tiên trong phiên
liệt kê mọi họ dưới dạng dữ liệu (`families`: phần tử mặc nó, các khóa style mà điều khiển của
nó ghi, các phần và khóa seed).

| kind | Global Styles | phần tử mặc | kiểu dáng giữ gì |
| --- | --- | --- | --- |
| badge | Huy hiệu / Badges | `sale-badge`, `cart-count` | chữ, nền, bo góc, viền, đổ bóng, lề ngoài |
| card | Thẻ / Cards | `dataset-block` (thẻ Sản phẩm) | nền, bo góc, viền, đổ bóng, lề trong, lề ngoài |
| overlay | Khung nổi / Overlays | `popup`, `cart-drawer`, `dropdown-panel`, `menu-drawer` (ngăn kéo của menu hamburger) | nền, bo góc, viền, đổ bóng, lề trong, lề ngoài |
| price | Giá / Prices | `pricing-dataset`, `flash-sale-price` | chữ, khung; phần `compare` (Giá gốc / Compare-at price), `percent` (Phần trăm giảm / Discount %, chỉ giá flash sale) |
| variants | Biến thể / Variant pickers | `product-variants` | khung; phần `option` (nút / ô màu, hover + active) và `label` |
| quantity | Số lượng / Quantity selectors | `quantity-dataset` | khung; phần `button` (nút +/−, hover) |
| rating | Sao đánh giá / Star ratings | `rating-stars` | Màu sao / Star colour, Màu nền / Empty star; bo góc, viền, đổ bóng, lề trong, lề ngoài |
| progress | Thanh tiến trình / Progress bars | `free-ship-bar`, `flash-sale-progress` | Màu nền / Track color, Màu lấp đầy / Fill color (cả hai thanh), Bo góc thanh / Bar corner (chỉ thanh miễn phí vận chuyển); nền, bo góc, viền, đổ bóng, lề trong, lề ngoài, phông chữ |
| player | Trình phát video / Video players | `video`, `youtube`, `vimeo` | bo góc, viền, đổ bóng, lề ngoài |

Đếm ngược / Countdowns có thêm Màu ô / Box color, Bo góc ô / Box corner và Màu số / Digit color,
còn Bộ lọc / Filters có Màu chọn / Selected (màu nhấn của cả năm dạng filter). Kiểu khởi đầu
`filter-accent` tô bằng màu chính (primary) của bảng màu, không phải một vai trò của scheme, nên
dấu tích trắng vẫn thấy được trong section Tối.

Các họ này là TỰ CHỌN: một node chỉ theo kiểu dáng sau khi được chọn, nên mọi node đang có giữ
nguyên vẻ ngoài. **Kích thước không phải kiểu dáng**: không họ nào giữ width, height hay min/max;
chúng ở lại trên node. Kiểu dáng chọn cho phần tử không phải chủ seed của họ (số lượng giỏ, ngăn
giỏ hàng, khung dropdown, giá flash sale) tô giá trị của kiểu dáng chứ không phải của phần tử đó.
MÀU giá gốc vẫn là `config.compareColor` của từng giá.

**Kiểu dáng trên config.** Màu sao, nền / phần lấp đầy / bo góc của thanh, ô đếm ngược và màu
nhấn của filter là CONFIG của node. Kiểu dáng giữ biến host mà trình render đọc khi khóa config
đó vắng (`CONFIG_LOOK_VARS` trong catalog: `starColor` → `--wb-star-color`, `barRadius` →
`--wb-fsb-radius` theo px…). Mặc kiểu dáng gỡ giá trị config bằng seed của node, bỏ kiểu đặt
lại seed, còn giá trị riêng của tác giả được giữ và thắng. Một kiểu thanh tiến trình mặc cho cả
hai thanh, nên mỗi màu được ghi theo cả hai cách viết (`--wb-fsb-track` và `--fsp-track`);
`from_node` trên thanh nào cũng vậy.

**Giới hạn.** Kiểu dáng menu tới 4 cấp menu con. Cỡ ô, bo góc, viền của filter và khoảng cách,
cỡ chữ số của countdown vẫn là config của node (kích thước không phải kiểu dáng). `filter` là
một kind cho năm dạng. Phần box không có tác dụng trên
filter dạng tag hoặc slider, phần option không có tác dụng trên slider, còn track/range/handle
chỉ dùng cho slider. Màu mũi tên và chấm của carousel là biến của host, nên một carousel trần
lồng trong carousel đã tạo kiểu sẽ thừa hưởng chúng.

**Mặc một kiểu dáng** là `sb_set` `specials.stylePreset`. `sb_set` áp kiểu dáng giống editor,
trong cùng một lần lưu. Các giá trị sau sẽ che kiểu dáng nên được xoá:

- giá trị skin của form bằng giá trị fallback (base và mọi breakpoint), khi form trước đó chưa
  mặc kiểu dáng nào;
- giá trị riêng của nút trong form bằng seed của nút (chỉ trong cùng tài liệu);
- giá trị bằng seed của skin tab, accordion hoặc menu, với các khóa mà phần đó cung cấp;
- `gap` riêng của menu (seed 16px, 8px trên mobile), ở từng lớp mà chính preset có `gap`. Lớp
  nào preset không nói gì thì giữ gap của node, nên một preset menu tạo ra không kèm gap vẫn để
  nguyên 16px và 8px của menu;
- tương tự cho mọi khóa mà phần tử badge, card, overlay, price, variants hoặc quantity tự seed
  (dáng viên thuốc của badge, lề trong của thẻ, bo góc của pop-up, viền của bộ tăng giảm): giá
  trị bằng seed rời node ở từng lớp mà kiểu dáng giữ khóa đó, dưới BẤT KỲ cách viết nào
  (`borderRadius` hay bốn khóa góc, `border` hay các phần của nó);
- màu (và bo góc) config bằng seed của sao đánh giá, thanh tiến trình, đếm ngược hoặc filter, ở
  từng lớp mà kiểu dáng giữ biến của nó. Khi một lớp hẹp hơn giữ giá trị riêng của tác giả, lớp
  base thành chốt `null` (không bao giờ là `""`);
- skin option và label của bộ chọn biến thể, skin nút của bộ tăng giảm số lượng, như skin tab;
- trên giá mà picker thả (khối `prices` chứa một lá giá và một lá giá gốc, trong các ô giá và
  thẻ Sản phẩm), chữ picker ghi trên các lá và `0px` của khối — chỉ với khóa kiểu dáng đang giữ.
  Kiểu dáng mặc trên khối cũng gỡ chữ đó khỏi hai lá (chúng thừa hưởng); lá bỏ kiểu riêng khi
  khối vẫn mặc kiểu thì không lấy lại chữ. Giá ngoài dạng đó (tạo trần, trên lưới, trong dòng giỏ)
  không bị gỡ gì. Kiểu dáng sửa về sau qua `sb_theme` tới được các giá trên trang đang mở (xem
  bên dưới);
- giá trị do thẻ Form look và Menu look cũ (đã bỏ) ghi lên node: giá trị skin của form, các ô
  chọn, khung giờ và thẻ thanh toán của form, style và hover của các nút, cùng giá trị thường,
  hover và active của skin liên kết menu, cùng `gap` lớp base của menu khi skin liên kết vẫn
  đang mặc đúng kiểu cũ đó. Chỉ lớp base được đọc theo cách này. Giá trị bạn tự
  đặt trùng đúng với giá trị của một kiểu cũ cũng bị xoá.

Giá trị seed và giá trị của kiểu cũ chỉ được xoá **khi theme đã lưu của site (GET theme) có
preset đó**. Preset mà server chưa có thì chỉ mặc trên danh nghĩa: không tô gì và `preset_apply`
nói rõ điều này. Hãy tạo preset trước rồi đặt lại. `preset_apply` cũng liệt kê các khóa skin còn
giữ giá trị của tác giả, vẫn ưu tiên hơn phần.

**Bỏ một kiểu dáng** là `sb_set` với `unset:["stylePreset"]` (hoặc `stylePreset:""`). Cùng lần
lưu đó đặt lại các seed để node không bị trơ trụi:

- mỗi nút của form nhận lại mọi giá trị seed mà lớp base của nó đang thiếu;
- skin của tab, accordion hoặc menu nhận lại seed ở từng lớp đang thiếu (base, breakpoint,
  hover, active), khi kiểu dáng vừa bỏ có phần đó;
- menu nhận lại `gap` seed ở từng lớp mà kiểu dáng vừa bỏ có giữ gap, và mọi khóa đã seed của
  các họ mới cũng vậy, kể cả màu config (giá do picker tạo nhận lại chữ của lá). Thẻ Sản phẩm do
  picker thả nhận lại `0px`, chỉ ở desktop. Thẻ ngoài dạng đó nhận lại lề trong seed
  (24/20/16px): thẻ tự dựng không có giá, hoặc thẻ Sản phẩm đã bị xoá trạng thái rỗng, ảnh, cột
  hay giá.

Chỉ giá trị còn thiếu mới được ghi: mọi khóa seed mà nút đang thiếu ở lớp base, kể cả chốt
rỗng `""`, và từng lớp skin hoặc gap chưa có gì. Giá trị của kiểu cũ không quay lại, và giá trị
skin của form bằng fallback đã bị xoá khi form mặc kiểu dáng lần đầu cũng vậy. Seed cũng được
đặt lại khi node được gán một preset mà theme đã lưu chưa có, vì trang đã xuất bản không hiện
kiểu dáng nào ở đó. `preset_apply.restored` đếm các lần ghi này, còn `cleared` đếm các lần xoá.
Chạy thử (dry run) liệt kê tất cả trong `patches`.

Khi không đọc được theme, bỏ kiểu dáng vẫn đặt lại seed của nút, nhưng seed của skin thì không
được đặt lại trừ khi kiểu dáng đó là kiểu khởi đầu, và `preset_apply` nói rõ điều này. Preset mà
theme đã lưu thuộc họ khác (kiểu `tab` trên form) bị từ chối và không có gì được ghi.

**Kiểu dáng menu mang theo gap.** `sb_theme create_presets` cấp cho preset `menu` mới cả hai
lớp gap (`base.gap` 16px và `responsive.mobile.gap` 8px) khi lời gọi không nêu, giống nút Thêm
của editor. Xoá một trong hai qua `presets` (`gap:""`) sẽ ghi lại seed đó thay vì giá trị rỗng.
Mọi khóa khác đặt `""` trong `presets` hoặc `preset_parts` sẽ rời kiểu dáng, như trong Global Styles.

**Sửa kiểu dáng tới được trang đang mở.** Một lần vá `presets` / `preset_parts` hoặc
`preset_ops` delete chạy lại việc nhường seed trên mọi node của trang ĐANG MỞ đang mặc kiểu đó.
Các lần ghi nằm trong cùng lời gọi, sau khi theme được lưu; chạy thử thì liệt kê chúng. Chỉ khóa
có trạng thái "được giữ" thay đổi mới được ghi. Khóa kiểu dáng vừa có thêm gỡ các giá trị bằng
seed. Khóa vừa mất, hoặc kiểu dáng bị xoá, đặt lại seed. Giá trị tác giả gõ lại đúng bằng seed
không bị gỡ lần nữa khi sửa một khóa khác, và skin của phần không bị đụng tới. `handed_over`
nêu các node đã đổi theo từng kiểu dáng. Node mặc kiểu nằm trong một app block được bỏ qua và
liệt kê ở `not_handed_over`, vì phần bên trong block theo app của nó; lần sửa theme vẫn được
lưu. Nếu lưu trang thất bại sau khi theme đã lưu, lỗi nêu các node chưa được nhường seed: mặc
lại kiểu đó trên từng node bằng `sb_set stylePreset`, việc này nhường lại mọi thứ. Với kiểu đã
xoá, lỗi nêu các giá trị seed: chọn một kiểu khác cùng họ, hoặc ghi lại các giá trị đó bằng `sb_set`. Node mặc kiểu đó ở trang khác nhận thay đổi khi kiểu
được chọn lại ở đó, hoặc được sửa khi trang đó đang mở.

**Trang đã xuất bản chỉ mang các kiểu dáng nó mặc.** Storefront biên dịch rule preset cho các
class `wb-sp-…` trong HTML được phục vụ cộng với mọi `stylePreset` mà tài liệu trang nêu. Nó dùng
lại toàn bộ stylesheet khi có mã server không đọc được (code component, `<script src>`, custom
code nhắc tới `wb-sp-`). Nên một class `wb-sp-…` do script của bạn thêm lúc chạy chỉ có rule khi
một trong các điều đó đúng.

**Form thừa hưởng kiểu dáng.** Một BẢN ĐẶT form trên trang (node `form` có `formId`) thường
**không** có `stylePreset`. Nó theo kiểu dáng đặt trên gốc tài liệu form, và `"none"` hoặc để
trống trên bản đặt nghĩa là "theo form". Preset đặt trên bản đặt không xoá được seed bên trong
tài liệu form.

**`preset_ops`** — một mảng chạy THEO THỨ TỰ (thao tác sau thấy kết quả của thao tác trước),
mặc định chạy thử như mọi lần ghi ở đây, và bị từ chối cả cụm nếu có một thao tác sai:

| op | nhận | làm gì |
| --- | --- | --- |
| `delete` | `id` | Xoá kiểu dáng. Nêu các node trên trang đang mở đang mặc nó; seed chúng đã nhường được đặt lại trong cùng lời gọi (`handed_over`). Node mặc nó ở trang khác giữ id và tô giá trị riêng (`sb_set stylePreset ""` ở đó đặt lại seed). Nói rõ khi đó là kiểu mặc định của một phần tử. |
| `rename` | `id`, `name` | |
| `draft` | `id`, `draft` (true/false) | Bản nháp bị ẩn khỏi picker nhưng vẫn tô ở nơi đang mặc. |
| `move` | `id`, MỘT trong `before` / `after` (id kiểu dáng khác) | Thứ tự picker liệt kê. |
| `duplicate` | `id`, `new_id`, `name` | Bản sao sâu (base, responsive, hover, parts, seed), đặt ngay sau bản gốc. |
| `from_node` | `node_id` (trên trang ĐANG MỞ), `id`, `name` | Lưu kiểu của node đó thành kiểu dáng mới của họ nó, như "Lưu thành kiểu" của editor: các khóa style riêng mà họ cung cấp (cùng các lớp breakpoint), hover base, màu config của sao đánh giá / thanh tiến trình / đếm ngược / filter (thành biến của kiểu dáng, của thanh thì theo cả hai cách viết) và, với tab / accordion / menu / bộ chọn biến thể / bộ tăng giảm, giá trị skin thành các phần của kiểu dáng — tất cả rời KHỎI node, rồi node mặc kiểu mới, nên trang không đổi gì (trừ bản đặt form, xem dưới). Kiểu của form là skin trường: các giá trị skin (lớp base và breakpoint, `inherit` khi lớp rộng hơn đã đặt) thành biến `--wb-field-*`, giá trị bằng fallback được đặt null và seed của các nút được gỡ, như editor; trên một bản đặt (`specials.formId`) kiểu đã lưu do bản đặt mặc và đè lên kiểu của thẻ form, đúng như editor. Bị từ chối, có nêu lý do: phần tử không có họ, và node đang mặc một kiểu dáng của họ nó mà theme có (editor chỉ hiện "Lưu thành kiểu" khi node chưa mặc kiểu nào) — hãy `duplicate` kiểu đó. |

Id lạ bị từ chối; id đã có bị từ chối và nêu cả hai. Theme được lưu trước, các lần ghi lên node
của `from_node` lưu sau, trong lần lưu của trang đang mở — hai lần ghi chứ không phải một: nếu lưu
trang thất bại thì kiểu dáng mới đã có và node không đổi, câu trả lời nói rõ (chạy lại `sb_set
stylePreset` hoặc xoá kiểu dáng đó).

**Thành phần đã lưu** là section template có `kind:"block"`. `sb_templates` liệt kê chúng ở
`components` (danh sách của nền tảng khi không có `?kind` chỉ trả section, nên phải hỏi riêng),
còn `sb_templates kind:"block"` chỉ liệt kê chúng. `sb_store action:"template_save"
template_kind:"block"` lưu bất kỳ node nào, không chỉ section của trang, và `template_id` ghi đè
một mẫu (section lẫn thành phần). `sb_template_use kind:"block" parent_id:<container>` chèn một
thành phần làm con cuối của container. `sb_store action:"template_remove" template_id` xoá một
thành phần (mặc định chạy thử): tìm id ở cả hai danh sách, từ chối mẫu của site khác hoặc của tổ
chức, và chỉ xoá một section template khi có `template_kind:"section"` — nên gõ nhầm id không
bao giờ xoá mất một section trong thư viện. Trang đã đặt nó giữ bản sao của mình.
`site_template_remove` rút cả SITE khỏi mẫu của tổ chức, không bao giờ xoá một thành phần. Block không rời khỏi site của nó: chia sẻ hoặc
instantiate trả về `400 block_not_shareable`, và PATCH có `kind` trả về `400 kind_immutable`.

## `sb_move` / `sb_remove`

| Tham số | Kiểu | Ghi chú |
| --- | --- | --- |
| `force` | boolean? | Bỏ qua một guard mềm; thông điệp được trả về trong `forced[]` thay vì ném lỗi. Guard cứng bỏ qua tham số này — xem "Mỗi lần ghi kiểm tra gì" |

`sb_move` nhận `id`, `parent_id`, `index`. `sb_remove` nhận `id` và xoá cả cây con. Cả hai
từ chối đụng vào **site overlay** — nó được ghép lên ROOT lúc đọc và bóc ra lúc ghi, nên sửa
ở đây lúc lưu sẽ không có tác dụng gì — và mọi thứ **bên trong app block**, cùng lý do.
`sb_move` từ chối chuyển node vào chính hậu duệ của nó, việc sẽ tách rời cây con đó mà không
báo gì, và từ chối chuyển *vào* một app block.

## Mỗi lần ghi kiểm tra gì trước khi lưu

Năm luật của nền tảng, được viết thành code có test chứ không phải ghi chú:

1. **Thứ tự băng** — con của ROOT phải đọc `[header][middle][footer]`. Sai là nền tảng từ
   chối *mọi* lần lưu (`ErrBandOrder`).
2. **Overlay** bị loại khỏi mọi luật cấp ROOT, đúng như nền tảng loại nó trước khi tự kiểm.
3. **Global** là master dùng chung (overlay cũng vậy); `sb_set` nói một lần cho mỗi master mỗi
   process rằng sửa nó là sửa mọi trang, và publish thì lan.
4. **Luật responsive** — xem `sb_set` ở trên.
5. **App block** — xem ngay dưới.

### App block

Một app trên marketplace đóng góp nguyên một cây con vào trang. Tài liệu chỉ lưu **một node
tham chiếu**, đóng dấu `specials.appBlockRef`; lúc đọc nền tảng dựng markup của app bên dưới
nó và đóng dấu `appBlockId` lên gốc block; lúc lưu `DecomposeAppBlocks`
(`server/internal/page/globalservice.go:56`, sau overlay, trước `Decompose`) thu cả cây con
về lại đúng node tham chiếu đó. Nên một sửa đổi bên trong block đã ghép không được lưu ở đâu
và không được báo ở đâu — tài liệu cục bộ đúng, lần lưu thành công, và thay đổi biến mất.

Vì thế mọi lần ghi đều từ chối node **bên trong** block, nêu tên gốc block và nói rõ sửa đổi
sẽ mất: `sb_set`, `sb_bind`, `sb_remove` và `sb_duplicate` trên một hậu duệ thật sự, còn
`sb_add` hay `sb_move` thì với bất kỳ node nào của block — kể cả gốc — làm đích. Bản thân gốc
vẫn set, chuyển hoặc xoá được, vì nó *chính là* node tham chiếu và `specials.appBlockValues`
trên nó là nơi thiết lập của chủ cửa hàng nằm. Outline cắm cờ `app: true` cho nó, và
`sb_review` bỏ qua phần bên trong: placeholder ở đó là của app, không phải việc của trang này.

Cộng thêm tính toàn vẹn cây: không có id con trỏ vào hư không, không có con trỏ cha mâu
thuẫn với danh sách con, không có node nào không với tới được từ ROOT.

### `force`, và guard nào nhường nó

Guard ở đây có hai loại. Guard **mềm** khẳng định renderer làm gì — "key này biên dịch ra
không gì cả", "phần tử này không nhận con như vậy", "repeater này chỉ render con đầu tiên" —
dựa trên bản sao platform trong catalog, vốn có thể cũ hơn deployment bạn đang ghi vào. Lời
từ chối của nó kết thúc bằng `Pass force:true to write anyway.`, và với `force:true` lệnh
ghi vẫn đi, thông điệp quay về trong `forced: [...]`, cả ở dry run. Mềm: kiểm tra bên trong
và cha của app block, `childAllows` và root-only, template thứ hai dưới `list-dataset`, và
các kiểm tra stuck / stuck-after / reveal / hover-config / hover-host.

Guard **cứng** bảo vệ một bất biến chính platform thực thi hoặc một lệnh ghi không có đường
lùi, và `force` không bao giờ chạm tới: thứ tự band (platform từ chối save), stamp đã compose
(`globalId` / `appBlockId` làm trống master trên mọi trang), xoá hoặc nhân bản ROOT, loại
phần tử không tồn tại, root của overlay (bị bỏ khi ghi, nên lệnh ghi bị ép sẽ là no-op được
báo là xong), node chuyển vào chính cây con của nó, và `specials` kèm state. Lời từ chối cứng
không mang gợi ý `force`, đó là cách phân biệt mà không cần thử.

---

### Kiểm tra cảnh báo, và dry run nói đúng sự thật

Kết quả `sb_add` và `sb_set` có `checks: [{ code, id?, key, problem, fix }]` — `sb_add` kiểm
tra mọi node trong spec lồng nhau. Mã: `unknown_key` (key config/specials mà element không được
biết là có đọc — vẫn được ghi, vì 412/577 control của inspector không khai báo đích ghi và một
lệnh từ chối sẽ chặn cả key thật), `unknown_value`, `unknown_icon` (tên nằm ngoài manifest icon
ghi vào key mà một icon picker ghi — publish ra ngôi sao mặc định hoặc không có icon; phần fix
liệt kê tối đa năm tên gần nhất), `animation`, `dead_key`, `precondition`,
`unsupported_setting`, `text_markup` (thẻ HTML trong `specials.text` thường của element có
cặp `textHtml` — nó render bị escape, lộ nguyên thẻ), `rich_dropped` (thẻ hoặc thuộc tính
trong `specials.textHtml` mà schema rich-text inline của editor không tạo ra được — `<p>`,
`<div>`, `<h2>`, một `class`, `href` tới `javascript:`/`data:` (kể cả dạng mã hoá entity — `&#106;avascript:` được đọc như nền tảng giải mã), một comment HTML — nêu tên từng cái: cổng render của nền tảng bỏ CẢ giá trị và hiện
`text` thường đã escape; xuống dòng bằng `<br>`), `cascade_tail` (key style — hoặc key style
của một state — chỉ ghi ở `laptop`/`tablet`/`mobile` mà base lẫn mọi breakpoint RỘNG hơn đều
không khai, xét trên node sau khi ghi (sb_add: spec cùng mặc định của element; sb_set: node đã lưu
sau lần ghi) — cascade fallback ngược lên và mang nó tới
mọi độ rộng lớn hơn; `sb_set pin_wider:true` ghi một giá trị base an toàn trong cùng lần lưu và
liệt kê ở `pinned`: mặc định của chính element, nếu không thì `none` cho `maxWidth`/`maxHeight`
và `auto` cho `width`/`height` chỉ khi stylesheet của element không tự đặt thuộc tính đó — và
không bao giờ khi style preset của node đặt key ở bất kỳ breakpoint nào (pin là rule ID, sẽ đè
preset); key khác vẫn chỉ cảnh báo kèm lý do), `seed_override` (`flexDirection` ghi ở base mà
chính seed của element lật lại ở một độ rộng hẹp hơn spec không nói tới — `flex-block` seed
`mobile.flexDirection: "column"`, giống editor, nên một hàng xếp dọc ở 390; ghi
`responsive.mobile.style.flexDirection` để giữ hàng), `hidden_band` (`config.hidden: true`
ở base hoặc desktop trong khi `laptop`/`tablet`/`mobile` không ẩn — `hidden` không bao giờ
cascade, nên ở base nó chỉ ẩn node ở ≥1440px; muốn ẩn mọi độ rộng thì ghi `hidden: true` ở base
VÀ từng breakpoint hẹp hơn, một lệnh `sb_set` với `edits[]`; dải nào một node CHA đã ẩn thì không
tính là còn hiện — với `sb_add` là chuỗi cha của `parent_id` và các node ngoài của chính spec; với
`sb_set` là chuỗi cha sau khi áp cả `edits[]`).
`config.hidden` ghi ở desktop được
ghi vào BASE, chỗ duy nhất desktop đọc — `responsive.desktop.config.hidden` không ai đọc; ghi
hoặc `unset` `hidden` ở desktop hay base cũng xoá luôn slot chết đó, và `sb_review` báo nó là
`hidden_desktop_dead`.
`unknown_key` cũng báo khi tên control
của một bộ CHỌN ICON bị ghi như key — `config.icon` trên `icon` render ngôi sao mặc định; phần
sửa chỉ ra `specials.name`. Mỗi cảnh báo nói một lần mỗi process; dry run hiện nó mà không tiêu, nên
lần ghi thật vẫn hiện lại.

Dry run của `sb_add`, `sb_set`, `sb_move`, `sb_remove`, `sb_duplicate`, `sb_bind`, `sb_event` và `sb_template_use` chạy
cùng bước kiểm tra trước khi lưu như lần ghi thật và trả `would_refuse: "<lý do>"` khi lệnh
thật sẽ bị từ chối (ví dụ một section nằm trên header toàn cục). Không áp dụng gì cục bộ, không
gửi gì đi; dry run của `sb_template_use` đọc trang đích mà không mở nó — trang đang mở giữ
nguyên.

`sb_bind` từ chối field nằm ngoài các specials mà element hiển thị binding, kèm danh sách hợp
lệ. `sb_event` từ chối `go_to_url` / `open_page` thiếu `payload.url` (`open_page` chỉ có id
trang không tạo liên kết) và `popup` thiếu `payload.id` (overlay id của pop-up), nêu payload
mong đợi. `force: true` để ghi đè cả hai.

# Sửa trực tiếp và thị giác

## `sb_live_join`

`site_id`. Vào phòng live-edit của editor với tư cách một peer nhìn thấy được. Từ đó mọi
`sb_add` / `sb_set` / `sb_move` / `sb_remove` / `sb_bind` **đồng thời phát ra thành live op**,
nên ai đang mở editor sẽ thấy trang mọc dần, và con trỏ của agent di chuyển tới node nó đang
sửa — với điều kiện đã có số đo thật từ `sb_look`. Con trỏ với toạ độ bịa ra chỉ là diễn, nên
khi chưa đo thì con trỏ đơn giản là không nhúc nhích.

Một lần lưu mà mọi thay đổi đã phát thành op và đều được server ack sẽ ghi seat này vào
`X-WB-Live-Peer`, nên tab editor đang có sửa đổi chưa lưu nhận nó mà không hiện banner xung
đột. Mọi lần ghi khác — `sb_api_call`, `sb_page_repair`, các store flow, restore, và mọi lần
lưu có thay đổi mà phòng không nhận được — không gửi header, và tab hiện banner.

**Cần một phiên.** Socket live chỉ nhận session token — `realtime.go:38` từ chối API key —
và một lần xác thực socket bị từ chối vẫn bắn `onopen`, nên một agent chỉ có API key sẽ
"vào phòng", phát mọi sửa đổi vào khoảng không, và không bao giờ biết vì sao không ai thấy.
`sb_live_join` kiểm tra `SB_EMAIL` / `SB_PASSWORD` ngay từ đầu và từ chối kèm lý do. Mọi
tool khác đều chạy được chỉ với khoá.

**Luật nhường.** Client này không bao giờ là nguồn chân lý về tài liệu. Nó không trả lời yêu
cầu snapshot cho ai, và không phát checkpoint hội tụ nào của riêng nó. Gặp bất kỳ dấu hiệu
lệch nào — lỗ trong `seq` của server, checkpoint đến đúng seq của nó, một lần lưu bị từ chối
— nó vứt bản của mình và kéo lại từ server. Lần ghi kế tiếp được áp lại MỘT lần lên cây mới,
trừ khi phía bên kia đã sửa đúng node nó chạm tới hoặc còn sửa đổi chưa lưu — khi đó nó **báo
lỗi to** để người gọi đọc lại rồi làm lại. An toàn khi chạy cạnh người thật; người thật thắng
mọi bất đồng.

**Mọi lần ghi trang đều được báo vào phòng, dù đi qua cửa nào.** Một lần thay cả tài liệu —
`sb_api_call` `PUT …/pages/{id}/source` thô, `sb_page_repair`, một flow `sb_store` — được so
với bản đang lưu và phát thành op theo node cho ĐÚNG trang đó, khi có người trong phòng đang
mở trang ấy (thêm hai lần đọc, chỉ khi đó). Global section và overlay không cần gì: nền tảng
tự báo khi chúng được lưu. Ngoại lệ là đổi tên root: phòng không đồng bộ `root_node_id`, nên
editor đang mở phải tải lại mới thấy. Thay trang mà CHÍNH phiên này đang mở sẽ đánh dấu bản của
nó là cũ, nên lần sửa kế tiếp kéo lại trước, thay vì lưu bản cũ đè lên lần ghi đó — có hay không
có phòng live, và `POST …/pages/{id}/versions/{v}/restore` hay `…/history/{h}/restore` cũng vậy.
Trên nền tảng có báo `rev` của bản nháp, mỗi lần lưu gửi lại nó dưới dạng `baseRev`: lưu đè lên bản
nháp mà người khác đã lưu sau đó thì bị từ chối `409 source_stale`, và frame `{t:"source", pageId,
rev}` của phòng cho một lần lưu không phải của phiên này sẽ đánh dấu bản sao là cũ. Cả hai trường
hợp đều kéo lại và áp lại lần ghi một lần nếu lần lưu kia không chạm node nào của nó, còn chạm thì
từ chối rõ ràng.

## `sb_look`

| Tham số | Kiểu | Ghi chú |
| --- | --- | --- |
| `widths` | number[]? | Mặc định 1440 / 768 / 390 |
| `with_boxes` | boolean? | Mặc định true |
| `box_depth` | number? | Box cho các node tới độ sâu này trong cây. Mặc định 2, tối đa 8 |
| `node_id` | string? | Chỉ đóng khung element này thay vì cả trang |
| `url` | string? | Chụp địa chỉ này thay cho bản xem trước. Chỉ nhận `http(s)`, và chỉ địa chỉ công khai trừ khi chính `SB_API` là local |
| `format` | `"jpeg"` \| `"png"`? | `jpeg` (mặc định) nhỏ hơn và nhanh hơn; `png` khi cần màu chính xác từng pixel |

**Nó chụp trang đã LẮNG.** Mọi animation đều bị dừng trước khi cửa trập mở, vì một bức ảnh
tĩnh muốn thứ khách rốt cuộc nhìn thấy — không có bước này, một băng mang hiệu ứng hiện-dần-
khi-cuộn (`trigger: "view"`) sẽ chụp ra TRẮNG. Tiến độ của nó gắn với vị trí phần tử trong
khung cuộn, mà cú walk nạp ảnh lazy cuộn xong lại về đầu trang, nên băng đó quay về
`opacity: 0` đúng lúc chụp. Đo được: một băng trên bốn chụp ra rỗng trên một trang hoàn toàn
đúng. Script tự viết nào có chụp màn hình cũng phải làm y vậy. Transition cũng bị tắt, nên một
overlay được mở để chụp (`transform .25s` của drawer giỏ hàng) được đo ở vị trí cuối, không phải
giữa lúc đang trượt vào. Một lỗ hổng đã biết, chỉ với trang custom-code: hiệu ứng hiện ra móc vào
`transitionend` của MỘT phần tử KHÁC sẽ đứng ở trạng thái đầu, vì khi tắt transition trình duyệt
phát `transitioncancel` thay vào đó. Runtime của nền tảng không hề nghe `transitionend`.

**Tab chỉ tới được địa chỉ công khai**, kể cả khi chụp bản nháp, vì script trong trang có thể đưa
tab sang `localhost`. Ngoại lệ là khi chính nền tảng chạy ở địa chỉ nội bộ.

**Lưu trước**, rồi mint link preview đã ký và render trang bằng chính renderer Go của nền
tảng — nên bức ảnh là của *bản nháp đã lưu*, không bao giờ là của sửa đổi chưa lưu. Trả về
một ảnh mỗi bề rộng, kèm `boxes`: một mảng các bộ `[id, type, x, y, w, h]` tính bằng CSS px
ở `widths[0]`, cho các node tới `box_depth` trong tài liệu đang mở — mặc định 2 là các băng
và con trực tiếp của chúng, đúng thứ một nhận định bố cục cần; ROOT luôn được giữ. Với `node_id`, độ sâu
tính từ node đó và chỉ cây con của nó được trả về. Chú giải một dòng `boxes_format` đi kèm lần look đầu tiên trong một process. Mọi node đã render (thuộc tính `id`) vẫn
được đo và giữ trong phiên cho con trỏ hiện diện và các kiểm tra bố cục; hai trăm object in
đẹp từng tốn 27 KB mỗi lần look. `with_boxes: false` bỏ chúng đi. Findings đi kèm như với
`sb_review`, và lỗi bố cục đi kèm dưới `layout` — xem cuối tài liệu này. Node nằm trong site
OVERLAY được đo nhưng không báo: cart drawer đỗ ngoài viewport cho tới khi khách mở, nên mọi
node trong đó đều đọc ra là off-canvas — hai chục finding trên một trang vốn đúng, mà không
cái nào sửa được từ trang đó.

**Một overlay được nhận diện bằng VIỆC RENDERER CỦA NÓ LÀM GÌ, không chỉ bằng con dấu
compose — và khoảng cách đó đã phải trả giá.** Tập bỏ qua trước đây dựng từ `isOverlay` —
"node này có mang `overlayId` và nằm trực tiếp dưới ROOT không" — đúng cho trap 1 và sai ở
đây: `cart-drawer` TỰ ẩn và tự dịch mình ra ngoài (`render/nodes/cart-drawer/css.go`), nên
một drawer viết thẳng vào tài liệu trang vẫn đỗ ngoài màn hình mà không có con dấu nào. ĐO
trên một storefront thật: mọi trang đều đúng như vậy, nên tập bỏ qua RỖNG và `sb_look` báo
MƯỜI BA finding off-canvas mỗi trang ở mọi khổ, trên những trang hoàn toàn đúng — đúng cái
"danh sách không ai đọc" mà chốt chặn này sinh ra để tránh. Với phép kiểm phía render, cùng
những trang đó báo MỘT finding: một overlap thật trong header dùng chung, trước đó bị vùi
dưới nhiễu. Cùng điểm mù đó khiến `sb_look node_id:<bất kỳ node nào trong drawer>` hỏng
thẳng: không có gì được mở, vùng clip rơi ra ngoài ảnh, và Playwright trả về "Clipped area is
either empty or outside the resulting image". `overlayRoot` trong `core/tree` cố tình KHÔNG
được nới theo — nó trả lời câu hỏi compose mà mọi write guard hỏi, và nới nó ra sẽ khiến
`refuseOverlay` bắt đầu từ chối những lệnh ghi lên một drawer mà trang thật sự sở hữu.

Ảnh chụp có CUỘN hết trang trước khi bấm máy, nên ảnh lazy dưới màn hình được tải thay vì
chụp thành ô trống. Đo trên storefront thật: bốn ảnh chưa tải trước khi cuộn, không còn cái
nào sau đó.

Cần **Google Chrome của hệ thống**: `playwright-core` không kèm trình duyệt nào nên lúc cài
không tải gì. Nếu thiếu Chrome, tool nói đích danh chứ không trả ảnh trắng — một agent đi
chấm bức trang nó chưa từng nhìn thấy còn tệ hơn một agent chịu dừng.
Chrome được mở ở lần look đầu tiên và giữ mở suốt vòng đời của process, còn các bề rộng được
chụp song song, mỗi bề rộng một tab — một lần look ba bề rộng mất khoảng một giây thay vì
ba. Ảnh trả về là JPEG chất lượng 80 trừ khi yêu cầu `format: "png"`; định dạng chỉ thay đổi
số byte và độ trễ, vì client tính giá ảnh theo kích thước pixel chứ không theo số byte. Chrome
ngừng trả lời thì bị thay chứ không bị chờ: khởi động được 30s, mở tab hay đọc trang 15s, trễ
hạn thì khởi động lại một lần — một lần khởi động trả lời sau hạn sẽ bị đóng ngay khi tới,
không bao giờ bị bỏ chạy mồ côi.


**Bản xem trước CÓ luồng dữ liệu cửa hàng — cứ đánh giá trang danh sách từ nó.**
`ServePreview` chạy `RenderDraft` → `gather` → `assemble`, đúng đường của một trang đã
publish, và chú thích của chính nền tảng nói kết quả "byte-identical to what publishing this
source would serve" (`storefront.go:1260`). Trang chủ xem trước ra đúng sản phẩm thật với
giá thật.

Thứ bản xem trước không làm được là phân giải MỘT BẢN GHI từ địa chỉ: định tuyến entity nằm
ở `ServeHost` chứ không ở `ServePreview`, nên một **template entity** — trang chi tiết sản
phẩm hay danh mục — xem trước với không gì được bind. Tiêu đề trống, giá đọc ra 0, và bộ
chọn biến thể hiện các giá trị seed của element ("Color / Size", "Red / S") thay vì của
chính sản phẩm. Đó là bản xem trước, không phải trang. Truyền địa chỉ storefront ĐÃ PUBLISH
vào `url` để đánh giá một template; kết quả trả lại địa chỉ đó ở `shot`. `url` cũng là lối
thoát khi origin xem trước được đúc ra không truy cập được, đúng tình huống máy dev có
`STOREFRONT_BASE_DOMAIN` mà không có TLS.

Trang được chờ bằng `load` cộng một khoảng lắng có giới hạn, không bao giờ chỉ `networkidle`:
storefront giữ kết nối mở (island giỏ hàng poll, endpoint phiên khách trả 401 mãi), nên chờ
một khoảnh khắc yên tĩnh không bao giờ tới khiến đúng trang duy nhất có dữ liệu thật lại
không chụp được.

**Tương phản, đo được (TTG gap #65).** Với box heading, text, button và text-dataset, ảnh chụp ghi
màu chữ đã tính và nền nó nằm trên — mọi nền trong suốt tới nền đục đầu tiên, hòa trên nền trắng —
và `layout` báo `low_contrast` dưới 3:1 (mức sàn WCAG kể cả chữ lớn). Chữ trên ảnh nền, video,
canvas hay picture không được chấm, và `contrast_note` nói điều đó một lần.

**`url` của trang khác (TTG gap #80).** Khi không section riêng nào của trang đang mở được render ở
`url`, findings review của trang đang mở bị bỏ ra (`findings_note` giải thích) và chỉ trả bố cục đo.

## `sb_event`

| Tham số | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | string | |
| `action` | string | Một hành động element này cho phép, hoặc `"none"` để xoá |
| `trigger` | string? | Mặc định `click` |
| `payload` | object? | |
| `dry_run` | boolean? | Mặc định true |
| `force` | boolean? | Bỏ qua một guard mềm; thông điệp được trả về trong `forced[]` thay vì ném lỗi. Guard cứng bỏ qua tham số này — xem "Mỗi lần ghi kiểm tra gì" |

Cách duy nhất đặt được click action lên một node. `NodeSpec` không mang `events`, `sb_set`
chỉ ghi style / config / specials, còn `createNode` luôn ghi `events: []` — nên `open_cart`
hoàn toàn không tạo được, và một site dựng từ trắng không có cách nào mở giỏ hàng của chính
nó, trong khi `sb_review` vẫn báo thiếu kèm một cách sửa không gì thực hiện được.

Hành động được kiểm với allow-list của chính element, sai thì bị từ chối kèm danh sách. Danh
sách nào **đang sống** phụ thuộc vào node: một nút đã gắn binding mua hàng dùng
`bindingEvents` — nút thường thì điều hướng, nút đã bind thì bàn giao cho giỏ hoặc trang
thanh toán, và hai tập loại trừ nhau vì "thêm sản phẩm này rồi đi tới một URL bất kỳ" không
phải thứ cart runtime diễn đạt được.

**Mua hàng không phải sự kiện.** `add_to_cart` và `buy_now` không nằm trong allow-list của
element nào; meta của button nói thẳng lý do. Ý định nằm ở BINDING — `sb_bind` kèm `action` —
còn event là thứ xảy ra song song. Hỏi ở đây sẽ bị từ chối và chỉ sang `sb_bind`.

Một hành động cho một trigger, thay tại chỗ: hai `click` trên một node là hai câu trả lời cho
một câu hỏi.

Allow-list được sinh tự động, nên `sb_traits_for <type>` → `events` chính là từ vựng. Nhóm giỏ
hàng trên `button` / `icon`: `open_cart` / `close_cart`, `cart_remove` / `cart_increment` /
`cart_decrement` (một dòng, nằm trong `cart-item`), và `clear_cart` — xoá TOÀN BỘ giỏ, chỉ
click, không payload, không hỏi xác nhận; là nút "Xóa tất cả" đặt phía trên các dòng của trang
giỏ hàng hoặc ở chân drawer, bên ngoài danh sách.

**MỖI LẦN GHI ĐỀU MANG THEO PHÉP CHIẾU `<a href>`, vì `node.events` KHÔNG BAO GIỜ được
renderer đọc.** Một click điều hướng DUY NHẤT được render từ `specials.href` và không từ đâu
khác: `nodes.EventAttrs` bỏ qua nó thẳng thừng —

```go
if ev.Name == "click" && clicks == 1 && purchaseItem == "" &&
    (ev.Action == "go_to_url" || ev.Action == "open_page") {
    continue // dạng <a href>; xem ở trên
}
```

— dựa trên giả định đã nói rõ rằng href đã có sẵn, vì "một lời gọi đặt cạnh một anchor sẽ
điều hướng hai lần". Editor giữ đúng giả định đó bằng cách ghi event và href của nó trong
cùng một bước undo (`projectHref`); công cụ này thì không, nên `sb_event action:"go_to_url"`
tạo ra một node không có anchor lẫn `on:click`. Một control render đẹp, lưu được, publish
được, và **bấm vào không làm gì cả** — câm ở mọi bước, vì `sb_review` đọc cây và cây đúng,
còn `sb_look` chụp trang và trang trông đúng.

Đo trên một storefront thật: ba tấm ảnh ở trang chủ mang
`click: go_to_url {"url":"/bo-suu-tap"}` được publish thành thẻ `<img>` trần, ngay cạnh một
nút có href và publish thành `<a href="/bo-suu-tap">`.

Nên `href` và `target` giờ đi theo danh sách click, đúng luật của editor: chỉ chiếu cho một
click `go_to_url`/`open_page` DUY NHẤT trên node không có binding mua hàng, ngoài ra thì xoá.
`go_to_checkout` không bao giờ được chiếu — một bước sang thanh toán không phải link thường.
Một `open_page` mà payload không có `url` đã phân giải thì không chiếu gì, thay vì bịa ra một
cái, vì cả hai renderer đều không phân giải được page id. `sb_review` báo node tới đây bằng
đường khác là `dead_nav`.

---

**`open_page` nhận id trang trần (TTG gap #76):** `payload: {pageId: "pg_…"}` được giải từ danh
sách trang thành `{linkType: "page", id, label, url}` như editor, và href được chiếu như mọi điều
hướng khác.

## `sb_bind`

| Tham số | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | string | |
| `source` | string | Một trong 77 khoá mà hai bộ render cung cấp — `product.title`, `product.price`, `category.title`, `course.title`, `site.*`, … Schema chỉ nêu bốn cái; sai một khoá thì bị từ chối kèm danh sách đầy đủ, nhờ vậy danh sách tool vẫn gọn |
| `field` | string | Luôn là `specials.<key>` |
| `dry_run` | boolean? | Mặc định true |
| `action` | `"add_to_cart"` \| `"buy_now"`? | Biến node thành nút MUA HÀNG thay vì một trường dữ liệu |
| `force` | boolean? | Bỏ qua một guard mềm; thông điệp được trả về trong `forced[]` thay vì ném lỗi. Guard cứng bỏ qua tham số này — xem "Mỗi lần ghi kiểm tra gì" |

Cả hai tham số đều được kiểm với từ vựng sinh tự động, vì cả hai lỗi đều **im lặng**:
`source` lạ sẽ giải ra rỗng và hiện placeholder của chính element (không phân biệt được với
"đang tải"), còn `field` ngoài `specials` thì được lưu, được ghi, được publish, và bị bỏ qua
mãi mãi — `applyBindings` đọc namespace từ field rồi bỏ qua mọi thứ khác.

Mỗi field chỉ có một nguồn: bind vào field mà node đã bind sẽ **thay** binding đó tại chỗ, giữ
nguyên id, thay vì thêm binding thứ hai để runtime phải chọn, và bỏ mọi binding sau đó trên
cùng field. Khi field đang giữ nhiều hơn một binding, kết quả có `collapsed` (các nguồn nó từng
giữ, theo thứ tự): renderer bỏ qua nguồn mà context không có, nên binding đứng trước một nguồn
present-only (`product.summary`, `product.tags`, rating, `record.*`) là nguồn dự phòng, và việc
bind lại đã thay cả chuỗi đó.

Nguồn **record** (một field trong Collection của merchant) là nguồn duy nhất không danh sách nào
chứa được, vì nó gọi field bằng ID: `record.fld_<16 hex>`, hoặc `record.html.fld_<16 hex>` cho
field richtext, cùng `record.id` — ID của chính record trên dòng đó — và `record.ref.<fld_ reference>.<fld_ đích>`
(hoặc `record.money.ref.…`), field của record mà một reference trỏ tới. Mọi `record.*` khác đều bị
từ chối (KEY của field không gắn được gì), và `record.<fid>` vào `specials.boundHtml` cũng vậy —
sink đó chỉ nhận `record.html.<fid>` đã được làm sạch (`schema/src/rawSinkBindings.ts`). Trước
khi ghi, `sb_bind` đọc field của mọi collection mà dòng chứa node nhìn thấy
(`GET …/collections/{id}/fields`) và từ chối ID field không thuộc số đó (kèm danh sách field
hợp lệ), field `gallery` viết thành `record.<fid>` (chỉ gắn được dưới dạng `record.gallery.<fid>`), sai dạng cho field richtext, và node không
nằm trong dòng của danh sách record nào. `force: true` để ghi đè; lỗi 401/403/404 của lần đọc
đó được báo nguyên văn như nền tảng trả. Hiếm khi cần `sb_bind` cho nó: tile record tự suy
binding từ config, xem dưới.

## Danh sách record (Collections)

`list-dataset` với `config.datasetSource: "record"` lặp các record **đã publish** của một
Collection (server sắp xếp và lọc, `quantity` dòng, tối đa 50). Cách dựng:

1. Tạo dữ liệu bằng `sb_api_call`: `POST /api/sites/{siteId}/collections` `{ name, slug }` →
   `POST …/collections/{id}/fields` `{ key, label, type, required, options, refCollectionId }`
   (`text`, `richtext`, `number`, `integer`, `boolean`, `image`, `gallery`, `url`, `date`,
   `select`, `reference`) → record. Import bằng
   `POST …/collections/{id}/records/upsert` `{ records: [{ externalId, values, published? }] }`:
   khoá theo `externalId`, nên chạy lần hai không ghi gì, và giá trị `reference` có thể gọi bản
   ghi cha là `{ "externalId": "<key>" }` — seed bản ghi cha trước. Record nháp không bao giờ hiện.
   **Tiền là `integer` theo đơn vị tiền nguyên** (`1850000` = 1.850.000 ₫) — khác `priceCents`
   của sản phẩm. PUT gửi kèm `rev` đã đọc; `rev` cũ bị `409 stale_record`. DELETE một record
   còn bị trỏ tới thì bị `409 in_use`.
2. Đọc lại ID của field: `GET …/collections/{id}/fields` — mỗi field có `id: "fld_…"`.
3. `sb_add` danh sách cùng thẻ của nó:

```json
{ "type": "list-dataset",
  "config": { "datasetSource": "record", "recordCollectionId": "<id collection>" },
  "children": [{ "type": "dataset-block", "children": [
    { "type": "collection-media", "config": { "datasetSource": "record", "recordField": "fld_…" } },
    { "type": "text-dataset", "config": { "datasetSource": "record", "recordField": "fld_…", "recordFieldType": "text" } }
  ]}]}
```

Tile gọi field bằng **ID, không bao giờ bằng key** (`config.recordField`), và tile chữ ghi cả
kiểu của field (`config.recordFieldType`): `richtext` gắn `record.html.<fid>` vào
`specials.boundHtml`, còn lại gắn `record.<fid>` vào `specials.boundText`; `collection-media`
gắn field ảnh vào `specials.boundImage`. Binding được SUY từ config đó — khi `sb_add`, và lại
lần nữa mỗi khi `sb_set` đổi `recordField`, `recordFieldType` hay `datasetSource` — đúng như
`datasetBindings` của nền tảng. Sắp xếp và lọc bằng `recordSortField` / `recordSortDesc` /
`recordFilterField` / `recordFilterValue` (cũng là ID field). Mọi khoá `record*` đều
**chỉ-base**: renderer đọc chúng từ config base, nên `sb_set` đưa chúng về đó dù bạn chỉ định
breakpoint nào.

**Danh sách quan hệ** — các phòng của CHÍNH khách sạn này. Một danh sách record đặt trong
`dataset-block` của một danh sách record khác, với `config.recordRelationField` = ID của một field
`reference` trong collection CỦA NÓ trỏ tới collection bên ngoài, chỉ hiện các dòng trỏ tới dòng
bao quanh. Tile của nó cũng gắn được field của dòng CHA (thẻ phòng hiện được tên khách sạn). Nó
không bao giờ phân trang, và dòng cha chưa có con thì hiện trạng thái rỗng — hãy giữ `list-empty`
mà `sb_add` đã seed.

```json
{ "type": "list-dataset",
  "config": { "datasetSource": "record", "recordCollectionId": "<hotels>" },
  "children": [{ "type": "dataset-block", "children": [
    { "type": "text-dataset", "config": { "datasetSource": "record", "recordField": "<fld hotels.name>", "recordFieldType": "text" } },
    { "type": "list-dataset",
      "config": { "datasetSource": "record", "recordCollectionId": "<room-types>", "recordRelationField": "<fld room-types.hotel>" },
      "children": [{ "type": "dataset-block", "children": [
        { "type": "text-dataset", "config": { "datasetSource": "record", "recordField": "<fld room-types.name>", "recordFieldType": "text" } },
        { "type": "text-dataset", "config": { "datasetSource": "record", "recordField": "<fld room-types.nightly_price_vnd>", "recordFieldType": "integer", "recordFormat": "money" } }
      ]}]}
  ]}]}
```

Sửa record KHÔNG cần publish trang: trang có danh sách record được dựng trực tiếp lúc phục vụ,
nên thay đổi hiện trong khoảng cache ~60 s của storefront và tài liệu trang không hề đổi. Vì
thế `sb_page_state` liệt kê các danh sách record của trang dưới `data`.

**Tiền trên tile record.** Tile chữ gắn field `number` / `integer` với
`config.recordFormat: "money"` (chỉ-base) gắn `record.money.<fid>` và in giá trị theo tiền tệ của
site — `1850000` → `1.850.000 ₫`. Số nguyên được lưu theo đơn vị NGUYÊN; đừng nhân trước. `sb_set`
suy lại binding khi `recordFormat` đổi; với kiểu field khác khoá này bị bỏ qua. Luôn là tiền tệ GỐC
của site (bộ chuyển tiền tệ của storefront không quy đổi nó).

**Khách lọc / sắp xếp / tìm trên danh sách record.** Các control lọc của storefront điều khiển
danh sách record theo cùng hợp đồng URL như kệ sản phẩm. `filter-checkbox` / `-radio` / `-tag` /
`-color` hoặc `select` với specials `{ filterSource: "record", filterAxis: "<id field>",
filterTargets: ["<id danh sách record>"], filterBehavior: "filter" }` lọc theo field đó (text,
select, url, date: bằng; reference: id record; boolean: `true`/`false`; integer/number: `4`,
`4..5`, `..2000000`), ở server trên toàn bảng — total và phân trang theo tập đã lọc. `select` với
`filterSource: "sort"` nhắm vào danh sách record nhận `filterValues`
`[{ value: "<id field>_asc" | "<id field>_desc", label }]`. `search-input` chế độ filter thu hẹp các
danh sách record trên trang theo field text/select. URL:
`?f.record.<fld>~<list>=a,b&s.<list>=<fld>_desc&p.<list>=2`. Hãy cho danh sách đó một trạng thái
rỗng. Chưa hỗ trợ: lọc dòng cha theo dòng con (phòng → khách sạn), slider (chỉ giá), chế độ event.

**Trang chi tiết record.** Trang loại `record` là template chi tiết của các collection gắn vào
nó: `PUT /api/sites/{siteId}/page-links/recordCollection/{collectionId}` `{ pageId }` (session),
rồi publish trang. Mỗi record ĐÃ PUBLISH có địa chỉ **`/records/<recordId>`** (luôn là id record —
không phải `externalId` hay tên; nháp, đã xoá, site khác hoặc collection chưa gắn → 404). Trên
trang đó `record.*` gắn được NGOÀI mọi danh sách, và danh sách quan hệ đặt trên trang lấy record
của trang làm cha ("phòng của CHÍNH khách sạn này"). Card dẫn tới trang bằng cách gắn
`specials.href` của nút với `record.url` — chỉ có khi collection của dòng có trang chi tiết đã
publish; nếu không `sb_bind` từ chối. SEO chỉ lấy từ field trang có gắn (field text gắn đầu tiên
= `<title>`). Danh sách quan hệ mà dòng cha chưa có con thì không render card nào — hãy giữ trạng
thái rỗng.

**Option form lấy từ collection.** `form-select` / `-radio` / `-checkbox` với config base
`{ optionSource: "record", recordCollectionId, recordLabelField }` liệt kê record đã publish của
collection đó (value = id record, chữ = cột nhãn, ≤ 200). Select phụ thuộc thêm `recordParentNode`
(id node của form-select cha) và `recordParentField` (field reference trong collection của nó trỏ
tới collection cha): "Hạng phòng" thu hẹp theo khách sạn đang chọn. Server từ chối câu trả lời
không phải record đã publish của collection đó, hoặc phòng của khách sạn khác
(`400 fields.<name> = "not_an_option"`). `specials.urlParam` chọn sẵn từ link
(`?hotel=rec_…&room=rec_…`) — chỉ id record, không bao giờ thông tin liên hệ. Mọi khoá option đều
chỉ-base.

**Aggregate qua quan hệ (giá thấp nhất, sức chứa, ngân sách).** `config.recordAggregates` (base,
≤ 4) của danh sách record gộp collection con theo từng dòng: `{ key, recordCollectionId (con),
recordRelationField (reference của con tới collection của danh sách), op: "min"|"max"|"count",
recordField (number/integer của con; "" khi count), where: [{ recordField, op: "gte", param,
per? }], whenNone: "hide"|"show" }`. Giá thấp nhất của AURA là `min` của `nightly_price_vnd` với
`capacity_per_room × rooms ≥ guests`. Tile hiện nó bằng `recordField: "agg.<key>"` (+ `recordFormat:
"money"` → `record.money.agg.<key>`). Khách đặt tham số bằng `select` / `filter-radio` có
`filterSource: "record"`, `filterAxis: "param.guests"` (MỘT giá trị); ngân sách là `filterAxis:
"agg.startPrice"` với giá trị như `..3000000`; dòng sắp xếp `agg.startPrice_asc|_desc`. URL:
`?f.record.param.guests~<list>=3&f.record.agg.startPrice~<list>=..3000000&s.<list>=agg.startPrice_asc`.
Ngân sách, sắp xếp và phân trang chạy ở server trên toàn bảng. Đây là sức chứa theo dữ liệu,
không phải phòng trống. Định nghĩa sai làm danh sách publish RỖNG; với `whenNone: "hide"` hãy giữ
trạng thái rỗng của danh sách.

**Tổng dự kiến trên form.** Element `form-estimate` hiện dòng tạm tính trực tiếp (giá × số đêm ×
số phòng) từ specials base `estimateTerms` — đúng một `{kind:"record", node:<form-select lấy từ
record>, field:<fld_ giá>}`, cùng `{kind:"nights", start, end, unit}` và `{kind:"number", node,
unit}` — và `estimateRules` (`dateRange {start,end,notPast}`, `maxNights {start,end,max}`,
`capacity {node, field, per, count}`). Id node là của CHÍNH tài liệu form. Server tự tính lại tổng
từ record đã publish và bỏ qua tổng client gửi; câu trả lời 200 có `estimate: {line, unitCents,
totalCents}`; lý do từ chối: `estimate_date_past`, `estimate_date_order`,
`estimate_too_many_nights`, `estimate_over_capacity`.

**Field tags (chọn nhiều).** Kiểu field `tags` bắt buộc có `options` (1..100, không trùng, không
dấu phẩy); giá trị là mảng JSON các option hoặc một chuỗi cách nhau bằng dấu phẩy (`"Hồ bơi, Bữa
sáng"`), lưu theo thứ tự `options`; ô CSV nối bằng `", "`; tile in ra dạng nối. `type` của field
không đổi được, nên chuyển cột text `amenities` của AURA sang tags nghĩa là tạo field MỚI
`amenity_tags` rồi upsert nguyên văn text cũ. Bộ lọc tiện nghi: `filter-checkbox` có `filterSource:
"record"`, `filterAxis: "<fld_… của amenity_tags>"`, `filterValues` = các option, và `filterMatch:
"all"` cho "có đủ mọi tiện nghi đã tick" (chỉ trục tags tôn trọng `all`). URL:
`?f.record.<fld>~<list>=H%E1%BB%93%20b%C6%A1i,B%E1%BB%AFa%20s%C3%A1ng&fm.record.<fld>~<list>=all`.

**Field của record được tham chiếu.** Tile hiện một field của record mà một field `reference` của
dòng trỏ tới, đúng một bước: `config.recordField: "ref.<fld_ reference>.<fld_ đích>"` (base),
`recordFieldType` = kiểu của field ĐÍCH (text select url date number integer boolean tags),
`recordFormat: "money"` tuỳ chọn với số → `record.ref.<a>.<b>` / `record.money.ref.<a>.<b>` vào
`specials.boundText`. Card khách sạn AURA hiện tên điểm đến bằng `recordField:
"ref.<fld hotels.destination>.<fld destinations.name>"`. `sb_bind` đọc cả hai collection và từ chối
id thứ nhất không phải reference của collection dòng, hoặc id thứ hai không phải field của
`refCollectionId` của nó. Record đích còn nháp thì không gắn gì — tile giữ chữ của nó.

**Tham số liên kết của record.** Trên mọi element render `specials.href`, `specials.hrefParams:
[{ name, source }]` (base) ghép giá trị của dòng vào một đường dẫn cùng site: `name`
`^[a-z][a-z0-9_]{0,23}$`, không trùng, không phải `lang`/`s`/`t`/`lesson`; `source` đúng
`record.id`, `record.url` hoặc `record.fld_<16 hex>`; ≤ 8. Nút card phòng AURA, trong danh sách quan
hệ phòng của trang khách sạn: `sb_event` `go_to_url {url:"/yeu-cau-dat-phong"}` (ghi luôn `href`),
rồi `sb_set` specials `{ "hrefParams": [{"name":"hotel","source":"record.<fld rooms.hotel>"},{"name":"room","source":"record.id"}] }`
→ `/yeu-cau-dat-phong?hotel=rec_…&room=rec_…`, và các select record của form đặt phòng
(`specials.urlParam` `hotel` / `room`) tự chọn sẵn. Tham số chỉ áp dụng dưới MỘT hành động click Mở
trang / Đến URL (hoặc href không có event) trên node không gắn binding mua hàng. Chỉ truyền id — query
hiện trên thanh địa chỉ và trong log.
`name` cũng có thể là KHOÁ LỌC của danh sách record (web_builder v1.0.175) `f.record.fld_<16 hex>`,
tuỳ chọn `~<id node danh sách>` — đúng khoá mà control lọc của danh sách đó ghi. Card điểm đến AURA:
`href:"/"`, `{"name":"f.record.<fld hotels.destination>~<node danh sách khách sạn>","source":"record.id"}`
→ `/?f.record.fld_…~li_…=rec_…`, danh sách khách sạn trang chủ render sẵn đã lọc theo thành phố; nhắm
`~<node>` thì select lọc mới hiện giá trị đã chọn. Id node trong tên không được viết lại khi nhân bản trang.

**Yêu thích của khách.** Theo từng trình duyệt và từng collection, không bao giờ là tính năng tài
khoản. Trái tim là một `button` trong card của danh sách record (hoặc trên trang record) với click
`toggle_record_favorite {}` và `specials.icon: "heart"` kèm nhãn ngắn; không dùng `icon`. Thanh tab là
hai nút có `show_record_favorites { targetId: "<id danh sách record — không phải danh sách quan hệ>",
view: "favorites", showCount: true }` và `{ targetId, view: "all" }`; cho danh sách một trạng thái
rỗng. Xem như khách: `?f.record.id~<list>=rec_a,rec_b` (≤ 50 id) hoặc `?f.record.id~<list>=none`. Một
LINK từ bất kỳ trang nào (dòng menu header) mở danh sách đã lưu của chính khách bằng
`?f.record.id~<list>=saved` (web_builder v1.0.177): server render trạng thái rỗng, runtime thay bằng
các id đã lưu (một lần replace, giữ `#hash`) — vd `/?f.record.id~li_875d61c3=saved#aura-results`.
Không có JS thì giữ trạng thái rỗng.

**Gallery của record** (web_builder v1.0.177, contract §7.9): một `media-dataset` KHÔNG có con với config
`{ datasetSource: "record", recordField: "<fld gallery>", recordFieldType: "gallery", layout: "bottom" }`
hiện ảnh của record như gallery sản phẩm (ảnh lớn + dải thumbnail). Binding
`record.gallery.<fid>` → `specials.boundImages` tự suy từ config đó (`recordFieldType: "image"`
gắn `record.<fid>`, một ảnh). Gallery không bao giờ gắn dạng `record.<fid>` hay qua `ref.`.

Những gì nền tảng CHƯA làm (web_builder `docs/integrations/dynamic-data-contract.md` §9), nên
không tool nào ở đây tuyên bố có: chưa có popup theo record đã chọn; danh sách phòng lồng
trong card chưa áp điều kiện aggregate của dòng cha; chữ đơn vị của estimate chưa dịch; bài gửi hiện
id record chứ không phải tên.

`sb_review` báo danh sách record không chỉ collection nào (`record_list_unsourced`), tile không
có ID field (`record_field_unset`), binding `record.*` nằm ngoài danh sách record
(`no_data_context`), danh sách record lồng nhau thiếu `recordRelationField`
(`record_relation_unset` — mọi dòng cha hiện cùng một tập dòng), khoá quan hệ không có dòng record
nào bên trên hoặc không phải ID field (`record_relation_orphan`), và danh sách quan hệ không có
trạng thái rỗng (`record_relation_no_empty`); tham số liên kết mà renderer bỏ (`href_params_invalid`
— sai cú pháp, trùng tên, href không phải đường dẫn cùng site), không có gì để lấy giá trị
(`href_params_unresolved` — không ở dòng record, không phải trang record) hoặc không được áp dụng
(`href_params_stranded` — chuỗi hành động, hành động khác, binding mua hàng); và trái tim nằm ngoài mọi
dòng record hoặc tab yêu thích trỏ vào thứ không phải danh sách record không-quan-hệ
(`record_favorite_invalid`). Nó KHÔNG kiểm ID field của tile có tồn tại trong
collection hay không — việc đó cần một lần fetch mỗi collection ở mỗi lần review; `sb_bind` làm
việc kiểm đó lúc ghi.


## Binding mua hàng

`action` ghi cái binding mà thiếu nó thì cửa hàng không nhận được đơn nào. Nút mua hàng
không phải một binding thường và trước đây không tool nào tạo được: bộ render quyết định một
button *là gì* bằng cách đọc `target.action` và chỉ nó thôi
(`server/render/nodes/helpers.go:1166`), `sb_set` chỉ ghi style / config / specials, còn
nhánh thường của tool này không ghi `target` nào cả. Nên một cửa hàng dựng hoàn toàn bằng bộ
tool này không có nút "Thêm vào giỏ", trong khi `sb_review` vẫn báo thiếu hành động mua hàng
mà không nêu được cách sửa nào chạy được.

Truyền `product.id` làm `source` và `specials.boundProductId` làm `field` — đúng hình dạng
editor ghi. Binding mang id dành riêng `bind-product-action`, nên gọi lần hai sẽ trỏ lại
chính nút đó thay vì để hai binding mua hàng trên một nút. `buy_now` được lưu thành
`dynamic_checkout`, đó là từ vựng của tài liệu; chữ trong bộ chọn và chữ được lưu khác nhau
có chủ đích, và tự map tay là cách hai bên lệch nhau.

---

# Thiết kế như người thật

## `sb_traits_for` — inspector, không phải bản tóm tắt

Trả về inspector của element đúng như người ta nhìn — **tab → nhóm → tên control** — và,
với mỗi control nền tảng có khai báo, nó ghi vào đâu:

```
{ type, hints: { useWhen, avoidWhen, contentTips },
  inspector: [{ tab, groups: [{ group, controls: ["font_size", …] } | { group, same_as: "<an earlier group>" }] }],
  declared: { font_size: { label, writes, defaults? }, … },
  defaults, translatable?, config_values?, specials_values?, isContainer, isRootOnly,
  childAllows, undeclared_note, style_is_open_css }
```

Nhóm nào có danh sách control trùng hệt một nhóm TRƯỚC đó (hơn ba control) sẽ trả về
`{ group, same_as }` — đọc `controls` của nhóm kia. Hiện chỉ `list-dataset` có nhóm như vậy
(các nhóm layout theo từng nguồn); cách này giữ kết quả dưới ngân sách token.

`translatable` nêu special nào của element này được phép dịch, và special nào nó đang mang mà
TUYỆT ĐỐI không được dịch — dịch nhầm không làm trang xấu đi mà LÀM HỎNG render (`name` là id
icon lucide, `src` là URL, `filterSource` là id registry mà renderer switch theo). Danh sách
`specials` RỖNG là câu trả lời đầy đủ chứ không phải thiếu: chuỗi duy nhất của icon là một id
icon. Phần entity nằm trong call sheet của mọi operation `/translations`.

Mỗi bảng skin của trường (`field_skin`, `pay_card_skin`, `pay_state_skin`, `radio_skin` …)
được liệt kê trong `declared` cùng các key config nó ghi — mỗi bảng một danh sách knob, đọc lúc
codegen từ các widget `FieldSkinRows` của editor.

`sb_set` cũng cảnh báo khi một key FIELD-SKIN rơi vào form node không render nó — FORM khoác
bộ input vocabulary cho mọi field nó chứa, còn payment card, choice group, timeslot hay file
field mang bộ riêng, và knob đặt nhầm chỗ thì được lưu mà không ai đọc. Cảnh báo nêu luôn node
nào sẽ render key đó.

`config_values` nêu GIÁ TRỊ HỢP LỆ của vài config key mà đoán sai thì hỏng trong im lặng. Mọi
trait trong registry của nền tảng đều khai `schema: string`, nên từ vựng của control nằm trong
component Vue vẽ picker — agent không đọc được — và `EffectiveCollectionType` là NORMALISER chứ
không phải validator: chính test của nền tảng ghim `"bestseller"` → `all_products`, nên repeater
đặt một từ nghe hợp lý sẽ lặp cả catalogue dưới heading bạn viết, không lỗi ở bước nào. Sinh từ
Go nên mang theo cả giá trị mặc định khi không nhận ra và các alias (`category` là cách viết
chạy được của `collection`). Nó gắn vào ELEMENT chứ không vào control, vì đúng những key cần
nhất — `collectionType` trong đó — lại là những key KHÔNG được khai báo.

`specials_values` là câu trả lời tương tự cho namespace `specials`, tách riêng vì đó chính là
namespace bạn ghi vào. Mọi entry ở cả hai đều nêu `writeKey` của nó, và đọc phần đó là bắt buộc:
entry được đánh khoá theo CONTROL ở mọi chỗ picker của editor là nguồn, và tên control KHÔNG phải
là key của nó — `divider_orientation` ghi `config.orientation`, và mười một trên mười ba control
join được đều như vậy. Hai cờ nữa đáng biết: `open` nghĩa là renderer chuyển thẳng giá trị
không có trong danh sách (`mediaImageRatio` thực sự nhận nguyên văn `4 / 5`, nên danh sách là những
từ có Ý NGHĨA RIÊNG chứ không phải toàn bộ giá trị hợp lệ), và THIẾU `fallback` nghĩa là nguồn
không nói — picker của editor chứng minh tác giả được chọn gì, và im lặng về việc renderer làm gì
với một từ ngoài danh sách.

`sb_set` còn cảnh báo khi CHÍNH KHOÁ đó không được gì đọc. Các từ vựng ở trên trả lời "giá trị
này mang nghĩa khác điều bạn nghĩ"; cái này trả lời "không giá trị nào mang nghĩa gì". Element
gieo sẵn khoá, `sb_node_read` trả nó về kèm một giá trị hợp lý, và một lệnh ghi vào nó vẫn lưu,
vẫn save, vẫn publish và render y như cũ, không lỗi ở bước nào. Inspector không vẽ dòng nào cho
khoá như vậy, nên chỉ agent mới với tới được. Sinh ra bằng cách quét mọi định danh nền tảng phát
hành — 384 khoá được gieo đối chiếu 76.235 định danh trong 3.966 tệp, một khoá chết
(`config.splitDirection` trên `image-comparison`). Khoá CHỈ do editor đọc là đúng và không bao
giờ bị báo. Ghi chú nêu đúng chỗ gieo, vì chỗ sửa nằm ở thượng nguồn và không cách viết nào của
khoá chạy được.

**Gắn theo element, và đó không phải chi tiết vặt.** `config.layout` mang một bộ từ trên
`media-dataset` và một bộ khác trên `list-dataset`; `specials.source` được ghi bởi
`breadcrumb_source` (`auto|manual`) và bởi `qr_source` (`text|page`); ba renderer đọc
`config.placement` với ba tập case khác nhau. Một bảng chỉ đánh khoá theo write key sẽ đưa cho
element này từ vựng của element khác — đúng cái sai trong im lặng mà bảng này sinh ra để chặn.
Không gì được công bố nếu nguồn không CHỨNG MINH danh sách là đủ — một `switch` trong Go có nhánh
`default:` bắt hết phần còn lại, hoặc chính danh sách option của picker. Một phép so sánh bằng
không chứng minh được điều nào, nên những key đó vắng mặt thay vì trả lời nửa vời: danh sách thiếu
sẽ gọi một giá trị đang chạy là sai, và agent tin nó sẽ đi “sửa” một trang vốn đã đúng.

`hints` là chính AI hints của nền tảng cho element, đặt ở đây vì đây là lệnh agent gọi sau
khi đã chọn xong. `declared` chỉ chứa các control có đích ghi khai báo sẵn — 118 trên 435
control trong trait registry của nền tảng. Số còn lại trả về **chỉ có tên**, và
`undeclared_note` nêu lý do một lần: ràng buộc của chúng dựng bên trong widget Vue, máy không
đọc được. (Trước đây lặp lại dưới từng cái; riêng `list-dataset` đã 74 KB.) Với những cái
đó, hãy đọc một node đã dùng control ấy (`sb_node_read`), set thẳng thuộc tính CSS, hoặc
truyền `control` để đọc đầy đủ một control — chế độ đó không đổi.

**`style` là CSS mở.** Mọi khoá camelCase đều thành một thuộc tính CSS, nên bạn set được
bất cứ thứ gì CSS diễn đạt được, dù có control cho nó hay không. `config` và `specials`
thì **không** mở — chúng theo từng element, và `defaults` của element nói đúng những khoá
nó thật sự dùng.

## `sb_duplicate`

| Tham số | Kiểu | Ghi chú |
| --- | --- | --- |
| `force` | boolean? | Bỏ qua một guard mềm; thông điệp được trả về trong `forced[]` thay vì ném lỗi. Guard cứng bỏ qua tham số này — xem "Mỗi lần ghi kiểm tra gì" |

`id`. Nhân bản node và cả cây con dưới **id mới**, chèn ngay sau bản gốc — thao tác người
thiết kế làm liên tục. Style đi theo, và đó chính là mục đích. Từ chối ROOT, site overlay, và cây con có chứa
app block — bản sao sẽ mang dấu của block và lần lưu sẽ rút nó về tham chiếu kèm một cảnh
báo client này không hiển thị.

Kết quả là `{ duplicated, into, copies, rev }`, trong đó `copies` ánh xạ MỌI id nguồn sang bản
sao và type của nó — `{ "<oldId>": ["<newId>", "<type>"] }`, kể cả satellite — nên text câu trả
lời của dòng vừa nhân bản chỉ cách một lần tra, thay vì cả một `sb_outline`. Quá 40 node thì map
bị giới hạn: `copies` chỉ giữ bản sao và con trực tiếp của nó, `copied` là tổng số, và
`copies_truncated: true` báo rằng một `sb_outline` sâu hơn đọc phần còn lại.

**Con trỏ bên trong section đi theo bản sao.** Một thiết lập hay sự kiện gọi tên một node khác nằm
trong section được nhân bản thì giờ gọi tên bản sao của node đó: `focusPanelId` của danh sách look,
`targetId` của sự kiện, đích của bộ lọc, `panelId` của dòng menu. Trước đây chúng vẫn gọi tên bản
gốc, nên bản sao lại điều khiển bản gốc. Con trỏ tới một node ngoài section được giữ nguyên.

**Sang trang khác — copy/paste của editor.** `to_page_id` đặt bản sao lên trang đó (`parent_id`,
`index` không bắt buộc; mặc định là ROOT, trước footer dùng chung), còn `to_site_id` đặt sang
site khác. Parent được kiểm tra như `sb_add` kiểm tra. Dry run ĐỌC trang đích và chạy kiểm
tra lưu mà không mở trang. Lệnh thật thì mở trang đích, nên **trang đang mở của session đổi
thành trang đích**. Copy khác site sẽ đi qua `POST /api/sites/{target}/clipboard/reconcile`
trước, giống thao tác paste khác site của editor: ảnh được copy vào thư viện của site đích, còn
các tham chiếu sản phẩm, menu, file code và trang không mang theo được thì bị xoá trắng. Cả hai
được trả về ở `copiedAssets` và `droppedRefs`. Dry run không bao giờ gọi reconcile, vì reconcile
copy ảnh ngay khi trả lời. Lệnh thật chạy mọi kiểm tra trên một bản đọc của trang đích TRƯỚC khi
gọi reconcile và trước khi đổi trang, nên một lần paste bị từ chối không để lại ảnh mồ côi và
session vẫn ở trang cũ. Paste khác site cần đăng nhập bằng session: API key chỉ mở được một
site, nên bị từ chối ngay từ đầu.

`to_page_id` trả cùng bản đồ `copies` (cũ → [mới, type]) như duplicate cùng trang (TTG gap #77).

## `sb_templates` / `sb_template_use`

`sb_templates` liệt kê section template đã lưu dưới dạng
`{ sectionTemplates: [{ id, name, description, categoryIds, source, listed, updatedAt }], total }`
— các trường lệnh kế tiếp cần, không phải cả tài liệu của template. `sb_template_use` thả
một cái vào trang đang mở như editor làm: chèn vào cuối dải giữa của trang (trên footer), với id
mới, qua phiên — nên không cần mở lại trang — và trả `section` (id gốc mới) cùng `nodes`. Template
`source: "site"` được đặt thẳng từ `document` trong danh sách. Loại khác (của site cùng tổ chức,
của nền tảng) trước hết đi qua `POST …/section-templates/{id}/instantiate`, lệnh này copy ảnh của
nó vào thư viện của site và trả bản copy; những tham chiếu không mang theo được trả về ở
`dropped_refs`. Dry run không gửi POST — việc copy media của instantiate là một tác dụng phụ — và
xem trước lần chèn từ `document` trong danh sách, kèm `would_refuse` khi lần lưu sẽ bị từ chối.

### Layout dựng sẵn

`sb_templates` liệt kê section template của chính site trước, rồi tới bộ layout DỰNG SẴN ở
`built_in`. Template do merchant thiết kế là câu trả lời của site này; những cái kia là mặc định
cho một trang chưa có gì — đo trên site thật, thư viện của nền tảng có **hai** mẫu, và đó là lý
do agent được yêu cầu "một hero" phải tự bịa từ flex-block mỗi lần.

`sb_template_use` nhận cả hai loại id. Template phía server về đúng như đã thiết kế. Layout dựng sẵn thì được **soạn tại chỗ**, theo token của chính trang đích
— cùng màu chữ tiêu đề, cùng nền nút, cùng padding section mà trang đang dùng. Trang chưa có gì
thì lấy theo **theme của site**, mang dạng `var(--wb-color-…)` chứ không phải mã màu: một giá trị
cứng trên node sẽ vĩnh viễn thắng style preset bên dưới, nên một band đóng đinh màu hôm nay sẽ
ngừng đi theo theme ngay khi theme đổi.

**Ô ảnh lấy ẢNH THẬT, từ thư viện của chính site.** `sb_template_use` đọc thư viện rồi đưa cho
mẫu những ảnh merchant đã có, ưu tiên ảnh ngang ở chỗ bố cục cần, và không lặp lại ảnh mà trang
đang hiển thị. Đây là nguồn trung thực duy nhất: ảnh stock theo từ khoá thì không phải (chính
lần dựng của repo này từng nhận về một bức tượng mèo cho "kids,clothing"), còn hộp xám thì đọc
ra là chưa làm xong — vì đúng là chưa xong. Site có thư viện rỗng sẽ nhận một câu chỉ tới
`sb_media_upload` thay vì một placeholder.

Các mẫu được dựng dưới dạng cây capture rồi đi qua đúng mapper mà một lần import đi qua, nên mỗi
mẫu tự thừa hưởng câu trả lời cho rule 0, 1 và 3 — token của trang, điểm gãy dọc trên mọi hàng,
và cột cao đúng bằng nội dung khi hàng xuống dọc.

**Bốn trong mười một mẫu đầu tiên mang hình dáng CỬA HÀNG**, đóng lại một lỗ hổng mà bảy mẫu đầu của repo
này để hở ở một tầng cao hơn: một store builder xuất bản layout hero/feature/stats/CTA/gallery/
FAQ mà không cái nào là một cửa hàng. `sb_product_shelf` và `sb_category_strip` là một repeater
`list-dataset` THẬT gắn vào danh mục — không phải ô tĩnh khoác ảnh sản phẩm, tức một cửa hàng mà
mọi giá là chữ cứng và không gì mua được. Cả hai chỉ khai `config.datasetSource` (và, ở nơi
element có trục kind, `config.kind`); `createNode` qua `bindingsForConfig` của nó tự suy ra mọi
binding tại lúc thêm, nên mẫu không thể trôi khỏi factory của platform theo cách một binding
chép tay đã từng trôi hai lần trong lịch sử repo này. Ảnh của mỗi thẻ là ô của chính editor: sản
phẩm dùng `media-dataset` không con ở `layout:"single"` (một ảnh vuông, không dải thumbnail), danh
mục dùng `collection-media`, gắn `category.image`. `sb_brand_wall` là mẫu ô ảnh như
`sb_gallery` (logo thật từ thư viện, hoặc một câu chỉ tới `sb_media_upload`), nhưng khung bằng
`contain` chứ không phải khung tỷ lệ trung vị của một dải ảnh — một logo trong suốt bị ép vào
khung crop của ảnh chụp sẽ mất hình dạng của chính nó. `sb_trust_band` là icon-kèm-dòng-chữ (giao
hàng, bảo hành, đổi trả, thanh toán), gọi đúng id icon của platform chứ không đoán mò như bước dò
icon mờ của import phải làm.

Một band cửa hàng thứ năm — form đăng ký nhận tin — đã bị xét và loại. Element `form` trên trang
chỉ là một tham chiếu trơ tới một TÀI LIỆU FORM RIÊNG (`specials.formId`); dựng nó cho đúng nghĩa
là ba lần ghi có thứ tự mà `sb_store action:"form"` đã sở hữu (tạo → PUT lại toàn bộ → lưu tài
liệu field), không phải một `NodeSpec` mà một mẫu có thể soạn offline. Xuất bản một node `form`
không có `formId`, hay một ô nhập với nút bấm không gửi đi đâu, chính là loại element trông xong
mà chết mà bảng `INERT_ON_ADD` của repo này sinh ra để chặn.

**`sb_look_carousel` bán cả set đồ.** Đây là khối danh sách look của chính editor, được chụp lại khi
sinh catalog rồi chép vào dưới một tiêu đề, chữ mang màu tiêu đề của trang. Ảnh có ghim đứng ở
giữa, các look hai bên mờ đi. Một bảng bên cạnh (nằm bên dưới trên tablet và mobile) liệt kê từng
món, mỗi món có phần chọn size và nút thêm vào giỏ riêng, rồi tới tổng tiền và một nút "Mua cả set
đồ" cho cả set. Khối này hiện các look ĐÃ PUBLISH của site và cần từ ba look trở lên để xoay vòng.
Câu trả lời nói điều đó ở `needs`, cả khi dry run lẫn khi chạy thật, vì khối vẫn được đặt dù site
chưa có look nào.

**Một layout dựng sẵn đọc gì, và trả gì (TTG gap #64, #71, #77).** Token của trang bỏ qua mọi band
trên nền đảo ngược — màu tối, biến theme, và giờ là ẢNH (`backgroundImage`, gradient, scene hay
video): h1 trắng của hero trên ảnh không phải màu chữ của trang. Màu PRESET của band cũng được tính
(theme site giải `container-section`). Độ rộng nội dung là flex-block TRỰC TIẾP của một section cấp
trang trên nền sáng — cái rộng nhất — không bao giờ là một cột lồng. Trên site `vi` (hoặc chưa đọc
được locale) các trạng thái rỗng nó tạo ra là tiếng Việt (`SEED_COPY_VI`). Câu trả lời mang `ids`
(`{id: type}`) và `satellites` như `sb_add`, và `links` đếm nút còn trỏ `"#"`. "Xem tất cả" của
`sb_product_shelf` dẫn tới `/search` — truy vấn rỗng là toàn bộ danh mục.

## `sb_page_repair`

| Tham số | Kiểu | Ghi chú |
| --- | --- | --- |
| `site_id` | string? | Mặc định lấy `SB_SITE` |
| `page_id` | string? | Bỏ trống để kiểm tra mọi trang của site |
| `dry_run` | boolean? | Mặc định `true` — chỉ liệt kê những gì sẽ đổi |

**GỐC CỦA TRANG LÀ `ROOT`, VÀ CÁC BẢN CŨ CỦA SERVER NÀY KHÔNG GIỮ NÓ.** Seed từ
`sb_page_create` và `sb_store action:"checkout"` đã đổi tên gốc (`sppro_1`, `plabo_1`,
`rt_<hex>`). Storefront vẽ được cả hai; editor build trước web_builder `7322af49a` vẽ canvas
trắng và có thể autosave trang thành rỗng. Tool này đổi gốc về `ROOT` trong BẢN NHÁP — số
node và thứ tự con giữ nguyên. Trang đã publish được liệt kê ở `republish`; tab editor đang
mở trang vừa sửa (thấy qua live room) được nêu ở `editors_open`, vì tab mở trước lần sửa sẽ
ghi lại gốc cũ ở lần autosave kế tiếp.

Mọi lần ghi tài liệu trang giờ cũng tự đổi tên này trên đường ra, và `sb_page_open` báo gốc
tự sinh qua `minted_root`, nên tool này dành cho những trang không ai đang sửa.

## `sb_page_list` / `sb_page_create` / `sb_publish`

Vòng đời trang, thành tool hạng nhất thay vì đi vòng qua `sb_api_call`. `sb_page_list` trả
về `{ pages: [{ id, name, slug, path, isHomepage, type, status, updatedAt, publishedAt }], total }`
— khối settings của trang ở lại phía sau. Trang mới tạo thì rỗng, và `sb_page_open` gieo
ROOT cho nó.

Ba tool liệt kê đều chiếu theo whitelist. Tài liệu OpenAPI không mô tả phản hồi dạng danh
sách, nên tên trường được đọc từ json tag của các struct Go; một mục không phải object thì
trả về nguyên vẹn, nên nền tảng đổi hình dạng sẽ lùi về hành vi hôm qua chứ không thành một
danh sách rỗng.

**TRANG CỬA HÀNG SINH RA ĐÃ CÓ SẴN NỘI DUNG.** `product`, `category`, `search`, `blog`, `post`,
`complete` và `account` mở ra với đúng tài liệu mà editor đưa cho người bán (`account`: một heading
cùng `account-info`, `order-history` và `address-book`, từ `accountPageSeed.ts` của editor) — sinh bằng cách GỌI các card
của palette chứ không chép lại, nên hôm nào card thêm mảnh thì cả hai cửa cùng có. Trang product
mang nguyên buy box (gallery, tiêu đề, giá, chọn biến thể, mô tả, bộ tăng giảm số lượng, Thêm vào
giỏ, Mua ngay) đã bind sẵn, kèm BINDING `add_to_cart` — thứ khó đoán nhất.

**TEMPLATE ENTITY RỖNG TRẢ 500 Ở MỌI URL ENTITY.** Một trang `brand`, `course`, `product`,
`category`, `blog` hay `post` đã publish mà tài liệu rỗng làm mọi URL của nó trả 500 "entity
render failed" (`storefront/entityroute.go` từ chối body rỗng thay vì trả một trang 200 trắng).
Đo trên trang brand: rỗng → 500 ở `/brands/acme`, thêm một heading → 200. Editor không có seed
cho `brand` hay `course`, nên hai type này mở ra rỗng — cũng như mọi type tạo với `seed:false`
hoặc khi ghi seed thất bại — và kết quả khi đó mang `next` nêu cần thêm gì. **Công thức trang
brand:** một heading bind `brand.title` và một text bind `brand.description` (`sb_bind`, field
`specials.text`), cộng sản phẩm của thương hiệu mà URL nêu tên: `sb_template_use template_id:"sb_product_shelf"`,
rồi `sb_set` `list-dataset` của nó `config.collectionType: "page_brand"` (bản song sinh của
`page_collection`; một `list-dataset` trần không có thẻ nên không hiện gì). Đã đo: `/brands/acme`
và `/brands/khac` mỗi trang chỉ liệt kê đúng sản phẩm của mình. `brand.image` (logo) và
`brand.url` cũng bind được. Dựng xong RỒI mới publish: publish khi còn rỗng sẽ xoá gap
`brandPage` của `sb_review` trong khi cả họ URL đang trả 500.

**Trang tag** (`product-tag` ở `/product-tags/{slug}`, `blog-tag` ở `/blog-tags/{slug}`) cùng
hình dạng, và platform CÓ seed sẵn: một tiêu đề bind `productTag.title` / `blogTag.title` cộng
một dải đã thu hẹp theo đúng tag mà URL nêu tên — `list-dataset` sản phẩm với
`config.collectionType: "page_tag"`, `list-dataset` bài viết với `config.articleSourceType:
"page_tag"`. Ra khỏi các template đó, chính các list ấy hiện toàn bộ catalogue / toàn bộ blog.
`{productTag,blogTag}.{title,description,image,url}` bind được. **Tag là nguồn MỘT BẢN GHI**:
`config.datasetSource: "productTag"` / `"blogTag"` trên `list-dataset` bị từ chối (`sb_add` và
`sb_set`) — không có feed danh sách nào đứng sau, và renderer Go sẽ liệt kê cả catalogue dưới tên
tag. Server cũng từ chối (web_builder v1.0.354): mọi lần lưu trang, global section, phiên bản, khôi phục (phiên bản/lịch sử) hay overlay (giỏ hàng/popup)
chứa nó đều trả 400 `dataset_source_not_repeatable` kèm `details.nodeId` / `details.datasetSource`,
và không ghi gì. Đổi slug của tag hay thương hiệu thì địa chỉ cũ 301 sang địa chỉ mới. Giá trị `?f.brand` / `?f.tag` / thuộc tính / `?f.record.*` trên storefront khớp với giá trị đã lưu dù một bên là NFC hay NFD (v1.0.356). Bản ghi tag là `GET/POST /api/sites/{siteId}/product-tags` và `…/article-tags`
(`{tags, total}`; 409 `duplicate_slug` / `duplicate_tag`, 400 khi tên trống); `GET …/blog-tags`
vẫn là danh sách gợi ý tên. Giống `brand`, loại tag không phải loại link của menu.

**Trang mới MANG CHROME CỦA SITE.** Trang tạo qua editor thì có sẵn header và footer của site;
trang tạo ở đây thì không có gì cả — nên agent dựng site sẽ ra những trang không menu, không
footer, trên một site có đủ cả hai, và không gì báo cả: `sb_review` đọc trang thì trang không
sai, còn `siteChrome` hỏi SITE có global không thì có. Header và footer được đọc từ **TRANG
CHỦ** chứ không chọn theo tên hay thứ tự: một site có thể giữ nhiều cái mỗi loại (store đo được
ở đây có bốn header), và trang chủ là câu trả lời của chính site cho câu hỏi cái nào là chrome.
Tham chiếu đặt ở đầu và cuối — đúng thứ tự dải mà mọi lần lưu đều bị kiểm. `chrome: false` để
tắt, và site không có trang chủ để đọc thì được để yên chứ không đoán.

Truyền `seed:false`
nếu muốn trang trắng. `locale` mặc định theo `settings.locale` của SITE (rồi mới `vi`); với site
tiếng Việt, chữ tiếng Anh của seed — "Add To Cart", "Buy It Now", các empty state — được viết bằng
tiếng Việt (`SEED_COPY_VI`), và `locale` cùng `headline` chọn câu cảm ơn của trang complete, đọc từ
i18n của nền tảng. Seed là lệnh
ghi THỨ HAI: nếu nó hỏng thì trang vẫn được tạo và đang trắng, kết quả nói rõ điều đó chứ không
làm hỏng cả lệnh tạo.

`sb_publish` **lan**: trang dùng chung global section với trang khác sẽ publish luôn các
trang đó, vì header sửa một lần không được lên live ở trang này mà cũ ở trang kia.

**Trang được lan tới lên live từ bản nó publish GẦN NHẤT, không bao giờ từ bản nháp** —
`publishSourceFor` của nền tảng, có chủ ý, để một chỗ sửa dùng chung không kéo trang dở dang
của ai đó lên live. Dòng của nó giữ `fromVersionId` CŨ, và nó đẩy `publishedAt` của trang lên
(danh sách trang lấy trường này từ dòng đó), nên sau đó mốc thời gian nói trang đã sạch trong
khi bản nháp vẫn đang chờ. Kết quả gọi tên các trang đó ở `cascaded` và giữ trang nào có nháp
mới hơn trong `unpublished_drafts` — ở lần gọi đó và mọi lần `sb_publish` sau trong cùng
process, tới khi trang được publish đích danh (`publish_drafts: true` làm việc đó).
`sb_page_state` đọc cùng bộ nhớ đó, nên trang như vậy cũng báo `drift.state: "draft_ahead"` ở
đó. Trang đã nhớ mà không còn trong danh sách trang của site (đã xoá) thì bị quên chứ không được
gửi đi: chỉ một id lạ là nền tảng từ chối cả lần publish. Bộ nhớ giữ `publishedAt` mà cascade
đã ghi và chỉ còn hiệu lực khi trang vẫn mang đúng giá trị đó — trang được publish qua editor hay
`sb_api_call`, hoặc bị gỡ publish, thì bị quên và mốc thời gian trả lời lại.

Dry run TỰ TÍNH danh sách cascade từ cùng các đầu vào (`would_cascade`, xem bên dưới);
quy tắc được nói MỘT lần
mỗi process dưới `cascade_note`, và lần publish thật gọi tên các trang ở `cascaded`.
Dry run còn mang bước kiểm tra trước khi publish của chính nền tảng (`GET /api/sites/{id}/publish/preview`) dưới `problems` (`{code, pageId?, nodeId?, detail}`) và `problems_total`; gặp 404 (nền tảng cũ) hay lỗi khác thì thêm `problems_note` thay vào, không đổi gì khác.

**Nó báo BẢN NÀO đã lên live** — `id` (dòng published), `publishedAt`, và `fromVersionId`
(bản nháp mà nó được biên dịch từ đó). Ba trường này trả lời đúng câu người gọi hỏi ngay sau
khi publish và trước đây không có cách nào hỏi; `document`, `html`, `css` của dòng đó vẫn bị
bỏ, vì publish lan và trả chúng về là đổ markup của mọi trang được publish lại vào người đọc.

**Nó liệt kê các trang KHÁC có bản nháp mới hơn bản live** ở `unpublished_drafts`
(`pageId`, `name`, `slug`) — cả dry run lẫn chạy thật — và `publish_drafts: true` đưa chúng vào
cùng lần publish. Nền tảng không có trường "nháp khác bản đã publish": đây là `updatedAt`
(tăng mỗi lần lưu nháp) sau `publishedAt`, đúng phép so của `sb_page_state`, nên một lần sửa
chỉ metadata cũng tính. Trang CHƯA TỪNG publish (không có `publishedAt` — trang sản phẩm, danh
mục, tìm kiếm hay tài khoản mà `sb_page_create` vừa tạo) không có bản live để so, nên được liệt kê
riêng ở `first_publish`, và `publish_drafts: true` cũng publish luôn chúng. Trừ chỗ lên sóng khi chưa dựng sẽ gây hại: một ENTITY TEMPLATE chưa từng publish (route có
`{slug}` — product, category, brand …) trả 500 ở mọi URL của loại đó khi còn trống, và trang
`error` / `maintain` thay thứ cả site đang phục vụ, nên chúng nằm ở `first_publish_held` (kèm
`type`) và chỉ publish khi gọi đích danh `page_id` của nó.

**`verify: true` rồi tải trang live và nói origin đã phục vụ bản đó chưa.** Một mã 200 chứng
minh nền tảng đã lưu một dòng, không chứng minh một người xem đang được phục vụ nó:
storefront trả `cache-control: public, max-age=60`, nên hai thứ lệch nhau hợp lệ tới một
phút. Người publish rồi tải lại, thấy trang cũ, kết luận publish hỏng, rồi đi "sửa" thứ chưa
bao giờ hỏng. Phép kiểm tải chính địa chỉ của trang (lấy từ link preview của nó, nên tên
miền riêng vẫn đúng) kèm tham số phá cache và `Cache-Control: no-cache`, rồi hỏi markup được
phục vụ có mang các node id mà lần publish này đặt vào không — mọi element renderer vẽ đều
mang `id="<node id>"`, nên id của các band cấp cao nhất là dấu vân tay của tài liệu mà không
cần so từng byte. Nó trả về `serving`, các band `missing` nếu có, `etag`, và `max_age` — tức
bản sao của người khác còn có thể khác trong bao lâu. Một phép kiểm KHÔNG CHẠY ĐƯỢC được báo
tách khỏi một trang không phục vụ đúng: lúc đó publish đã thành công rồi.

**Địa chỉ shop có thể là một đường dẫn.** Trên host dùng chung nó là `https://shops.example/<slug>`,
nên `verify` nối trang vào toàn bộ phần đứng trước `/_wb/preview`, kể cả đường dẫn. Ở dạng đó nó
cũng bỏ qua các band mà host này không bao giờ render (`custom-code`, `code-component`, app block).

**Lan truyền, trước khi xảy ra (TTG gap #66).** Dry run tính đúng cái `cascadeTargets` của nền
tảng sẽ thêm: các global mà trang được publish hiện, `rev` của từng master, và `globalRev` /
`overlayRev` đóng trên mỗi trang live. `would_cascade` liệt kê `{pageId, name, because}`;
`shared_unpublished` liệt kê master được lưu sau khi các trang live hiện nó được publish; và
`shared_warning` ĐỨNG ĐẦU câu trả lời. Nó quan trọng vì global section KHÔNG có publish riêng —
trạng thái đã lưu của nó lên sóng cùng bất kỳ trang nào mang nó, kể cả bản sửa chưa ai duyệt của
người khác. App block đi theo bản cài không được mô hình hóa.

**Template thực thể (TTG gap #68).** `blog` là template `/blog-categories/{slug}`, không phải trang
danh sách, nên không bị chấm `pageSeo` hay `unreachablePage`. `sb_page_create` trả `route` cho mọi
kiểu `{slug}`, và `verify` tải địa chỉ của MỘT bản ghi thật (bài viết, danh mục, sản phẩm …
published/active đầu tiên), không bao giờ slug riêng của template — slug đó trả 200 chưa gắn gì.
Tiêu đề của chính trang trên seed product, category, blog, post mang `clampTitle: false`
(web_builder `d297788bc`); tiêu đề thẻ trong danh sách vẫn kẹp hai dòng.

## `sb_page_update`

METADATA của một trang — thứ mà ô đổi tên trang và PageSeoDialog trong editor sửa — qua
`PATCH /api/sites/{siteId}/pages/{pageId}` (dùng session). Nhận `page_id` cùng bất kỳ trường
nào trong `name`, `slug` (server slugify và làm cho duy nhất; `slug_became` báo khi slug bị
đổi), `is_homepage` (chuyển ngôi sao và xoá slug), `sort_order`, `members_only`, và `seo`:
`title`, `description`, `keywords`, `canonical`, `ogTitle`, `ogDesc`, `ogImage`,
`twitterCard` (`""`, `summary`, `summary_large_image`), `noIndex`, `noFollow`, `metaTags`
(`[{attr: name|property|http-equiv, key, content, disabled}]`) và `jsonld` (các khối
`application/ld+json` thô, mỗi khối phải parse được). Khoá `seo` lạ bị TỪ CHỐI — nó sẽ được
lưu và không ai đọc.

**Phía platform `settings` THAY CẢ CỤC** và chứa nhiều hơn SEO — `membersOnly`,
`courseGate`, `courseLesson`, những khoá ở đây không biết. Nên tool GET trang rồi gửi lại
nguyên blob cũ, chỉ đổi các khoá được nhắc, như editor làm; một PATCH thô chỉ mang SEO sẽ gỡ
cổng thành viên của trang. Lệnh không đổi gì bị từ chối. Dry run (mặc định) trả request đã
redact cùng `changes`, diff dạng `field: [trước, sau]`. Không nhận `type`: đổi loại trang là
việc của `sb_page_create`. Settings được publish nguyên văn, nên storefront chỉ thấy thay đổi
sau `sb_publish`.

**Trang template** (`product`, `category`, `post`, `blog`, `course`, `brand`, `product-tag`, `blog-tag`) — PageAssignPanel của
editor. `default_template: true` đặt trang này làm mặc định cho loại của nó (`PUT
…/pages/{id}/default-template`); `render_for: [ids]` chuyển các entity đó sang hiển thị qua
trang này, còn `render_default: [ids]` trả chúng về mặc định của loại (`POST
…/page-links/bulk`, loại link lấy theo loại trang — server từ chối nếu không khớp). Trang không
phải template bị từ chối. Kết quả bulk (`assigned`, `moved`, `unchanged`, `skipped`) trả về ở
`links`.

## `sb_page_version`

Các điểm khôi phục của trang TRÊN PLATFORM — hộp thoại Phiên bản và popover lịch sử của
editor. `sb_undo` lo những gì process này ghi; còn đây là của mọi người. `action:"list"` trả
các phiên bản có tên và lịch sử autosave (mỗi loại 20); `"save"` `{label}` chụp DRAFT hiện tại
(phía server, nên không bao giờ là bản local chưa lưu); `"restore"` `{version_id |
history_id}` thay draft (mặc định dry run). Nếu trang được khôi phục đang mở, session đọc lại
nó, vì nếu không lần ghi kế tiếp sẽ rơi lên một cây mà server đã thay. Khôi phục chỉ đổi draft:
publish sau đó.

## `sb_code`

Các file MÃ TUỲ CHỈNH của site (`/api/sites/{siteId}/code-files`), là chỗ đặt pixel theo dõi,
tag analytics, widget chat và CSS toàn site. Mỗi file được chèn vào `head`, `body_start` hoặc
`body_end` của mọi trang, hoặc của một trang nếu tạo kèm `page_id`. Đây không phải element
`custom-code`, thứ render bên trong thân trang.
`action:"list"` (`page_id` liệt kê file của trang đó cùng file toàn site), `"set"` (không có
`id` thì tạo mới, mặc định bật; có `id` thì gộp các trường được nhắc vào bản đang lưu, vì
**PUT của platform thay cả bản ghi và body thiếu sẽ xoá trắng `content`**) và `"remove"`.
Mặc định mọi lệnh ghi là dry run. Lệnh cập nhật và lệnh xoá mang `updatedAt` của bản vừa đọc
dưới dạng `expectedUpdatedAt`, nên file bị người khác sửa ở giữa sẽ nhận 409
`code_file_changed` thay vì bị ghi đè hay xoá — chạy lại lệnh, nó sẽ đọc lại trước.

Ngôn ngữ: `html`, `css`, `javascript`, `scss`, `typescript`, `json`, `text`. Khi tạo mới mà
bỏ `language`, nó được suy ra từ đuôi tên file theo đúng bảng của Code Dock (`.scss` → scss,
`.ts`/`.tsx` → typescript, `.json`/`.webmanifest` → json, `.txt`/`.md`/`.svg`/`.xml`/`.csv` →
text); tên không có đuôi ("Analytics tag") vẫn là `javascript`, còn đuôi mà bảng không biết
("Pixel v2.1", "zalo.me") bị TỪ CHỐI trước khi gửi request — hãy truyền `language` rõ ràng.
`language` truyền vào luôn thắng. Bỏ
`placement` thì nó theo ngôn ngữ: css/scss → `head`, json/text → `none`, còn lại → `body_end`.

- **scss và typescript được biên dịch lúc ghi.** Bản build lỗi vẫn được lưu — mã nguồn kèm
  `compileError` — nên dòng đó mang `compile_error`, và một lệnh `set` build lỗi sẽ MỞ ĐẦU
  bằng `compile_error` chứ không trông như thành công trọn vẹn. Nó nói rõ trường hợp nào, đọc
  từ câu trả lời: site giữ bản build trước (đã có một bản và ngôn ngữ không đổi), hoặc không
  có gì được phục vụ hay chèn cho tới khi một lần build thành công.
- **json và text không bao giờ được chèn và chỉ nhận `placement:"none"`**; giá trị khác bị từ
  chối trước khi gửi request (platform trả 400). Ngôn ngữ nào cũng có thể đặt ở `none`.
- **File `none` toàn site đang bật được phục vụ** tại `/_wb/code/<name>` trên host cửa hàng
  (sandbox, `nosniff`; scss/ts phục vụ bản đã biên dịch, và không phục vụ gì cho tới khi có một
  lần build thành công). Các dòng đó mang `url`; file theo trang hoặc đang tắt thì không.

Mã được chèn lúc phục vụ trang, nên lệnh ghi có hiệu lực ngay ở request kế tiếp mà không cần
publish. css được bọc trong `<style>`, javascript trong `<script>`, trừ khi nội dung đã mở đầu
bằng thẻ đó; markup khác ở đầu sẽ bị bọc lần nữa và hiện ra thành chữ, nên bị từ chối, kèm gợi
ý dùng `language:"html"` (trừ ở placement `none`, vốn được phục vụ nguyên văn — nhưng chuyển
file đó ra khỏi `none` thì bị xét lại). Bản biên dịch
của scss và typescript LUÔN bị bọc và mã nguồn được biên dịch ở mọi placement, nên mọi nội
dung mở đầu bằng `<` đều bị từ chối — một file `.tsx` mở đầu bằng `<script>` sẽ biên dịch thành
`React.createElement("script")` và lỗi trên mọi trang. Hãy viết SCSS/TypeScript thuần, hoặc
dùng `language:"html"`. Nội dung tối đa 512 KiB, và lệnh ghi
khi một lần lưu khác trên site đang biên dịch sẽ nhận 503 `code_files_busy` — thử lại.

## `sb_components`

Các CODE COMPONENT của site (`/api/sites/{siteId}/code-components`): component React (Preact)
riêng của site, viết trong repo site tại `components/<Name>.tsx` và tải lên bằng
`sb site push` — server này không bao giờ ghi component. Chỉ đọc: `name`, version `latest` và
schema `props` của nó (`{ <prop>: { kind, default?, options? } }`); có `name` thì trả mọi
version của component đó kèm schema, mới nhất trước. Version là bất biến và do nền tảng đánh số.

Code component dành cho một khoảng trống không element gốc nào phủ — tương tác (máy tính, quiz,
bộ cấu hình) hoặc markup không element nào tạo được — giống như `custom-code`; element gốc luôn
đi trước. Nó được đặt dưới dạng node `code-component`:

```json
{ "type": "code-component",
  "specials": { "component": "Faq", "version": 3, "props": { "question": "…", "open": false } },
  "style": { "--gap-size": "16px" } }
```

`sb_add` và `sb_set` KIỂM TRA pin trước khi ghi, kể cả chạy thử, trên node đúng như nó sẽ được
lưu (`version` bỏ trống ở `sb_add` là mặc định của element, 1; `sb_set` gộp cả batch theo
từng node, kể cả `unset`). Component và version phải tồn tại, và mỗi key của `props` phải là
content prop của ĐÚNG version đó với giá trị đúng kind, theo đúng luật của nền tảng
(`SanitizeProps`): `text`, `richtext`, `enum` → chuỗi tối đa 64 KiB (`enum` thuộc `options`);
`link`, `image` → URL http(s) hoặc tương đối trong site, tối đa 2048 byte; `boolean`; `number`
hữu hạn. Giá trị `null` nghĩa là "dùng mặc định", `props: null` là không có prop. Nền tảng xử
lý pin sai một cách im lặng theo hai kiểu, nên hai tool này từ chối trước: component hoặc
version không có, hoặc giá trị sai, thì node được lưu TRỐNG mà vẫn lưu; prop version đó không
khai báo, hoặc prop `css`, thì bị BỎ im lặng. Vì vậy prop lạ bị từ chối kèm danh sách prop
version đó nhận, và prop `css` — key style `--<name>`, theo breakpoint — bị từ chối trong
`props` kèm cách sửa. `specials.html`, `specials.clientUrl` và `specials.hydrateProps` do nền
tảng render mỗi lần lưu: giá trị gửi lên bị bỏ và kết quả nói rõ (`derived`). Cảnh báo
`codeComponentRender` của lần lưu được trả nguyên văn trong `render_warnings`
(`{code, nodeId, name, reason}`).

## `sb_function`

Các BACKEND FUNCTION của site (`/api/sites/{siteId}/functions…`, web_builder v1.0.201):
TypeScript hoặc JavaScript do tác giả viết, phục vụ tại `/_wb/fn/<slug>` trên host cửa hàng,
chạy trong sandbox với secret đã niêm phong của site (`ctx.env`), các collection và `fetch`.
Slug bắt đầu bằng `_` là MODULE — các function khác của site import được, không có route. Đây
là ngữ cảnh riêng của nền tảng, không phải file mã, nên không phải `sb_code`.

Chỉ owner và admin: miền RBAC `functions` đóng dưới admin cho cả ĐỌC lẫn ghi. Agent key
(`SB_TOKEN`) cần scope `functions.read` / `functions.write` VÀ người tạo key phải là owner hoặc
admin. Function được bật cho toàn nền tảng bởi platform admin (Admin → Settings → Backend
functions, mặc định tắt; `WB_FUNCTIONS=0` chỉ còn là phanh khẩn cấp). Khi đang tắt, mọi action
trả về một thông báo duy nhất nói function đang bị tắt (`functions_disabled` 404 trên các route này, `resource_unavailable`
503 trên `/api/v1`).

- `list` — mọi function và module: id, slug, language, enabled, kích thước, `route`
  (`/_wb/fn/<slug>`, module thì không có), `module: true`, và `compile_error` khi lần build
  gần nhất lỗi. Không kèm mã nguồn.
- `get` {`id`} — một function, kèm `content` và `updatedAt`.
- `set` — không có `id` thì tạo {`slug`, `content`, `language`? (mặc định `typescript`),
  `enabled`? (true)}. Có `id` thì đọc bản ghi rồi gửi lại NGUYÊN BẢN chỉ đổi các trường được
  nhắc, kèm `expectedUpdatedAt`, vì **PUT thay cả bản ghi** (bỏ `enabled` sẽ thành true); bản
  ghi bị người khác ghi ở giữa trả 409 `function_changed` — chạy lại. Slug mà pattern của nền
  tảng từ chối (`^_?[a-z0-9][a-z0-9-]{0,62}$`) bị từ chối trước khi gửi request. Bundle đã
  biên dịch do server giữ và không bao giờ được gửi. **Build lỗi vẫn được lưu, không bị từ
  chối**, nên câu trả lời MỞ ĐẦU bằng `compile_error`: function mới không phục vụ gì cho đến
  khi build thành công; function được cập nhật vẫn phục vụ bản build trước.
- `remove` {`id`} xoá một function (nhật ký chạy đi theo, và các function import nó sẽ mang
  compile error); {`key`} xoá một secret.
- `test` {`id`, `method`? (GET), `path`? (sau `/_wb/fn/<slug>`), `query`? (không có `?`),
  `headers`?, `cookies`? (chỉ tên `fn_` tới được function), `body`?} chạy nó từ phía editor và
  trả `outcome`, `status`, `headers`, `setCookies` (dạng dữ liệu — không bao giờ set trên
  origin này), 64 KiB đầu của `body`, `console`, `error` và `durationMs`. **Nó chạy thật** —
  fetch, ghi collection và secret đều thật — và **tính vào hạn mức tháng của site**; điều này
  được nói một lần mỗi process. Lượt chạy tùy theo hạn mức tháng đó (của gói, hạn mức miễn phí
  chung của nền tảng, hoặc thiết lập riêng của admin); site có hạn mức 0 trả
  `function_not_in_plan`, được báo là "không còn lượt chạy function trong hạn mức tháng".
- `logs` {`id`?, `limit`? (1-200, mặc định 50)} — các lượt chạy mới nhất trong vòng 200 dòng
  của site; không giữ body của request hay response.
- `usage` — số lượt chạy tháng UTC này so với hạn mức tháng của site (`limit: 0` = không còn lượt).
- `secret` — không có `key` thì liệt kê các KEY (`[{key, updatedAt}]`); {`key`, `value`} đặt
  một secret (key `^[A-Z_][A-Z0-9_]{0,63}$`, giá trị tối đa 8 KiB, 50 secret mỗi site). **Giá trị
  chỉ-ghi**: nó chỉ đi trên đường truyền — không có trong bản xem trước dry run, không có trong
  kết quả. `key` không kèm `value` bị từ chối chứ không hiểu thành xoá; dùng `remove`.

`set`, `remove`, `test` và lệnh ghi secret mặc định là dry run.

## `sb_collection`

Các BẢNG DỮ LIỆU của site — mục Collections trong editor (`/api/sites/{siteId}/collections…`).
Tool dùng surface của editor, không phải `/api/v1/collections`: surface công khai chỉ chạm tới
bản ghi, không ghi được bảng hay trường. Dùng được cả hai loại credential; agent key cần scope
`collections.read` / `collections.write`. Giới hạn: 50 bảng mỗi site, 30 trường mỗi bảng, 5.000
bản ghi mỗi bảng (409 `limit`). `collection` là id (`col_…`) hoặc slug của bảng.

- Bảng: `list`; `create` {`name`, `slug`? (lấy từ tên), `public_read`?}; `update`
  {`collection`, `name`?, `slug`?, `public_read`?} giữ nguyên những gì không truyền; `delete`
  {`collection`} — bản xem trước đếm số bản ghi bị xoá theo. Bảng đang được một trang bind, một
  biểu mẫu ghi vào hoặc trường reference của bảng khác trỏ tới sẽ bị từ chối (409 `in_use`, kèm tên).
- Trường: `fields` {`collection`}; `field_add` {`key`, `type`, `name`? (nhãn; mặc định là key),
  `required`?, `options`? (select/tags), `ref`? (reference: bảng đích)}; `field_update` {`field`
  (id hoặc key), …} — **PUT thay cả trường**, nên các thuộc tính đã lưu được gửi lại cùng thay
  đổi; không đổi được `type` hay bảng đích của reference, còn `key` mới sẽ đổi tên giá trị trong
  mọi bản ghi; `field_delete` xoá giá trị khỏi mọi bản ghi; `field_order` {`ids`: mọi id hoặc key
  của trường}. Kiểu: text, richtext, number, integer, boolean, image, gallery, url, date, select,
  tags, reference. Key theo `^[a-z][a-z0-9_]{0,39}$` và bị từ chối trước khi gửi request;
  select/tags cần 1-100 lựa chọn không trùng (lựa chọn của tags không được chứa dấu phẩy).
- Bản ghi: `records` {`collection`, `sort`? (key của trường, `-key` để giảm dần), `filter`?
  (`{key: value}`, một trường), `published`? (true = chỉ bản đã đăng), `external_id`?,
  `offset`?, `limit`? (mặc định 50, tối đa 200)}; `get` {`id`}; `add` {`collection`, `values`,
  `published`? (true), `external_id`?}; `edit` {`id`, `values`?, `published`?, `external_id`?}
  đọc bản ghi, gộp `values` (`null` xoá key đó) rồi gửi lại NGUYÊN BẢN kèm `rev`. **PUT bản ghi
  không có `published` sẽ gỡ đăng bản ghi**, nên trạng thái đã lưu luôn được gửi lại; bản ghi bị
  lưu ở giữa trả 409 `stale_record` — chạy lại. `remove` {`id`} (bị từ chối khi bản ghi khác còn
  liên kết tới); `move` {`id`, `delta`: -1 hoặc 1}; `order` {`collection`, `ids`: mọi id bản ghi}.
- CSV: `export` {`collection`} trả nội dung CSV (tối đa 200.000 ký tự, quá thì `truncated` —
  phân trang bằng `records`); `import` {`collection`, `csv`: dòng tiêu đề là key của trường}
  THÊM dòng mới (tối đa 5 MB), gửi nguyên văn làm body; một ô sai sẽ từ chối cả file với
  `invalid_rows` nêu dòng và trường. `upsert` {`collection`, `records`: tối đa 500
  `{external_id, values, published?}`} tạo hoặc thay theo external id, nên chạy hai lần thì lần
  sau không tạo gì; trả `created` / `updated` / `unchanged`. Giá trị reference trong upsert có thể
  là `{"externalId": "…"}`.

Mọi lệnh ghi, xoá và import mặc định là dry run.

## `sb_form`

Các biểu mẫu của site dưới dạng BẢN GHI (`/api/sites/{siteId}/forms…`): danh sách, tạo mới, cài
đặt và các lượt gửi. CÁC TRƯỜNG của một biểu mẫu có sẵn được sửa bằng tool trang (`sb_page_open
form_id`, rồi `sb_add` / `sb_set`); biểu mẫu từ mẫu của nền tảng (liên hệ, đặt lịch, đăng nhập…)
dùng `sb_store action:"form"`. Dùng được cả hai loại credential; agent key cần `forms.read` /
`forms.write`, và lỗi 403 nói rõ thiếu quyền nào thay vì trả về danh sách rỗng.

- `list`: `[{id, name, type, submissions?, unread?}]`.
- `create` {`name`? ("Form"), `fields`? `[{type, label, required?, placeholder?, options?, requiredText?, invalidText?, minChecked?, maxChecked?, acceptedDates?, minDate?, maxDate?, maxFileMB?}]`}:
  POST biểu mẫu, rồi PUT tài liệu trường — gốc form, mỗi trường dựng từ giá trị mặc định trong
  catalog của element (cùng `addSubtree` mà `sb_add` dùng) với `name` gửi đi lấy từ nhãn
  (`Dịch vụ` → `dich_vu`, không trùng), và một nút gửi. Không có `fields` thì là biểu mẫu trống
  nhưng vẫn có tài liệu, nên `sb_page_open form_id` mở được. `type` là một trong form-text,
  form-number, form-select, form-radio, form-checkbox, form-date, form-calendar, form-file,
  form-timeslot (tiền tố `form-` có thể bỏ); loại khác, `options` trên trường không phải lựa
  chọn, hoặc placeholder trên trường không có placeholder đều bị từ chối trước khi gửi request. Khoá luật: `requiredText` / `invalidText` (câu từ chối hiện cho người điền; form-timeslot chỉ nhận `requiredText`), `minChecked` / `maxChecked` (form-checkbox, số nguyên, 0 = không giới hạn), `acceptedDates` (`past`|`future`) / `minDate` / `maxDate` (form-date, `YYYY-MM-DD`, gồm cả đầu mút), `maxFileMB` (form-file, 1-25); khoá sai loại, giá trị sai hoặc min lớn hơn max bị từ chối tương tự.
  Nếu PUT tài liệu thất bại, biểu mẫu vừa tạo bị xoá lại và lỗi được trả về (nếu lệnh xoá đó
  cũng thất bại, lỗi sẽ nói rõ — hãy xoá biểu mẫu bằng tay). Kết quả có id biểu
  mẫu và bước tiếp theo `sb_page_open form_id` / `sb_add {type:"form", specials:{formId}}`.
- `settings` {`form_id`, `settings`}: đọc biểu mẫu, gộp các key được truyền SÂU MỘT CẤP lên cài
  đặt đã lưu (`{notify:{recipients:[…]}}` giữ nguyên `notify.enabled`), rồi PUT lại cả bản ghi —
  mọi key không nhắc tới được gửi lại nguyên vẹn. Key thường dùng: `notify` {`enabled`,
  `recipients`}, `afterSubmit` {`action`: message|redirect, `message`, `pageId` | `url`},
  `collectionId` (lưu lượt gửi vào một bảng dữ liệu), `submitLabel`. Key không có trong cấu trúc
  Settings của nền tảng được nêu ở `settings_unknown` (bộ giải mã bỏ qua nó). Người nhận chưa có
  trong danh sách notify-addresses của site được POST vào đó SAU KHI PUT cài đặt thành công (mỗi
  POST gửi một email chứa link xác minh); mọi người nhận chưa bấm link xác minh được liệt kê ở
  `waiting_verification` — **họ không nhận được email nào cho tới khi bấm**. Khi có `notify` và
  `notify.enabled` sau khi gộp không phải true, `notify_disabled` báo rằng không email nào được
  gửi cho tới khi bật notify. Bản xem trước dry run chỉ hiện các key được truyền, không bao giờ hiện cài đặt đã lưu.
- `submissions` {`form_id`, `limit`? (20; nền tảng tự giới hạn), `offset`?, `status`?, `q`?,
  `from`? / `to`? (ngày hoặc thời điểm RFC 3339 — giá trị khác bị từ chối, vì nền tảng lặng lẽ
  bỏ giá trị không đọc được; `from` chỉ có ngày là đầu ngày đó, `to` chỉ có ngày là cuối ngày đó), `field` + `value`?, `unread`?}: `{submissions: [{id, at, status,
  unread?, values: {name: câu trả lời}, files?}], total, next_offset?}`. Lượt gửi là dữ liệu của
  khách: không ghi log.

`create` và `settings` mặc định là dry run; `list` và `submissions` không bao giờ ghi.

## `sb_translate`

Bảng **Đa ngôn ngữ** của editor gói thành một tool, qua các route session-scoped
`/api/sites/{siteId}/translations`. Một `action`:

- `status` {`locale`?}: ngôn ngữ mặc định của site, các `locales` đang bật, `auto_approve`,
  máy dịch có được cấu hình không (`auto_translate.available`, kèm `budget_remaining` khi có
  hạn mức) và số liệu `progress` cho `locale`.
- `locales` {`add`?, `remove`?}: bật hoặc tắt ngôn ngữ trong `settings.locales`. PUT thay CẢ
  tài liệu settings, nên tool GET trước rồi gửi lại nguyên văn, chỉ đổi `locales`. Ngôn ngữ
  mặc định (`defaultLocale` → `locale` → phần tử đầu của `locales` → `vi`, đúng
  `sitelang.DefaultOf` của nền tảng) luôn đứng đầu và không bao giờ gỡ được.
- `page` {`page_id`, `locale`, `offset`?}: mọi chuỗi dịch được trên trang, thu thập đúng như
  `editor/src/features/translations/pageFill.ts` — từ source ĐÃ COMPOSE (gồm global và
  overlay), theo registry sinh ra (`TRANSLATABLE_FIELDS`: `html`, `list` theo chữ gốc hoặc
  theo id của item kể cả `items` lồng nhau, `when` phụ thuộc một special anh em;
  `TRANSLATABLE_CONFIG` dạng `config.<key>`), chỉ chuỗi không rỗng. Ghép với giá trị đã lưu
  và source hash thành `missing | done | outdated` (dòng không có hash thì không bao giờ là
  outdated). `counts` tính cả trang; `rows` 60 dòng mỗi lần, việc cần làm lên trước,
  `next_offset` để xem tiếp.
- `write` {`page_id`, `locale`, `entries: [{entity_id, field, value}]`, `source`?}: chỉ dòng
  của node. Mỗi dòng được đối chiếu với bộ thu thập — một khoá registry không cho phép trên
  element đó (`htmlTag`, `src`, `name` của icon), một id item không tồn tại, nguồn rỗng hay
  `when` đang tắt đều làm CẢ lệnh bị từ chối, vì route là tất-cả-hoặc-không. Mỗi dòng mang
  `sourceHash` (FNV-1a 32-bit hex của chữ hiện tại trên node). `source` mặc định `machine`.
- `auto` {`page_id`, `locale`, `from`?}: dịch máy cả trang qua `POST …/translations/auto`
  theo lô 40, bỏ các trường `html` (việc của người), `from` mặc định là ngôn ngữ mặc định của
  site. Route chỉ điền chỗ còn thiếu, nên chạy lại là chạy tiếp. Bị từ chối khi không có máy dịch.
- `review` {`locale`, `entries`? | `all: true`}: duyệt dòng qua `…/review/bulk`.

**Cổng duyệt:** chỉ dòng `source: "human"` được phục vụ cho người mua. Dòng máy chờ đến khi
được duyệt, hoặc khi bật `settings.translations.autoApprove`. Nói một lần mỗi process. Một
`locale` không có trong `settings.locales` vẫn được lưu nhưng không storefront nào phục vụ —
`locale_not_enabled` báo điều đó. Một MARKET — ngôn ngữ có mục `settings.localeInfo` mượn chữ
của một ngôn ngữ khác đang bật (`en-au` đọc `en`, với tiền tệ riêng) — bị `write` và `auto` từ
chối, kèm tên ngôn ngữ cần dịch thay: các dòng của chính nó không bao giờ được phục vụ.
Mọi lệnh ghi mặc định `dry_run: true`.

## Dùng chung với các MCP server khác

Bộ tool này trả lời ba trong năm câu hỏi mà một site đặt ra. Hai câu còn lại cần một nguồn
thiết kế và một trình duyệt điều khiển được, và chọn nhầm server thì hoặc phải trả giá bằng
một lần khởi động trình duyệt ngay giữa vòng lặp sửa, hoặc mất cả tiếng để chứng minh thứ mà
một lệnh gọi đã trả lời xong.

| Server | Trả lời | Dùng khi |
| --- | --- | --- |
| **Figma MCP** | thiết kế NÓI gì — token, tên nó, các biến thể, giá trị hover | đưa token VÀO, trước section đầu tiên |
| **Google Stitch MCP** | một design system đã chốt — bảng màu, chữ, bo góc, nền sáng/tối | đưa token VÀO, khi không có file Figma |
| **`sb_look`** | trang trông thế nào lúc này, ba khổ màn hình, ~900ms khi đã ấm | sau mỗi lần sửa. Đây là vòng lặp |
| **Chrome DevTools MCP** | TẠI SAO nó trông như vậy — computed style, stylesheet liên kết, console, network, Lighthouse | cây đúng mà trang sai |
| **Playwright MCP** | chuyện gì xảy ra khi có người DÙNG nó — click, cuộn, điền, gửi | thứ ảnh chụp không thể cho thấy nếu không được bảo trước |

**token vào → dựng → nhìn → chẩn đoán → chứng minh.** Đừng đặt browser server vào trong vòng
lặp sửa: `sb_look` chỉ ~900ms khi ấm vì nó gộp trình duyệt dùng chung suốt vòng đời tiến
trình, còn DevTools và Playwright thì gắn hoặc khởi động theo phiên.

Sáu câu hỏi chỉ browser server mới trả lời được, tất cả đều có thật trên nền tảng này:

1. **Header sticky có dính thật không?** Ảnh chụp là MỘT vị trí cuộn. Mở trang đã publish,
   cuộn, rồi đọc `classList` xem có `wb-stuck` — class do chính island của nền tảng bật, và là
   toàn bộ giao kèo phía sau trạng thái `stuck`. Nếu nó không bao giờ xuất hiện thì mọi
   override stuck trên trang đều được lưu và không bao giờ vẽ. `sb_look` nói điều này một lần,
   ở `stuck_note`, trên bất kỳ trang nào có ghim.
2. **"Style không ăn."** Hầu như lúc nào nó cũng ăn: CSS của trang là stylesheet LIÊN KẾT
   (`static-*.css`, `desktop-*.css`), nên grep HTML không chứng minh được gì. Hãy hỏi trình
   duyệt nó tính ra cái gì — `getComputedStyle(el)` — đừng hỏi markup nó viết gì.
3. **Cart drawer có mở khi khách bấm không?** `sb_look` chụp nó bằng cách tự thêm class
   `is-open` của nền tảng, nên không nói gì về cái nút. Hãy bấm đúng control thật; một drawer
   không bấm mở được là một cửa hàng không ai mua được.
4. **Checkout có nhận đơn không?** `sb_store` dựng nó và `sb_review` báo các lỗ hổng; không
   cái nào gửi đơn cả. Hãy điền form và kiểm tra khách có đến `/checkout/complete` — trên cổng
   **sandbox**, tuyệt đối không dùng credential thật.
5. **Trang mẫu thực thể trông thế nào với bản ghi thật?** Định tuyến thực thể nằm ở
   `ServeHost` chứ không phải `ServePreview`, nên MẪU sản phẩm hay danh mục xem trước với
   không gì được bind. Dùng `/products/{slug}` đã publish.
6. **Nó có nhanh và có đứng yên không?** Lighthouse trên storefront đã publish. CLS mới là thứ
   đáng quan tâm ở đây — renderer ghi `width`/`height` nội tại lên mọi `<img>` chính là để giữ
   nó bằng 0, nên một khung có `aspect-ratio` đánh nhau với hai thuộc tính đó sẽ lộ ra dưới
   dạng dịch chuyển bố cục chứ không lộ trong ảnh tĩnh.

Hai điều không nên làm: chạy DevTools MCP và Playwright MCP cùng lúc trên cùng một trang
(chúng là hai trình duyệt, không phải hai góc nhìn của một), và trỏ một trong hai vào bản xem
trước nháp khi câu hỏi là về dữ liệu hay định tuyến. Hãy kiểm tra từng server có được expose
trong PHIÊN NÀY trước khi lên kế hoạch quanh nó — một MCP server có thể được cấu hình theo
phạm vi dự án, và Figma chưa xác thực chỉ lộ ra `authenticate`.

---

## Hover và các trạng thái khác

`sb_set` nhận `state` — `hover` là cái inspector có. Một trạng thái có **hai chỗ ở**, và
platform gọi tên cả hai (`schema/src/node.ts`, được `MergeStateNs` trong
`render/style/cascade.go` phản chiếu):

| Cách gọi | Ghi vào | Dùng khi |
| --- | --- | --- |
| `state:"hover"` + `breakpoint:"mobile"` | `responsive.mobile.states.hover.style` | trạng thái khác nhau theo khổ màn hình |
| `state:"hover"` + `base:true` | `states.hover.style` | trường hợp thường gặp — trạng thái không đổi theo khổ |

Base không phải trường hợp suy biến cần né: đó chính là nơi mỗi element gieo
`meta.defaults.states` của nó (hover của `tab-item`, của `quantity-button`), và
`MergeStateNs` đọc nó trước rồi để các slot breakpoint phủ lên, y hệt cách nó xử lý namespace
thường.

`specials` không nhận state và **báo lỗi** thay vì lặng lẽ bỏ qua — nội dung và định danh
không đổi theo hover.

---


### Hover có HAI nhà, và `states.hover` không phải lúc nào cũng là nhà đúng

Nền tảng thêm trạng thái hover phổ quát bên cạnh trạng thái ghim, và cách hiểu hiển nhiên —
"giờ hover là `states.hover`" — **sai với mười hai loại element** tự khai Hover variant: bộ biên
dịch phổ quát cố ý đứng sang một bên với tất cả chúng. `sb_set` ghi mỗi cái vào đúng nhà mà meta
của nó chỉ định, và báo lại khi nhà đó không phải state slot.

| Cách gọi | Rơi vào | Render thành |
| --- | --- | --- |
| `state:"hover"` trên hầu hết element | `states.hover` | `@media (hover:hover){#self:hover{…}}` |
| `state:"hover"` trên `button` | `config.stateHover` — phẳng, **chỉ base** | luật `:hover` của chính button |
| `state:"hover"` trên filter, `text-dataset`, hay satellite (`tab-item`, `quantity-button`…) | `states.hover` | skin của chính nó, hoặc của CHỦ nó |
| `state:"parentHover"` — phổ quát trên mọi element | `states.parentHover` | `@media (hover:hover){#parent:hover #self{…}}` |

**Hiệu ứng thẻ mà mọi storefront đều có** là hàng 1 và hàng 4 hợp lại: rê chuột lên thẻ thì ảnh
phóng nhẹ và nút mua nhanh hiện ra.

```
sb_set ds_card style base:true state:"hover"       { boxShadow: "0 8px 24px #0002", transform: "translateY(-3px)" }
sb_set img_1   style base:true state:"parentHover" { transform: "scale(1.05)" }
sb_set btn_add config                              { revealOnHover: true }
sb_set btn_add style base:true state:"hover"       { backgroundColor: "<accent đậm hơn>" }   # → config.stateHover
```

**`parentHover` bám vào một HỘP TỔ TIÊN — mặc định là hộp gần nhất, và `sb_set` nói cho bạn biết
là hộp nào.** `specials.hoverHostDepth` (chỉ base, đếm từ 1, gần nhất trước) chọn hộp rộng hơn:
ngay khi ai đó gom vài thứ vào trong thẻ, hộp gần nhất trở thành cái nhóm đó và "rê lên cả thẻ"
cần depth 2. Depth vượt quá chuỗi thì **kẹp** về hộp ngoài cùng chứ không chết, và kết quả có
nói khi nó kẹp. Ba trường hợp cấu trúc khiến nó không có gì để bám —
`sb_set` từ chối và gọi tên từng cái thay vì lưu một luật không bao giờ khớp: SATELLITE (treo ở
config của chủ, không render element nào để đặt tên), con trực tiếp của ROOT (con trỏ luôn nằm
trong trang khi nó nằm trong cửa sổ), và node mồ côi.

**`config.revealOnHover`** ẩn element cho tới khi hộp bao quanh được rê chuột — biên dịch thành
opacity + visibility + pointer-events, không dùng `display`, nên transition được và không làm
thẻ đổi kích thước ngay dưới con trỏ. Nó cần đúng host đó và bị từ chối nếu không có: nền tảng
không sinh nửa nào, element sẽ cứ hiện.

**Mọi luật hover nằm trong `@media (hover:hover)`.** Trên màn cảm ứng `:hover` bị "dính", nên
thiết bị không con trỏ không khớp nửa nào của reveal và element đơn giản là luôn hiện. Đừng giấu
thứ khách bắt buộc phải chạm tới sau hover.

`hidden: true` là config key duy nhất một trạng thái hover dịch được (thành `display: none`), và
chỉ nhận `true` — cùng giao kèo với trạng thái stuck.

Một element đang hỏng ở phía nền tảng: `product-image-list` khai `storage: 'node'`, tức hover của
nó thuộc về `states.hover`, và đo ngày 2026-09-09 thì **không gì compile nó cả**. `sb_set` vẫn ghi
đúng chỗ meta chỉ định và kèm cảnh báo.

---
### Ghim (pin) và trạng thái `stuck`

`position: sticky` không tạo ra thay đổi nào mà CSS quan sát được khi nó bám — không có
`:stuck` — nên platform bật một class (`wb-stuck`) lên chính phần tử được ghim từ một runtime
island, rồi biên dịch mọi rule viết cho dáng-lúc-ghim theo class đó. Vì vậy `stuck` là **trạng
thái duy nhất có điều kiện tiên quyết**, kèm ba kiểu hỏng lặng lẽ:

| Bạn viết | Nếu không có guard |
| --- | --- |
| `state:"stuck"` trên node không có gì được ghim | Renderer không sinh rule nào (`render/css.go` chỉ sinh CSS stuck khi có stuck host). Được lưu, được save, được publish, và không bao giờ vẽ. `sb_set` từ chối và chỉ đúng node cần ghim |
| Chỉ `position: "sticky"` | Chạy nửa vời. Platform đo trong Chromium: một section đã ghim mà không có `z-index` sẽ bị bất kỳ phần tử `position: relative` ở section sau vẽ ĐÈ lên ngay khi cuộn qua. `sb_set` gieo kèm `top: 0px` và `zIndex: 10`, đúng như inspector làm, và không bao giờ ghi đè giá trị bạn đã đưa |
| Node sticky nằm dưới một ancestor cắt tràn | Sticky bám theo ancestor **cuộn được** gần nhất, nên `overflow: hidden\|auto\|scroll\|clip\|overlay` ở trên nó trở thành ancestor đó, và node ghim bên trong một hộp không bao giờ cuộn. `sb_set` cảnh báo và gọi tên ancestor — kể cả ở dry run — còn `sb_review` báo `sticky_blocked` |

Node **con** tự tạo dáng thông qua host: rule biên dịch thành `#host.wb-stuck #self`, nên một
header đã ghim có thể thu nhỏ logo và ẩn tagline mà cả hai đứa con không cần biết ai ghim.
Ghim section trước, rồi viết `stuck` lên các con.

```
sb_set hd_1 style base:true { position: "sticky" }      # gieo kèm top:0px, zIndex:10
sb_set hd_1 style base:true state:"stuck" { boxShadow: "0 2px 8px #0002" }
sb_set logo style base:true state:"stuck" { height: "24px" }
sb_set tag  config      state:"stuck" { hidden: true }   # config key DUY NHẤT một state dịch được
```

`hidden` là config key duy nhất trạng thái stuck biến thành khai báo (`display: none`), và chỉ
nhận `true`: `false` sẽ cần `display: revert`, thứ trượt qua cả CSS tĩnh của chính element về
mặc định của trình duyệt. Muốn thôi ẩn thì xoá override đi. `fixed` cũng được tính là ghim —
"khoảnh khắc trang đã cuộn qua chỗ đáng lẽ nó nằm" là cùng một ý đồ thiết kế — nhưng không
được gieo kèm, vì nó đến như một quyết định đặt chỗ có chủ ý. `config.stuckAfter` (px cuộn
trang, theo breakpoint) ghi đè thời điểm island coi là đã ghim — đây là thứ gần nhất với
"cuộn qua N pixel thì đổi style", và `sb_set` từ chối nếu đặt lên node không ghim được, cũng
như từ chối giá trị không có vị trí cuộn nào thoả, vì renderer không sinh ngưỡng cho cả hai
trường hợp và lặng lẽ quay về đáp án tự động.

---

# Cài đặt (`sbuilder-mcp install`)

```bash
npx -y sbuilder-mcp install --token wbk_… --api https://your-host
```

Ghi server này vào mọi agent client trên máy — Claude Code, Claude Desktop, Cursor,
Windsurf, VS Code, Codex. `--client cursor,codex` để chỉ định; `--dry-run` để diễn thử.

| Hành vi | Vì sao |
| --- | --- |
| **Gộp** vào file đã có | Những file đó chứa server của người khác. Ghi đè cả file là khác biệt giữa cài thêm một server và xoá sạch thiết lập của ai đó — mà họ chỉ phát hiện ở lần kế tiếp với tay tới một công cụ đã lặng lẽ biến mất. |
| Chép thứ nó thay thế sang `<file>.sbuilder-backup` | Đường hoàn tác, nêu rõ trong output. Một công cụ sửa config mà không nói file cũ đi đâu thì để lại cho bạn không gì để bấu víu. |
| **Từ chối** file nó không đọc được | Một config thừa dấu phẩy khả dĩ hơn nhiều một config đáng vứt, và nó chính là thứ bạn cần để sửa. |
| Idempotent | Chạy lại y hệt thì không ghi gì và không để lại backup thừa. |
| Một client hỏng không chặn các client khác | Cursor lỗi config không phải lý do để Claude Code không được cài. Báo cáo nói rõ cái nào ra cái nào. |
| Chỉ ghi **khoá** khi bạn có khoá | Khoá mở được mọi thứ agent làm hằng ngày. Nhét mật khẩu tài khoản vào sáu file config để đổi lấy vài lệnh cấp tài khoản là một đánh đổi tồi để quyết thay người khác. |

## `sb_review` — thứ một người xem sẽ thấy

Khác với chuyện trang có lưu được hay không: một tài liệu lưu được hoàn hảo vẫn có thể
publish ra một cái hộp rỗng. Trả về `{ page, findings, fixes, findings_notice? }`, theo thứ tự
tài liệu. `page` là trang đã được review; truyền `page_id` để từ chối mọi trang khác — client có thể
gửi một `sb_page_open` gọi song song tới SAU review, và review khi đó chấm trang trước đó.

**Địa chỉ miễn phí.** Shop chỉ nằm trên host dùng chung thì không render `custom-code`,
`code-component` hay app block. `sb_review` liệt kê chúng ở `free_address` kèm cách sửa (thêm tên
miền riêng, hoặc dùng element gốc); `sb_add` nói một lần mỗi tiến trình, `sb_function` cũng vậy, vì
`/_wb/fn/*` chỉ trả lời trên tên miền riêng. Các tool biết điều này nhờ link preview của trang đang
mở có đường dẫn, và im lặng khi không mở trang nào hoặc không tạo được link.

**Nền tảng cũng review.** Bên cạnh các kiểm tra của chính nó, `sb_review` gửi tài liệu đang mở tới
`POST /api/sites/{siteId}/ai/review` (platform v1.0.522; chỉ báo, không ghi gì) và gộp những gì
nền tảng thấy vào cùng các danh sách, bỏ trùng theo code + node id. Mỗi finding mang `source`:
`local`, `server` hoặc `both`. Key không có `pages.write` (403), nền tảng chưa có endpoint (404) hay
một lần gọi lỗi thì review chỉ chạy cục bộ và nói rõ trong MỘT dòng `server_review` — các finding
cục bộ luôn được liệt kê:

| Mã | Khiếm khuyết |
| --- | --- |
| `empty_page` | Không có gì — publish ra trang trắng. Cả trang CHỈ có header và footer dùng chung: phần thân ở giữa trống (trang `contact`, `error` không được seed) |
| `missing_node` | Một node cha gọi tên đứa con tài liệu không có. Renderer đi vào một lỗ trống, và nền tảng từ chối mọi lần lưu cho tới khi nó biến mất — báo ở đây chứ không ném lỗi, vì một lần review chạy trên tài liệu đã hỏng, và đó đúng là lúc người gọi cần nó nhất |
| `dead_nav` | Một click điều hướng duy nhất mà không có `specials.href`. Renderer KHÔNG BAO GIỜ đọc `node.events`: `EventAttrs` không phát `on:click` cho nó, vì cho rằng href đã biến nó thành anchor. Nên control đó render, publish, và bấm vào không làm gì |
| `empty_container` | Section không chứa gì — một dải trống |
| `placeholder_content` | Vẫn là chữ mặc định của element ("Enter your text here"). Trừ `form-link`, chữ seed của nó là copy thật |
| `empty_text` / `missing_media` | Element bỏ trống — khoảng trắng, hoặc ảnh vỡ. Chữ trong `textHtml` được tính (renderer ưu tiên nó), `linkText` của `form-link` cũng vậy |
| `static_in_dataset` | Một element nằm trong repeater nhưng chỉ render nội dung do tài liệu ghi — cùng một tấm ảnh trên mọi thẻ sản phẩm, hoặc tên sản phẩm gõ cứng vào heading của thẻ. Không báo cho nút chỉ có icon, nhãn chung ("Thêm vào giỏ", "Xem nhanh") hay nút có click thuộc về bản ghi (xem nhanh, yêu thích, binding mua hàng, link đã bind) |
| `unbound_dataset_element` | Element dataset không có binding nào — nó chờ một `bound…` special mà không ai ghi |
| `dead_binding_source` | Nguồn renderer không cung cấp — hiện placeholder mãi mãi. Nguồn `record.*` chỉ hợp lệ ở dạng `record.fld_<16 hex>` / `record.html.fld_<16 hex>` / `record.money.fld_<16 hex>` / `record.(money.)agg.<key>` / `record.(money.)ref.<fld>.<fld>` / `record.id` / `record.url`, và chỉ dạng html được vào `specials.boundHtml` |
| `card_source_unset` | `dataset-block` không khai `config.datasetSource` bên trong một danh sách không phải sản phẩm — nó bind `product.url`, không bao giờ có giá trị ở đó, nên card publish ra không bấm được. Sửa: gán nguồn của danh sách cho card (`sb_add` giờ tự làm) |
| `record_list_unsourced` | `list-dataset` có `datasetSource: "record"` mà không có `config.recordCollectionId` — không dòng nào được lấy, khách chỉ thấy trạng thái rỗng |
| `look_no_card` | Một phần của look mà không có look nào để đọc. Danh sách GẦN NHẤT ở trên quyết định, vì mỗi danh sách đưa cho card của nó dòng dữ liệu riêng: binding `look.*`, danh sách món (`collectionType: "look_items"`) và nút "Mua cả set đồ" phải nằm trong card của danh sách look (`datasetSource: "look"`), còn số thứ tự món nằm trong danh sách món. Nó không hiện gì, hoặc bấm vào không mua được gì |
| `focus_panel_dead` | Danh sách `focus` có `config.focusPanelId` không tách được gì ra, vì id không phải con TRỰC TIẾP của card trong danh sách. Bảng nằm lại trong từng card |
| `hardcoded_dataset` | Script của `custom-code` chứa ≥4 bản ghi phẳng cùng một bộ khoá (`const DATA = {hotels:[…]}`) — bảng dữ liệu nằm trong code; chuyển sang Collection + danh sách record (maintenance) |
| `record_option_invalid` | Trường lựa chọn có `optionSource: "record"` mà không chỉ collection, nhãn không phải ID field, hoặc cha không phải `form-select` lấy từ record — chỉ hiện placeholder hoặc không bao giờ thu hẹp |
| `record_aggregate_invalid` | `config.recordAggregates` sai (danh sách publish RỖNG), hoặc aggregate `whenNone: "hide"` trên danh sách không có trạng thái rỗng |
| `estimate_invalid` | `form-estimate` có số term record ≠ 1, hoặc term/rule trỏ vào node không phải field đúng loại trong form này — không có tổng, hoặc bỏ qua quy tắc ngày ở |
| `tag_filters_share_key` | Hai bộ lọc thẻ (không phải `event`) có giá trị KHÁC NHAU nhắm cùng một danh sách ghi chung một khoá URL — `f.tag`, hoặc cùng một `f.tag.<filterGroupKey>` — nên giá trị của chúng dùng chung MỘT kiểu khớp: OR trả về sản phẩm có giá trị của bộ lọc nào cũng được, AND làm trống kệ khi khách chọn hai giá trị của một bộ lọc. Cho mỗi bộ lọc một `specials.filterGroupKey` riêng (`cpu`, `vga`, `ram`): trong nhóm là OR, giữa các nhóm là AND |
| `filter_no_rows` | Control lọc hoặc sắp xếp (không phải record, không phải chế độ `auto`, không phải lọc giá có `filterRanges`) không có dòng `filterValues` nào bật — select mở ra panel rỗng, bộ lọc không hiện gì. `select` không có `filterSource` được tính là sort. `sb_add` giờ tự gieo sáu thứ tự sắp xếp sản phẩm cho select sort; đặt lại `filterSource` để sinh lại |
| `record_filter_invalid` | Control lọc/sắp xếp nhắm vào danh sách record mà axis không phải ID field, target không phải danh sách record của MỘT collection (hoặc có danh sách quan hệ), behaviour không phải `filter`, hoặc giá trị sort không theo `<fieldId>_asc|desc` — không lọc được gì hoặc làm rỗng danh sách |
| `record_relation_unset` | Danh sách record lồng trong dòng của một danh sách record khác mà không có `config.recordRelationField` — mọi dòng cha hiện cùng một tập dòng |
| `record_relation_orphan` | Có `config.recordRelationField` nhưng không có dòng record nào bên trên, hoặc không phải ID `fld_…` — chỉ bao giờ hiện trạng thái rỗng |
| `record_relation_no_empty` | Danh sách quan hệ không có `config.emptyStateId` — dòng cha chưa có con thì render thẻ placeholder |
| `record_field_unset` | Tile record (`text-dataset` / `collection-media` có `datasetSource: "record"`) mà `config.recordField` rỗng hoặc không phải ID `fld_…` (hoặc `agg.<key>` / `ref.<fld>.<fld>`) — KEY của field không gắn được gì; mọi dòng đều hiện placeholder |
| `href_params_invalid` | Mục `specials.hrefParams` mà renderer bỏ — tên ngoài `^[a-z][a-z0-9_]{0,23}$` (và không phải khoá lọc `f.record.fld_…[~<node>]`) hoặc tên dành riêng (`lang` `s` `t` `lesson`), tên trùng, source khác `record.id` / `record.url` / `record.fld_…`, quá 8 mục — hoặc `href` không phải đường dẫn cùng site, nên không bao giờ được ghép tham số |
| `href_params_unresolved` | `hrefParams` trên node không nằm trong dòng record nào và không ở trang record — không có gì cấp giá trị |
| `href_params_stranded` | `hrefParams` renderer không áp dụng: click không phải MỘT hành động Mở trang / Đến URL, hoặc node gắn binding mua hàng |
| `record_favorite_invalid` | Trái tim `toggle_record_favorite` nằm ngoài dòng record / trang record, hoặc tab `show_record_favorites` có `targetId` không phải danh sách record không-quan-hệ hay `view` không phải `favorites` / `all` — không làm gì |
| `dead_binding_field` | Field binding ngoài `specials` — được lưu, được publish, và bị bỏ qua |
| `duplicate_binding_field` | Hai binding trở lên cùng ghi một field và một binding đứng trước không bao giờ được hiển thị. Renderer áp dụng theo thứ tự, bỏ qua nguồn mà context không có, và nguồn cuối cùng mà context resolve được sẽ thắng — nên chỉ binding đứng trước một nguồn LUÔN CÓ của cùng context mới là thừa; problem nêu tên nó và nguồn che nó. Chuỗi mà nguồn sau là present-only (`product.summary`, `product.tags`, rating, `product.id`, `product.variations`, các field liên hệ/địa chỉ/mạng xã hội/chính sách của site cùng `site.money`/`site.timezone` — không phải `site.name` hay `site.currency`, vốn luôn có — `record.*`; `PRESENT_ONLY_SOURCES`, đọc từ `binding.ts` của platform và đối chiếu với `scope.go`) hoặc thuộc context khác là chuỗi dự phòng và không bị báo. `sb_bind` trên field đó thay binding và bỏ các bản trùng |
| `unknown_element` | Type catalog không biết; chạy `npm run codegen` |
| `unlinked_form` | `form` không trỏ tới form nào — compose ra rỗng và publish thành MỘT HỘP TRỐNG. Platform cố tình im lặng về lỗi này |
| `example_copy` | Chữ mẫu của layout dựng sẵn chưa được thay — "Tiêu đề chính", "Lợi ích một", câu dặn agent trong ô ảnh trống, và các KHẲNG ĐỊNH bịa ("1.000+", "4,9/5", lời chứng thực ký tên người lạ). Lấy bằng cách dựng mọi pattern, trừ một danh sách ngắn nhãn dùng được nguyên ("Mua ngay", "Xem tất cả"). `sb_template_use` báo số phần tử vừa đặt còn chữ mẫu (`copy`) |
| `invisible_text` | Chữ hoặc nút có màu LITERAL tương phản dưới 1.5:1 với nền literal gần nhất bên dưới — có trong HTML, không đọc được trên trang. Im lặng khi một bên là theme var |
| `demo_variant_options` | `product-variants` vẫn mang Color Red/Green/Blue, Size S/M/L gieo sẵn. Config đó là bản dự phòng của platform cho sản phẩm không có trục tuỳ chọn, nên mọi sản phẩm đơn giản hiện tuỳ chọn không tồn tại. Xoá (`config.attributes: []`) thì sản phẩm CÓ tuỳ chọn vẫn hiện của nó — đã đo |
| `link_colour` | Thẻ `<a>` trong `specials.textHtml` của một BUTTON không có `color` inline (`background-color` / `border-color` không tính): button không style thẻ `<a>` nào, nên nó render màu xanh mặc định của trình duyệt `rgb(0,0,238)`. `text` và `heading` không bao giờ bị báo — từ platform v1.0.187 link trong đó kế thừa màu chữ, có gạch chân, nên không cần màu inline. Sửa: `<a href="…" style="color:inherit">`, hoặc bỏ link bên trong và cho chính button một `href`. `sb_add` / `sb_set` cũng cảnh báo `link_colour` |
| `default_font` | Node vẫn giữ font gieo CŨ dạng chữ cứng `"Inter"` — element nay gieo `var(--wb-ts-<slug>-family, Inter)` (platform v1.0.187), nên một `"Inter"` trần trùng với fallback của biến đó là node tạo trước thay đổi — trong khi text style `<slug>` của theme site là họ font khác; nó render bằng một kiểu chữ không chỗ nào khác dùng. `var(--wb-ts-…)` không bao giờ bị báo, chữ cứng trên element không gieo font cũng vậy. Chỉ trong `sb_review`, chỉ với theme của site (starter là Inter), và im lặng khi bất kỳ breakpoint nào tự đặt `fontFamily`. Sửa: đặt `fontFamily` ở base bằng biến gieo của element mà problem nêu |
| `default_seed_copy` | Một satellite được gieo sẵn vẫn mang nguyên chữ tiếng Anh của PLATFORM — empty state của repeater ghi "No products yet" bằng ink `#171717`. Chỉ hiện khi danh sách rỗng, nên không ai viết lại. Ngoài ra, chỉ trong `sb_review` (vì nó đọc locale của site): một dòng tiếng Anh của seed cửa hàng ("Add To Cart") trên site tiếng Việt, kèm bản tiếng Việt |
| `form_fields_flush` | `form` / `form-segment` / `form-step-nav` xếp các field mà không có `gap`, khiến mỗi label đọc như thuộc về ô phía TRÊN nó. Khác với `config.fieldStackGap` — khoảng cách label↔control nhỏ hơn, nằm BÊN TRONG một field |
| `dead_menu_link` | Mục menu không có `href` — renderer đọc `specials.menuItems` chứ không bao giờ đọc `menuId` |
| `extra_repeater_child` | Repeater chứa nhiều hơn một child mà nó nhân bản cho mỗi bản ghi; phần còn lại không bao giờ xuất hiện |
| `sticky_blocked` | Node đã ghim nằm dưới một ancestor cắt tràn. Sticky bám theo ancestor CUỘN ĐƯỢC gần nhất, nên ancestor đó trở thành chỗ bám và node ghim trong một hộp không bao giờ cuộn. Nó không nhúc nhích, và không gì báo cả. `key` chỉ ancestor cần sửa, không phải node |
| `order_goes_nowhere` | Trang vừa cộng tổng giỏ vừa có form, mà không có gì trên `form:success` đưa khách đi đâu. Đơn được tạo còn trang đứng yên, mọi dòng tổng giờ là 0 vì giỏ vừa bị dọn — một đơn thành công trông y như đơn hỏng. `afterSubmit: { action: "redirect", pageId | url }` của form record giờ CÓ điều hướng (platform đóng dấu nó thành `sentRedirect` và đi theo sau chuỗi `form:success`), nhưng một `pageId` trỏ tới trang chưa publish sẽ lặng lẽ quay về thông báo, và kiểm tra này chỉ đọc event trên node — nên event `form:success` là cách sửa nó công nhận. Khi danh sách form của site cho biết form là loại gì thì chỉ form `order` mới tính, và tổng tiền của ngăn giỏ (overlay có trên mọi trang) không bao giờ tính — nên trang đăng nhập không phải trang thanh toán |
| `hover_dead` | Hover được lưu ở `states.hover` trên element giữ hover ở chỗ khác — `button` giữ nó trong map phẳng `config.stateHover` mà renderer của chính nó compile. Được lưu, được publish, không ai vẽ. Mọi site server này dựng trước khi biết khác biệt đó đều dính |
| `hidden_desktop_dead` | Có `responsive.desktop.config.hidden` — chỗ `sb_set` ghi `hidden` ở desktop trước 0.98.6. Không gì đọc nó (`render/css.go` hiddenAt đọc base cho desktop), nên node vẫn hiện ở ≥1440px trừ khi base `config.hidden` được đặt. Sửa: `sb_set` `hidden: true` (vào base) hoặc `unset: ["hidden"]`; cả hai đều xoá slot chết |
| `stuck_no_host` | Override `stuck` trên node không có gì được ghim ở trên. `render/css.go` chỉ sinh CSS stuck khi có stuck host, nên phần tạo dáng được lưu, save, publish và không bao giờ vẽ. Thường do host bị bỏ ghim về sau, hoặc do import |
| `no_h1` | Trang có heading mà không cái nào là `h1`. Mọi `heading` sinh ra là h2 (`specials.htmlTag`), `text` / `text-dataset` cũng đọc key đó, nên trang dựng ở đây — và mọi trang platform seed — không có tiêu đề chính cho máy tìm kiếm hay trình đọc màn hình. Canvas không hiện tag. Báo trên heading đầu tiên CỦA TRANG — dòng thương hiệu trong header dùng chung được bỏ qua, theo cả hai stamp (`globalRef`/`globalId`); đặt h1 lên đúng heading nói về trang, một cái thôi. Không bao giờ báo trong form document — trang nhúng form mới giữ h1 |
| `invalid_action` | Sự kiện đã lưu có action mà element không hỗ trợ trên trigger đó (nút đã gắn mua hàng chỉ nhận `bindingEvents`). Được lưu nhưng không bao giờ chạy |
| `action_missing_target` | `go_to_url` / `open_page` thiếu `payload.url` (renderer không tự phân giải id trang), hoặc `popup` thiếu `payload.id`. Bấm vào không có tác dụng |
| `no_data_context` | Element gắn dữ liệu (`product.*`, `category.*`, `article.*`, `course.*`) nằm ngoài mọi repeater và mọi pin, trên loại trang không cung cấp bản ghi đó. Nó hiện placeholder mãi mãi. Trong `cart-order` > `cart-item`, node gắn `product.title`/`image`/`price` (hoặc `quantity-dataset` của dòng) thì có dữ liệu — đó là các key mỗi dòng giỏ hàng điều khiển; `product.*` khác ở đó (`product.description`, hay chỉ `product.priceCents`, không row directive nào mang) vẫn báo. Binding `record.*` chỉ có dữ liệu khi `list-dataset` GẦN NHẤT bao nó có `datasetSource: "record"`, trên mọi loại trang (`key: "record"`) |
| `unread_value` | Giá trị config/specials đã lưu nằm ngoài từ vựng của renderer, ở base hoặc bất kỳ breakpoint nào. Publish ra giá trị mặc định mà không báo lỗi |
| `unknown_icon` | Key icon đã lưu (`icon` `specials.name`, `button` `specials.icon`, `list-dataset` `config.listNavIcon`, …) chứa tên mà manifest icon không có. Publish ra ngôi sao mặc định hoặc không có icon; phần problem nêu các tên thật gần nhất |
| `custom_code_native` | **`severity: "maintenance"`** — khối `custom-code` chủ yếu là markup mà element native đã có (form, heading, ảnh, nút, danh sách link, iframe YouTube/Vimeo/Maps). Chỉ là gợi ý: vẫn chạy, nhưng không sửa được trong inspector, bỏ qua theme và `sb_review` không nhìn vào được. Script bên thứ ba và embed lạ không bao giờ bị báo |

Finding chỉ mang `severity` khi không phải lỗi: `maintenance` (vẫn chạy nhưng khó sửa hoặc lệch)
hoặc `permission` (bị chặn bởi quyền hoặc credential). Finding maintenance được trả riêng trong
`advice`, dùng chung bảng `fixes`, và không bao giờ chặn kết luận sạch: khi mọi thứ còn lại chỉ là
advice, `sb_review` trả `findings: []` kèm verdict. `custom_code_native` không báo form bên thứ ba
gửi sang host khác (embed Mailchimp, Klaviyo) — form native không gửi được tới đó.

Ba mã cuối là những luật RENDER mà một document hoàn toàn hợp lệ vẫn có thể vi
phạm. `form` seed sẵn `formId: ""` và form chỉ được compose trên đường RENDER, nên
một form chưa liên kết trông y hệt trên canvas và là kết quả MẶC ĐỊNH của `sb_add`;
`menu` seed sẵn một mục có `href` là `""`, nên menu vừa thêm publish ra một nav
không dẫn đi đâu; còn `list-dataset` chỉ nhân bản `Data.Nodes[0]`. `sb_add` và
`sb_move` giờ TỪ CHỐI thêm child thứ hai vào repeater (sắp xếp lại bên trong vẫn
được), nên `extra_repeater_child` chỉ xuất hiện với document không do server này
viết ra. Danh sách phần tử chỉ-render-child-đầu được sinh ra từ chính các renderer,
vì `dataset-block` cũng là dataset container nhưng render TẤT CẢ child của nó.

Hai mã dataset này tồn tại vì lời khuyên thông thường lại sai bên trong một repeater. Một
`image` trong thẻ sản phẩm render `specials.src`, nên đặt giá trị cho nó là đặt MỘT tấm ảnh
cho mọi thẻ và ảnh riêng của sản phẩm không bao giờ hiện ra; cách sửa là đổi element —
`collection-media`, `text-dataset`, `pricing-dataset`… — danh sách đọc thẳng từ các bộ render
Go lúc codegen, gồm những element mà renderer có đọc một `bound…` special. Một element đã
được bind mà giá trị tự ghi để trống là đã xong, không phải còn dở, nên không bị báo.

Mỗi finding là `{ code, nodeId, type, problem, key? }` — có `key` khi lệnh sửa nêu một khoá
specials. **`fixes` là một chú giải**: mỗi mã có mặt một mẫu, với `<id>` và `<key>` để thay
vào, nên hai mươi placeholder tốn một câu thay vì hai mươi bản sao chỉ khác id (đo được ~270
ký tự mỗi finding). `findings_notice` là directive nói rõ đây là khiếm khuyết chứ không phải
gợi ý — repo anh em `webcake-landing-mcp` ghi trong chính source của nó rằng nếu thiếu, model
đọc cảnh báo như tiếng ồn tư vấn rồi lưu luôn. Nó đi kèm kết quả không rỗng đầu tiên trong
một process và vắng mặt sau đó. Review sạch là `{ findings: [], verdict }`.

Findings cũng đi kèm `sb_page_open` và `sb_look` đúng hình dạng này. Overlay và phần bên
trong app block được bỏ qua: placeholder ở đó không phải việc của trang này.

`node_id` đóng khung đúng một element — người thiết kế không chấm một thẻ bằng cách nhìn cả
trang, và ảnh full-page của một storefront dài làm cái thẻ đó chỉ còn vài pixel. Vùng cắt lấy
từ chính lần đo ra bounding box, nên thứ được đóng khung đúng là thứ `sb_set` nhắm tới. Node
không có trên trang đã render, hoặc render ra kích thước bằng 0, bị **từ chối đích danh** chứ
không trả về một bức ảnh sai.


**Và ngôn ngữ của site, một lần mỗi site mỗi process**, ở `site_language`: khi nội dung trang
là tiếng Việt (chữ chỉ tiếng Việt có — ă ơ ư đ và dấu nặng / dấu hỏi, không tính â ê ô của tiếng
Pháp) mà `locale` của site không phải `vi`. `<html lang>` được phục vụ từ
locale, nên trang bị đọc to và được index sai ngôn ngữ, và không gì trên trang cho thấy điều đó.
Cách sửa nó nêu là `sb_theme locale:"vi"`. Chiều ngược lại (chữ tiếng Anh trên site `vi`) không bao
giờ cảnh báo: một trang toàn tên sản phẩm và thương hiệu không chứng minh locale sai.

**Và site có look để hiện hay không**, ở `looks`, chỉ khi trang có danh sách look. Nó lên tiếng khi
site chưa có look nào được publish (khách thấy trạng thái rỗng), và khi danh sách `focus` mới có một
hoặc hai look (cần ba để mỗi bên có một look và để xoay vòng). Nó im lặng khi có từ ba look, khi có
một hoặc hai look ở layout khác, và khi không đọc được danh sách look. Đây không phải finding, nên có
thể đứng cạnh kết luận sạch.

**Và những gì chắn giữa cửa hàng này với một đơn đã thanh toán**, ở `store_gaps`, kèm
`store_notice` chỉ nói một lần mỗi process. Đây là luật kiểm tra sẵn sàng của chính nền tảng,
và chúng chỉ tồn tại trong editor (`editor/src/editor/storeReadiness.ts`) — không API nào lộ
ra, nên một agent không bao giờ mở editor thì mù hoàn toàn. Một storefront bốn trang dựng
hoàn toàn bằng bộ tool này review sạch, publish và render đúng; bảng publish của editor sau
đó liệt kê năm khoảng trống.

| `id` | Nghĩa là gì |
| --- | --- |
| `checkoutPage` | Chưa có trang `checkout` ĐÃ PUBLISH. /checkout định tuyến theo type, nên nút Thanh toán trong giỏ báo 404 |
| `payment` | Chưa có cổng thanh toán sống — chỉ còn thanh toán khi nhận hàng, đơn online tắc |
| `productPage` | Chưa publish trang `product`, nên mọi liên kết từ thẻ sản phẩm đều 404 |
| `shipping` | Không có phương thức giao: ô chọn ở trang thanh toán trống và mọi đơn miễn phí ship |
| `categoryImages` | Danh mục sản phẩm không có `image` trong khi trang đang mở (hoặc section dùng chung) có ô `collection-media` — trước web_builder PR #118 (74ca59dd2) nó render `<img src="">` — biểu tượng ảnh vỡ; giờ là ô placeholder xám — vẫn không phải ảnh danh mục. Sửa: upload, rồi PUT danh mục kèm `image` (`merge:true`) |
| `productImages` | Sản phẩm active không có `images`: mọi thẻ, dòng giỏ hàng và trang sản phẩm hiện ô xám placeholder của platform (`render/nodes/image/html.go`, không src → `ImagePlaceholder`). Sửa: `sb_media_upload`, rồi PUT nguyên product kèm `images: [url, …]` — ảnh đầu là ảnh chính |
| `cartTrigger` | Không gì mở được giỏ; khách đóng ngăn giỏ rồi không quay lại được |
| `mergedAuthPage` | Một trang KHÔNG phải `/account` mang từ hai form TÀI KHOẢN khác loại trở lên (login, register, forgot …). Im lặng trên trang `account`: nền tảng gửi cả hai việc về đó — trang chỉ-thành-viên chuyển hướng về `/account`, và form-link tới loại trang login/register khi chưa có trang đó cũng rơi về đó. Sửa: mỗi form một trang (`sb_store action:"form"` kèm `page_name`), hoặc gom vào một `tab` trên `/account` |
| `siteChrome` | Từ hai trang trở lên mà KHÔNG có global section nào, nên mỗi trang tự mang header/footer riêng. Đổi menu là sửa từng trang, các bản sao lệch dần, và khách gặp một site hơi khác ở mỗi lần bấm. Hỏi cho mọi site chứ không riêng cửa hàng — đây là câu hỏi duy nhất ở đây không liên quan tới tiền |
| `siteFooter` | Từ hai trang trở lên, đã có global section mà không cái nào là `footer` — mỗi trang kết thúc ở section cuối, không link chính sách, liên hệ hay dòng bản quyền. Footer là cờ tuỳ chọn của luồng chrome, nên đây là dạng mặc định của site dựng ở đây. Sửa: `sb_store action:"chrome" footer:true` |
| `homepage` | Không trang ĐÃ PUBLISH nào mang `isHomepage`, nên "/" trả 404 trong khi mọi trang khác vào được theo slug. `draft: true` khi trang chủ có nhưng chưa publish. Sửa: `PATCH /api/v1/pages/{id}` với `isHomepage: true` (chuyển ngôi sao và xoá slug), hoặc `sb_page_create` với `is_homepage: true` — nó nhận lại trang chủ site đã có. Im lặng khi danh sách trang không mang cờ |
| `unreachablePage` | Trang nội dung đã publish mà không mục menu nào (theo id trang hay url, mọi cấp) và không `href` nào trong header/footer dùng chung, trên trang đang mở, hay trong thân bất kỳ trang published nào khác trỏ tới — kể cả snapshot của node `menu`; document của các trang khác chỉ được đọc khi có ứng viên. Địa chỉ vẫn vào được và sitemap vẫn liệt kê; không khách nào tới trừ qua tìm kiếm. Không bao giờ là trang chủ, bản nháp khác trang ĐANG MỞ (trang đang mở được xét trước lần publish đầu), template thực thể, hay trang có `settings.noIndex: true` — sitemap bỏ những trang đó (`page/sitemap/sitemap.go`), nên một trang như vậy không có link là landing page có chủ ý. Sửa: thêm `{ label, link: { type: "page", pageId } }` vào menu của site (`GET`/`PUT /api/sites/{siteId}/menus`), hoặc link từ footer; trang cố ý để ngoài: `sb_page_update seo {noIndex: true}`. Im lặng khi chưa đọc được menu hay global section |
| `cartDrawer` | Có thứ mở giỏ nhưng site không có ngăn giỏ, nên bấm vào không mở gì. Sửa: `sb_store action:"cart"` |
| `cartDrawerLanguage` | Ngăn giỏ vẫn mang chữ seed của MỘT NGÔN NGỮ KHÁC (khớp chính xác với seed theo locale của editor, ví dụ "Your cart" / "Checkout" trên site `vi`) — store tạo trước khi ngăn giỏ được seed theo ngôn ngữ site. Chữ merchant đã sửa không bao giờ khớp. Hỏi với mọi site. Sửa: mở một trang của site, rồi `sb_store action:"cart" relocalize:true dry_run:false` |
| `cartDrawerThumbnail` | Thumbnail của dòng sản phẩm trong ngăn giỏ là một GALLERY (ảnh chính kèm dải ảnh nhỏ) nhét trong dòng 64px — ngăn giỏ seed trước khi nền tảng sửa seed. Hỏi với mọi site. Sửa: mở một trang của site, rồi `sb_store action:"cart" relocalize:true dry_run:false` |
| `cartCount` | Có thứ mở được giỏ nhưng không có gì cho thấy trong giỏ có gì. `cart-count` là tuỳ chọn vì `open_cart` là một HÀNH ĐỘNG mà element nào cũng mang được, nên site dựng bằng bộ công cụ này không bao giờ tự có: khách thêm hàng, thấy một toast tắt đi, rồi không còn dấu hiệu nào cho thấy giỏ không rỗng |
| `pageSeo` | Trang nội dung đã publish — và trang ĐANG MỞ khi còn là bản nháp, để lần review trước lần publish đầu bắt được — (`page`, `about`, `contact`, `policy`, `faq`, `blog`) mà `settings` không có `title` hoặc `description`. Mỗi trang như vậy dùng TÊN SITE làm `<title>` và không có meta description, nên kết quả tìm kiếm không phân biệt nổi. Template thực thể lấy SEO từ thực thể; error/maintain không có địa chỉ. Sửa: `sb_page_update` với `seo: {title, description}` — tool đọc trang rồi merge, vì phía platform `settings` thay cả cục. Im lặng khi danh sách trang không mang `settings` |
| `articleTemplate` / `blogCategoryPage` / `coursePage` / `brandPage` | Site có bài viết, danh mục blog, khoá học hoặc thương hiệu sản phẩm (đếm từ chính danh sách của chúng; thương hiệu từ `GET /product-brands`) mà không có trang ĐÃ PUBLISH thuộc type `post` / `blog` / `course` / `brand`. `/blog/{slug}`, `/blog-categories/{slug}`, `/courses/{slug}` và `/brands/{slug}` đều phân giải qua template của type đó (`storefront/entityroute.go`), nên mọi link như vậy đều 404. `draft: true` khi trang đã có nhưng chưa publish. Với `course` và `brand` — hai type `sb_page_create` mở ra rỗng — cách sửa nói rõ phải publish KÈM nội dung, vì template entity rỗng trả 500 ở mọi URL của nó. Im lặng khi số đếm bằng 0 hoặc không đọc được. TAG blog không có route storefront nên không bị hỏi |
| `categoryScope` | Trang đang mở là template `category` dùng chung và mọi repeater sản phẩm trên đó đều ghim vào MỘT collection cố định (`collectionType: "collection"`), nên mọi `/collections/{slug}` đều hiện collection đó. Nền tảng đã tự thu hẹp template danh mục theo URL: `all_products` / `page_collection` đi theo URL, một template dùng chung là đúng — không cần mỗi danh mục một trang |

Mỗi khoảng trống mang `draft: true` khi trang ĐÃ CÓ nhưng chưa publish, vì "publish cái đã
làm" và "tạo mới" là hai việc khác nhau. Sắp theo mức chặn giảm dần.

Năm lệnh GET phụ trả giá cho việc này (pages, payment-gateways, shipping-methods,
global-sections, menus) và không cái nào làm hỏng được review: một lệnh thất bại thì luật đó **im
lặng** thay vì báo một khoảng trống cửa hàng có thể không có. Một cảnh báo nổ trên cửa hàng
đúng là cảnh báo người ta học cách bỏ qua.

**Tương phản theo theme (TTG gap #65).** Khi đọc được theme của SITE, `invisible_text` (< 1.5:1) và
`low_contrast` (< 3:1) giải nền PRESET của band và màu chữ preset của node, kế thừa lên cây, nên
chữ trắng trên nền `container-section` được báo. Một phía phải được viết trên node — theme với theme
là thiết kế của theme — và nền ảnh để `sb_look` lo.

**`placeholder_link` (TTG gap #71):** `specials.href` là `"#"` thì không đi đâu cả.

**Master dùng chung (TTG gap #69).** Finding bên trong global section mang `global: true` và chỉ
được nói MỘT lần mỗi tiến trình, không lặp trên mọi trang mọi lần gọi. `hidden_desktop_dead` là
`maintenance` khi giá trị chết đã khớp với cái được render.

## `sb_media_list` / `sb_media_upload`

**`paths: string[]` upload nhiều file trên máy trong một lần gọi** — nhập ảnh cho một danh mục
từng tốn 31 lượt gọi, mỗi lượt một `path`. Mỗi file là một lần upload riêng, đi qua đúng lớp
chặn file cục bộ của `path`, nên file bị từ chối hay lỗi nằm trong `failed: [{ path, why }]` cạnh
những file đã vào, và cả lô vẫn chạy tiếp. Kết quả gọn — `uploaded: [{ name, url, width,
height }]` — và `dry_run` vẫn mặc định `true` (`would_upload` liệt kê các path).

**Nó còn TÌM được ảnh.** `query` trả về ảnh chụp thật, mỗi tấm kèm mô tả do chính người chụp
viết — "Cute child wearing a black t-shirt and hat standing near a doorway" — và `pick: <id>`
upload đúng tấm bạn chọn vào thư viện của site. Nó không bao giờ upload một kết quả chưa ai đọc:
rule 7 ghi lại chuyện một từ khoá dán vào URL trả về cái gì (`loremflickr` đáp "kids,clothing"
bằng một bức tượng mèo), và lỗi chưa bao giờ nằm ở ảnh stock mà ở chỗ không ai nhìn.
`orientation` hỏi thẳng bộ tìm kiếm về HÌNH DẠNG, rẻ hơn nhiều so với cắt lại sau.

**`pick` còn nhận NHIỀU — `pick: [8633662, 35993723, …]` — và đó là cách một site vừa được server
này dựng lên có ảnh.** Site mới có thư viện rỗng, nên mọi ô ảnh trong mọi layout pattern chỉ là
một câu chữ cho tới khi có người lấp; một lần tìm trả về tám tấm còn `sb_gallery` muốn sáu, mà
mỗi lần chỉ chọn được một thì lấp một dải mất mười hai lượt gọi. Nhận nhiều không làm yếu rule 7:
điều rule đó bảo vệ là **có người đã nhìn**, mà đọc tám mô tả rồi chọn sáu cũng là cùng một hành
vi chọn như đọc tám rồi chọn một. Không truyền `pick` thì vẫn không upload gì cả.

Nó **không nguyên tử và không giả vờ là thế** — mỗi tấm là một lần upload riêng, nên kết quả trả
về `uploaded` và, khi có trục trặc, `failed` kèm pick cùng lý do. Một *pick* thiếu thì khác, và bị
từ chối trọn gói: nêu một id mà lần tìm không trả về thì không upload gì hết, vì giao nửa bộ là để
người gọi tự đoán còn ô nào lấp được. Chọn một tấm thì câu trả lời vẫn y như cũ.

**Key nhà cung cấp là của NỀN TẢNG, không phải của server này.** Tìm kiếm đi qua
`GET /api/sites/{siteId}/images/search` — một pool key Pexels xoay vòng nằm sau đúng credential mà
server này đang cầm — nên không có secret thứ hai trong mọi bản cài, không chia quota với sản phẩm
khác, và operator chỉ phải thêm key ở một chỗ (`PEXELS_API_KEYS` trên server). Chọn Pexels vì giấy
phép cho dùng thương mại tự do, ghi công là "được hoan nghênh" chứ không bắt buộc, nên storefront
mang ảnh mà không phải in dòng credit chẳng ai đặt hàng; tên người chụp vẫn được trả về.

Operator bật nó bằng cách thêm khoá ở khu Cài đặt của admin (**Khoá Pexels**) hoặc đặt
`PEXELS_API_KEYS` trên server. Nhiều khoá được xoay vòng — nhà cung cấp này tính giới hạn theo
từng khoá, nên mỗi khoá thêm vào là thêm một phần hạn mức — và khoá bị từ chối sẽ nghỉ 5 phút rồi
quay lại.

**Nền tảng không tìm được thì client này cũng không tự tìm.** Cố ý không có nhà cung cấp dự phòng:
có nó là đem đúng cái key mà nền tảng sinh ra để giữ, nhét ngược lại vào mọi bản cài. Thay vào đó
là một chỉ dẫn — tự tìm ảnh bằng cách của bạn rồi đưa URL, nền tảng sẽ tải về đúng như nó vẫn làm.

`sb_media_upload` là cách **duy nhất** để thêm ảnh. Endpoint nhận multipart
(`file:formData/file`), còn `sb_api_call` mã hoá mọi body bằng JSON — nên đi đường đó là gửi
JSON vào một handler multipart và nhận một lỗi không làm gì được. Một trang không có ảnh thì
chưa phải trang được thiết kế, nên đây chính là khoảng cách giữa *dàn xong bố cục* và *làm
xong trang*.

Nhận `path` (file trên máy) hoặc `url` (tải về rồi upload). Trả về asset kèm URL và đúng lệnh
`sb_set` để gắn nó lên node. Nên gọi `sb_media_list` trước — dùng lại ảnh cửa hàng đã có thay
vì thêm bản sao.

Lỗi nói rõ phía nào hỏng: `url` không tải được là `source_unreachable`, không đổ cho upload.

### Lỗi bố cục, đo trên bản render

`sb_look` còn báo những thứ chỉ tồn tại sau khi trình duyệt đã dàn trang — thứ đọc tài liệu
không tìm ra:

| Mã | Đo được |
| --- | --- |
| `off_canvas` | Nội dung tràn khỏi khung nhìn; trên điện thoại còn kéo theo thanh cuộn ngang cả trang. Hộp `visibility:hidden` vẫn tham gia bố cục, nên panel dropdown absolute đang ĐÓNG hay phần tử con reveal-on-hover tràn ra cũng bị báo ở đây ("Hidden, yet still laid out"). Card đang chờ trong một dải cuộn ngang (carousel) không bị báo, miễn là chính dải đó nằm trong màn hình và cuộn nó thì thấy trọn card; phần bị hộp `overflow:hidden` cắt mất thì vẫn bị báo, vì không ai cuộn tới được |
| `wider_than_viewport` | Hộp `fixed`/`sticky`/`absolute` tràn khỏi khung nhìn quá 1px, nêu bề rộng của nó so với khung nhìn — một panel fixed 400px trên điện thoại 390px. CSS tĩnh của platform giới hạn drawer giỏ hàng và drawer menu ở `max-width:100%` (v1.0.187), nên drawer đang mở rộng đúng bằng khung nhìn không bị báo; drawer còn bị báo là drawer tự mang `maxWidth` lấn át giới hạn đó. Cách sửa là `maxWidth: "100%"` ở mobile. Hộp bị ẩn (`visibility` khác `visible`) nằm trong một lớp `fixed` không bị xét, nên drawer đang đóng nằm ngoài màn hình không bị báo; hộp ẩn ở chỗ khác vẫn làm trang rộng ra và bị báo `off_canvas`. `aria-hidden` không che gì khỏi mắt nên không được đọc. Hộp đang chờ trong một dải cuộn ngang được bỏ qua, như ở `off_canvas` |
| `text_too_small` | Chữ render dưới 12px, chỉ tính nơi thật sự có chữ |
| `overlap` | Hai element đè lên nhau — lồng nhau, sai số 1px, và một hộp nằm trong lớp `fixed`/`sticky`/`absolute` so với hộp ngoài lớp đó (nút CTA nổi đè lên thứ nằm dưới góc màn hình) không tính; hai hộp trong cùng một lớp vẫn tính. Card trong một dải cuộn ngang chỉ tính phần mà dải đó đang hiện |
| `title_bar_stranded` | Tiêu đề kèm một nút bên cạnh, nút cách xa mép phải của hàng — chỉ xét khi đứng cạnh nhau; hàng hoặc tiêu đề khai báo `center` được bỏ qua |
| `title_bar_offcenter` | Cùng cặp đó, tâm dọc của nút lệch khỏi tâm khối tiêu đề |

Mỗi lỗi kèm **các bề rộng** nó xảy ra, vì đó là phần lớn chẩn đoán: ổn ở 1440 mà hỏng ở 390
là lỗi responsive, không phải element hỏng. Chúng tới dưới `layout`, với `layout_fixes` là
chú giải và `layout_notice` — đo trên bản render chứ không đọc từ tài liệu; sửa ở đúng
breakpoint được nêu — lần đầu trong một process. Cả ba đều vắng mặt khi không đo được gì,
hoặc khi `node_id` đóng khung một element — trừ `node_id` nằm trong một overlay (cart drawer,
menu drawer, pop-up): `sb_look` mở nó ra, và cây con của chính overlay đó được đo ở trạng thái mở.

Nó không chấm thẩm mỹ. Một hero có đọc xuôi hay không thì không đo được, và giả vờ đo được
sẽ tiêu tốn sự chú ý của agent vào thứ nó không thể biết.

**Font riêng của site.** `sb_media_upload` nhận file `.woff2`, `.woff`, `.ttf` hoặc `.otf` (nền tảng
nhận font theo đuôi file). Nối font vào site theo cách phần cài đặt font của editor làm:
1. `sb_api_call` `POST /api/sites/{siteId}/fonts` `{name, source:"upload"}` để tạo họ font.
2. `PUT …/fonts/{groupId}/files` `{weight, url, format, sizeBytes}` để điền một ô. `weight` là khoá
   của ô: `thin`, `light`, `regular`, `medium`, `semibold`, `bold`, `extrabold`, `black`, mỗi khoá
   đều có thêm dạng `<key>_italic`. `format` là một trong `woff2`, `woff`, `truetype`, `opentype`.
3. Dùng họ font theo TÊN: `fontFamily` trong cài đặt site hoặc một text style của theme. Renderer
   tìm nhóm font đã upload có tên đó trước, rồi mới dùng Google Fonts.

## `sb_import`

Đọc một trang từ URL công khai bất kỳ rồi thêm cấu trúc và nội dung của nó vào **trang đang
mở**, dưới dạng element thật mang token của **chính trang này**.

**Chỉ nhận địa chỉ `http(s)` công khai**, ở đây và ở `sb_import_site`. `file://`, `localhost` và
mạng nội bộ bị từ chối, trang chuyển hướng tới đó cũng vậy. Link có scheme khác `http`, `https`,
`mailto`, `tel` (trước hết là `javascript:`) bị bỏ: nút vẫn được nhập, chỉ không có link.

| Tham số | Kiểu | Ghi chú |
| --- | --- | --- |
| `url` | string | Trang cần đọc |
| `site_id` | string? | Không truyền thì lấy `SB_SITE` |
| `max_sections` | number? | Mặc định 24 |
| `max_images` | number? | Mặc định 24 — mỗi ảnh là một lần upload |
| `max_nodes` | number? | Không có trần theo mặc định — chặn toàn bộ lần import nếu truyền |
| `upload_images` | boolean? | Chép ảnh vào media library của site, mặc định **true** |
| `dry_run` | boolean? | Mặc định **true** — trả về những gì tìm thấy |

**Không còn trần số node theo mặc định.** Các trần cũ — 300 ở đây, 400 trong chính `capture()`
— đang cắt bớt một trang dày đặc bình thường, không phải chặn một trang bất thường: một trang
chủ shop 2.400 sản phẩm đo được **19% coverage khi có trần, 100% khi không**, với 2.095 node
được lấy (2.680 spec dựng ra, ~420 KB, 2.4 giây). Việc duyệt đi qua một DOM hữu hạn, nên không
có trần cũng không thể chạy mãi không dừng; ai muốn có trần thì vẫn truyền `max_nodes` — không
truyền là cách duy nhất để nói "không trần". **Nhưng nhiều node hơn không đơn giản là tốt hơn.**
Một lưới sản phẩm của shop đến dưới dạng hàng trăm ô tĩnh là nội dung không thể bán được gì — không
giá, không tồn kho, không gắn gì vào catalogue cả — và nó thuộc về một repeater gắn vào catalogue
(`list-dataset` / `dataset-block`), không phải các node chữ cứng. Hãy xem lại một lần import dày
đặc trước khi publish; đó giờ là việc của người gọi, không phải của một cái trần.

**Bố cục được giữ ở chỗ trang nguồn thật sự có khai báo.** Một container thật sự dàn con của
nó — `display:flex` hoặc `grid` — với từ hai con trở lên sẽ thành một hàng thật, và hàng đó
mang sẵn **điểm gãy dọc ở mobile**, vì không có gì bắt hộ bạn một cột quá hẹp: các cột co lại,
không hộp nào tràn, `measure` im lặng trong khi tấm ảnh mỏng như sợi chỉ. Một `<div>` chỉ để
bọc thì bị làm phẳng, vì nó không phải một quyết định thiết kế. Một hàng bị chặn ở **12 cột** —
quá con số đó thì container ấy là cột nội dung của chính trang, và trình duyệt đang xuống dòng
chứ không phải xếp cạnh nhau — còn CSS grid thì luôn về ở chế độ xuống dòng, vì `flexWrap` đọc
ra `nowrap` trên grid chỉ vì thuộc tính đó không áp dụng.

**Header và footer của trang nguồn không bao giờ được mang sang**, và "cấp trang" là câu hỏi
theo chuẩn HTML chứ không theo độ sâu: `<header>`/`<footer>` thuộc về phần tử sectioning gần
nhất, nên cái nào không có phần tử đó ở trên thì là của cả trang, dù bị bọc sâu bao nhiêu.
Footer còn được nhận ra qua class hoặc id bắt đầu bằng `footer` — rất nhiều site thật đánh dấu
kiểu đó chứ không dùng thẻ — nhưng header thì không, vì chữ `header` trong tên class thường là
hero. Thứ gì trang tự đánh dấu `aria-hidden="true"` đều bị bỏ: đó là dấu của chính tác giả cho
phần trang trí và phần lặp.

**`<svg>` chỉ thành `icon` khi nền tảng có đúng tên đó.** Tên được đọc theo cách trang nguồn
viết — `<use href="#ri-search-line">`, `aria-label`, `<title>`, hoặc class của bộ icon (`ri-`,
`fa-`, `lucide-`, `bi-`) — chuẩn hoá rồi TRA trong 3.227 tên RemixIcon nền tảng có sẵn. Cái nào
không khớp thì bỏ, vì icon sai còn tệ hơn không có: "Acme Store" ra icon cửa hàng ở chỗ vốn là
logo chữ thì không cách nào phân biệt với một kết quả đúng. Màu của nó không bao giờ bị ghi, nên
icon import về vẫn đi theo theme.

**Các `<details>` liền nhau gộp thành MỘT accordion**, mỗi `<summary>` là nhãn của một mục — và
tất cả được mở ra trước khi đo, vì `<details>` đang đóng đo ra bằng 0 và một trang FAQ sẽ về chỉ
có câu hỏi không có câu trả lời.

**Khối code được lấy nguyên khối.** Mọi bộ tô màu cú pháp đều bọc từng token trong một `<span>`
riêng, nên đi vào bên trong sẽ biến một đoạn config hai mươi dòng thành bốn mươi khối văn bản
rời. Khoảng trắng bị gộp như mọi văn bản khác: nền tảng này không có element code để giữ lại,
nên kết quả trung thực là một đoạn văn bạn có thể tự định dạng lại.

**Section đã ghim vẫn ghim.** Đây là thứ duy nhất importer đọc từ computed style thay vì từ
cây, vì nó là một QUYẾT ĐỊNH bố cục — thanh danh mục sticky hay thanh mua hàng fixed nằm đó để
luôn trong tầm mắt, và bản sao trôi mất khi cuộn thì không còn là cùng một section. Nó đến kèm
offset và thứ tự lớp bên cạnh `position`, đúng ba key `sb_set` gieo, nên nó không chui xuống
dưới section liền sau. `absolute` và `relative` cố tình không được mang theo: chúng mô tả vị
trí một hộp bên trong bố cục mà bản import này không sao chép.

**Là dịch lại, không phải sao chép, và đó là toàn bộ thiết kế.** Nền tảng CÓ một lối thoát
hiểm cho phép sao chép nguyên trang — `custom-code` nhúng markup thô nguyên văn — nhưng dùng
nó sẽ ra một trang Store Builder mà không inspector nào sửa được, không có cascade responsive,
không bind vào đâu, và kéo theo CSS cùng script của người khác. Giống nhất về hình thức, và
là ngõ cụt về cấu trúc.

Nên chỉ sáu loại đi qua biên — section, heading, text, image, button, list — và mỗi loại đến
nơi dưới dạng element render được nó. Thứ **không** được chép: màu, font, khoảng cách và bố
cục của trang nguồn.

**Token lấy từ chính trang bạn đang mở**, đúng rule 0 của skill thiết kế: màu và độ đậm của
heading đầu tiên, màu và cỡ của dòng body đầu tiên, nền và bo góc của nút **không trong suốt**
đầu tiên (nút trong suốt là link điều hướng — lấy "nền" của nó thì mọi nút import về đều
không có nền), padding của section đầu tiên và max-width của block đầu tiên. Trang đích rỗng
thì không có token nào và mọi element rơi về mặc định của chính nó — bịa ra một bảng màu cho
nó chính là thứ rule 0 sinh ra để ngăn.

**NỀN TẢNG tự tải ảnh khi có thể.** `sb_media_upload` và mọi ảnh mà một lần import chép về giờ
hỏi `POST /api/media/{siteId}/from-url` trước: byte đi một chặng thay vì hai, và content type do
chính origin trả lời chứ không phải dựng lại ở đây. Deployment chưa có route đó thì rơi về đường
cũ — tải file rồi post multipart, không đổi gì. **ĐỊA CHỈ BỊ TỪ CHỐI LÀ ĐIỂM DỪNG** — nền tảng
không tải bất cứ thứ gì ngoài internet công cộng (loopback, dải nội bộ, endpoint metadata của
cloud), và server này cũng sẽ không tải hộ nó, vì làm vậy là đi vòng qua kiểm tra chứ không phải
thoả mãn kiểm tra.

**Ảnh được chép về, không hotlink.** Mỗi ảnh được upload vào media library của site và node
trỏ vào bản chép; ảnh nào upload hỏng thì giữ URL gốc, vì một tấm ảnh hiện được vẫn hơn một
khung trống. Truyền `upload_images: false` để bỏ qua.

**Nội dung rơi vào TRONG dải giữa** — trước global footer đầu tiên, sau header. Nối thêm vào
cuối ROOT là cách hiển nhiên và nó phá bẫy 3 trên mọi trang có global footer: nền tảng từ chối
cả lần lưu, còn người gọi thì bị báo về một luật dải mà họ không hề cố ý vi phạm.

Trang tự dựng bằng script sau khi load, hoặc trang sau đăng nhập, sẽ đọc ra mỏng hoặc rỗng —
kết quả nói rõ đã bỏ qua những gì và vì sao.

**`coverage` là nửa mà `skipped` không nói được.** LẮNG XUỐNG KHÔNG PHẢI LÀ HỎNG: một trang
đọc lúc nó còn đang tự dựng sẽ trả về nhỏ gọn, trông rất đúng, `skipped` RỖNG và không lỗi ở
đâu cả. Nên mọi kết quả — dry run, lần chạy thật, và từng trang của `sb_import_site` — đều
mang theo phần trăm chữ của chính trang đó còn sống sót. Mẫu số trừ đi MỌI chữ mà lượt quét đã
CHỦ ĐỘNG BỎ QUA, không chỉ khung trang — một khối `aria-hidden`, một phần tử bị coi là ẩn, một
control của form — vì bỏ qua có chủ đích không phải là mất: lượt quét đã nhìn thấy nó và chọn
không lấy, giống hệt khung trang, và tính nó vào kết quả sẽ khiến một site nhiều menu hoặc nhiều
phần trang trí đọc như một lần import hỏng trong khi nó đúng. Mẫu số cũng trừ luôn chữ mà lượt
quét KHÔNG BAO GIỜ lấy được, dù có ai chạm tới nó hay không — chữ trong một `<nav>`, trong các
option của `<select>`, trong `<textarea>` — vì những tag đó bị loại vô điều kiện bất kể chúng
nằm ở đâu trên trang, kể cả một `<nav>` trơ trọi ở cấp cao nhất mà không phải khung trang và
cũng không nằm trong bất kỳ section nào server này từng lấy. Cái vẫn bị tính là mất là khi lượt
quét THẤT BẠI trong việc chạm tới nội dung thật — hết ngân sách node giữa trang — nên số thấp
đáng để chạy lại trước khi đáng để đi điều tra; đôi khi nó cũng là câu trả lời thật thà và khi đó
nó minh oan cho trình import — một trang danh mục chỉ có breadcrumb thì đúng là rỗng thế. Trang
không có chữ nào để đo thì trả 100, vì trang rỗng không phải là import hỏng.

### Đo một lần import

`SB_FIDELITY=1 npm run fidelity` đọc các fixture trong `test/fidelity/fixtures.json`, dựng mỗi
trang thành một trang TẠM trên site mà `SB_SITE` chỉ định, chụp cả trang gốc và trang dựng ở
từng bề rộng, rồi ghi ra `test/fidelity/baseline.json`.

Ba chỉ số, vì chúng hỏng độc lập với nhau: `visual` là phần trăm pixel khác nhau (thấp hơn thì
tốt hơn), `content` là `coverage` (cao hơn thì tốt hơn), `structure` là khoảng cách giữa cây
của trang gốc và cây của trang dựng (thấp hơn thì tốt hơn). Một trang trắng đạt điểm hoàn hảo
ở hai trong ba chỉ số, và đó là lý do phải có cả ba.

Nó viết vào một site ĐANG SỐNG và từ chối chạy nếu thiếu cờ. Các trang tạm này — không phải
bản nháp để giữ lại, mà là dùng xong thì xoá — mang tên `zz-fidelity-*` và bị xoá theo id mà
lệnh tạo trả về, trong một `finally`.

**Chỉ có SỰ DI CHUYỂN của `visual` và `structure` là có ý nghĩa — đừng bao giờ đọc con số tuyệt
đối.** Cả hai đều mang một mức sàn cố định: trang tạm được tạo bằng một body trần
`{name, slug, type}`, nên không có header hay footer chung nào được gắn vào (chuyện đó nằm
trong `siteChrome` của `sb_page_create`, và ở đây bị bỏ qua), nên ảnh chụp của trang gốc mang
theo phần khung mà bản dựng không bao giờ có cơ hội khớp; còn `toSpecs` bọc mỗi lần chụp trong
một section, nên cây được dựng luôn sâu hơn cây đã chụp một cách có chủ đích từ thiết kế. Không
mức sàn nào trong hai cái đó là lỗi cần đi sửa.

`visual` còn có thêm một nguồn nhiễu KHÔNG ỔN ĐỊNH nằm trên cả mức sàn đó: `diffImages` chia
cho `width × max(chiều cao gốc, chiều cao dựng)`, nên phần trăm báo ra là một hàm của TỔNG
CHIỀU CAO trang gốc. Một băng khuyến mãi cao hơn, một carousel dừng ở slide khác, một ảnh lazy
load xong muộn hơn lần trước — bất cứ thay đổi nào trong số đó cũng đổi mẫu số và làm `visual`
di chuyển mà trình import chẳng có gì thay đổi cả.

Độ nhiễu riêng của `visual` vẫn chưa đo được — nó cần quyền ghi vào site mà môi trường này từ
chối — nhưng nửa offline (`content` và `structure`) đã được chạy nhiều lần trên một cây không
đổi, cách nhau vài phút. Bốn trong năm fixture ra kết quả GIỐNG TUYỆT ĐỐI mỗi lần. Fixture thứ
năm, `modelcontextprotocol.io/` (trang này tự dựng bằng script), KHÔNG phải một lần lệch giữa
nhiều lần chạy ổn định — nó dao động giữa đúng hai trạng thái: `content 76 / structure 9.6` và
`content 87 / structure 11.9`, vì cửa sổ lắng của `capture` bắt trang ở một điểm khác nhau
trong một phần số lần chạy. `structure` không đổi qua mọi lần sửa cách đo `content` (lỗi đơn vị
đo, rồi lỗi mẫu số bỏ sót phần bị chủ động bỏ qua bên dưới) — vẫn đúng hai giá trị đó; chỉ
`content` di chuyển, và di chuyển KHÁC NHAU ở mỗi trạng thái, vì hai trạng thái DOM khác nhau ở
lượng khoảng cách đó là do bị bỏ qua chứ không chỉ do thật sự mất. Khoảng cách giữa hai trạng
thái ở `structure` (2.3) LỚN HƠN ngưỡng dung sai 1.5 điểm của `scoreboard.ts`, nên hai lần chạy
bình thường so với nhau đôi khi sẽ báo một sự di chuyển ảo trên đúng fixture này mà trình import
chẳng có gì thay đổi. Đừng nâng ngưỡng dung sai để che nó đi — nhiễu hai trạng thái của một
trang không phải là mẫu để đặt một ngưỡng chung, và cách sửa khả dĩ hơn là làm cho việc lắng của
`capture` ổn định hơn với một trang còn đang tự dựng, không phải nới rộng scoreboard.

**`SB_FIDELITY_OFFLINE=1 npm run fidelity` chấm `content` và `structure` mà không cần site
nào cả.** Cả hai đều lấy ra chỉ từ `capture()` — `content` chính là `coverage`, `structure` là
`shapeDistance` giữa cây của trang gốc và đầu ra của `toSpecs` — nên không cần tạo trang, lưu,
chụp ảnh hay xoá gì hết. `visual` cần một bản dựng đã render để so khớp, và việc dựng đó chính
là cái ghi mà tầng phân quyền của repo này từ chối ở một số môi trường; chế độ offline là thứ
vẫn trả lời được hai chỉ số còn lại ở đó. Mỗi dòng thiếu `visual` — KHÔNG PHẢI BẰNG KHÔNG — vì
số không sẽ đọc thành một khớp pixel hoàn hảo mà chẳng có gì được đo cả — và mỗi dòng đều mang
`mode: 'offline'` để một lần chạy `full` sau này không bao giờ bị đọc nhầm thành hồi quy trên
một chỉ số mà lần chạy offline chưa từng chạm tới. Không cần `SB_SITE` hay `SB_TOKEN` ở chế độ
này, vì không có gì trong đó chạm vào site cả. `test/fidelity/baseline.json` đã commit hiện chỉ
là baseline offline, vì lần chạy đầy đủ cần tạo trang trên site — thứ bị tầng phân quyền từ
chối ở môi trường đã tạo ra nó.

Chính `structure` cũng đổi ở bên dưới: `shapeOf` (`src/domains/site/shape.ts`) giờ coi một nút
có đúng một con là TRONG SUỐT — con của nó thế chỗ nó, không thêm độ sâu, không thêm mục fanout
nào — vì `toSpecs` luôn chèn đúng một lớp bọc như vậy (`flex-block`) giữa một section và các
con của nó, và hằng số này của riêng cách dựng của mapper từng lấn át điểm số của một trang nhỏ:
`example.com` đo được khoảng cách `structure` là 40 so với chính bản dựng đúng của nó, chỉ vì
một lớp bọc đó. Luật này cũng gộp cả một CHUỖI lớp bọc như vậy, và nó không che giấu một mất mát
thật — một container thật sự biến mất (khác với một cái chỉ bọc một con duy nhất) vẫn có nhiều
hơn một con của riêng nó và không bao giờ trong suốt.

**Bỏ trần số node đã làm baseline dịch chuyển, và đó chính là mục đích.** `ttgshop.vn/` tăng từ
19% → 100% trên `content` khi mặc định không còn cắt ở 400 node nữa, và `structure` cũng dịch
theo (0 → 0.4) — một số node khác đi là một cây khác, không chỉ là một số khác — nên `structure`
dịch chuyển ở ĐÚNG fixture này do ĐÚNG thay đổi này là điều đã lường trước, không phải một hồi quy
cần truy tìm. Bốn fixture còn lại không bị ảnh hưởng: `quy-dinh-bao-hanh` đã ở 100% ngay cả khi
còn trần cũ (nội dung của nó chưa bao giờ chạm 400 node), còn `modelcontextprotocol.io/`,
`rust-lang.org/` và `example.com/` đều còn cách trần rất xa — sự dịch chuyển nhỏ (hoặc không có)
của chúng là nhiễu giữa các lần chạy mà phần trên đã ghi lại từ trước, không phải do thay đổi này.

## `sb_import_site`

Đọc **cả một website** từ một URL và tạo cho mỗi trang tìm được một **trang nháp** riêng ở
đây. `sb_import` đọc một trang vào trang đang mở; tool này tìm ra website đó CÓ NHỮNG TRANG
NÀO, tạo một trang cho mỗi cái, rồi đổ nội dung vào.

| Tham số | Kiểu | Ghi chú |
| --- | --- | --- |
| `url` | string | Một trang bất kỳ của website đó |
| `site_id` | string? | Không truyền thì lấy `SB_SITE` |
| `max_pages` | number? | Mặc định 12 |
| `depth` | number? | Không có sitemap: đi theo link sâu mấy tầng, mặc định 1 |
| `include` | string[]? | Chuỗi con của path cần giữ — **thắng** bộ lọc hạ tầng |
| `exclude` | string[]? | Chuỗi con của path cần bỏ |
| `max_images` | number? | Mặc định 24, cho **toàn bộ** lần import |
| `max_nodes` | number? | Mỗi trang — không có trần theo mặc định, giống `sb_import` |
| `upload_images` | boolean? | Mặc định **true** |
| `homepage` | boolean? | URL vào rơi vào trang chủ sẵn có của site này, mặc định **true** |
| `theme` | boolean? | Patch theme của site này từ màu của trang entry, mặc định **true** — TOÀN SITE |
| `dry_run` | boolean? | Mặc định **true** — trả về danh sách trang và không tạo gì cả |

**Mỗi trang chỉ một lần.** URL được gộp về địa chỉ mà chính trang khai trong
`<link rel="canonical">`; bản dịch được gộp về bản gốc, nhưng chỉ khi tìm thấy cả hai, nên site
phục vụ mọi thứ dưới một locale vẫn giữ nguyên; `/blog/page/2` bị bỏ vì nền tảng này tự render
phân trang của nó; và `robots.txt` của site được tôn trọng, khớp dài nhất thắng, trừ đúng URL mà
người gọi đã nhập.

**Danh sách của chính chủ site trước, bò link sau.** `robots.txt` được đọc để tìm dòng
`Sitemap:` trước khi đoán `/sitemap.xml`, vì rất nhiều sitemap thật nằm chỗ khác — nền tảng
bán hàng đặt tên `/sitemap_products_1.xml`, CMS đặt theo ngày. Một sitemap tốn đúng một lần
fetch, không cần trình duyệt, và nó liệt kê cả những trang không có link nào trỏ tới. Chỉ khi
không có sitemap (hoặc sitemap chỉ liệt kê đúng một trang — thứ mà một generator cấu hình dở
sinh ra) thì mới bò link, mỗi trang một lần mở trình duyệt, chặn bởi `depth` và bởi số trang
tối đa. Không có nút để ép bò link: người gọi muốn ít trang hơn sitemap thì cần `include` hoặc
`max_pages`, chứ không phải một cách chậm hơn để ra cùng danh sách đó. Một trang bò tới mà
không mở được sẽ nằm trong dry run dưới `links_unread` (`{url, why}`) — link của nó chưa từng
được theo, nên một kế hoạch mỏng có lý do để đọc. Khi import, Chrome bị treo thì được thay MỘT
lần giữa chừng và trang đó được đọc lại; nếu Chrome mới cũng treo, mọi trang còn lại báo lỗi
ngay với lý do đó thay vì mỗi trang chờ hết một hạn.

**Thứ tự là một phần của câu trả lời.** Một sitemap có thể liệt kê năm nghìn URL còn trần chỉ
lấy một tá; lấy một tá đầu theo thứ tự trong file thì được một website gồm bất cứ thứ gì
generator sinh ra trước — với một shop thì đó là mười hai trang sản phẩm và không có trang
chủ. Nông trước — gốc, rồi `/about`, rồi `/blog/mot-bai` — chính là dàn ý của website đó.

**Tiền tố lặp lại được báo, vì ở đây chúng không phải là trang.** Bốn mươi URL dưới
`/products/` trên nền tảng này là MỘT template có binding cộng với một danh mục hàng:
`/products/{slug}` trỏ về trang đã publish thuộc type `product`. Import chúng thành trang tĩnh
sẽ ra một shop mà mọi giá đều là chữ chết và không mua được gì. Kết quả nêu tên tiền tố và số
lượng trước khi tạo bất cứ thứ gì; `exclude` để loại chúng ra.

**Một sitemap INDEX tự nêu tên LOẠI của từng sitemap con, và cái tên đó được đọc chứ không bị
vứt đi.** `sitemap.xml` của một shop hầu như luôn là một index, và các sitemap con của nó được
đặt tên theo thứ chúng chứa — `sitemap_product.xml`, `sitemap_category.xml`,
`sitemap_brand.xml` (đúng hình dạng của ttgshop.vn), hoặc `product-sitemap.xml` (Yoast),
`sitemap_products_1.xml` (Shopify) — và quy tắc báo tiền tố ở trên lại mù trước đúng cái ca
quan trọng nhất: một shop mà URL sản phẩm nằm ngay ở GỐC site, không chung tiền tố nào cả. Mọi
URL lấy từ một sitemap con được đặt tên theo loại BẢN GHI — `product`, `category`,
`collection`, `brand`, `tag` — bị **loại khỏi kế hoạch theo mặc định**, cùng lý do như quy tắc
tiền tố: ở đây là một template có binding cộng với bản ghi thật, không phải N trang tĩnh. Kết
quả báo từng loại kèm số lượng (`entity_pages`, nằm cạnh mọi nhóm tiền tố); `include` vẫn đưa
được một cái cụ thể vào. Một sitemap con đặt tên theo loại TRANG — `page`, `article`, `post`,
`blog` — vẫn được giữ như một ứng viên bình thường, không bị ảnh hưởng. Một sitemap không tự
nêu tên loại nào (`sitemap1.xml`, `sitemap2.xml`, một `sitemap.xml` phẳng) thì lên kế hoạch
đúng như trước nay — quy tắc này chỉ chạy khi chính sitemap của site nói ra.

**Một header dùng chung mang menu.** Các trang vừa tạo được gom vào một global `header` — sửa
một lần là cả site đổi — dựng từ CHÍNH những trang đó chứ không từ nav của trang nguồn, vì nav đó
trỏ sang website đã sao chép và một nửa trỏ vào những trang mà trần số trang đã bỏ lại. Mỗi trang
sau đó mang một tham chiếu tới nó, đứng đầu trong các con của ROOT — đúng hình dạng mà chính
decompose của nền tảng ghi ra. Bỏ qua khi site đã có header, vì thêm cái nữa là hai header chứ
không phải một menu; `nav: false` để tắt. Dưới hai trang thì không chạy — menu tới một trang là
link trỏ vào chính nó.

**Link giữa các trang import về trỏ vào ĐÂY, không dẫn ngược sang nguồn.** Link bắt được vốn giữ
URL tuyệt đối của trang nguồn, nên trước đây site về có mười hai trang mà không có đường nào tới
được trang nào — mọi cú bấm đều rời sang website đã sao chép. Chỉ những đích **thật sự được
import** mới bị viết lại: link cùng origin mà trần số trang bỏ lại thì giữ nguyên URL gốc và được
đếm ở `links.still_off_site`, vì một link ra ngoài chạy được vẫn hơn một link nội bộ 404, và con
số đó chính là thứ bảo bạn nâng `max_pages`.

**Form được báo lại chứ không dựng lại.** Các trường của nó là bộ từ vựng `mapTo` mà server kiểm
tra, và `sb_store action:"form"` mới là chỗ nắm việc đó — nên `forms_found` nêu trang đã có gì và
ghi chú nêu tên công cụ. Một trang liên hệ về mà không có cách nào liên hệ, lại chẳng nói vì sao,
mới là thất bại đáng tránh.

**Bản xem trước nói rõ từng trang sẽ RƠI VÀO ĐÂU**, không chỉ tìm được gì: trang nào nhập vào
trang chủ sẵn có, slug nào đã bị chiếm (trang đó bị bỏ qua, vì nền tảng đổi tên slug trùng rồi
trả 200). Đọc danh sách trang của site này thì cần credential, còn hỏi một website lạ có gì thì
không — nên lượt dry run không đọc được site sẽ báo `landing_unknown` thay vì đoán bừa.

**Một trang hỏng không làm dừng cả lượt.** Import cả site không thể nguyên tử — mỗi trang là
một lần tạo và một lần lưu riêng — nên hình dạng trung thực là kết quả theo từng trang: `built`
liệt kê cái đã xong, `failed` liệt kê từng URL kèm lý do. Trang có slug đã tồn tại thì được để
yên chứ không tạo, vì nền tảng ĐỔI TÊN slug trùng rồi trả 200 — chạy lại lần hai sẽ âm thầm
nhân đôi cả website.

**Token lấy từ site này, một lần.** `sb_import` đọc token từ trang đang mở; ở đây phần lớn
trang đích chưa tồn tại và số còn lại thì trắng, nên đọc theo từng trang sẽ cho trang đầu tiên
mặc định của element và mọi trang sau đó mặc định của trang trắng ngay trước nó. Lấy từ trang
đang mở nếu có, không thì từ trang chủ của site này.

**Màu và cỡ chữ của trang NGUỒN chuyển vào theme của site ĐÍCH, không đóng cứng lên node.** Đọc
đúng một lần, từ chính bản capture của trang entry — cùng một bản đã lấy để dựng nội dung trang
đó, nên không fetch lại lần hai — thành năm vai màu (heading/text/primary/muted/background) và
một thang cỡ chữ heading/text, rồi patch vào `PUT /api/sites/{siteId}/theme`. Nó patch ĐÚNG các
field được nêu tên và không bao giờ thay cả document — vai nào trang nguồn không thể hiện thì
được để yên, không bị xoá về rỗng, vì một patch trông như rỗng gửi vào endpoint chỉ-biết-thay-
toàn-bộ này chính là hình dạng đã từng làm một site thật mất cả bảng màu. Báo qua
`theme.changed` (`what`/`from`/`to`, đúng hình dạng của `sb_theme`) hoặc `theme.failed`; một
lần ghi theme không thành công là một dòng báo, không bao giờ là lý do làm hỏng cả lượt import —
đúng luật mà một lần upload ảnh thất bại đã theo, bằng cách giữ nguyên URL gốc của node.

**Một khi lần ghi đó THỰC SỰ thành công, các node được import không còn mang màu riêng nào cả —
chúng đeo preset của theme**, đúng lớp mà `sb_node_read` đã làm phẳng ra cho bạn xem, nên trang
import được RE-THEME được: một lần sửa `sb_theme` sau này sẽ tô lại nó cùng mọi trang khác chứ
không để nó kẹt lại với ngày nó được import. Đây là một lần SỬA LỖI thật, không phải thiết kế
ban đầu: một giá trị đóng cứng trên node luôn thắng preset bên dưới nó VĨNH VIỄN, và tool này
từng vừa patch theme vừa đóng cứng đúng quan sát đó lên mọi heading, text và button trong cùng
một lượt chạy — nên lần ghi theme phía trên vô hình trên đúng những trang nó vừa được ghi cho.
`headingColor`/`textColor`/`buttonBg`/`buttonColor` là những gì một preset mặc định phân giải
qua theme; `headingWeight`/`textSize`/`buttonRadius` và `padding`/`maxWidth` của section thì
KHÔNG — không preset nào mang độ đậm chữ hay cỡ chữ thân bài, và theme không có token nào cho
hình khối hay khoảng cách cả — nên bốn giá trị đó vẫn được đóng cứng dù có ghi theme hay không.
Khi `theme:false` được truyền, hoặc trang entry không thể hiện màu/kiểu chữ nào đọc được, hoặc
lần ghi thất bại, thì không có preset nào để phân giải qua, và mọi field mà token của site này
mang — kể cả màu — đều được đóng cứng lên node, giống như `sb_import`.

**Việc này TOÀN SITE, và `theme:false` để bỏ qua.** Lần ghi này chạm vào mọi trang site đã có
sẵn, không chỉ những trang lượt import này tạo ra — người gọi muốn bê cấu trúc của một đối thủ
lên một site đã có bộ nhận diện riêng của merchant cần nói điều đó TRƯỚC khi dựng bất cứ thứ gì,
không phải phát hiện ra sau. Vì màu thật chỉ đọc được từ một lần capture bằng trình duyệt thật
của trang entry, còn dry run phải giữ được tính rẻ, an toàn offline (một kế hoạch tìm ra từ
sitemap không mở trình duyệt nào cả), nên dry run không thể cho xem giá trị sẽ đặt — nó trả về
`theme_note` thay vào đó, nêu rằng một patch sắp tới và `theme:false` sẽ bỏ qua nó. Giá trị thật
chỉ hiện ra khi bắt đầu dựng trang, dưới dạng `theme.changed`.

**Giới hạn cần nói thẳng:** hai cách chấm điểm `content` và `structure` không thấy được màu,
nên không cái nào chứng minh được việc này có ích; chỉ `visual` mới thấy, và môi trường này
chưa chạy được `visual` qua mạng thật lần nào. Thứ cần để chốt việc này là một lần so sánh
`visual` — có mạng thật — giữa một trang import với trang nguồn, trước và sau khi patch.

**Ảnh upload một lần cho cả lượt import.** Logo, dải phương thức thanh toán, huy hiệu ở footer
xuất hiện trên mọi trang của một website thật; upload theo từng trang sẽ nhét vào media library
của merchant mười hai bản mỗi thứ.

**Không publish gì cả, và ba việc lần import không làm hộ bạn.** Header và footer của trang
nguồn bị bỏ có chủ đích — site này có header/footer riêng dạng global, và một menu thứ hai trỏ
sang website người khác còn tệ hơn là không có. Không có menu nào nối các trang mới lại với
nhau. Và chưa có gì được nhìn ở 390px. `sb_look` từng trang ở ba khổ, rồi mới `sb_publish`.

**MỘT BỘ PANEL KÈM HÀNG NÚT TRỞ THÀNH `tab`, và nhãn là thứ quyết định.** Nền tảng tổng hợp toàn
bộ hàng nút của tab từ `specials.label` của từng `tab-content` (`render/nodes/tab/html.go`), nên
một tab không nhãn là một chồng panel đeo bộ điều khiển không ai bấm được. Vì thế "có đọc được
nhãn không" vừa là câu hỏi đúng vừa là DẤU HIỆU PHÂN BIỆT đúng — dấu panel-set cũng rơi vào một
lưới sản phẩm tình cờ ẩn một thẻ, mà thứ lưới đó không có chính là hàng nhãn.

Ba cách ghép, mạnh nhất trước, vì một nhãn SAI còn tệ hơn không nhãn — nó đặt tên bộ sưu tập này
lên sản phẩm của bộ khác: **ARIA** (`[role=tab][aria-controls]`) nói thẳng ra; **giá trị `data-*`
dùng chung** (`<button data-id="7">` cạnh `<div data-id="7">`) là cách phần lớn script tab tự nối
dây và nó sống sót qua việc đảo thứ tự; **vị trí**, chỉ khi hàng nút có đúng bằng số panel. Mọi
panel phải ra được nhãn, không thì không phải tab — panel vẫn được giữ, trải phẳng, và phần bỏ
qua ghi `panel-set-without-labels`.

Đo trên ttgshop.vn: 93 bộ panel, không bộ nào có nhãn, vì nút tab của trang đó rỗng trong DOM và
do script điền. Có thể suy nhãn từ slug `data-url` nhưng đã từ chối: slug tiếng Việt trả về mất
sạch dấu, đúng là lỗi tự-bịa-nội-dung mà `default_seed_copy` báo trên seed của mọi nơi khác.

### Hiệu ứng vào, và những cách trượt câm của nó

`config.animation` được hầu hết thư viện phần tử cung cấp, mà không gì mô tả nổi nó. Mọi cách
làm sai đều render RA KHÔNG GÌ CẢ — không keyframes, không rule, không lỗi — qua save, publish và
render. `sb_traits_for` mang sẵn câu trả lời trên mọi phần tử có control này (`animation_values`
liệt kê đủ 46 type cùng giá trị hợp lệ của từng khoá), còn `sb_set` cảnh báo từng cách trượt:

- **Nó là OBJECT, không phải chuỗi như cái tên gợi ra:**
  `{ active: true, type, easing, intensity, trigger, delay, duration, repeat, alternate, range }`.
  Renderer đọc nó bằng `map[string]interface{}`, nên một chuỗi trần `"fade_in"` chính là giá trị
  zero.
- **`active: true` là BẮT BUỘC, và `type` đã lưu cố ý không được coi là đồng ý.** Panel giữ lại
  `type` khi tắt công tắc để bật lại thì khôi phục lựa chọn cũ — coi type đã lưu là đồng ý sẽ làm
  chuyển động một node mà tác giả đã tắt hẳn.
- **Type dùng GẠCH DƯỚI** — `fade_in`, `slide_up`, `slide_down`, `zoom_in`. `fade-in` mới là cách
  mọi công cụ web khác viết, và chính bảng của nền tảng có ghi chú cảnh báo cái bẫy này.
- **Nó ghi THEO BREAKPOINT, như mọi config khác.** Trước đây nó base-only và trang này từng nói
  vậy: compiler đọc object không qua merge responsive, nên `sb_set` định tuyến lệnh ghi về base.
  Việc thêm `intensity` chấm dứt điều đó — một khoảng cách là một *đại lượng*, mà đại lượng thì
  phải đi theo breakpoint — nên khoá rời sổ migration của nền tảng và việc định tuyến tự dừng.
  Cái bạn được là thứ merchant hỏi nhiều nhất: **tắt hiệu ứng trên mobile.**
- **`alternate` đi với `repeat` hữu hạn sẽ bị bỏ, và lý do đáng biết.** Số lần lặp chẵn kết thúc
  ở keyframe `from`, mà mọi keyframe hiệu ứng vào đều bắt đầu ở `opacity: 0` — nên node sẽ xuất
  bản ra VÔ HÌNH: chạy đúng trên canvas và không bao giờ hiện với khách. Nó chỉ được tôn trọng
  khi đi cùng `repeat: "infinite"`.
- **Thiếu `intensity` KHÔNG phải là `medium`.** Nó giữ mức dự phòng 0.5s thay vì mức mà intensity
  hàm ý (soft 0.4 / medium 0.6 / strong 0.9).

`easing` là ca nhẹ và được báo khác đi: giá trị lạ rơi về `ease`, nên hiệu ứng vẫn chạy, chỉ mang
đường cong không ai chọn. `intensity` lạ cũng vậy — không biến nào được phát và keyframe dùng
khoảng cách có sẵn của chính nó. Renderer tự phát rule `prefers-reduced-motion` cho từng node,
bạn không phải lo.

**Hiện-dần-khi-cuộn chính là `trigger: "view"`.** Trang này suốt mấy tháng nói rằng nó hoàn toàn
không có lời giải — rằng đây là hiệu ứng VÀO bắn ở lần vẽ đầu tiên, và một dải hiện dần khi khách
cuộn tới không thể dựng ở đây bằng bất kỳ công cụ nào. Dựng được: `animation-timeline: view()`
giờ đã có ở cả bốn engine, nên trigger biên dịch thành một override `@supports` đặt trên rule
thường — không JavaScript, không island, và những engine chưa có thì vẫn chạy hiệu ứng ở lần vẽ
đầu, nên không ai mất gì. `range` là điểm hoàn tất tính theo phần trăm quãng phần tử đi vào khung
nhìn, kẹp trong 1-100, mặc định 60.

Thứ vẫn chưa có lời giải là kiểu chạy-một-lần-với-thời-lượng-cố-định khi cuộn tới: view timeline
tua theo cuộn, và nền tảng sẽ thêm kiểu đó thành giá trị trigger thứ ba chứ không định nghĩa lại
giá trị này.

### App, và một chuỗi ký tự khiến block của chúng không dùng được

Mọi route về app đều có trong catalog, và `GET /api/sites/{siteId}/apps/blocks` trả về các hàng
palette mà app đã cài đóng góp — nhưng thứ duy nhất cần để ĐẶT một block thì chỉ tồn tại trong Go.
`page/appblocks.go` ghi rõ: `specials.appBlockRef` là `"<installId>/<blockKey>"`, và cả hai nửa
đều trở về trên mỗi hàng block. Agent có danh sách, có route, và không có cách nào biến một hàng
thành một node. Giờ `sb_api_find` mang nó trên mọi call sheet `/apps` hoặc `/builtin-apps` — đặt
block là việc của `sb_add`, vốn đã nhận đúng specials cần, nên không thêm tool nào.

Call sheet mang theo hai cái bẫy. **Đừng bao giờ tự viết `appBlockId` hay `appBlockHash`**: đó là
dấu SERVER đóng khi nó compose, viết vào thì lần lưu sau sẽ decompose node của bạn đè lên app. Và
**sửa bên trong một block đã compose thì không được lưu ở đâu và không được báo ở đâu** — lần lưu
rút cả cây con về lại tham chiếu, nên block được cấu hình qua props/slot của chính nó, không phải
bằng cách sửa thứ nó đã render.

**App built-in thì server này CÀI được; app marketplace thì không.**
`POST /api/sites/{siteId}/builtin-apps/{key}` nhận một trong tám khoá — mail, multilingual, agent,
chat, booking, loyalty, payments, courses — và mô tả của chính tham số đó là nơi duy nhất tập khoá
cài được tồn tại trên đường truyền, vì `GET /builtin-apps` trả lời thứ *đã cài*. Nó ghi hai trên
tám cho tới khi chú thích bên nền tảng được sửa. App marketplace cài qua màn hình đồng ý OAuth cần
người duyệt, nên câu trả lời thành thật là nhờ chủ shop cài rồi đọc lại `/apps/blocks`.

**`action: "chrome"` cho mọi trang MỘT header dùng chung.** `sb_review` báo `siteChrome` với bất
kỳ site nào có hai trang trở lên mà không có global section — mỗi trang tự mang header riêng, đổi
menu là bấy nhiêu lần sửa, các bản sao trôi dạt, và khách gặp một site hơi khác nhau ở mỗi cú
nhấp. Đó là thứ cơ bản nhất mà một website có còn trang tự sinh thì không.

Luồng sửa việc này **đã tồn tại** và không ai ngoài MỘT tool với tới được: `sb_import_site` dựng
đúng thứ đó từ các trang nó vừa tạo. Site dựng bằng cách khác — pattern, `sb_add`, cửa hàng gieo
từ `sb_store` — phải làm lại bằng tay: tạo master, biết rằng `document` của nó có dạng tài liệu
trang nhưng gốc là SECTION, rồi cho mỗi trang một con của ROOT mang `globalRef` + `globalKind`,
đặt ĐẦU TIÊN, vì header nằm sau nội dung giữa là lỗi thứ tự band ở lần lưu kế tiếp.

Trước tiên nó tạo một MENU CỦA SITE (`POST /api/sites/{siteId}/menus`, chạy lại thì dùng lại
theo tên — trừ khi mọi dòng của menu cùng tên đều là `type:"none"`, như bốn dòng giữ chỗ mà
`sb_menu` tạo — xét theo loại liên kết đã lưu, không theo một lần tra cứu có thể đã lỗi; khi đó các dòng được thay bằng liên kết thật (`would:"fill"` trong
dry run, kèm `rows` hiện tại), còn menu có dù chỉ một liên kết thật thì giữ nguyên như chủ shop đã làm) mà mỗi dòng là THAM CHIẾU — trang chủ và các trang nội dung là `{type:"page", pageId}`,
mỗi danh mục có hàng là `{type:"productCategory", entityId}` kèm danh mục con hoặc vài sản phẩm
đầu làm dòng con — rồi dựng header trên nó: một element `menu` bind vào đó (hover, dropdown) ẩn
trên mobile, một `hamburger-menu` chỉ hiện trên mobile chứa `menu-drawer` có nút ✕ (`close_menu`)
và một menu dọc kiểu collapse bind cùng menu site, icon tài khoản tới `/account` và icon giỏ hàng
mang `open_cart` kèm satellite `cart-count`, trong một dải `section-wide` — và nếu site chưa có
ngăn giỏ hàng thì tạo nó y như `action:"cart"` (ở `cart`; dry run chỉ hiện `{would:"create", kind:"cart", nodes}` thay vì cả tài liệu seed), vì không có thì
`open_cart` chẳng mở gì. Không ghi màu nào; mọi
node mặc preset của theme. Truyền `footer: true` để làm footer dùng chung — các cột link, mỗi cột
là một `menu` dọc bind vào menu site riêng — và nó đặt CUỐI vì cùng lý do thứ tự band.

Bỏ qua khi site đã có sẵn loại đó, vì hai header không phải là một menu, và bỏ qua khi dưới hai
trang, vì menu tới một trang là link tới chính nó. Nó **không nguyên tử và không giả vờ là thế**:
một trang không nhận header thì không huỷ cái header — master vẫn còn, các trang khác vẫn mang, và
việc từ chối được báo theo từng trang.

## `sb_theme`

**Quyết định thiết kế duy nhất chạm tới mọi trang.** Một style preset biên dịch thành rule class
nằm *dưới* giá trị riêng của node, nên mọi node chưa bị ghi literal đều đi theo token màu và text
style của site. Đổi một token ở đây là cách rẻ nhất để thay diện mạo cả site — và trước đây đó
lại là đòn bẩy duy nhất mà bộ công cụ đẩy bạn ra xa: `sb_node_read` báo được node đang tô gì,
còn tầng bên dưới nó thì không gì ghi được.

Gọi không tham số để ĐỌC những gì site thực sự có, khoá theo đúng cách preset phân giải — theo id
token (`heading`, `primary`) và theo slug text style. Site chưa từng lưu theme sẽ trả về theme
KHỞI ĐẦU và nói rõ điều đó, vì đưa `#111827` của starter cho một site có token heading màu hồng
là một màu sai đầy tự tin. `presets` liệt kê mọi kiểu dáng theo họ (`kind`), mỗi kiểu gồm `id`,
`name`, `draft` khi bị ẩn và các `parts` nó giữ. Lần đọc đầu tiên trong phiên thêm `families`
(xem Global Styles ở trên) và dạng mà `create_presets`, `preset_parts`, `preset_ops` nhận — mô tả
công cụ không còn mang chúng.

`colors` và `text_styles` **VÁ** vào tài liệu đã lưu: **thứ bạn không nêu tên thì được giữ
nguyên**. Đó không phải phép lịch sự mà là cách an toàn duy nhất để diễn đạt một phép vá trên
endpoint này. Lệnh ghi là THAY TOÀN BỘ TÀI LIỆU và không mặt nào có lịch sử theme — không
version, không restore — nên một body thiếu `colors` từng được lưu ngon lành, mang theo cả bảng
màu, toàn bộ text style và cả 58 preset. (Nền tảng giờ từ chối tài liệu không ra hình một theme,
việc đó chặn phần tệ nhất nhưng không làm cho một lệnh ghi thiếu trở nên an toàn.) Ở đây cố ý
không có tham số nào diễn đạt được ý "bỏ hết phần còn lại".

Id token hoặc slug mà site không có sẽ bị **từ chối**, kèm danh sách những cái có thật: mọi preset
phân giải qua các id đó, nên một id bịa ra sẽ được lưu và không gì đọc.

**Breakpoint.** Trong một text style (hoặc preset), key tên `mobile`, `tablet` hay `laptop` chứa
một object sẽ ghi phần ghi đè của breakpoint đó — `{ "heading-3": { "fontSize": "20px",
"mobile": { "fontSize": "18px" } } }`. Giá trị chuỗi thường ghi vào `base`. Theme khởi đầu giữ
sẵn ghi đè responsive (heading-3 mobile `24px`), nên chỉ đổi base có thể khiến cỡ chữ trên điện
thoại LỚN hơn trên desktop; kết quả liệt kê từng trường hợp đó trong `responsive_larger`
(`{ style, breakpoint, fontSize, base }`).

**`presets`** vá một style preset của element — `{ "<presetId>": { <khai báo>, mobile?: {…} } }`
— gộp vào tài liệu đã đọc như mọi thứ khác, id lạ bị từ chối kèm danh sách id thật, mỗi thay đổi
báo `from`→`to` dưới dạng `presets.<id>[.<bp>].<prop>`. Nó tồn tại vì preset có thể ghim literal
riêng: trên theme site lưu trước platform v1.0.187, `heading-default`, `text-default`,
`text-dataset-default` và `button-default` mang `fontFamily: "Inter"` (và `heading-default` có
`fontSize` riêng), thứ ĐÈ lên text style. (Theme khởi đầu nay dùng
`var(--wb-ts-<slug>-family, Inter)`, nên site mới không ghim gì.) Nên khi `text_styles` đổi `fontFamily`, kết quả nêu mọi preset còn mang literal family
khác trong `presets_pin_font` (`{ preset, fontFamily }`) — vá chúng trong cùng lần gọi để chúng
đi theo.

Publish lại sau khi đổi. Theme được biên dịch vào stylesheet của từng trang, nên trang đã lưu vẫn
giữ bảng màu cũ cho tới khi được publish lần nữa.

`locale` đặt NGÔN NGỮ của site — `settings.locale`, thứ `<html lang>` được phục vụ từ đó, tức
giọng mà trình đọc màn hình chọn và ngôn ngữ công cụ tìm kiếm index. Nó giữ mọi setting khác
(đọc, đổi, gửi lại nguyên tài liệu) và thử body nguyên vẹn đó với mọi credential đang có (key, rồi
session) trước khi lùi về body chỉ-có-locale mà nền tảng gộp cho một credential hẹp hơn; lần đọc
settings cũng lùi về session. 403 ở mọi cửa được báo đúng là 403, nêu tên từng credential đã bị từ
chối. Có `colors` hay `text_styles` trong cùng lần gọi thì locale được ghi SAU CÙNG — sau mọi bước
kiểm và sau lần PUT theme — nên token bị từ chối, theme rỗng hay PUT theme lỗi đều để locale
nguyên như cũ. Mặc định dry run: `{ dry_run, locale: { from, to } }`.

## `sb_store`

Chạy một luồng cửa hàng bắt buộc **đúng thứ tự**.

| Tham số | Kiểu | Ghi chú |
| --- | --- | --- |
| `action` | `"checkout"` \| `"form"` \| `"chrome"` \| `"menu"` \| `"overlay_attach"` \| `"cart"` \| `"app"` | Luồng cần chạy |
| `site_id` | string? | Không truyền thì lấy `SB_SITE` |
| `language` | `"vi"` \| `"en"`? | `checkout` — ngôn ngữ nội dung, mặc định `vi`. `chrome` — ngôn ngữ đặt tên các menu footer, mặc định `vi`. `app` — ngôn ngữ đặt tên các trang scaffold |
| `page_name` | string? | `checkout` — ghi đè tên trang mặc định của editor. `form` — tạo một trang và đặt form lên đó |
| `headline` | string? | `checkout` — ghi đè tiêu đề trang. `form` — tiêu đề phía trên form được đặt |
| `template` | enum? | `form` — chọn một trong 17 template của nền tảng |
| `name` | string? | `form` — tên form trong danh sách của chủ shop. `overlay_attach` không có `overlay_id` — tên overlay mới. `chrome` — tên site hiện trên header (mặc định: tên trong bản ghi site, mà API key không đọc được) |
| `footer` | boolean? | `chrome` — dựng **footer** dùng chung thay vì header |
| `node_id` | string? | `menu` — node menu trên trang đang mở. `form` — node trên trang đang mở để đặt form mới vào |
| `menu_id` | string? | `menu` — một menu đã có; bỏ trống để dùng menu đầu tiên của site, hoặc tạo mới |
| `kind` | `"popup"` \| `"quickview"`? | `overlay_attach` — gắn loại overlay nào |
| `overlay_id` | string? | `overlay_attach` — một overlay đã có; bỏ trống để tạo mới từ seed của nền tảng |
| `list_id` | string? | `overlay_attach` + `kind:"quickview"` — node `list-dataset` mà quick view này gắn vào |
| `app_key` | enum? | `app` — cài app dựng sẵn nào |
| `relocalize` | boolean? | `cart` — viết lại chữ seed ngôn ngữ khác của ngăn giỏ ĐÃ CÓ thành chữ seed theo locale site; chạy thật cần đang mở một trang của site |
| `dry_run` | boolean? | Mặc định **true** |

### `action: "form"`

Gieo bất kỳ template form nào của chính nền tảng: `login`, `register`, `forgot`, `reset`,
`verify`, `contact`, `subscribe`, `booking`, `feedback`, `event`, `quote`, `apply`,
`address`, `consult`, `stay`, `order`, `checkout`.

Editor có đủ mười bảy template còn server này trước đây chỉ mang MỘT, nên một cửa hàng dựng
bằng bộ tool này có trang thanh toán và không có gì khác — không form liên hệ, không đăng ký
nhận tin, và không có cả năm form xác thực, dù `forms.Type` khai báo chúng và `customerauth`
phục vụ chúng. Tự viết tay nghĩa là viết một field document mà các giá trị `mapTo` là bộ từ
vựng server kiểm tra — đúng thứ phỏng đoán mà catalog này sinh ra để loại bỏ.

Ba lệnh ghi, y hệt checkout trừ phần trang: tạo, **PUT form về NGUYÊN VẸN** (name và type
phải đi kèm, nếu không `Normalize()` đổi tên thành "Form" và chuyển type thành `custom`, sau
đó document bị từ chối), rồi lưu field document với node id mới. Nếu một lệnh ghi sau đó
hỏng thì form bị xoá lại — một form không ai thấy chính là thứ mồ côi mà lần thử lại sẽ nhân
đôi.

**`settings`** — cài đặt của bản ghi form, gộp MỘT tầng lên cài đặt của mẫu và gửi trong bước
PUT-nguyên-vẹn: `settings.booking` gộp theo từng key, còn object sâu hơn (`booking.dayRules`)
thay hẳn giá trị của mẫu chứ không gộp vào. Quy tắc đặt lịch nằm trong `booking`: `maxPerSlot`, `slotCapacity`, `maxPerDay`,
`maxPerCustomer`, `minNoticeDays`, `maxAdvanceDays`, `closedDates` (`YYYY-MM-DD`),
`minStayNights`, `maxStayNights`, `dayRules`, `depositProductId`, `depositPercent`,
`serviceProducts`, `allowRepeatBooking`, `customerMail`, `reminderDaysBefore`,
`depositHoldMinutes`. Dry run hiện cài đặt đã gộp. Key nào không có trong cấu trúc Settings
được sinh từ nền tảng sẽ nằm ở `settings_unknown` — nền tảng bỏ qua nó mà không báo. Mẫu
`booking`/`stay` cần app Booking: nền tảng từ chối với `booking_app_required`, nên chạy
`sb_store action:"app" app_key:"booking"` trước.

Mặc định nó **không tạo trang**. Đặt form ở đâu là quyết định thiết kế, và `/account` là
trang duy nhất không được tự do chọn: `membersOnlyRedirectTarget` đưa mọi khách bị chặn về
đó. Tự đặt form bằng `sb_add` rồi trỏ `specials.formId` vào id nó trả về.

**Hoặc truyền `node_id`** để đặt nó lên trang ĐANG MỞ, bên trong node đó: node `form` trỏ tới
form mới được thêm trong cùng lần gọi và báo lại là `placed: { id, parent }`. Vị trí được kiểm
tra trước khi tạo form — theo cách đặt của `sb_add` (`ROOT` nghĩa là cuối dải giữa, trước footer
dùng chung) và phán quyết của chính lần lưu, nên node sai, trang đang mở thuộc site khác, hoặc vị
trí mà lần lưu sẽ từ chối thì không tạo gì; `page_name` và `node_id` cùng lúc bị từ chối.

**Hoặc truyền `page_name`** — kèm `headline` nếu muốn — để trang đó được tạo và form được đặt
lên nó trong cùng một lệnh: một trang mới — type `login`, `register` hoặc `contact` với các mẫu đó, còn lại `page` — mang một section, tiêu đề nếu có, và
một node `form` đã trỏ sẵn vào form vừa tạo. Đó là một lệnh ghi THỨ HAI có chủ ý và không
được phép huỷ lệnh thứ nhất. Form ĐÃ TỒN TẠI ngay khi ba lệnh của nó xong, nên một lần tạo
trang bị từ chối sẽ để form nguyên chỗ và báo `page_failed` chứ không xoá một form người gọi
đã yêu cầu — đó đúng là trạng thái họ có trước khi tham số này tồn tại, và form vẫn đặt được
bằng tay. Sau đó trang mặc header và footer mà trang chủ của site đang mặc — đúng bước gắn
mà `sb_page_create` làm, báo trong `page.chrome`. Nhớ publish trang sau đó.

### `action: "checkout"`

`sb_review` nêu các readiness gap của nó. Phần lớn chỉ còn một lệnh gọi mỗi cái — một phương
thức giao hàng, một cổng thanh toán, một sản phẩm, một trang đúng type — vì call sheet đã nói
rõ những lệnh đó nhận gì. Checkout là cái còn lại, vì nó là **bốn lệnh ghi mà thứ tự chính là
hợp đồng**, và chỉ được ghi lại ở đúng một chỗ:
`editor/src/features/pages/checkoutPage.ts`.

1. `POST /forms` — tạo form đơn hàng.
2. `PUT /forms/{id}` — PUT lại **nguyên khối**, lấy giỏ hàng làm nguồn. `name` và `type` phải
   đi kèm, nếu không `Normalize()` đổi tên form thành "Form" và chuyển nó về `custom`, sau đó
   bước 3 bị từ chối với *"mappings do not fit this form type"*.
3. `PUT /forms/{id}/document` — lưu tài liệu trường với phương thức thanh toán và tuỳ chọn
   giao hàng **thật** của cửa hàng. Chuỗi option **chính là** giá trị: server đối chiếu câu
   trả lời thanh toán với id các cổng đã bật, và quy câu trả lời giao hàng ra phí theo **tên**
   phương thức. Nhãn tự gõ trong template thu về một câu trả lời vô giá trị.
4. `POST /pages` với TYPE `checkout`, rồi `POST /publish` — `/checkout` trỏ tới trang **đã
   publish** của type đó, nên bản nháp cũng như không có trang.

Thiếu một bước là nút Checkout mà mọi cart drawer mặc định mang theo sẽ trả 404.

**Dry run** (mặc định) trả về `plan` đã sắp thứ tự, `payment_methods` và `delivery_options`
form sẽ mang, kèm cảnh báo khi một trong hai danh sách rỗng — một select giao hàng rỗng chặn
đứng đơn hàng.

**Khi chạy thật** trả về `form_id`, `page_id`, `slug` và `published`. Hai khẳng định đi kèm,
vì cả hai lỗi đều im lặng:

- **Publish bỏ qua trang không có bản nháp để publish nhưng vẫn trả 200** (`service.go:650`,
  một `continue` trần), nên trang quay lại trong kết quả là bằng chứng duy nhất. Không có nó,
  một checkout 404 vẫn báo thành công.
- **Bất kỳ bước nào sau lệnh tạo mà hỏng thì form bị xoá lại.** Một form không trang nào bind
  tới hiện trong danh sách Forms của người bán như một mục "Form" rỗng, và lần thử lại hiển
  nhiên sẽ tạo ra cái thứ hai. Editor từng dính đúng lỗi này; cách khắc phục được sao lại chứ
  không phát minh lại.

Cả hai tài liệu đều được **sinh ra** từ `formTemplates.ts` và `checkoutPageSeed.ts` của chính
editor qua `npm run codegen`, không chép tay — một bản chép seed của nền tảng sẽ mục ngay lần
nền tảng sửa nó, và người đầu tiên phát hiện là khách mua hàng.

### `action: "checkout_sync"`

Form đặt hàng giữ nguyên các lựa chọn thanh toán và giao hàng tại thời điểm nó được **lưu** —
không có gì đọc lại phương thức của cửa hàng lúc render. Vì vậy phương thức giao hàng thêm sau
(hoặc cổng thanh toán bật sau) khi đã tạo checkout sẽ không bao giờ tới người mua, và ô chọn giao
hàng trống thì không đặt được đơn. `checkout_sync` đọc lại cửa hàng, ghi lại lựa chọn
`payment_method` và `shipping_method` của mọi form `order` (phương thức form đã có thì giữ nhãn
riêng của nó), rồi publish lại mọi trang `checkout`. **Dry run** trả về từng form kèm `changed`
và `would_republish`; **khi chạy thật** trả về `republished`. Chạy lần hai sẽ báo `changed: false`.

### `action: "chrome"`

Cho mọi trang **một** header dùng chung — hoặc, với `footer: true`, một footer dùng chung.

`sb_review` gọi khoảng trống này là `siteChrome`. Hai trang mà không có global section nghĩa
là mỗi trang tự mang header của nó: đổi menu là sửa từng trang một, các bản sao lệch dần, và
khách bấm sang trang nào cũng gặp một website hơi khác. Đó là thứ cơ bản nhất mà một website
có còn một website sinh tự động thì không — và trước đây chỉ đúng MỘT tool với tới được:
`sb_import_site` dựng nó từ chính những trang nó vừa tạo, còn site dựng bằng cách khác
(pattern, `sb_add`, một cửa hàng gieo bằng `sb_store`) thì phải làm lại bằng tay.

Bằng tay nghĩa là: tạo master, biết rằng `document` của nó có HÌNH DẠNG của một trang nhưng
gốc là **section** chứ không phải ROOT, rồi cho mỗi trang một con của ROOT mang
`specials.globalRef` + `globalKind` — **đặt đầu tiên**, vì header nằm sau nội dung giữa là
lỗi thứ tự band và lần lưu kế tiếp bị từ chối (bẫy 3). Footer thì đặt cuối, cùng một lý do.

**Điều hướng là một menu thật, không phải một hàng button.** Hàng button là thứ phiên bản trước
dựng, và chính `sb_review` báo nó là `handbuilt_menu`: không có drawer trên điện thoại và không có
menu site để sửa một lần. Giờ luồng tạo menu site trước — các dòng tham chiếu trang, danh mục hay
sản phẩm bằng id, không bằng địa chỉ, nên đổi slug trang vẫn giữ dòng — rồi phân giải chúng qua
đúng code mà `action:"menu"` dùng và dựng header như thẻ Navigation của editor: `menu` desktop
(`expandType:"hover"`, `submenuStyle:"dropdown"`) ẩn trên mobile, và `hamburger-menu` ẩn ở mọi
chiều rộng khác, chứa `menu-drawer` có ✕ mang `close_menu` phía trên một `menu` dọc
(`submenuStyle:"collapse"`). `config.hidden` không cascade, nên mỗi chiều rộng tự nói. Giỏ hàng là
chính icon mang `open_cart`, gắn badge bằng satellite `cart-count`; icon tài khoản tới `/account`.
Thanh header MỞ ĐẦU BẰNG TÊN SITE — một heading trong một khối có click duy nhất về `/`, vì heading
không khai báo click action — lặp lại ở đầu drawer, và nhóm icon bắt đầu bằng một `search-input`
(`searchBehavior:"navigate"`, `searchDisplay:"expand"`, placeholder theo `language`). Tên lấy từ
`name`, nếu không thì từ bản ghi site; API key không đọc được bản ghi (`api_key_scope`), nên header
dựng bằng key mà thiếu tên sẽ trả `brand_missing`. Danh mục theo thứ tự `position` của người bán,
rồi theo tên, và dòng menu của danh mục hay sản phẩm giữ NGUYÊN tên — chỉ TIÊU ĐỀ trang mới bị rút
gọn ("About | Brand" → "About").
Dải mặc `section-wide`, vì `container-section` mặc định chặn ở 1440px. Các cột link của footer mỗi
cột là một `menu` dọc trên menu site riêng.

**Bỏ qua chứ không làm hai lần.** Site đã có sẵn một section dùng chung thuộc loại đó thì trả
về `skipped` — thêm cái thứ hai là có hai header chứ không phải có menu — site có dưới hai
trang hoặc danh mục có hàng để link cũng vậy, vì một menu tới đúng một chỗ chỉ là link tới chính nó. Cả hai được kiểm trước
nhánh dry run, nên một lần dry run cũng báo đúng như vậy.

**Không nguyên tử, và không được giả vờ là nguyên tử.** Một trang không nhận reference thì
không huỷ master: trang đó nằm trong `failed` kèm slug và lý do, còn những trang đã nhận nằm
trong `carried`.

**Dry run** (mặc định) trả về `would_create`, các `menus` của site sẽ tạo hoặc dùng lại (kèm các
dòng), `tree` của header, và danh sách slug trong `onto`. **Khi chạy thật** trả về id của master
trong `created`, `menus` (tạo mới hay dùng lại), `carried`, `failed`
nếu có, kèm nhắc nhở: một global section chỉ tới được khách qua trang đã **publish** sau đó —
trang mới lưu vẫn giữ chrome cũ.

### `action: "menu"`

Bind một node `menu` trên trang đang mở vào menu của site, rồi phân giải link của nó.

Một element `menu` rơi xuống canvas mang sẵn `specials.menuItems` của chính nó — Home /
Categories / Contact / About us, mọi `href` rỗng — đúng cái placeholder mà mọi lần thả mới
đều mang, editor hay agent cũng thế. Không có gì biến nó thành menu thật: menu của site là
một bản ghi RIÊNG (`GET/POST /api/sites/{siteId}/menus`), và không thứ gì server này từng
ship ghi `specials.menuId` hay thay chỗ seed đó bằng các dòng của chính site. Nên một trang
dựng hoàn toàn bằng bộ tool này ship kèm một menu gọi tên bốn trang mà site không có, và
không có cách nào sửa chữ ở một chỗ duy nhất.

**Renderer đọc `specials.menuItems` và không bao giờ đọc `menuId`**, nên với trang thì bản
chụp nằm trên node **chính là** menu. Bind mà không phân giải lại sẽ để node trỏ đúng vào một
menu thật mà vẫn render link chết — vì vậy đây là một luồng chứ không phải hai tham số.

Editor đóng lỗ này ngay khi một node menu vừa đáp xuống (`editor/src/features/menus/sync.ts`,
`ensureMenuBinding` → `syncBoundMenuNode`), và đây là bản sao từng lệnh ghi:

1. **Bind** — dùng `menu_id`, hoặc menu đầu tiên của site, hoặc tạo "Main menu" gieo từ chính
   các dòng node đang có, để việc bind không bao giờ làm đổi thứ đã nằm trên canvas.
2. **Đọc** lại items của menu đã bind cho mới (`GET /menus/{id}`).
3. **Phân giải** tham chiếu của từng dòng ra địa chỉ mà storefront thật sự phục vụ: `page`
   theo danh sách trang, `productCategory` → `/collections/{slug}`, `article` →
   `/blog/{slug}`, `blogCategory` → `/blog-categories/{slug}`, và `product` →
   `/products/{slug}` gom theo id, vì danh mục một shop thì không có trần còn cây category
   thì có. `course`, `brand`, `productTag` và `blogTag` có địa chỉ storefront nhưng KHÔNG phải loại link của menu —
   `menus.LinkType.Valid()` từ chối chúng, nên hãy dùng một dòng `url`. Chỉ những loại mà các dòng thật sự tham chiếu mới được gọi. **Một listing không
   đọc được sẽ hạ loại đó xuống `href` rỗng chứ không huỷ cả lần đồng bộ** — resolver của
   chính editor cũng nuốt lỗi đúng như vậy.
4. **Ghi** bản chụp đã phân giải vào `specials.menuItems`, mang theo `panelId` của từng dòng.
   Mega-panel cục bộ của một dòng là thứ menu cấp site không biết gì, nên một lần đồng bộ
   ngây thơ sẽ âm thầm xoá mất nó.

Bước 1 và 4 nằm trong **cùng một lần lưu**: node đã bind mà chưa có bản chụp là một trạng
thái không ai nên quan sát được.

Một `node_id` mà element của nó không gieo `specials.menuItems` bị từ chối theo type, có nêu
tên type, trước khi đọc bất cứ thứ gì.

**Dry run** trả về `plan` đã sắp thứ tự, `menu` sẽ dùng hoặc sẽ tạo, `items` sẽ ghi,
`unresolved` (dòng có trỏ tới một trang hay một entity mà không ra địa chỉ — một tham chiếu
treo cần đi sửa) và `unlinked` (dòng chưa từng trỏ vào đâu, đúng trạng thái của mọi dòng seed
mới). **Khi chạy thật** trả về `node`, `menu_id`, `created`, số item, và đúng hai con số đó.

### `action: "cart"`

Tạo ngăn giỏ hàng cho site khi site chưa có. `open_cart` mở overlay DUY NHẤT loại `cart` của
site, và trước đây chỉ nút "Edit cart" của editor tạo ra nó — nên site dựng bằng bộ công cụ
này có icon giỏ bấm vào không mở gì. Ngăn giỏ là `cartDrawerSeed()` của chính editor (header có
✕, một dòng giỏ đã bind, tổng tiền, Checkout, Continue shopping) với id mới. Site đã có thì để
nguyên. Nếu đang mở một trang của site, trang được lưu trước và đọc lại sau để ngăn giỏ hiện
trong phiên (`node_id`). Nền tảng ghép nó vào mọi trang; publish các trang để khách thấy.
`sb_review` báo thiếu ngăn giỏ là `cartDrawer`.

Ngăn giỏ được seed theo ngôn ngữ của site (`settings.locale`, subtag chính). Kết quả có
`language` — seed đã dùng — và, khi đó là tiếng Anh chỉ vì không có lựa chọn tốt hơn,
`language_note` nói lý do (locale chưa đặt, locale không có seed, hoặc không đọc được settings).

**`relocalize: true`** sửa ngăn giỏ ĐÃ CÓ. Chỉ viết lại các chuỗi `text` / `label` /
`emptyText` KHỚP CHÍNH XÁC với chữ seed của ngôn ngữ khác thành chữ của seed theo locale site
(hai seed được ghép từng node, nên "Checkout" thành "Thanh toán"), giữ nguyên mọi id node và
style; chữ merchant đã sửa được để nguyên. Kết quả liệt kê `changes` (`node_id`, `key`,
`from`, `to`) và `language`. Nó ghi qua lần lưu của TRANG ĐANG MỞ — API overlays không có
đường ghi document (`PATCH /overlays/{id}` bỏ qua nó) — nên chạy thật cần đang mở một trang
của site. `sb_review` báo ngăn giỏ này là `cartDrawerLanguage`. Cùng lượt đó, thumbnail của dòng
sản phẩm bị seed thành gallery (không có `layout`, hoặc `bottom`) được chuyển về một ảnh và liệt kê
trong `thumbnails`; `sb_review` báo lỗi này là `cartDrawerThumbnail`.

### `action: "overlay_attach"`

Đặt một pop-up lên trang đang mở (`kind: "popup"`), hoặc trỏ một `list-dataset` tới panel xem
nhanh (`kind: "quickview"` kèm `list_id`). Không truyền `overlay_id` thì overlay được tạo
trước từ seed của chính nền tảng — `CreateOverlayInput.document` là bắt buộc, và một pop-up
rỗng là một hình chữ nhật trắng không ai tắt được.

**PHẢI ĐỌC LẠI TRANG SAU KHI GẮN, và đó là toàn bộ lý do thứ này phải là một tool.** Một
pop-up tới được trang qua một cạnh (`page_overlay_refs`) mà lệnh lưu trang thường không ghi
được: lệnh lưu SUY RA tập cạnh từ tài liệu ĐÃ COMPOSE, còn pop-up thì chưa có trong tài liệu
đó cho tới khi thứ khác đặt nó vào. Việc gắn là một lệnh riêng để phá vòng lặp ấy — và chừng
nào composer chưa đặt panel vào tài liệu mà phiên này đang giữ, **lần lưu kế tiếp sẽ suy ra
tập cạnh không có nó và gỡ luôn phần vừa gắn**, với 200 ở mọi bước.

Nên với một pop-up:

1. **Lưu** trang như nó đang có — cạnh không gắn được vào một bản nháp chưa lưu, và lần đọc
   lại phải trả về đúng việc của tác giả chứ không phải một bản cũ hơn.
2. **Tạo** pop-up, nếu người gọi không nêu tên cái nào.
3. **Gắn** — `POST /overlays/{id}/pages/{pageId}`, chính là cạnh đó.
4. **Đọc lại** trang.
5. Tìm node đã compose, đóng dấu `specials.overlayId`, và trả về id của nó.

Quick view thì tới trang qua config của chính LIST, và không bao giờ được có cạnh: một cạnh
sẽ khiến bước compose nối panel vào ROOT, đặt một bản `position: static` của nó dưới footer
của mọi trang dùng nó. Nên vũ điệu ngắn hơn — tạo panel nếu cần, ghi `config.quickviewId` lên
list rồi lưu trong cùng một lệnh, sau đó đọc lại để composer trộn master vào.

**Khoá config đó được ghi ở BASE, không điều kiện.** `nodeQuickviewChoice`
(`server/internal/page/quickview.go`) decode thẳng map `config` thô của node, không merge
theo breakpoint, cả khi quyết định lấy master nào lẫn khi compose chúng vào — nên một lựa
chọn ghi vào ô breakpoint là vô hình với compose và panel không bao giờ được trộn vào, ở mọi
môi trường, luôn luôn. `BASE_ONLY_CONFIG` không nêu khoá này; đó là một lỗ hổng trong sổ của
nền tảng chứ không phải một sự thật về khoá.

**Đã gắn rồi thì không làm gì**, đúng như cách kiểm tra của chính editor. Một pop-up đã
compose sẵn trên trang này — hoặc một list vừa đã trỏ tới overlay này VỪA đã có panel đã
compose — trả về `already_attached` và không ghi gì. Ghi lại không sai, chỉ phí: nó làm xê
dịch hàng rào revision của master dùng chung cho một mối nối đã có sẵn.

`kind: "quickview"` từ chối một `list_id` không phải `list-dataset`, có nêu nó là gì.

**Dry run** trả về `plan` đã sắp thứ tự (qua `redact()`) và `would_create` khi không có
`overlay_id`. **Khi chạy thật** trả về `kind`, `overlay_id`, có `created` hay không, và
`node_id` — node đã compose trên trang này, cũng là thứ `sb_set` sẽ tạo kiểu sau đó. Một lệnh
ghi đã xong mà lần đọc lại không thấy panel thì báo lỗi chứ không báo thành công.

### `action: "app"`

Cài một app dựng sẵn của nền tảng — `mail`, `multilingual`, `agent`, `chat`, `booking`,
`loyalty`, `payments`, `courses` — và tạo những trang nó cần mà việc cài không tạo.

`POST /api/sites/{siteId}/builtin-apps/{key}` BẬT app lên rồi dừng ở đó. Nó là một sự thật
("cửa hàng này đã bật Courses"), không phải một trình dựng trang — nên người cài `courses`,
soạn chương trình học rồi publish sẽ nhận **404 ở chính địa chỉ của khoá học**, vì
`/courses/{slug}` phân giải qua DEFAULT TEMPLATE của page type `course`, và không chỗ nào
nói ra cái trang lẽ ra phải dựng trước.

`scaffoldAppPages` (`editor/src/features/builtinapps/pageScaffold.ts`) là câu trả lời của
chính nền tảng, chạy ngay sau một lần cài thành công, còn `APP_SCAFFOLDS` là bản sao được
sinh ra của server này. **Hôm nay chỉ `courses` có scaffold** — bốn trang: template `course`,
`/courses`, `/learn` và `/my-courses`. Mọi key khác cài xong là hết việc, và kết quả nói đúng
như vậy.

**Trang không có slug được đối chiếu theo TYPE, và đó chính là trang chữa cái 404.**
`isPresent`, chép từ editor: một trang có `slug` khác rỗng là đã có nếu site có SLUG đó, bất
kể type; một trang có slug RỖNG là một TEMPLATE — tới bằng URL của entity chứ không có địa
chỉ riêng — nên coi là đã có nếu site có BẤT KỲ trang nào thuộc TYPE đó, vì cái thứ hai chỉ
nằm im sau cái thứ nhất và không ai tới được. Danh sách được kiểm lại khi nó dài thêm, nếu
không hai trang scaffold có thể cùng thấy "chưa có trang nào thuộc type này" đúng trên cùng
một danh sách cũ và cùng được tạo.

**`slug` chỉ được gửi khi khác rỗng.** Gửi `''` là bảo server chiếm lấy slug rỗng, không phải
điều một slug rỗng muốn nói ở đây.

**Một trang hỏng không bao giờ huỷ những trang còn lại.** App đã cài xong trước khi tới bước
tạo trang, nên ném lỗi ở một trang là báo hỏng một lần cài thật ra đã thành công. Trang bị từ
chối nằm trong `failed` kèm lý do, những trang khác vẫn chạy, và cả lệnh gọi lại được an
toàn: cài lần hai là no-op, còn trang đã có thì bị bỏ qua.

Các trang scaffold được đặt tên theo `language`, mặc định `vi`.

**Dry run** đọc danh sách trang — lệnh duy nhất nó gọi — để kế hoạch nói được trang nào đã có
thay vì đoán, rồi trả về `plan` đã sắp thứ tự cùng `present`. **Khi chạy thật** trả về
`installed`, `created`, `present` và `failed` nếu có.

### `action: "global_attach"` / `action: "global_detach"`

Đặt một section dùng chung ĐÃ CÓ lên trang đang mở, hoặc gỡ nó ra. `global_id` gọi tên
master; nếu bỏ trống khi attach, lời từ chối sẽ liệt kê những cái site này có.

**`action:"chrome"` là công cụ sai cho việc này và sẽ đặt hai header lên site.** Cái đó TẠO
một master từ những trang site đã có, đúng cho một site chưa dùng chung gì. Trường hợp thông
thường là site đã có header và trang mới nhất không mang nó — đo trên một storefront thật,
bảy trong hai mươi tư trang không mang cả header lẫn footer trong khi cả hai master đều tồn
tại — và trước action này thì không có công cụ nào cho việc đó.

**Con dấu không bao giờ là thứ người gọi được viết.** Một trang THAM CHIẾU master bằng
`specials.globalRef` + `globalKind`; server compose master lên trang khi đọc và đóng dấu kết
quả là `specials.globalId`. Viết con dấu đã compose làm lần lưu kế tiếp DECOMPOSE node đó đè
lên master và làm rỗng nó cho mọi trang đang mang — bốn trang đã trắng ở đây trước khi
`sb_add` và `sb_set` học cách từ chối, và viết tay tham chiếu là cách duy nhất để gắn. Nên
tham chiếu được viết bởi đoạn mã biết con dấu nào là con dấu nào, còn người gọi không bao
giờ chạm tới con dấu.

Vị trí cũng không phải lựa chọn: header vào ĐẦU và footer vào CUỐI, vì compose biến tham
chiếu thành một band thật và các con của ROOT phải đọc được thành `[header*][middle*][footer*]`
nếu không nền tảng từ chối mọi lần lưu.

**VÀ NỀN TẢNG GHI NHẬN CẠNH THAM CHIẾU CHỈ TỪ CON DẤU ĐÃ COMPOSE, nên gắn cần HAI lần lưu.**
`Decompose` (`server/internal/page/decompose.go:312`) dựng danh sách `GlobalWrite` từ các
node mang `globalId`; node mang `globalRef` — dạng LƯU TRỮ, và là dạng duy nhất client được
viết — rơi vào nhánh `if !stamped { continue }` và không sinh ra write nào.
`SaveDraftComposed` sau đó gọi `SetPageRefs(siteID, pageID, refIDs)` với danh sách không có
nó, mà `SetPageRefs` THAY THẾ toàn bộ tập tham chiếu của trang.

Nên cắm một tham chiếu rồi lưu một lần để lại một trang compose section hoàn toàn đúng ở mọi
lần đọc — Compose phân giải `globalRef` bình thường — trong khi `page_global_refs` không hề
biết. Cái giá là `usageCount` và `GET /global-sections/{id}/pages`, tức danh sách hộp thoại
XOÁ hiển thị: một master báo là đang được 17 trang dùng, bị xoá, và trang thứ 18 trắng. ĐO
ĐƯỢC: gắn header dùng chung vào một trang để `usageCount` nguyên 17 và trang không có trong
danh sách tham chiếu; đọc lại rồi lưu tài liệu đã compose trở lại đưa nó lên 18 và trang xuất
hiện.

`PageSession.recompose` là vòng đi-về đó, và `action:"chrome"` cùng phần gắn chrome của
`sb_page_create` giờ cũng làm — thiếu nó thì mọi trang chúng chạm đều mang chrome của site mà
không trang nào được đếm là có. Nó từ chối chạy khi lần đọc trả về RỖNG, vì lý do `save()`
cũng từ chối: một lần đọc hỏng mở không được phép trở thành một lần ghi làm rỗng trang.

Cả hai action đều báo `pages_referencing` đọc từ nền tảng SAU khi ghi, nên đó là câu trả lời
của chính site chứ không phải ý kiến thứ hai tính ở đây. Gỡ ra không đụng tới master — nó là
bản ghi riêng, còn thứ nằm trong tài liệu trang là một phép compose server thực hiện lúc đọc.

---

### `action: "global_promote"` / `action: "template_save"`

"Set as Global" và "Lưu làm mẫu" của editor, áp cho một section (`node_id`, con trực tiếp
của ROOT và không phải overlay) đang có trên trang đang mở.

`global_promote` lưu section cùng toàn bộ cây con của nó, kể cả satellite, thành một master
MỚI (`global_kind`: `header`, `footer` hoặc `custom`, mặc định `custom`; `name` không bắt
buộc). Trong cùng một lô patch, nó thay section trên trang bằng một `globalRef` trỏ tới
master đó, nên không lần lưu nào giữ trang mà thiếu section. Header được chuyển lên đầu,
footer xuống cuối (luật band); `custom` giữ nguyên vị trí. Sau đó trang được lưu thêm một
lần nữa, cùng lý do attach phải lưu hai lần. Header hoặc footer thứ hai sẽ bị từ chối, kèm
lời chỉ sang `global_attach`. Đặt master mới lên các trang khác bằng `global_attach`.

`template_save` lưu section thành section template trong thư viện riêng của site (bắt buộc
có `name`, không đưa lên gallery của nền tảng). Trang giữ nguyên, và `sb_template_use` đặt
một bản sao. Có `template_id` thì nó GHI ĐÈ nội dung của template đó. Đây là chế độ sửa
template của editor, dùng được với toàn bộ công cụ: đặt template bằng `sb_template_use`, sửa
trên trang, rồi lưu ngược lại. Lệnh ghi được rào theo `rev` của template, nên nếu ai đó đã lưu
một chỉnh sửa ở giữa thì lệnh bị từ chối. Chỉ ghi đè được template của chính site. Những trang
đã đặt template trước đó giữ nguyên bản sao của chúng.

**Cả hai đều từ chối một cây con mang bất kỳ con dấu `globalId`, `globalRef`, `overlayId`
hay app-block nào.** Con dấu bị chép vào một document được lưu chính là cách các trang bị
trắng: lần lưu kế tiếp decompose đè lên bản gốc.

## `sb_page_state`

| Tham số | Kiểu | Ghi chú |
| --- | --- | --- |
| `site_id` | string? | Mặc định `SB_SITE` |
| `page_id` | string? | Mặc định trang đang mở |

**Một trang là BA tài liệu, và mọi trượt câm ở đây đều là hỏi về cái này trong khi cái khác
trả lời:**

| | đọc |
| --- | --- |
| CANVAS editor | bản NHÁP — `GET /pages/{id}/source` |
| STOREFRONT | dòng PUBLISHED, biên dịch lúc publish |
| phiên này | bản sao của nó, đọc một lần rồi sửa từ đó |

"Bản live có dữ liệu mà canvas trắng" chính là hình dạng công cụ này sinh ra để trả lời, và
**đó không phải cache**. Bản nháp đã bị làm rỗng trong khi dòng published vẫn giữ bản tốt.
Repo này có ca đã đo: một product template 24 node đọc về rỗng và bị lưu rỗng; bản published
không hề hấn nên cả 19 trang sản phẩm vẫn hiển thị; không ai thấy cho tới khi có người mở
editor.

**Phán quyết canvas MÔ PHỎNG chính cổng kiểm của editor** thay vì mô tả nó, vì luật chỉ có ba
dòng và không gì khác trả lời được (`editor/src/stores/node.ts`, `hydrate`):

```ts
const nodes = doc?.nodes ?? {};
const rootId = doc?.root_node_id ?? '';
if (!rootId || !nodes[rootId]) { this.seedRoot(opts?.pageId); return; }
```

Tài liệu trượt cổng này bị THAY LẶNG LẼ bằng một ROOT rỗng — canvas trắng, không một dòng
log — và lần lưu kế tiếp của editor ghi cái rỗng đó xuống. Renderer Go không có cổng nào như
vậy, và đó đúng là cách hai bản sao tách nhau ra. Đọc trên tài liệu THÔ, không bao giờ trên
`PageDoc`: `PageDoc.from` sửa alias `rootId` trong bộ nhớ, còn editor đọc đúng byte đã lưu.

Ba phán quyết, và cách chữa khác nhau:

(Và một cảnh báo cho canvas KHÔNG trắng: root không phải `ROOT` — `sppro_1`, `rt_<hex>` từ
seed cũ — qua được cổng này, nhưng editor build trước web_builder `7322af49a` vẽ nó trắng và
có thể tự lưu trang thành rỗng. `canvas.minted_root` nêu tên nó và `canvas.warning` chỉ tới
`sb_page_repair`.)

- **alias `rootId`** — chữa được trong một lần lưu, và được gọi tên riêng vì nếu không người
  đọc chẳng hiểu vì sao một tài liệu đầy node lại sắp biến mất. Đây là hình dạng
  `editor/src/element/completionPage.ts:91` từng ship trước `8e40bbab`.
- **root không trỏ tới node nào** — cái nguy hiểm, và lời khuyên đảo ngược: ĐỪNG mở trang này
  trong editor, vì chính lần lưu đó biến mất mát thành vĩnh viễn. Phục hồi từ một version.
- **không có node nào** — bình thường với một trang vừa tạo.

`drift` so `updatedAt` của bản nháp với `publishedAt` của dòng live, chừa một giây dung sai vì
publish ghi dòng của nó sau khi đọc bản nháp. Dòng live MUỘN hơn bản nháp là `in_step` — mọi lần
publish bình thường để lại đúng như vậy; trước đây nó đọc thành `published_ahead` và đổ cho lan truyền
(TTG gap #75). Một lần lan truyền bỏ lại bản nháp được báo từ bộ nhớ của `sb_publish` là `draft_ahead`,
không bao giờ suy từ dấu thời gian.

`recovery` LIỆT KÊ các điểm phục hồi thật thay vì mô tả chúng, rút gọn còn id / nhãn / thời
điểm vì một version của trang hai node đo được 1.690 byte và danh sách hai mươi bản thật là
1,4 MB. Nền tảng giữ các checkpoint autosave, nhưng từ web_builder `e3b2ee056` các lần lưu
của một tác giả trong vòng 5 phút kể từ checkpoint mới nhất GỘP vào đúng dòng đó (nó giữ tài
liệu mới nhất) — nên mười lăm lần lưu nhanh chỉ hiện thành MỘT checkpoint, và thời điểm ngay
trước một lần PUT toàn tài liệu rủi ro chỉ được giữ nếu bạn chụp nó (`sb_page_version`
`"save"`). Restore chỉ đổi bản NHÁP, và nền tảng tự ghi một version `__pre_restore` trước, nên
restore cũng hoàn tác được.

**Trang đã bị xoá** trả 404 cho lần đọc và lưu source; mọi tool trang giờ nói
`page <id> not found on site <site> (deleted, or not this site/key) — sb_page_open another page`
— 404 cũng có thể là sai site id hoặc key thuộc site khác — thay cho câu
trơn `source not found`.

`data` chỉ có khi trang chứa danh sách record: `record_lists` liệt kê `{id, collection,
relation?}` của từng cái. DỮ LIỆU KHÔNG NẰM TRONG TÀI LIỆU — sửa record không đổi bản nháp, không
đổi `drift` và không cần publish trang; storefront thấy record `published: true` mới trong
khoảng ~60 s. Khôi phục dữ liệu là việc của collection (xuất CSV / upsert lại), không phải
version của trang.

`editor_note` nêu mốc thời gian của bản nháp và ý nghĩa của nó: một tab editor mở trước mốc
đó đang giữ bản cũ, vì editor nạp bản nháp một lần và không đọc lại — nên một lần lưu từ đây
là vô hình ở đó cho tới khi tab được tải lại, và lần lưu kế tiếp của tab đó sẽ ghi bản cũ của
nó đè lên bản này.

## `sb_undo`

Khôi phục thứ mà một thao tác ghi đã thay thế: chỉnh sửa trang hoặc tài liệu form qua server này
(`sb_add`, `sb_set`, `sb_remove`, `sb_duplicate`, `sb_move`, `sb_bind`, `sb_event`,
`sb_template_use`, …) hoặc một PUT qua `sb_api_call`. Mỗi lần lưu trang ghi lại tài liệu nó thay
thế, trừ khi lần lưu không đổi gì; dry run không ghi gì. Trang được khôi phục qua đường lưu thông
thường, nên editor đang mở thấy ngay và cơ chế chặn theo revision bản nháp vẫn áp dụng, và sẽ
**bị từ chối** nếu đã có người khác lưu trang kể từ lần lưu gần nhất của process này. Một lần undo
cũng ghi lại thứ nó thay thế, nên ngay sau đó `index: 1` là redo; muốn lùi xa hơn thì chọn index
lớn hơn. Các mục chỉ sống trong process này, tối đa 20; lịch sử của nền tảng
(`GET …/pages/{pageId}/history`) vẫn còn sau khi khởi động lại.

| Tham số | Kiểu | Ghi chú |
| --- | --- | --- |
| `index` | number? | 1 là lần ghi gần nhất. Bỏ trống để **liệt kê** những gì hoàn tác được |
| `all` | boolean? | Liệt kê mục của mọi trang, không chỉ trang đang mở |
| `dry_run` | boolean? | Mặc định **true** |

Mỗi mục trong danh sách mang `tool` và `summary` của việc nó được yêu cầu — `"sb_remove ac_1"`,
`"sb_add flex-section under ROOT"`, `"sb_set bt_1, bt_2"` (id và type, không bao giờ là giá trị)
— bên cạnh operation, path và thời điểm. Danh sách gồm các lần lưu của trang ĐANG MỞ cùng mọi
lần ghi không phải trang; lần lưu của trang khác được đếm thành `other_pages` và hiện khi
`all: true`. Chỉ số giữ nguyên dù có `all` hay không.

Mọi lệnh thay-toàn-bộ-tài-liệu mà server này có thể gửi đều là một chiều: `PUT /settings`
không phải patch, body thiếu trường là xoá cấu hình cửa hàng; `PUT .../forms/{id}/document`
thay toàn bộ trường của trang thanh toán; `PUT .../pages/{id}/source` thay cả trang. Người bán
bấm trong editor thì có undo. Agent thì không có gì, mà một lệnh của nó phá được nhiều hơn.

**VỚI MỘT TRANG, ĐÂY LÀ ĐƯỜNG VỀ THỨ HAI CHỨ KHÔNG PHẢI DUY NHẤT — và trang này đã nói ngược
lại suốt ba giai đoạn.** Nó từng viết "nền tảng không có lịch sử trang, không có version,
không có restore", điều đó đúng với tài liệu OpenAPI và sai với nền tảng: `saveDraftRaw` ghi
các checkpoint tự động (lần lưu của một tác giả trong 5 phút gộp vào một dòng), `SaveVersion` tạo một bản chụp có nhãn, và cả hai
đều khôi phục được. Chúng không có dòng `@Router` nào, nên tới được trình duyệt mà không tới
được gì khác — giờ đã được chú thích và có trên call sheet (`sb_page_version`).
Khi thứ bị hỏng là một trang thì hãy dùng chúng trước: chúng là của chính nền tảng và sống
lâu hơn mọi thứ, còn nhật ký bên dưới nằm trong tiến trình này và chết cùng nó. RESTORE LÀM
ĐỔI BẢN NHÁP, nên nhớ publish sau đó. Xoá một trang thì vẫn là một chiều.

**Vì vậy một PUT sẽ đọc trước khi ghi.** PUT theo định nghĩa là thay thế, nên thứ nó sắp phá
chính là thứ lệnh GET tương ứng trả về — thêm đúng một round trip trên lệnh ghi, không có
trên lệnh đọc và không có trên dry run. Nó im lặng khi thất bại: một undo không chuẩn bị được
thì không được phép chặn lệnh ghi mà người gọi đã yêu cầu, và một PUT dùng để tạo mới thì
chẳng có gì để đọc.

Khi khôi phục, lệnh đi lại qua **đúng operation cũ**, chỉ mang những trường mà handler của
operation đó decode — không phải cả response GET, vốn chứa các cột định danh và cột dẫn xuất
thuộc về nền tảng. Envelope không đồng nhất, nên các tên trường đó được tìm ở tầng trên cùng
trước, rồi mới tìm bên trong một envelope một-khoá nếu tầng trên không có:
`{ document: … }` **chính là** body mà `PUT .../document` cần, còn `{ source: … }` giữ
`document` và `schemaVersion` ở một tầng sâu hơn. Envelope lạ thì không ghi nhận gì, thay vì
đoán.

Một mục bị **xoá ngay sau khi được trả lại**, để undo là một bước lùi chứ không phải vòng lặp
giữa hai trạng thái.

**Nằm trong tiến trình, không nằm trên đĩa**, và giới hạn 20 mục. Server này chỉ giữ tài liệu
và ảnh chụp; một thư mục snapshot là một loại tài sản mới phải sở hữu, kèm câu hỏi về thời
hạn lưu và câu hỏi về riêng tư. Khoảng thời gian thật sự quan trọng là lúc người ta với tay
tới undo — agent phát hiện hỏng hóc ngay trong phiên đã gây ra nó.

Danh sách nói đường dẫn source của trang đang mở một lần (`page_saves`); các dòng của nó chỉ mang
`index`, `at`, `tool` và `summary` (TTG gap #77). Dòng `sb_template_use` nêu template, `sb_duplicate`
sang trang khác nêu trang đích.
