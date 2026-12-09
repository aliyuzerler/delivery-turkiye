/**
 * Turkish for the admin app (#151 pattern, Turkey edition). The kit's own strings first, then this
 * app's. Keys are the English texts the code passes to `t('…')`; the coverage test refuses a key
 * without a Turkish entry.
 */
export const kitTurkish: Readonly<Record<string, string>> = {
  // Components
  Cancel: 'İptal',
  Close: 'Kapat',
  Dismiss: 'Kapat',
  'Go back': 'Geri dön',
  Loading: 'Yükleniyor',
  'Tap to dismiss': 'Kapatmak için dokunun',
  'Try again': 'Yeniden dene',
  'Something went wrong': 'Bir sorun oluştu',
  'Something went wrong. Please try again.': 'Bir sorun oluştu. Lütfen yeniden deneyin.',
  'You appear to be offline': 'Çevrimdışı görünüyorsunuz',
  'Delivery Plus': 'Delivery Plus',
  '{count} in cart': 'Sepette {count} ürün',
  'Show password': 'Şifreyi göster',
  'Hide password': 'Şifreyi gizle',

  // API client
  'Delivery Plus is having trouble right now. Please try again shortly.': 'Delivery Plus şu anda sorun yaşıyor. Lütfen kısa süre sonra yeniden deneyin.',
  'The request took too long. Check your connection and try again.': 'İstek çok uzun sürdü. Bağlantınızı kontrol edip yeniden deneyin.',
  "Can't reach Delivery Plus. Check your connection and try again.": "Delivery Plus'a ulaşılamıyor. Bağlantınızı kontrol edip yeniden deneyin.",
  'Please sign in again.': 'Lütfen yeniden oturum açın.',

  // Session ended (#34, #202)
  'Your account is suspended': 'Hesabınız askıya alındı',
  "You can't use Delivery Plus with this account right now. If you think this is a mistake, contact Delivery Plus support.": 'Bu hesapla şu anda Delivery Plus kullanamazsınız. Bir hata olduğunu düşünüyorsanız Delivery Plus destek ekibine başvurun.',
  OK: 'Tamam',
  'You have been signed out': 'Oturumunuz kapatıldı',
  'Your session ended. Sign in again to continue.': 'Oturumunuz sona erdi. Devam etmek için yeniden oturum açın.',
  'Sign in': 'Oturum aç',
  'This account is suspended.': 'Bu hesap askıya alınmış.',

  // Dates and greetings
  'Just now': 'şimdi',
  '{n}m ago': '{n} dk önce',
  '{n}h ago': '{n} sa önce',
  '{n}d ago': '{n} gün önce',
  'Good morning': 'Günaydın',
  'Good afternoon': 'İyi günler',
  'Good evening': 'İyi akşamlar',

  // Sign-in errors
  'Unable to sign in right now.': 'Şu anda oturum açılamıyor.',
  'Email or password is incorrect. Check for typos, or create an account if you are new.': 'E-posta veya şifre hatalı. Yazımı kontrol edin.',
  'Too many sign-in attempts. Wait a minute, then try again.': 'Çok fazla oturum denemesi. Bir dakika bekleyip yeniden deneyin.',
  "Your email isn't verified yet. Ask an administrator, then try again.": 'E-postanız henüz doğrulanmamış. Yöneticinize başvurup yeniden deneyin.',

  // Language switch
  Language: 'Dil',
  'Restart the app to finish switching the layout direction.': 'Yön değişikliğini tamamlamak için uygulamayı yeniden başlatın.',
};

