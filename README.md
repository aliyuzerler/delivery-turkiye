# Delivery Plus Türkiye

Yemeksepeti/Getir tarzı bir yemek teslimat pazaryerini [Delivery Plus](https://github.com/Delivery-Plus0/delivery-plus)
açık kaynak platformu (MIT) üzerine Türkiye pazarına uyarlayan projenin **kendi yazdığımız** parçası:
Türkçe-öncelikli yönetim paneli ve proje planı.

## Bu depoda ne var?

| Yol | İçerik |
| --- | --- |
| [`admin-app/`](./admin-app) | Türkçe yönetim paneli (Expo 57 / React Native 0.86 / Expo Router, web öncelikli) — personel girişi, onay kuyrukları, siparişler, kişiler, denetim kaydı |
| [`docs/ROADMAP.md`](./docs/ROADMAP.md) | 5 fazlı yol haritası (yerelleştirme, ödeme, panel derinleştirme, uygulamalar, pazaryeri açıkları) |
| [`docs/DECISIONS.md`](./docs/DECISIONS.md) | Karar kayıtları: taban seçimi, iyzipico ödeme tasarımı, TRY/saat dilimi, dil stratejisi |

## Proje bütünü

Bu depo, projenin bizim yazdığımız kısmını içerir. Platformun geri kalanı şurada yaşar:

- **Backend (12 NestJS mikroservisi):** upstream [`Delivery-Plus0/delivery-plus`](https://github.com/Delivery-Plus0/delivery-plus)'un
  hesabımızdaki fork'u, `turkey-launch` dalında Türkiye uyarlamasıyla.
  Upstream ile senkron: `upstream/dev` → düzenli rebase.
- **İstemci uygulamaları** (müşteri / kurye / restoran): henüz upstream'te olduğu gibi kullanılıyor;
  Türkçeleştirme fazında ([ROADMAP Faz 4](./docs/ROADMAP.md)) fork'lanacak.

## Doğrulama durumu (admin-app v0, 8 Aralık 2026)

- TypeScript tip kontrolü: **sıfır hata**
- Birim testleri: **51/51 geçti** (Türkçe i18n kapsam testi dahil)
- Statik web derlemesi: `npx expo export --platform web` — tüm rotalar üretildi

## Hızlı başlangıç

```bash
cd admin-app
npm install
cp .env.example .env   # EXPO_PUBLIC_API_BASE_URL=<gateway adresi>
npm run web
```

Backend'i ayağa kaldırmak için [admin-app/README.md](./admin-app/README.md) içindeki Compose
yönergelerine ve upstream dokümanlarına bakın.

## Lisans

MIT — upstream Delivery Plus ile aynı.
