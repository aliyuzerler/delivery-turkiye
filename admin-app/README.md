<p align="center">
  <img src="./assets/logo-mark.png" alt="Delivery Plus Admin" width="72">
</p>

<h1 align="center">Delivery Plus Admin (Türkiye)</h1>

<p align="center">Türkçe-öncelikli yönetim paneli: restoran ve kurye başvuruları, siparişler, kişiler ve denetim kaydı.</p>

<p align="center">
  <img src="https://img.shields.io/badge/Expo-57-000020?logo=expo&logoColor=white" alt="Expo 57">
  <img src="https://img.shields.io/badge/React%20Native-0.86-20232A?logo=react&logoColor=61DAFB" alt="React Native 0.86">
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Android%20%7C%20iOS%20%7C%20Web-ready-2E7D32" alt="Android, iOS and Web">
</p>

Yemeksepeti/Getir tarzı platformun personel konsolu. [delivery-plus](https://github.com/Delivery-Plus0/delivery-plus)
backend'inin Production 3 admin API'sine (`docs/openapi/admin.json`) karşı çalışır; upstream'ın kapalı
kaynak konsolunun yerine sıfırdan yazılmıştır ve **Türkçe varsayılan** dildir (İngilizce ikincil).

## Modüller (v0)

| Modül | Ne yapar | API |
| --- | --- | --- |
| **Panel** | Bekleyen başvuru sayıları, platform büyüklüğü, kuyruk kısayolu | kuyruk/liste uçları |
| **Restoranlar** | Onay kuyruğu + tüm listeler (durum/onay filtreleri, isim arama), kart tıklayınca detay | `GET /api/admin/restaurants*` |
| **Restoran detayı** | Başvuru bilgileri, bugünün siparişi, menü sayıları, inceleme geçmişi; onayla / reddet (notla) / geri al / askıya al / yeniden aç / telefonu göster (denetimli) | `POST …/review`, `…/suspend`, `…/reveal` … |
| **Kuryeler** | Başvuru kuyruğunda onayla/reddet (sürücü enum'u `VERIFIED`), doğrulama filtreleri, ehliyet bitişi | `GET/POST /api/admin/drivers*` |
| **Siparişler** | Durum gruplarına göre liste (aktif/tamamlanan/iptal), tutarlar (₺) | `GET /api/admin/orders` |
| **Kişiler** | Profil dizini, rol ve durum filtreleri; kişisel veri maskeli | `GET /api/admin/users` |
| **Denetim kaydı** | Personel işlemlerinin değiştirilemez günlüğü (kim, ne, neden) | `GET /api/admin/audit` |

## Çalıştırma

```bash
npm install
cp .env.example .env         # EXPO_PUBLIC_API_BASE_URL=http://localhost:3000
npm run web                  # geliştirme
npx expo export --platform web   # statik derleme
npm test                     # vitest (birim testleri + Türkçe kapsam testi)
```

Backend için [../backend](../backend) deposundaki Compose yığınını (`npm run e2e` veya dev) ayağa
kaldırın; ilk personel hesabı `npm run bootstrap:admin` ile açılır (upstream #202).

## Mimari notlar

- **UI kit**: restoran/müşteri/kurye uygulamalarıyla aynı kit (`src/components/ui/`), aynı tasarım sistemi.
- **i18n**: `t('English key')` → Türkçe sözlük (`src/i18n/tr.ts`); kapsam testi anahtarsız dizgiyi reddeder.
- **Oturum**: personel JWT + dönen refresh token; admin olmayan rol oturumu hemen kapatılır.
- **Her personel aksiyonu denetimlidir**: askı/geri alma/red gibi işlemler sebep ister (backend sözleşmesi).

## Yol haritası

Proje düzeyinde plan: [`../docs/ROADMAP.md`](../docs/ROADMAP.md) · Kararlar: [`../docs/DECISIONS.md`](../docs/DECISIONS.md)

## Lisans

MIT — upstream [Delivery-Plus0/delivery-plus](https://github.com/Delivery-Plus0/delivery-plus) ile aynı.
