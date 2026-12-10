# Karar Kaydı (ADR)

## 001 — Taban: Delivery Plus (upstream fork, MIT)

**Karar:** [Delivery-Plus0/delivery-plus](https://github.com/Delivery-Plus0/delivery-plus) fork
edilir; `backend/` deposunda `turkey-launch` dalı açılır, upstream `dev` ile senkron devam eder.

**Neden:** Alternatifler (enatega: backend kapalı; OpenEats: JSON dosya depolama, ölçeklenmez;
StackFood/6amMart: ücretli kapalı kaynak) arasında tek tam açık kaynaklı, çoklu restoran +
paylaşılan kurye havuzlu, üretim disiplinli (outbox, CAS, denetim, CI/E2E) seçenek. OwnFleet ise
tek işletmeli (B2B filo) olduğundan pazaryeri hedefine uymaz.

**Sonuç:** Upstream'in açıktaki her şeyi kullanılabilir; kapalı kaynak tek parça admin konsolu
(bizde `admin-app` olarak sıfırdan yazıldı) ve eksik Production 4-9 API'leri kendi işimiz.

## 002 — Admin paneli: sıfırdan, Expo Router web, Türkçe varsayılan

**Karar:** Upstream'in kapalı admin uygulaması yerine kendi panelimiz yazılır; restoran
uygulamasının UI kit'i ve mimari deseni (Expo 57 / RN 0.86 / Expo Router / t('English') →
sözlük) birebir devralınır. Yerel ayar tipi `tr | 'en'`, varsayılan `tr`.

**Neden:** Aynı kit'i kullanan dört uygulama birbirine tutarlı kalır (upstream kit-manifest
disiplini); i18n çekirdeği zaten "İngilizce anahtar + sözlük" olduğundan Türkçe eklemek mekanik.

**Kapsam (v0):** Production 3 API'leriyle çalışan 6 modül — Panel, Restoranlar (+detay, onay/red/
geri al/askı), Kuryeler (kuyruk onay/red), Siparişler, Kişiler, Denetim. Order 360 / canlı
operasyon / finans: upstream Production 4 API'leri gelince (ROADMAP Faz 3).

## 003 — Ödeme: PaymentProvider portu + iyzipico (birincil), PayTR (yedek)

**Karar:** `payment-service` sağlayıcıya `PaymentProvider` portu arkasında bağlanır; üretimde
yalnızca gerçek sağlayıcı çalışır (simülatör kodu `dev`/`test` profiline hapsedilir — "var olan
altyapıdan arındırma" isteği bu şekilde karşılanır: EGP simülasyon yolları ve test kancaları
üretim derlemesinde bulunmaz).

**iyzipico detayları (9 Aralık 2026'da docs.iyzico.com'dan doğrulandı):**
- Kimlik doğrulama (güncel şema — eski `IYZWS apiKey:rand:sign` değil): `Authorization: IYZWSv2
  base64("apiKey:<key>&randomKey:<rnd>&signature:<hex>")`; `hex = HMAC-SHA256(secret, rnd + uriPath +
  body)`; rastgele anahtar ayrıca `x-iyzi-rnd` başlığında. Gövde imzada ham (raw) girer.
- Akış: 3D Secure başlatma (`POST /payment/3dsecure/initialize` → `threeDSHtmlContent`, banka
  ekranı) → callback URL → tamamlama (`POST /payment/3dsecure/auth`) → sipariş `CONFIRMED`.
  Doğrudan pazaryeri ödemesi (`POST /payment/auth`) kart verisi gerektirir; müşteri akışında 3DS zorunlu.
- Pazaryeri: her `basketItems[]` kalemi `subMerchantKey` + `subMerchantPrice` taşır (restoran =
  alt işyeri); yanıt `paymentId`, `fraudStatus`, kalem bazlı `itemTransactions[]` verir.
- `locale: tr`, `currency: TRY` (zorunlu), `basketId: orderId`, buyer TCKN/gsm/ADRES zorunlu alanlar.
- Webhook: `X-IYZ-SIGNATURE-V3` başlığı; `HMAC-SHA256(secret, secret + iyziEventType + paymentId +
  paymentConversationId + status)` hex karşılaştırma (Direct biçimi). "Webhook tek başına gerçek
  kaynağı değildir" — sonuç Payment Query ile teyit edilmeli (mutabakat işi Faz 3).
- İade: kalem bazlı `POST /payment/refund` (`paymentTransactionId`, önerilen) veya ödeme bazlı
  `POST /v2/payment/refund`; "zaten iade" yanıtı idempotent tekrar = başarı sayılır.
