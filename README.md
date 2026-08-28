# Gerçek Zamanlı Deprem Bilgi Sistemi

Bu proje, Avrupa Sismoloji Portalı'ndan (www.seismicportal.eu) alınan gerçek zamanlı deprem verilerini WebSocket aracılığıyla görselleştiren modern bir web uygulamasıdır.

## ✨ Özellikler

### 🌍 Veri Kaynaklarına Bağlantı
- **Gerçek zamanlı deprem verileri** (WebSocket bağlantısı ile)
- **Geçmiş deprem verilerini yükleme** (REST API ile)
- **Otomatik veri güncelleme** ve senkronizasyon
- **Güvenilir bağlantı** (otomatik yeniden bağlanma özelliği)

### 🗺️ Görselleştirme ve Harita
- **Etkileşimli deprem haritası** (Leaflet.js ile)
- **Yan yana görünüm**: Harita sol tarafta, deprem listesi sağ tarafta
- **Responsive tasarım**: Mobil cihazlarda otomatik alt alta düzen
- **Deprem büyüklüğüne göre renklendirme**:
  - 🔴 Şiddetli (≥ 5.0)
  - 🟡 Orta (3.0-4.9)
  - 🟢 Hafif (< 3.0)
- **Boyutlandırma**: Büyük depremler daha büyük marker'larla gösterilir
- **Popup bilgileri**: Detaylı deprem bilgileri
- **Harita üzerinde animasyonlar**: Yeni depremler için pulse efekti

### 📊 Veri Yönetimi ve Filtreleme
- **Akıllı veri saklama**: localStorage ile son 100 deprem
- **Gelişmiş filtreleme sistemi**:
  - Ülke bazında filtreleme (Türkiye varsayılan)
  - İl/bölge bazında filtreleme
  - Filtreleri temizleme özelliği
- **Tarih sıralama**: En yeni depremler her zaman listenin en üstünde
- **Gerçek zamanlı güncelleme**: Yeni gelen depremler otomatik eklenir

### 🔔 Akıllı Bildirim Sistemi
- **Eşik değerli bildirimler**:
  - Türkiye: 4.0 ve üzeri depremler
  - Dünya geneli: 4.0 ve üzeri depremler
- **Sadece WebSocket'ten gelen yeni depremler** için bildirim
- **Test bildirimi** özelliği
- **Görsel bildirim modalı** (ses özelliği kaldırıldı)
- **Bildirim ayarları**: Açma/kapatma seçeneği

### 📱 Kullanıcı Deneyimi
- **Modern ve temiz arayüz**
- **Tek sayfa düzeni**: Harita ve liste birlikte görüntülenir
- **Kaydırılabilir liste**: Uzun liste için scroll özelliği
- **Hızlı navigasyon**: Tablo satırına tıklayarak haritada konuma gitme
- **Responsive tasarım**: Tüm cihazlarda mükemmel görünüm

## 🛠️ Kullanılan Teknolojiler