/** The admin app's own text. */
export const appTurkish: Readonly<Record<string, string>> = {
  // Sign-in
  'Admin sign in': 'Yönetici girişi',
  'Operate the Delivery Plus platform.': 'Delivery Plus platformunu yönetin.',
  Email: 'E-posta',
  Password: 'Şifre',
  'you@example.com': 'ornek@kurum.com',
  'Your password': 'Şifreniz',
  'Email is required': 'E-posta gerekli',
  'Enter a valid email': 'Geçerli bir e-posta girin',
  'Password is required': 'Şifre gerekli',
  'This app is for staff only. Sign in with an admin account.': 'Bu uygulama yalnızca personel içindir. Yönetici hesabıyla oturum açın.',
  'Staff access only': 'Sadece personel erişimi',
  'Accounts are created by invitation.': 'Hesaplar davetle oluşturulur.',

  // Sign-out
  'Sign out': 'Oturumu kapat',
  'Sign out of Delivery Plus?': 'Delivery Plus oturumu kapatılsın mı?',
  'You can sign in again any time.': 'Dilediğiniz zaman yeniden oturum açabilirsiniz.',

  // Navigation
  'Delivery Plus Admin': 'Delivery Plus Yönetim',
  Dashboard: 'Panel',
  Restaurants: 'Restoranlar',
  Drivers: 'Kuryeler',
  Orders: 'Siparişler',
  People: 'Kişiler',
  'Audit log': 'Denetim kaydı',

  // Dashboard
  'Welcome back': 'Tekrar hoş geldiniz',
  'Pending restaurant applications': 'Bekleyen restoran başvuruları',
  'Pending driver applications': 'Bekleyen kurye başvuruları',
  'Restaurants on the platform': 'Platformdaki restoranlar',
  'People on the platform': 'Platformdaki kişiler',
  'Open review queue': 'İnceleme kuyruğunu aç',
  'Everything reviewed': 'Her şey incelendi',
  'No applications waiting for a decision.': 'Karar bekleyen başvuru yok.',

  // Shared list text
  'Search by name': 'İsme göre ara',
  Search: 'Ara',
  'No restaurants found': 'Restoran bulunamadı',
  'No drivers found': 'Kurye bulunamadı',
  'No orders found': 'Sipariş bulunamadı',
  'No people found': 'Kişi bulunamadı',
  'No audit events found': 'Denetim kaydı bulunamadı',
  'Try different filters or a different search.': 'Farklı filtre veya arama deneyin.',
  'Load more': 'Daha fazla yükle',
  'Showing {count} of {total}': '{total} kayıttan {count} tanesi gösteriliyor',
  View: 'Görüntüle',
  'Not set': 'Belirtilmemiş',
  Unknown: 'Bilinmiyor',

  // Statuses and verifications
  Open: 'Açık',
  Closed: 'Kapalı',
  Busy: 'Meşgul',
  Suspended: 'Askıda',
  Offline: 'Çevrimdışı',
  Available: 'Müsait',
  Active: 'Aktif',
  Draft: 'Taslak',
  Submitted: 'Başvuruldu',
  Approved: 'Onaylandı',
  Rejected: 'Reddedildi',
  Verified: 'Doğrulandı',
  Pending: 'Beklemede',
  'All restaurants': 'Tüm restoranlar',
  'Waiting for review': 'İncelemeyi bekleyen',
  'All verifications': 'Tüm doğrulamalar',
  'All roles': 'Tüm roller',
  'All statuses': 'Tüm durumlar',

  // Order statuses
  Created: 'Oluşturuldu',
  'Payment pending': 'Ödeme bekliyor',
  Confirmed: 'Onaylandı',
  Preparing: 'Hazırlanıyor',
  'Ready for pickup': 'Teslim için hazır',
  'Driver assigned': 'Kurye atandı',
  'Picked up': 'Teslim alındı',
  Delivered: 'Teslim edildi',
  Cancelled: 'İptal edildi',
  Failed: 'Başarısız',

  // Restaurants
  Owner: 'Sahibi',
  Address: 'Adres',
  'Restaurant application': 'Restoran başvurusu',
  'Legal name': 'Yasal adı',
  'Trade registry no.': 'Ticaret sicil no.',
  'Tax identity no. (VKN)': 'Vergi kimlik no. (VKN)',
  Cuisines: 'Mutfaklar',
  'Contact phone': 'İletişim telefonu',
  'Delivery radius': 'Teslimat yarıçapı',
  '{km} km': '{km} km',
  Menu: 'Menü',
  'Categories': 'Kategori',
  'Available items': 'Satıştaki ürün',
  "Today's orders": 'Bugünün siparişleri',
  'Review history': 'İnceleme geçmişi',
  'No reviews yet': 'Henüz inceleme yok',
  'Last review': 'Son inceleleme',
  Approve: 'Onayla',
  Reject: 'Reddet',
  Undo: 'Geri al',
  'Approve this application?': 'Bu başvuru onaylansın mı?',
  'The restaurant becomes visible to customers.': 'Restoran müşterilere görünür olur.',
  'Reject this application?': 'Bu başvuru reddedilsin mi?',
  'The owner can fix the application and resubmit.': 'Sahibi başvuruyu düzeltip yeniden gönderebilir.',
  'Rejection note': 'Red notu',
  'Write the reason the owner will see (max 300 characters).': 'Sahibinin göreceği nedeni yazın (en fazla 300 karakter).',
  'A note is required to reject.': 'Reddetmek için not gerekli.',
  'Application approved': 'Başvuru onaylandı',
  'Application rejected': 'Başvuru reddedildi',
  'Decision undone': 'Karar geri alındı',
  'Suspend restaurant': 'Restoranı askıya al',
  'Reactivate restaurant': 'Restoranı aç',
  'Suspend this restaurant?': 'Bu restoran askıya alınsın mı?',
  'It disappears from customers at once.': 'Müşterilerden anında kaybolur.',
  'Reactivate this restaurant?': 'Bu restoran yeniden etkinleştirilsin mi?',
  'It comes back closed.': 'Kapalı olarak geri döner.',
  'Reason (for the audit log)': 'Neden (denetim kaydı için)',
  'The reason is recorded in the audit log.': 'Neden denetim kaydına yazılır.',
  'Restaurant suspended': 'Restoran askıya alındı',
  'Restaurant reactivated': 'Restoran yeniden etkinleştirildi',
  'Reveal phone': 'Telefonu göster',
  'Why do you need this phone number?': 'Bu telefon numarasına neden ihtiyacınız var?',
  'Phone revealed': 'Telefon gösterildi',

  // Drivers
  'Full name': 'Ad soyad',
  Vehicle: 'Araç',
  Plate: 'Plaka',
  Verification: 'Doğrulama',
  'Licence expiry': 'Ehliyet bitişi',
  'Approve this driver?': 'Bu kurye onaylansın mı?',
  'The driver can go online and take jobs.': 'Kurye çevrimiçi olup iş alabilir.',
  'Reject this driver?': 'Bu kurye reddedilsin mi?',
  'The driver can fix the application and resubmit.': 'Kurye başvuruyu düzeltip yeniden gönderebilir.',
  'Driver approved': 'Kurye onaylandı',
  'Driver rejected': 'Kurye reddedildi',

  // Orders
  Order: 'Sipariş',
  Customer: 'Müşteri',
  Restaurant: 'Restoran',
  Total: 'Toplam',
  'Order summary': 'Sipariş özeti',
  'Delivery fee': 'Teslimat ücreti',
  'Delivery address': 'Teslimat adresi',
  Payment: 'Ödeme',
  'No payment yet': 'Henüz ödeme yok',
  'Support actions': 'Destek aksiyonları',
  'Cancel order': 'Siparişi iptal et',
  'Re-dispatch': 'Yeniden dağıt',
  Refund: 'İade',
  'Add note': 'Not ekle',
  Note: 'Not',
  Timeline: 'Zaman çizelgesi',
  System: 'Sistem',
  Support: 'Destek',
  'Every support action is recorded with your name and its reason.': 'Her destek aksiyonu adınız ve gerekçesiyle kayda geçer.',
  'The customer is refunded and the courier is released and compensated. This cannot be undone.':
    'Müşteriye iade yapılır, kurye serbest bırakılır ve gerekirse tazmin edilir. Bu geri alınamaz.',
  'The assigned courier is released and the order returns to the dispatch queue for a new courier.':
    'Atanmış kurye serbest bırakılır, sipariş yeni kurye için dağıtım kuyruğuna döner.',
  'The whole payment is refunded to the customer through the payment provider.':
    'Ödemenin tamamı ödeme sağlayıcı üzerinden müşteriye iade edilir.',
  'Notes stay internal: only staff sees them, on the order timeline.':
    'Notlar içte kalır: yalnız personel görür, sipariş zaman çizelgesinde.',
  Refunded: 'İade edildi',
  'Loading…': 'Yükleniyor…',

  // People
  Name: 'Ad',
  Role: 'Rol',
  Status: 'Durum',
  'Last login': 'Son giriş',
  Admin: 'Yönetici',

  // Audit
  When: 'Zaman',
  Actor: 'İşlemi yapan',
  Action: 'İşlem',
  Target: 'Hedef',
  Reason: 'Neden',
};