- Uygulama (Faz 2.1+2.2, `turkey-launch`): `PaymentProvider` portu + `IyzipicoProvider`
  (çevrimdışı birim testli) + profil seçimi: üretim varsayılanı iyzipico (anahtar + canlı URL
  zorlaması), simülatör yalnız dev/test veya kapalı demo (`PAYMENT_SIMULATOR_IN_PRODUCTION`).

**Neden iyzipico:** Türkiye'de pazaryeri (marketplace/alt üye işyeri) modelini doğal destekleyen
yerleşik PSP; PayTR iframe/iframe-token modeliyle yedek. (Alternatif incelenenler: Stripe —
Türkiye'de yerel acquiring yapmaz.)

**Mevzuat notu:** 3DS zorunlu, KVKK metinleri ve e-arşiv fatura ayrı iş paketidir (ROADMAP Faz 2.5).

## 004 — Para birimi ve saat dilimi

**Karar:** Tüm tutarlar TRY'ye göçer (`Currency = 'TRY'`, EGP yalnız geçiş dönemi okuması için
admin-app biçimleyicisinde kalır); günlük hesaplar `Europe/Istanbul` günüyle yapılır.

**Neden:** Upstream EGP/Kahire sabitleriyle yazılmış (checkout ücreti, "today's orders Cairo day",
ehliyet bitiş kontrolü). Göç, `order/cart/payment` servisleri + tohumlar + `shared` tipinde koordineli
tek dalda yapılır; admin-app `formatMoney` zaten iki para birimini de biçimliyor.

## 005 — Dil stratejisi

**Karar:** Uygulamalarda `t('English key')` → `tr.ts` sözlük deseni; kapsam testi (kayıpsız anahtar
denetimi) her uygulamada çalışır. Backend bildirim/e-posta şablonlarına `tr` eklenir; yeni dil
eklemek isteyenler için sözlük dosyası tek kaynak.