### Frontend
- **HTML5, CSS3, JavaScript** (Modern web standartları)
- **jQuery 3.6.0** (DOM manipülasyonu)
- **Bootstrap 5.3.0** (Responsive tasarım framework'ü)
- **Leaflet.js 1.9.4** (Interaktif harita kütüphanesi)
- **Moment.js 2.29.4** (Tarih/saat işlemleri ve timezone desteği)
- **Font Awesome 6.0.0** (İkonlar)

### API ve Bağlantılar
- **WebSocket API** (Gerçek zamanlı veri akışı)
- **REST API** (Geçmiş verileri alma)
- **LocalStorage API** (Tarayıcı tabanlı veri saklama)

### Harita ve Görselleştirme
- **OpenStreetMap** (Harita katmanları)
- **Custom CSS Animations** (Pulse efektleri)
- **Responsive CSS Grid/Flexbox** (Düzen yönetimi)

## 🚀 Kurulum ve Çalıştırma

### Gereksinimler
- Modern bir web tarayıcısı (Chrome, Firefox, Safari, Edge)
- Web sunucusu (Apache, Nginx, PHP built-in server, vb.)

### Kurulum Adımları

1. **Projeyi indirin:**
```bash
git clone https://github.com/kullaniciadi/deprem-bilgi-sistemi.git
cd deprem-bilgi-sistemi
```

2. **Web sunucusu başlatın:**

**PHP ile:**
```bash
php -S localhost:8000
```

**Python ile:**
```bash
python -m http.server 8000
```

**Node.js ile:**
```bash
npx http-server -p 8000
```

3. **Uygulamayı açın:**
Tarayıcınızda `http://localhost:8000` adresine gidin

## 🌐 API Endpoints

### WebSocket (Gerçek Zamanlı)
```
wss://www.seismicportal.eu/standing_order/websocket
```
- Yeni deprem verileri anlık olarak alınır
- JSON formatında deprem bilgileri içerir
- Otomatik yeniden bağlanma özelliği

### REST API (Geçmiş Veriler)
```
https://www.seismicportal.eu/fdsnws/event/1/query?format=json&limit=100
```
- Son 100 deprem verisi
- GeoJSON formatında
- Sayfa yüklendiğinde otomatik çağrılır

## 💾 Veri Yönetimi

### LocalStorage Yapısı
- **Anahtar**: `earthquake_data`
- **Format**: JSON array
- **Limit**: Son 100 deprem
- **Otomatik temizlik**: Eski veriler otomatik silinir

### Veri Akışı
1. Sayfa açılır → LocalStorage'dan mevcut veriler yüklenir
2. API'den geçmiş veriler çekilir
3. WebSocket bağlantısı kurulur
4. Yeni depremler geldiğinde anlık güncelleme
5. Sayfa kapatılırken veriler kaydedilir

## 🔔 Bildirim Sistemi Detayları

### Bildirim Koşulları
- ✅ WebSocket'ten gelen yeni deprem
- ✅ Deprem büyüklüğü ≥ 4.0
- ✅ Bildirimler açık
- ❌ LocalStorage'dan yüklenen eski depremler

### Test Bildirimi
- "Test Bildirimi" butonuna tıklayarak test edebilirsiniz
- Ankara merkezli 4.5 büyüklüğünde örnek deprem gösterir

## 🎨 Tasarım Özellikleri

### Renk Kodları
- **Şiddetli Depremler**: `#dc3545` (Kırmızı)
- **Orta Depremler**: `#ffc107` (Sarı)
- **Hafif Depremler**: `#28a745` (Yeşil)

### Responsive Breakpoints
- **Desktop**: `≥992px` (Yan yana görünüm)
- **Tablet**: `768px-991px` (Alt alta düzen)
- **Mobile**: `<768px` (Kompakt görünüm)

### Animasyonlar
- **Pulse efekti**: Yeni depremler için
- **Hover efektleri**: Tablo satırları ve butonlar
- **Modal animasyonları**: Bildirim pop-up'ları

## 📱 Kullanım Kılavuzu

### Harita Kullanımı
- **Zoom**: Mouse wheel veya +/- butonları
- **Pan**: Haritayı sürükleyerek hareket ettirin
- **Marker'a tıklama**: Deprem detaylarını görün

### Filtreleme
1. **Ülke seçin**: Dropdown'dan istediğiniz ülkeyi seçin
2. **İl/bölge seçin**: Ülke seçimi sonrası illeri görün
3. **Filtrele**: Seçimlerinizi uygulayın
4. **Temizle**: Tüm filtreleri kaldırın

### Deprem Listesi
- **Sıralama**: En yeni depremler en üstte
- **Tıklama**: Satıra tıklayarak haritada konumu görün
- **Scroll**: Uzun liste için kaydırma çubuğu
- **Detaylar**: Tarih, büyüklük, konum, koordinat bilgileri

## ⚠️ Önemli Uyarılar

- **Bilgilendirme Amaçlı**: Bu uygulama sadece bilgilendirme içindir
- **Acil Durum**: Acil durum kararları için kullanılmamalıdır
- **Resmi Kaynaklar**: Resmi deprem bilgileri için yetkili kurumlarınıza başvurun
- **İnternet Bağlantısı**: Gerçek zamanlı veriler için internet bağlantısı gereklidir

## 🔧 Teknik Detaylar

### Tarayıcı Desteği
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

### Performans
- **Veri Limiti**: Maximum 100 deprem
- **Güncelleme Sıklığı**: Gerçek zamanlı (WebSocket)
- **Bellek Kullanımı**: Optimize edilmiş localStorage

### Güvenlik
- **HTTPS**: Güvenli bağlantı önerilir
- **CORS**: Cross-origin requests desteklenir
- **XSS Koruması**: Input sanitization uygulanır

## 📝 Güncellemeler

### Son Güncellemeler
- ✅ Ses bildirimi kaldırıldı
- ✅ Yan yana düzen (harita-liste)
- ✅ Tarih sıralaması düzeltildi
- ✅ Akıllı bildirim sistemi
- ✅ Türkiye odaklı filtreleme
- ✅ Test bildirimi özelliği
- ✅ Responsive tasarım iyileştirmeleri

## 🤝 Katkıda Bulunma

1. Fork yapın
2. Feature branch oluşturun (`git checkout -b feature/AmazingFeature`)
3. Commit yapın (`git commit -m 'Add some AmazingFeature'`)
4. Branch'i push edin (`git push origin feature/AmazingFeature`)
5. Pull Request oluşturun

## 📄 Lisans

Bu proje MIT lisansı altında lisanslanmıştır. Detaylar için `LICENSE` dosyasına bakın.

## 👨‍💻 Geliştirici

Bu proje, modern web teknolojileri kullanılarak geliştirilmiş bir gerçek zamanlı deprem takip sistemidir. 