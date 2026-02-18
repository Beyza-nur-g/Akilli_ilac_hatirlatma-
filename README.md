# İlaç Hatırlatma ve Yan Etki Asistanı

## FAZ 1 - CORE SYSTEM (MVP) ✅

Akıllı ilaç hatırlatma ve hasta destek uygulaması. FastAPI + MongoDB + Expo (React Native) ile geliştirilmiştir.

## 🎯 Özellikler

### Tamamlanan (FAZ 1)
- ✅ Kullanıcı kaydı ve girişi (JWT Auth)
- ✅ Kullanıcı profil yönetimi
- ✅ İlaç ekleme, düzenleme, silme
- ✅ Hatırlatıcı oluşturma ve yönetimi
- ✅ Dashboard (günlük dozlar, aktif hatırlatıcılar)
- ✅ Log kayıt sistemi
- ✅ Kronik hastalık ve alerji takibi

### Gelecek Fazlar
- 🔜 FAZ 2: Push notifications + Scheduler
- 🔜 FAZ 3: OCR + AI Risk Analysis + Chatbot

## 🛠 Teknoloji Yığını

### Backend
- **Framework:** FastAPI (Python)
- **Database:** MongoDB (Motor - async driver)
- **Auth:** JWT + Passlib (bcrypt)
- **Validation:** Pydantic

### Frontend (Mobile)
- **Framework:** Expo (React Native)
- **Language:** TypeScript
- **State Management:** Zustand
- **Navigation:** Expo Router (file-based)
- **HTTP Client:** Axios

## 📁 Proje Yapısı

```
/app
├── backend/
│   ├── src/
│   │   ├── config/          # Database, settings
│   │   ├── models/          # Pydantic models
│   │   ├── modules/         # API endpoints
│   │   │   ├── auth/
│   │   │   ├── patient/
│   │   │   ├── medications/
│   │   │   ├── reminders/
│   │   │   └── logs/
│   │   ├── middleware/      # Auth middleware
│   │   └── main.py         # FastAPI app
│   ├── server.py           # Entry point
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── models/         # TypeScript types
│   │   ├── services/       # API client
│   │   ├── store/          # Zustand stores
│   │   └── components/     # Reusable components
│   ├── app/
│   │   ├── (auth)/         # Login, Register
│   │   └── (tabs)/         # Main app screens
│   └── package.json
```

## 🚀 Kurulum ve Çalıştırma

### Backend

```bash
cd /app/backend

# Bağımlılıkları yükle
pip install -r requirements.txt

# MongoDB'nin çalıştığından emin ol
sudo supervisorctl status mongodb

# Backend'i başlat
sudo supervisorctl restart backend

# Test
curl http://localhost:8001/api/health
```

### Frontend

```bash
cd /app/frontend

# Bağımlılıkları yükle
yarn install

# Expo'yu başlat
sudo supervisorctl restart expo

# QR kod için logları kontrol et
tail -f /var/log/supervisor/expo.out.log
```

## 🔑 Çevre Değişkenleri

### Backend (.env)
```
MONGO_URL=mongodb://localhost:27017
DB_NAME=med_reminder_db
JWT_SECRET=your-secret-key-change-in-production
```

### Frontend (.env)
```
EXPO_PUBLIC_BACKEND_URL=https://health-tracker-pro-11.preview.emergentagent.com
```

## 📊 MongoDB Koleksiyonları

### patients
- Kullanıcı profil bilgileri
- Kronik hastalıklar, alerjiler
- Indexes: `email` (unique)

### medications
- İlaç bilgileri (ad, etken madde, doz)
- Indexes: `uid`

### reminders
- Hatırlatıcı ayarları (saat, sıklık)
- Indexes: `uid`, `medication_id`, `enabled`

### logs
- İlaç alma kayıtları (taken, skipped, snoozed, missed)
- Indexes: `uid`, `reminder_id`, `medication_id`, `scheduled_at`

## 🔌 API Endpoints

### Auth
- `POST /api/auth/register` - Yeni kullanıcı kaydı
- `POST /api/auth/login` - Giriş yap

### Profile
- `GET /api/profile` - Profil bilgilerini getir
- `PUT /api/profile` - Profil güncelle

### Medications
- `GET /api/medications` - Tüm ilaçları listele
- `POST /api/medications` - Yeni ilaç ekle
- `PUT /api/medications/{id}` - İlaç güncelle
- `DELETE /api/medications/{id}` - İlaç sil

### Reminders
- `GET /api/reminders` - Tüm hatırlatıcıları listele
- `POST /api/reminders` - Yeni hatırlatıcı ekle
- `PUT /api/reminders/{id}` - Hatırlatıcı güncelle
- `POST /api/reminders/{id}/toggle` - Hatırlatıcıyı aktif/pasif yap
- `DELETE /api/reminders/{id}` - Hatırlatıcı sil

### Logs
- `POST /api/logs` - Log kaydı ekle
- `GET /api/logs?from_date=&to_date=` - Logları filtrele

## 🧪 Test

### Backend Test (curl)

```bash
# Kayıt ol
curl -X POST http://localhost:8001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "Test User",
    "email": "test@example.com",
    "password": "Test123!",
    "birth_date": "1990-01-15",
    "gender": "male",
    "pregnancy_status": false,
    "chronic_diseases": [],
    "allergies": []
  }'

# Token'ı kaydet ve kullan
TOKEN="your_token_here"

# İlaç ekle
curl -X POST http://localhost:8001/api/medications \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Aspirin",
    "dosage_text": "100mg"
  }'
```

## 📱 Mobil Uygulama

### Ekranlar
1. **Login / Register** - Kullanıcı girişi
2. **Dashboard** - Günlük özet, aktif hatırlatıcılar
3. **İlaçlar** - İlaç listesi ve yönetimi
4. **Hatırlatıcılar** - Hatırlatıcı listesi ve yönetimi
5. **Profil** - Kullanıcı bilgileri ve çıkış

### Özellikler
- 📱 Platform bağımsız (iOS + Android)
- 🔄 Pull-to-refresh
- 🎨 Modern, temiz UI
- 🔔 Durum badge'leri
- ⚠️ Alerji uyarıları

## 🔒 Güvenlik

- JWT token tabanlı authentication
- Bcrypt ile şifre hashleme
- Kullanıcı izolasyonu (uid bazlı)
- Token expiration (30 gün)

## 📝 Geliştirme Notları

### FAZ 2 için Planlanan
- Expo Notifications entegrasyonu
- Background scheduler (APScheduler)
- Push notification sistemi
- Missed dose tracking

### FAZ 3 için Planlanan
- Expo Camera + OCR
- Risk analiz motoru
- LLM chatbot entegrasyonu
- Gebelik/alerji kontrolleri

## 🐛 Bilinen Sorunlar

- Backend'de bcrypt uyarısı var (çalışıyor ancak log'da gösteriliyor)
- date-fns locale import edilmeli (tr desteği için)

## 👥 Katkıda Bulunma

Bu proje 3 fazlı geliştirme planına göre ilerlemektedir. Her faz tamamlandıktan sonra test edilmeli ve kullanıcı geri bildirimleri toplanmalıdır.

## 📄 Lisans

Production-ready tıbbi destek uygulaması. Klinik kullanım için değil, hasta destek amaçlıdır.