**Neden:** Upstream'in AR/EN mimarisini bozmamak rebase kolaylığı sağlar; Türkçe tam kapsam
testle güvence altında (admin-app'te uygulandı, diğer uygulamalar Faz 4).

## 006 — Teslimat bölgeleri modeli (Faz 5.1)

**Karar:** Bölge = daire (merkez enlem/boylam + 0.1–30 km yarıçap), kendi TRY teslimat ücretiyle
(0–500 TRY). Restoran ≥1 bölgeye atanmışsa **yalnızca o bölgelerin içinde görünür ve teslim
yapar** (bölge kuralı yarıçap kuralının yerini alır); atanmamış restoran mevcut yarıçap kuralında
kalır. Ücret: sipariş anında müşterinin teslim noktasını örten **en yakın etkin bölge** çözülür,
`deliveryFee` + `deliveryZoneId/Name/Fee` siparişe snapshot olarak yazılır; nokta hiçbir bölgede
değilse platform sabit ücreti (DELIVERY_FEE) uygulanır. Kurye/platform payı bölge ücreti üzerinden
aynı yüzdelerle bölünür. Bölge silinemez — önce atamalar temizlenir (409); duraklatma (isActive=false)
görünürlüğü korur ama ücret katkısını kapatır.

**Neden daire, poligon değil:** PostGIS yok; haversine altyapısı (SQL + shared) hazır ve test edilebilir.
Yemeksepeti modelinin pratik karşılığı semt ölçeğinde dairedir. Admin API: `/api/admin/zones`
CRUD (ops.read/ops.act, denetimli) + `PUT /api/admin/restaurants/:id/zones` (tümünü değiştir;
boş liste = yarıçapa dönüş). Fiyat tutarlılığı: quote, order ve public liste aynı kuralı `GET
/internal/zones/at-point` (HMAC imzalı, yalnız servisler) üzerinden okur — quote ile sipariş
asla ayrışamaz. Uygulamalarda: admin-app Bölgeler modülü (Faz 5.1), customer-app kart etiketi
("{fee} TRY teslimat ücretiyle") + quote'a teslim noktası.

## 007 — Çalışma saatleri modeli (Faz 5.2)

**Karar:** Haftalık çalışma saatleri restoran başına, gün başına tek satır (`restaurant_working_hours`,
migration 011): gün (0=Pzt…6=Paz), `opens`/`closes` "HH:mm" **İstanbul duvar saatiyle** (DECISIONS 004;
Türkiye 2016'dan beri DST yok → UTC+3 sabit), `isOpen` bayrağı. `closes < opens` = gece vardiyası
(ertesi güne sarkar); `opens == closes` = 24 saat. Tüm hafta kapalı gönderilebilir ("hiç açılmaz").
Sahibi API: `GET/PUT /api/restaurants/:id/working-hours` (PUT haftanın tamamını değiştirir, 7 satır).

**Açıklık kuralı:** saatler tanımlıysa saat kazanır; tanımsızsa mevcut status bayrağı (OPEN/BUSY/CLOSED,
#286) tek başına karar verir (geriye dönük uyumluluk — eski klon/karşı taraf bozulmaz). Kural
`shared isOpenNow`'da tek yerde uygulanır (12 birim testi); public liste/detay `isOpenNow` döner,
order-service kapanışta `409 RestaurantClosed` verir, internal `GET /internal/restaurants/:id/open`
(HMAC) quote/order/listeyi aynı kurala bağlar. Zaman dilimi: platform tek iş saat dilimi kullanır
(İstanbul) — restoran bazlı dilim yok; Türkiye içi tek dilim varsayımı DECISIONS 004 ile tutarlı.

## 008 — Pazaryeri komisyon modeli (Faz 5.4)

**Karar:** Komisyon oranı restoran başına yönetilir: `restaurants.commissionRate` (real,
0–0.25 CHECK; NULL = platform varsayılanı `PAYMENT_COMMISSION_RATE`, bugün %10). Personel
`PATCH /admin/restaurants/:id/commission-rate` ile ayarlar/kaldırır (ops.act, gerekçeli,
denetimli — delivery-radius deseni). Sahibi oranı görmez; oran platform-taraflı bir
pazarlık sonucudur.

**Snapshot zinciri (oran değişikliği hiçbir zaman geçmişi yeniden yazmaz):**
1. payment-service 3DS başlatırken **etkin oranı** okur (restoran override'ı >
   varsayılan; internal `GET /internal/restaurants/:id/commission-rate`, SYSTEM token,
   fail-closed) ve `payments.commissionRate` + `payments.subMerchantPrice` olarak dondurur
   (migration 009; ilk yazma kazanır — tekrar fiyatlamaz).
2. `payment.completed` olayı snapshot'ı taşır (opsiyonel alanlar; eski olaylar taşımaz).
3. order-service COMPLETED aboneliğinde `orders.commissionRate/commissionAmount` yazar
   (migration 011; COALESCE ile ilk yazma kazanır). commission-daily artık gerçek komisyonu
   toplar (`COALESCE(commissionAmount, platformFeeShare)` — 5.4 öncesi satırlar teslimat
   ücreti payına geri düşer).

**Görünürlük:** admin-app restoran detayında komisyon kartı (%0–25, gerekçe dialog'u);
restaurant-app mutfak panosunda "Bugün net" KPI'sı (todaySummary: commission + netRevenue;
5.4 öncesi ödemelerde 0.00). Sahibi oranı görmez ama net cirosunu görür.

**Bilinçli dışlananlar:** restoran bazlı zaman dilimi/oran takvimi (pilot gereksizi);
sahibine oran gösterimi (pazarlık sızıntısı riski); iyzico sub-merchant ücret kalemlerinin
platform komisyonundan ayrı modellenmesi (PSP faturası maliyet kalemi — DECISIONS 009'a
ertelenir).

## 009 — Push bildirimleri (Faz 5.5, #229)

**Karar:** Bildirim iki kanallı: uygulama içi satır (mevcut `notifications` tablosu) + en iyi
çaba push. Push, Expo push servisi üzerinden gider; kanal bir PORT'tur (#223 PaymentProvider
deseni): `PUSH_PROVIDER=expo|simulator` (varsayılan simulator — canlıda Expo projesinin
kimlikleri oturunca `expo`'ya geçilir).

**Cihaz modeli:** `device_tokens` (userId, token UNIQUE, platform, lastSeenAt). Token tek bir
kurulumu adlandırır — aynı cihazda yeni giriş, satırı yeni kullanıcıya taşır (upsert).
`POST /notifications/devices` kaydeder (izin + token cihazdan; JWT'li), `DELETE` çıkışta
siler. `DeviceNotRegistered` kararı (uygulama silindi) token'ı tembelce düşürür.

**Dağıtım kuralı:** push, kayıtlı bildirimin SONRASI gelir (kayıt satırı esas kayıttır);
başarısızlık olayı bozmaz. Uygulama içi kanal hiç değişmedi — push yalnızca teslim kanalıdır.

**Yeni sipariş (pazaryerinde kritik):** `order.created` → restaurant-service internal HMAC
`GET :id/owner` → sahibine NEW_ORDER ('Yeni Sipariş'). Sahip bulunamazsa (404/eski servis)
push yok — asla tahmin yok. Diğer 7 bildirim türü otomatik push olur (aynı dağıtım noktası).

**Bilinçli dışlananlar:** webhook/sunucu tarafı derin bağlantı zenginleştirmesi (pilot sonrası);
kullanıcı başına bildirim tercihi matrisi (pilot öncesi: kanal herkese açık); APNs/FCM'e doğrudan
gitmek (Expo push servisi yeterli — iki platform tek kanal).
