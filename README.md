# Akıllı Restoran Öneri ve Harita Uygulaması

Konumunu bulur, çevrendeki restoran, kafe ve diğer yemek mekanlarını haritada gösterir ve tercihlerine göre puanlayıp "Senin İçin En Uygun Mekanlar" listesini çıkarır.

**Canlı demo:** https://akilli-restoran-oneri.vercel.app

**Tanıtım videosu:** https://drive.google.com/drive/folders/1tqb1ePxUocwYj2K9NHFImRBQGXNF9fFi?usp=sharing

![Öneri listesi ve harita](docs/screenshots/01-oneriler.jpg)

## İçindekiler

- [Özellikler](#özellikler)
- [Ekran görüntüleri](#ekran-görüntüleri)
- [Kurulum](#kurulum)
- [Kullanım ve akış](#kullanım-ve-akış)
- [Öneri algoritması](#öneri-algoritması)
- [Teknik tercihler ve gerekçeleri](#teknik-tercihler-ve-gerekçeleri)
- [Dosya yapısı](#dosya-yapısı)
- [Testler ve CI](#testler-ve-ci)
- [Bilinen sınırlar](#bilinen-sınırlar)
- [Veri kaynakları](#veri-kaynakları)

## Özellikler

| İster | Karşılığı |
|---|---|
| Konum ve harita | Tarayıcının Geolocation API'si ile konum izlenir, haritada işaretçi ve doğruluk çemberi gösterilir. İzin verilmezse konum haritadan elle seçilebilir. |
| Canlı veri | Çevredeki restoran, fast-food, kafe, fırın/pastane ve dondurmacılar OpenStreetMap verisinden (Overpass API) gerçek zamanlı çekilir: ad, mutfak türü, adres. |
| Tercih profili | Mutfak türleri (12 kategori), maksimum mesafe (250 m – 5 km) ve fiyat aralığı. |
| Öneri algoritması | Her mekan dört bileşenden 0–100 arası puan alır; liste puana göre sıralanır ve her mekanın yanında neden önerildiği yazar. |
| Kalıcı veri | Tercihler, beğenilen ve oylanan mekanlar, tema ve dil LocalStorage'da saklanır. |

Bonuslar:

- **Karanlık / aydınlık tema:** açık, koyu ve sistem; harita stili de temayla değişir.
- **Çoklu dil:** Türkçe ve İngilizce.
- **Yapay zekâ asistanı:** doğal dille soru sorulur, asistan listedeki gerçek mekanlardan seçip nedenini anlatır ve gerekirse tercih değişikliği önerir.
- **Canlı yayın:** Vercel üzerinde.
- **CI:** GitHub Actions ile lint, tip kontrolü, test ve production build.

## Ekran görüntüleri

**Öneri listesi ve harita.** Solda puana göre sıralı liste; haritada mekanlar kümelenmiş, kesikli çember seçili maksimum mesafeyi gösteriyor.

![Öneri listesi](docs/screenshots/01-oneriler.jpg)

**Mekan detayı.** Adres, puan dökümü (hangi bileşenden kaç puan geldiği), "neden önerildi" etiketleri, beğenme ve oylama.

![Mekan detayı](docs/screenshots/02-mekan-detayi.jpg)

**Tercihler.** Mutfak türü, maksimum mesafe ve fiyat aralığı. Değişiklik listeye ve haritaya anında yansır.

![Tercihler](docs/screenshots/03-tercihler.jpg)

**Koyu tema.** Arayüzle birlikte harita da koyu stile geçer.

![Koyu tema](docs/screenshots/04-koyu-tema.jpg)

**Asistan.** Soruya listedeki mekanlardan cevap verir; anılan mekanlar karta dönüşür.

![Asistan](docs/screenshots/05-asistan.jpg)

**Dar ekran.** Harita tam ekran, panel sürüklenebilir bir alt panele dönüşür.

<img src="docs/screenshots/06-dar-ekran.png" alt="Dar ekran" width="320">

## Kurulum

Gereksinim: Node.js 22 veya üzeri.

```bash
git clone https://github.com/Efe184/akilli-restoran-oneri.git
cd akilli-restoran-oneri
npm install
npm run dev
```

Uygulama http://localhost:3000 adresinde açılır. Harita ve mekan verisi için anahtar gerekmez; uygulama hiçbir ortam değişkeni tanımlanmadan çalışır.

> Konum özelliği yalnızca güvenli bağlamda (HTTPS ya da `localhost`) çalışır.

### Ortam değişkenleri

Hepsi isteğe bağlıdır. Asistanı açmak için `.env.example` dosyasını `.env.local` olarak kopyalayıp üç `LLM_` değişkenini doldurun.

| Değişken | Açıklama |
|---|---|
| `LLM_BASE_URL` | OpenAI uyumlu sağlayıcının taban adresi (ör. Groq: `https://api.groq.com/openai/v1`). |
| `LLM_API_KEY` | Sağlayıcı anahtarı. Yalnızca sunucuda okunur. |
| `LLM_MODEL` | Model adı (canlı demoda Groq üzerinde `qwen/qwen3.8-27b`). |
| `LLM_EXTRA_BODY` | İsteğe eklenecek sağlayıcıya özgü alanlar (JSON). |
| `NOMINATIM_USER_AGENT`, `OVERPASS_USER_AGENT` | Adres ve mekan servislerine giden `User-Agent` değeri. |

Üç `LLM_` değişkeninden biri eksikse Asistan sekmesi "yapılandırılmamış" der; uygulamanın geri kalanı etkilenmez.

### Komutlar

| Komut | İş |
|---|---|
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` / `npm start` | Production build ve çalıştırma |
| `npm run lint` | ESLint |
| `npm run typecheck` | Rota tiplerini üretir ve `tsc --noEmit` çalıştırır |
| `npm test` | Vitest birim testleri |

`npm install` sonrasında `scripts/copy-maplibre-worker.mjs` kendiliğinden çalışır ve MapLibre'nin worker dosyasını `public/maplibre` altına kopyalar.

## Kullanım ve akış

1. Sayfa açılınca konum izni istenir. İzin verilirse konum izlenir; verilmezse ya da alınamazsa **Haritadan seç** ile bir nokta belirlenir.
2. Konum belli olunca çevredeki mekanlar çekilir ve haritada gösterilir.
3. **Tercihler** sekmesinde mutfak türü, mesafe ve fiyat aralığı seçilir.
4. **Öneriler** sekmesinde mekanlar puana göre sıralanır. Bir mekana tıklayınca detay açılır; orada mekan beğenilebilir, oylanabilir ve tahmini fiyat düzeltilebilir.
5. **Favoriler** sekmesi beğenilen ve oylanan mekanları gösterir.
6. **Asistan** sekmesinde doğal dille soru sorulur.

```mermaid
flowchart LR
  K[Konum] --> S[Mekan isteği]
  T[Tercihler] --> S
  S --> R["/api/places"]
  R --> O[Overpass / OpenStreetMap]
  R --> M[Mekan listesi]
  M --> P[Puanlama: rankPlaces]
  T --> P
  B[Beğeniler ve oylar] --> P
  P --> L[Öneri listesi]
  P --> H[Harita katmanları]
  P --> A[Asistan bağlamı]
```

Puanlama tarayıcıda, arayüzden bağımsız saf bir fonksiyonla yapılır. Liste, harita ve asistan aynı sıralı sonucu kullanır.

## Öneri algoritması

Maksimum mesafenin dışındaki mekanlar elenir. Kalanlar dört bileşenden puan alır:

| Bileşen | Ağırlık | Hesap |
|---|---|---|
| Mutfak uyumu | 45 | Seçili türlerden biriyle eşleşiyorsa tam, eşleşmiyorsa sıfır, mekanın türü bilinmiyorsa yarım. Hiç tür seçilmediyse herkes tam alır. |
| Yakınlık | 30 | Mesafeyle doğrusal azalır: konumda tam, maksimum mesafede sıfır. |
| Fiyat uyumu | 15 | Seçili aralıktaysa tam; aralığın dışındaki her seviye için yarım düşer. |
| Kişisel geçmiş | 10 | Kullanıcının oyu ve beğenisi; hiçbiri yoksa yarım. |

- Sonuç yalnızca puan değildir; bileşen dökümü ve "neden önerildi" etiketleri de üretilir ve arayüzde gösterilir.
- Mutfak türü bilinmeyen mekan yarım puan alır. OpenStreetMap'te mekanların yaklaşık üçte birinde bu etiket boş; sıfır verilseydi iyi mekanlar listenin dibine düşerdi.
- Fiyatın ağırlığı düşüktür, çünkü fiyat verisi tahmindir (aşağıya bakın).
- Kod: [`src/lib/scoring.ts`](src/lib/scoring.ts). Her bileşen ayrı bir fonksiyon ve birim testleri var.

## Teknik tercihler ve gerekçeleri

**Next.js (App Router) ve TypeScript.** Arayüzün yanında küçük bir sunucu katmanına ihtiyaç vardı: mekan isteğini önbellek ve yedek sunucuyla sarmak, asistanın API anahtarını tarayıcıdan gizlemek. Next.js'in API rotaları bunu ayrı bir sunucu kurmadan, tek repo ve tek yayınla sağlıyor. Harita ve konum yalnızca tarayıcıda çalıştığı için sunucu tarafı render'ın bu projedeki faydası sınırlı; seçimin nedeni API rotaları ve tek yayın.

**Mekan verisi: OpenStreetMap, Overpass API.** Dokümanda önerilen harita kütüphanelerinin üçü de OpenStreetMap ekosisteminden; veri bu haritalarda serbestçe gösterilebiliyor ve anahtar gerekmediği için repoyu indiren biri uygulamayı hemen çalıştırabiliyor. Google Places verisi kullanım şartları gereği Google haritası dışında gösterilemiyor. Bedeli: OpenStreetMap'te fiyat bilgisi yok ve Türkiye kapsamı merkez dışında seyrek.

**Fiyat tahmini.** Fiyat seviyesi mekan türünden türetilir (ör. fast-food uygun, restoran orta) ve arayüzde "tahmini" diye etiketlenir. Kullanıcı bir mekanı oylarken fiyat seviyesini kendisi işaretlerse o değer tahminin yerine geçer.

**Overpass için gecikmeli yarış.** Herkese açık Overpass sunucuları yavaşlayabiliyor. İstek önce tercih edilen sunucuya gider; 3 saniyede yanıt gelmezse sıradaki sunucuya da istek açılır ve ilk başarılı yanıt alınır. Son başarılı sunucu hatırlanır. Ana sunucunun yanıt vermediği bir anda ölçülen süre 12,7 saniyeden 1 saniyenin altına indi. Sonuçlar sunucu belleğinde 10 dakika önbellekte tutulur.

**Adres.** Mekanların çoğunda adres etiketi yok. Liste için toplu sorgu atılmaz (Nominatim'in kullanım kuralı saniyede bir istek); adres, mekan detayı açıldığında ayrıca istenir ve önbelleğe alınır.

**Harita: MapLibre GL.** Vektör harita olduğu için tema değişince harita stili de değişebiliyor ve kümeleme yerleşik geliyor. Mekanlar GeoJSON kaynağı olarak verilir; kümeler ve noktalar bu kaynağın üzerindeki katmanlardır. Harita karoları OpenFreeMap'ten gelir, anahtar gerektirmez.

**State: Zustand.** Her deponun tek sorumluluğu var: konum, mekanlar, tercihler, kullanıcı verisi, ayarlar, sohbet. Kalıcı olanlar `persist` ara katmanıyla LocalStorage'a yazar.

**Kalıcı veri: LocalStorage.** Kullanıcı hesabı yok; veri tek bir kişiye ve tarayıcıya ait. LocalStorage'dan okunan veriye güvenilmez: her kalıcı depoda sürüm numarası ve bir temizleme fonksiyonu vardır; bozuk ya da eski biçimli kayıt uygulamayı çökertmez. Sunucu LocalStorage'ı göremediği için kalıcı veriyi okuyan arayüz yalnızca tarayıcıda çizilir (React'in `use(browser())` API'si).

**Arayüz: Shadcn UI ve Tailwind.** Bileşenler projeye kaynak kod olarak gelir. Düzen Apple Haritalar'dan esinlenir: harita tam ekran, panel yarı saydam ve haritanın üzerinde yüzer; dar ekranda sürüklenebilir alt panel olur. Alt panelin sürükleme hesabı (bırakma hızı, varış noktası tahmini, sınırda direnç) saf fonksiyonlardadır: [`src/lib/sheet-physics.ts`](src/lib/sheet-physics.ts).

**Çoklu dil.** İki dil için bir sözlük nesnesi ve küçük bir çeviri fonksiyonu; ayrı kütüphane yok. Bir test iki dilin anahtar kümelerinin aynı olduğunu denetler.

**Asistan.** Tek model çağrısı; araç çağrısı ve çok adımlı döngü yok.

- Sıralamayı puanlama algoritması yapar; model zaten puanlanmış listenin ilk 25 mekanını görür ve doğal dildeki isteği ona uygular.
- Model bir mekanı listedeki sıra numarasıyla işaretler (`[#7]`); arayüz numarayı gerçek mekana çevirir ve listede olmayan numarayı atar. Model uydursa bile ekranda var olmayan bir mekan çıkamaz.
- Asistan ayar değiştirmez, teklif eder: "Maksimum mesafe 3 km" gibi bir düğme çıkar, kullanıcı basınca uygulanır ve geri alınabilir.
- Sistem istemi sunucuda kurulur; istek baştan sona doğrulanır. Mekan adları güvenilmez veri sayılır ve temizlenir.
- Modele koordinat gönderilmez; yalnızca ad, tür, mesafe, fiyat seviyesi ve puan.
- Sağlayıcı ortam değişkenleriyle seçilir; kod OpenAI uyumlu her servisle çalışır. Canlı demoda ücretsiz katmanı olan bir Qwen modeli kullanılıyor.
- Sunucuda bir süzgeç, cevapta sistem isteminden kelimesi kelimesine alıntı görürse cevabı keser.

## Dosya yapısı

```
src/
├── app/
│   ├── api/
│   │   ├── places/      Mekan rotası: doğrulama, önbellek, Overpass
│   │   ├── address/     Koordinattan adres (Nominatim)
│   │   └── chat/        Asistan rotası: akışlı yanıt
│   ├── layout.tsx       Kök düzen, açılışta tema betiği
│   └── page.tsx         Tek sayfa: kalıcı depo sınırı ve harita ekranı
├── components/
│   ├── explorer.tsx     Ekranın bütünü: konum, veri ve sıralamayı bağlar
│   ├── map/             MapLibre haritası, katmanlar, etkileşimler
│   ├── panel/           Yüzen panel ve dar ekrandaki alt panel
│   ├── recommendations/ Öneri listesi, satır, durum ekranları
│   ├── place-detail/    Mekan detayı, puan dökümü, oylama
│   ├── preferences/     Mutfak, mesafe ve fiyat seçicileri
│   ├── favorites/       Favori satırı
│   ├── assistant/       Sohbet arayüzü
│   └── ui/              Shadcn UI bileşenleri
├── hooks/               Mekan eşitleme, sıralama, alt panel sürükleme
├── i18n/                Türkçe ve İngilizce metinler, çeviri fonksiyonu
├── lib/
│   ├── scoring.ts       Öneri algoritması
│   ├── geo.ts           Mesafe (haversine) ve çember hesabı
│   ├── places/          OSM etiket eşlemesi, Overpass, Nominatim
│   ├── chat/            Asistan: istem, doğrulama, sağlayıcı, süzgeçler, ayrıştırma
│   ├── sheet-physics.ts Alt panelin sürükleme hesapları
│   └── ...              Biçimlendirme, tema, harita yardımcıları
└── stores/              Zustand depoları
scripts/                 MapLibre worker dosyasını kopyalayan betik
.github/workflows/       CI
```

Test edilebilir mantık bileşenlerin dışında, `src/lib` ve `src/stores` altında durur; test dosyaları kaynak dosyanın yanındadır (`*.test.ts`).

## Testler ve CI

- Vitest ile 450'den fazla birim testi: puanlama, mekan verisinin normalizasyonu (gerçek Overpass yanıtından alınmış örnekle), depolar ve bozuk LocalStorage verisi, Overpass sunucu yarışı, asistanın istek doğrulaması ve işaret ayrıştırması, alt panel fiziği.
- GitHub Actions her push ve pull request'te sırayla lint, tip kontrolü, test ve production build çalıştırır: [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

## Bilinen sınırlar

- **Veri kapsamı.** OpenStreetMap gönüllü verisidir; Türkiye'de şehir merkezleri iyi, mahalleler seyrektir. Listede az mekan varsa uygulama aramayı genişletmeyi önerir; mesafe üst sınırdaysa verinin sınırlı olduğunu söyler. Gerçek bir üründe ticari bir mekan veritabanı kullanılırdı; veri katmanı arayüzden ayrı olduğu için bu değişiklik arayüze dokunmaz.
- **Fiyat ve mutfak türü.** Fiyat tahmindir. Mutfak kategorileri OSM etiketlerinden kaba bir eşlemeyle türetilir.
- **Overpass sunucuları.** Herkese açık sunucular üretim kullanımı için değildir; gerçek bir üründe kendi Overpass sunucusu ya da ücretli bir sağlayıcı gerekir.
- **Sunucu belleği.** Önbellek ve istek sınırlaması sunucu belleğinde tutulur; sunucusuz ortamda her örnek için ayrıdır.
- **Asistan.** Ücretsiz model katmanının dakikalık sınırı düşüktür; sınır dolunca "asistan şu an yoğun" mesajı çıkar. Model listedeki en yüksek puanlı 25 mekanı görür. Bir mekan hakkında yanlış yorum yapabilir; gerçek veriler mekan kartındadır.
- **Mesafe.** Kuş uçuşudur, yürüme mesafesi değildir.
- **Denenmeyenler.** Gerçek dokunmatik cihazlarda ve iOS Safari'de kapsamlı deneme yapılmadı.

## Veri kaynakları

- Mekan verisi: © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıcıları, [Overpass API](https://overpass-api.de/) üzerinden.
- Adres: [Nominatim](https://nominatim.org/).
- Harita karoları ve stilleri: [OpenFreeMap](https://openfreemap.org/), © OpenMapTiles.
