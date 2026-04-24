# Credit Risk Prediction WebApp

Bu proje, bir PyTorch sınıflandırma modelini temel alan ve müşteri verilerine (yaş, aylık gelir, kredi skoru vb.) dayanarak kredi risk segmentasyonunu tahmin eden bir FastAPI web uygulamasıdır. Projenin arayüzü modern, kullanıcı dostu ve duyarlı bir tasarımla HTML, CSS ve JavaScript kullanılarak geliştirilmiştir.

## Ekran Görüntüleri

### 1. Ana Ekran
Kullanıcıların müşteri bilgilerini (yaş, aylık gelir, kredi skoru, uygulama kullanım sıklığı ve risk skoru) girebileceği modern bir giriş formu. Hızlı testler için önceden tanımlanmış "Örnek Profil" butonları bulunmaktadır.
![Ana Ekran](screenshot_main.png)

### 2. Tahmin Sonucu
"Segmenti Tahmin Et" butonuna tıklandıktan sonra, FastAPI backend'ine gönderilen veriler PyTorch modeli tarafından işlenir ve tahmin edilen sınıf, ilgili olasılıklarla birlikte ekranda gösterilir.
![Tahmin Sonucu](screenshot_predict.png)

## Teknolojiler
* **Backend:** FastAPI, Python, Uvicorn
* **Makine Öğrenimi:** PyTorch, NumPy, Scikit-Learn
* **Frontend:** HTML5, CSS3, JavaScript (Vanilla)

## Kurulum ve Çalıştırma

1. Gerekli kütüphaneleri yükleyin:
```bash
pip install -r requirements.txt
```

2. FastAPI sunucusunu başlatın:
```bash
uvicorn main:app --reload
```

3. Web tarayıcınızda [http://127.0.0.1:8000/](http://127.0.0.1:8000/) adresine gidin ve uygulamayı kullanmaya başlayın.
