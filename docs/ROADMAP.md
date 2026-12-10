# Delivery Plus Türkiye — Yol Haritası

Hedef: Delivery Plus platformunu (upstream: [Delivery-Plus0/delivery-plus](https://github.com/Delivery-Plus0/delivery-plus),
MIT) Türkiye'de bir Yemeksepeti/Getir tarzı pazaryerine dönüştürmek. Depo düzeni:

| Dizin | Ne | Kaynak |
| --- | --- | --- |
| `backend/` | 12 NestJS mikroservisi + gateway; `turkey-launch` dalında Türkiye uyarlaması | upstream klonu + bizim dalımız |
| `admin-app/` | Türkçe-öncelikli personel konsolu (upstream'inki kapalı kaynak olduğundan sıfırdan bizde) | yeni |
| `restaurant-app/`, `customer-app/`, `driver-app/` | Uygulamalar; Türkçe yerelleştirme bekliyor | upstream klonları |
| `docs/` | Bu plan ve kararlar | bizim |

Upstream ile uyum stratejisi: `backend/` kendi dalında (`turkey-launch`) ilerler; upstream
`dev` dalından periyodik rebase/merge alınır. Uygulama klonları önce dokunulmaz kalır, kendi
`turkey-launch` dalları iş başladığında açılır.

## Durum (2026-12-08)

**Bitti (admin-app v0):** Türkçe/İngilizce i18n (Türkçe varsayılan, kapsam testli), personel girişi
(appId: admin, admin-dışı rolü reddet), 6 modüllü konsol: Panel (kuyruk sayaçları), Restoranlar
(kuyruk + filtreler + detay + onay/red/geri al/askı/yeniden aç/telefon göster), Kuryeler (kuyrukta
onay/red + filtreler), Siparişler (durum grupları), Kişiler (rol/durum filtreleri), Denetim kaydı.
Aynı UI kit'i restoran uygulamasından devralır; admin API sözleşmesi `backend/docs/openapi/admin.json`.

## Faz 1 — Backend yerelleştirmesi (EGP → TRY, Kahire → Europe/Istanbul) ✅ 8 Aralık 2026

> **Tamamlandı** — backend fork'unda `turkey-launch` işlemeleri `efd0a14..6625f3e`:
> +90 telefon doğrulaması (TurkishMobile + TCKN sağlaması), shared `Currency=TRY`,
> `Europe/Istanbul` (cairoDate→istanbulDate, SQL AT TIME ZONE), `vkn`/`tradeRegistryNumber`
> (migration 008, telefon kısıtı dahil), bildirim/e-posta varsayılanı tr.
> Doğrulama: tüm birim testler (shared 202 dâhil) + platform e2e'si uçtan uca geçti
> (sipariş→TRY ödeme→teslimat→kazanç→iade→görsel).

1. Para birimi: `order-service` (totalAmount, deliveryFee…), `cart-service` (checkout ücreti),
   `payment-service` (tutarlar) ve tohumlarda (seeds) EGP → TRY. `shared` içinde `Currency` tipi.
2. Saat dilimi: "Cairo day" hesapları (günlük sipariş raporu, ehliyet bitiş kontrolü) → `Europe/Istanbul`.
3. Yer kimlikleri: restoran başvurusundaki Mısır alanları — `taxCardNumber` → VKN/vergi levhası,
   `commercialRegistrationNumber` → ticaret sicil numarası; telefon doğrulaması `EG` öneki → `TR`
   (+90, operatör önekleri 5xx); `StaffUserView` gibi tiplere yansıt.
4. Bildirimler: `notification-service` ileti anahtarlarına `tr` ekle (AR/EN örüntüsü aynı).
5. E-posta (SES AR/EN multipart) şablonlarına TR ekle; varsayılan yerel ayar `tr` yap.

## Faz 2 — Ödeme altyapısı: simülatörden iyzipico'ya (devam ediyor)

> **Faz 2 tamamlandı** — `turkey-launch` işlemeleri `3e559e9` + `af473f0` + `75b1d07`:
> PaymentProvider portu (charge/3DS/iade/webhook) + SimulatedPaymentProvider (test profiline)
> + IyzipicoProvider (IYZWSv2 imzası, pazaryeri kalemleri, X-IYZ-SIGNATURE-V3) + 3DS müşteri
> akışı (`/payments/:id/3ds/initialize` → banka dönüşü `callback`) + webhook ucu (imza doğrulamalı,
> idempotent `payment_webhook_events`) + kullanıcı-servisinde alıcı iç ucu ve profil `city`.
> + alt işyeri kayıtları (`PUT /restaurants/:id/payout-profile` → PSP onboarding → ACTIVE;
> ödeme kalemlerinde subMerchantKey + komisyon sonrası pay, sent bazlı). Duman testi 7 adıma
> çıktı (onboarding → yerleşimli 3DS ödemesi), platform e2e'si geçti. Kalan: canlı PSP
> anahtarlarıyla gerçek ortam testi (production.md dağıtım listesi).

Upstream yol haritasındaki #223 (PaymentProvider portu) + #224 (gerçek sağlayıcı) Türkiye'ye
uyarlanır; ayrıntılı tasarım: [`DECISIONS.md`](./DECISIONS.md) Ödeme bölümü.

1. `payment-service` içinde `PaymentProvider` portu: `createPayment`, `verify3DS/callback`,
   `refund`, `webhook doğrulama`; simülatör `dev/test` dışında tamamen kaldırılır
   ("var olan altyapıdan arındırma" — upstream zaten production'da simülatörü reddediyor).
2. **iyzipago** (birincil): `Authorization: IYZWS <apiKey>:<rand>:<hmac-sha256(secret, rand+body)>`
   imzası; ödeme formu/3D Secure başlatma (`payment/3dsecure/initialize`), callback +
   `POST /payment/iyzico/webhook` mutabakatı; `basketId = orderId`, TRY, alıcı restoran/müşteri
   profillerinden. **PayTR** yedek sağlayıcı (iframe token API'si).
3. Webhook güvenliği: imza doğrulama, tek seferlik işleme (idempotent event id — mevcut outbox
   altyapısıyla aynı desen), DLQ'ya düşen olaylar için yönetim ekranı (Faz 3).
4. İade kuralları mevcut `payment-service` durum makinesine bağlanır (compare-and-set korunur).
5. **Mevzuat**: 3D Secure zorunlu (kart dahil harcamalar), KVKK aydınlatma metni, e-arşiv fatura
   entegrasyonu için ayrı iş paketi (İzibiz/Paraşüt gibi bir sağlayıcı — pilot dışı bırakılabilir).

> **Faz 3 TAMAMLANDI** (3.1–3.6) — işlemeler `d1cfe3d` + `750e7de` + Faz 3.3-3.6: Order 360 (`order_status_history`
> göçü, aktörlü çizelge, destek aksiyonları iptal/iade/yeniden dağıt/not — hepsi `support.act` +
> gerekçeli + denetimli; delivery'de requeue iç ucu; payment admin uzayı; panelde `order/[id]`
> detay ekranı) + canlı operasyon panosu (`GET /admin/deliveries/ops/board`, `ops.read`: dikkat
> kuyrukları + eşik bayrakları, yol, mutfak, çevrimiçi kuryeler, canlı konumlar — panelde
> Operasyonlar sekmesi, SVG konum haritası, 10 sn yenileme). Tam e2e + duman yeniden geçti.

## Faz 3 — Admin paneli derinleştirme

Upstream Production 4 API'leri backend'e eklendikçe panele bağlanır (backend işi + panel işi):

1. ~~**Order 360** (#217): sipariş zaman çizelgesi (`order_status_history`), destek aksiyonları
   (#219: iptal/iade/yeniden dağıt/not) → panelde sipariş detay ekranı.~~ ✅ d1cfe3d
2. ~~**Canlı operasyon panosu** (#218): dikkat kuyrukları, takılan siparişler, çevrimiçi kuryeler,
   canlı harita (Leaflet — kurye konumları tracking-service'te var).~~ ✅ 750e7de
3. ~~**Finans görünümleri** (#220): günlük dökümler (ciro/komisyon/kurye ödemeleri/iadeler),
   CSV dışa aktarma.~~ ✅ Faz 3.3
4a. ~~**Restoran yönetimi derinleştirmesi** (#307): `PATCH /admin/restaurants/:id/delivery-radius`
   (ops.act, denetimli, 0,01–50 km/null), `GET /admin/orders/restaurant-stats/:restaurantId`
   (7 günlük İstanbul günü satırları + ortalama hazırlama süresi; ciro sipariş günü bazlı etiketiyle),
   `GET/PATCH /admin/menu/...` (okuma + stokta/dışı kolu, denetimli). Panelde restoran detayına
   üç bölüm: Son 7 gün, Teslimat yarıçapı, Menü gezgini. Bildirim anahtarı eksik olduğundan
   sahibe uygulum içi haber yok — yalnızca denetim kaydı (bilinçli tercih, not düşüldü).~~ ✅ Faz 3.4
4b. ~~**Personel yönetimi derinleştirmesi** (#216, Faz 3.5): davet yanıtı artık kopyalanabilir
   `invitationLink` de taşıyor (e-posta gitmeye devam eder); `GET /admin/auth/staff/invitations`
   bekleyen davetleri listeler (kabul/timeline dışı olanlar). Panelde yeni Personel sekmesi: liste +
   izin düzenleyici (rol şablonları ön doldurma + izin çipleri) + devre dışı/geri aç + davet formu
   (linki paylaş) + bekleyen davetler. Denetim ekranına filtreler (tür çipleri + eylem/aktör/hedef).
   Kapsam notu: davet iptal ucu bilinçli olarak yapılmadı (48 saatlik doğal süre sonu var).~~ ✅ Faz 3.5
3. **Finans görünümleri** (#220): günlük dökümler, iadeler, kurye hesap defterleri, CSV dışa aktarma.
4. ~~**Restoran yönetimi** (#307): yarıçap ayarı, istatistikler, menü gezgini.~~ ✅ Faz 3.4
5. ~~**Personel yönetimi** (#216): davet akışı, izin değişiklikleri, denetim görüntüleyici.~~ ✅ Faz 3.5
6. ~~**Sürücü belge görüntüleyici** (`POST /drivers/:id/documents/{type}/read-url`): panelde
   sürücü satırı artık tam sayfa açılır (order/restaurant deseni): kimlik/araç/ruhsat süreleri,
   defter bakiyesi ve puanı, başvuru durumu + son inceleme; belgeler kartı her yüklü belgeyi
   (tür · sürüm · içerik türü) düğme olarak listeler — dokununca 5 dakikalık okuma bağlantısı
   tarayıcıda açılır, "her görüntüleme kayıt altındadır" notuyla. Eksik belgeler ayrıca belirtilir.
   e2e'de mutlu yol: ikinci bir driver-service örneği (`:3014`, `DRIVER_AUTO_VERIFY=false`, aynı
   DB + kova) üzerinden draft başvuru → presigned yükleme → onay → okuma URL'si geri alınan baytlar
   bire bir doğrulanır.~~ ✅ Faz 3.6

## Faz 4 — Uygulamaların Türkçeleştirilmesi

Her uygulama kendi upstream deposundan fork'lanır ve kendi `turkey-launch` dalında ilerler: i18n
çekirdeğine `tr` yerel ayarı (çekirdek `src/i18n/core.ts` ar/en yerine tr/en), dil değiştiricide
Türkçe, para birimi biçimleme (₺), telefon kalıpları (+90), Readex Pro'ya Türkçe glif kontrolü
(Latince kümede sorun yok).

1. ~~**customer-app**~~ ✅ Faz 4.1 — fork `aliyuzerler/delivery-plus-customer-app`, dal
   `turkey-launch`, işleme `0f4e4ac`: çekirdek tr/en (Türkçe 2 formlu çoğul, ar'ın 6 CLDR formu
   yerine; tr-TR Intl; LTR — yeniden başlatma isteyen RTL mantığı kaldırıldı; İngilizce olmayan
   cihaz Türkçe başlar), uygulama + kit dizeleri Türkçe (kapsam testi her `t()`/`tn()` için Türkçe
   girdi ve yer tutucu eşleşmesi istiyor), TRY/₺ (`19,98 ₺` tr, `₺19.98` en), +90 telefon
   (backend'in `normalizeTurkishMobile` kural tablosunun kopyası; `+90 532 123 45 67` gruplama),
   `orders.ts`'te EGP kalmış → TRY, Readex Pro'nun 6 ağırlığında tüm Türkçe glifler fontTools ile
   doğrulandı (ek font gerekmez), UI kit manifest'i yeniden üretildi (57 dosya, `kit:check` yeşil).
   273/273 test.
2. ~~**driver-app**~~ ✅ Faz 4.2 — fork `aliyuzerler/delivery-plus-driver-app`, dal
   `turkey-launch` (taban upstream `dev` 19163c2), işleme `ad4e84c`: customer-app'le aynı
   çekirdek/kıt değişiklikleri (16 paylaşılan kit dosyası iki uygulamada bayt-aynı çıkınca
   yama doğrudan taşındı), kurye dizeleri Türkçe (iş akışı, başvuru, cüzdan), TRY/₺, +90,
   ayrıca driver-app'e özgü: ulusal kimlik 14 haneli Mısır kimliğinden **11 haneli TCKN**'ye
   taşındı (backend'in `isValidTurkishNationalId` checksum algoritması birebir), `cairoToday`
   → `istanbulToday` (Europe/Istanbul). 175/175 test, tsc temiz, kit:check yeşil (57 dosya).
3. ~~**restaurant-app**~~ ✅ Faz 4.3 — fork `aliyuzerler/delivery-plus-restaurant-app`, dal
   `turkey-launch` (taban upstream `dev` d9c6067), işleme `b38b342`: customer/driver-app'le aynı
   çekirdek/kıt değişiklikleri (16 paylaşılan kit dosyası yine bayt-aynı çıktı, yama doğrudan
   taşındı), restoran dizeleri Türkçe (sipariş panosu, menü düzenleyici, kurulum sihirbazı).
   Backend migration 008'in alan adlarını izledi: `commercialRegistrationNumber`/`taxCardNumber`
   → **`tradeRegistryNumber`/`vkn`**; doğrulama restaurant-service DTO'suyla birebir (vkn 10 hane
   VKN ya da münferit TCKN 11 hane; sicil no rakamla başlar, rakam/boşluk/tire, 4–20). Etiketler
   Türkçe mevzuat dili: ticaret sicil numarası, vergi kimlik numarası (VKN). Fiyatlar TRY
   (`Price (TRY)`, `TodaySummary.currency 'TRY'`, tr-TR gruplama "100.000 ₺"), telefonlar +90,
   harita merkezi Kahire yerine İstanbul, test verileri İstanbul Mutfağı A.Ş. / +905321234567.
   152/152 test, tsc temiz, Readex Pro 6/6 glif, kit:check yeşil (57 dosya).

## Faz 5 — Pazaryeri açıkları

Upstream'de olmayan ama pazaryeri için gerekenler (kendi issue'larımız):

1. ~~Teslimat bölgeleri (M2 #209 sadece yarıçap): bölge bazlı görünürlük + bölge bazlı teslimat ücreti.~~
   ✅ Faz 5.1 — backend (zone CRUD + atama + bölge ücretli quote/order + `/internal/zones/at-point`),
   admin-app Bölgeler modülü, customer-app ücret gösterimi; tasarım DECISIONS 006.
2. ~~Restoran çalışma saatleri (restaurant-app'te bile yok).~~
   ✅ Faz 5.2 — shared isOpenNow (İstanbul saati) + owner GET/PUT /restaurants/:id/working-hours +
   internal :id/open + order kapısı (409 RestaurantClosed) + restaurant-app editörü + customer-app
   rozeti; tasarım DECISIONS 007.
3. ~~Menü düzenleme arayüzü (restaurant-app eksikliği)~~ ✅ Faz 4.3'te zaten tamamlandı
   (fiyat/ürün/fotoğraf yönetimi restaurant-app'te var) — bu madde bayattı.
4. ~~Komisyon/pazaryer ücreti modeli (#145'te fee-split altyapısı var: platform/kürü/paylaşımı) —
   pazaryeri ciro modeli buna bağlanır.~~
   ✅ Faz 5.4 — restoran bazlı commissionRate (migration 012) + denetimli admin PATCH +
   internal oran okuma + payment/order snapshot zinciri (migration 009/011) + commission-daily
   gerçek komisyona döndü + admin-app komisyon kartı + restaurant-app "Bugün net" KPI'sı;
   tasarım DECISIONS 008.
5. ~~Push bildirimleri (#229 upstream planında) — Türkiye'de mobil pazaryeri için kritik.~~
   ✅ Faz 5.5 — device_tokens + PushProvider portu (Expo/simulator, #223 deseni) +
   POST/DELETE /notifications/devices + createNotification sonrası best-effort push +
   order.created → sahibine 'Yeni Sipariş' (internal :id/owner, HMAC) + her iki mobil uygulamada
   izin/kayıt/çıkış ömrü ve tıklama yönlendirmesi; tasarım DECISIONS 009.

## Riskler

- Upstream genç (tek geliştiricili, Production 4-9 açık): rebase çatışması riski → küçük,
  odaklı dallarla çalış, upstream ile haftalık senkron.
- 12 servis + Kafka operasyon yükü: `delivery-plus-infra` deposu (Terraform/Ansible/Jenkins)
  referans alınarak Türk sağlayıcısına (ör. kendi VPS/Kubernetes) uyarlanmalı.
- Ödeme: sağlayıcı sözleşmesi + canlı test gerekir; simülatörden geçişte çift çalıştırma
  (feature flag) önerilir.
- KVKK/e-fatura mevzuatı: pilot öncesi hukuk incelemesi.
