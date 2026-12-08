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

**iyzipico detayları (uygulama sırasında doğrulanmalı):**
- Kimlik doğrulama: `Authorization: IYZWS apiKey:rand:sign` — `sign = base64(HMAC-SHA256(secret, rand + body))`, rand 8+ karakter.
- Akış: 3D Secure ödeme başlatma → banka sayfası → callback URL (`payment/iyzico/callback`) →
  `POST /payment/3dsecure/initialize` sonucu doğrulama → sipariş durumu `CONFIRMED`.
- `locale: tr`, `currency: TRY` (iyzipico Türkiye'de TRY zorunlu), `basketId: orderId`,
  buyer/basketItems profilden doldurulur.
- Webhook/callback doğrulaması + idempotent işleme: mevcut `idempotencyKey` ve outbox desenleri
  yeniden kullanılır; sağlayıcı olay kimliği deterministik event id ile eşlenir.
- İade: `POST /payment/refund` (iyzipico) → mevcut refund durum makinesine bağlanır.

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
