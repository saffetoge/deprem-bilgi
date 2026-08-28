// Deprem verilerini saklayacak global dizi
let earthquakes = [];
// WebSocket bağlantısı
let socket;
// Harita nesnesi
let map;
// Deprem marker'larını saklamak için katman grubu
let earthquakeLayer;
// Son güncelleme zamanı
let lastUpdateTime;
// LocalStorage anahtar ismi
const STORAGE_KEY = "earthquake_data";
// Geçmiş verileri almak için API URL
const PAST_EARTHQUAKES_API =
  "https://www.seismicportal.eu/fdsnws/event/1/query?format=json&limit=100";
// Ülke ve il filtreleri
let countryFilter = "";
let regionFilter = "";
// İl ve ülke verilerini saklamak için objeler
let countryData = {};
let regionData = {};

// Deprem bildirim eşik değerleri
const NOTIFICATION_THRESHOLDS = {
  TURKEY: 4.0, // Türkiye için 4.0 ve üzeri
  WORLDWIDE: 4.0, // Tüm dünya için 4.0 ve üzeri (daha düşük eşik)
};

// Sayfa yüklendiğinde çalışacak fonksiyon
$(document).ready(function () {
  // Haritayı başlat
  initMap();

  // Önce localStorage'dan verileri yükle
  loadEarthquakesFromLocalStorage();

  // Geçmiş depremleri API'den al
  fetchPastEarthquakes();

  // WebSocket bağlantısını başlat
  connectWebSocket();

  // Otomatik yeniden bağlanma için olay dinleyicisi
  $(window).on("focus", function () {
    if (socket === undefined || socket.readyState !== WebSocket.OPEN) {
      connectWebSocket();
    }
  });

  // Sayfa kapatılmadan önce verileri kaydet
  $(window).on("beforeunload", function () {
    saveEarthquakesToLocalStorage();
  });

  // Ülke ve il filtreleme
  setupFilters();

  // Filtreleme butonlarına tıklama olayları
  $("#apply-filters").on("click", function () {
    applyFilters();
  });

  $("#clear-filters").on("click", function () {
    clearFilters();
  });

  // Test bildirimi butonu
  $("#test-notification").on("click", function () {
    testNotification();
  });
});

// Filtreleme arayüzünü hazırlayan fonksiyon
function setupFilters() {
  // Ülkeleri ve illeri hazırla
  prepareCountryAndRegionData();

  // Ülke seçimini doldur
  const countrySelect = $("#country-filter");
  countrySelect.empty();
  countrySelect.append('<option value="">Tüm Ülkeler</option>');

  // Türkiye'yi ilk sıraya ekle
  if (Object.keys(countryData).includes("Türkiye")) {
    countrySelect.append('<option value="Türkiye">Türkiye</option>');
  }
  Object.keys(countryData)
    .sort()
    .forEach((country) => {
      if (country !== "Türkiye") {
        countrySelect.append(`<option value="${country}">${country}</option>`);
      }
    });

  // Türkiye'yi varsayılan olarak seç
  countrySelect.val("Türkiye");

  // İl listesini güncelle
  updateRegionSelect("Türkiye");
  $("#region-filter").val("");
  $("#region-filter").prop("disabled", false);

  // Ülke seçildiğinde il listesini güncelle
  countrySelect.on("change", function () {
    updateRegionSelect($(this).val());
  });
}

// Ülke seçildiğinde il listesini güncelleyen fonksiyon
function updateRegionSelect(country) {
  const regionSelect = $("#region-filter");
  regionSelect.empty();
  regionSelect.append('<option value="">Tüm İller/Bölgeler</option>');

  if (country && countryData[country]) {
    countryData[country].sort().forEach((region) => {
      regionSelect.append(`<option value="${region}">${region}</option>`);
    });
    regionSelect.prop("disabled", false);
  } else {
    regionSelect.prop("disabled", true);
  }
}

// Ülke ve il verilerini hazırlayan fonksiyon
function prepareCountryAndRegionData() {
  countryData = {};
  regionData = {};

  // Türkiye'yi varsayılan olarak ekle
  countryData["Türkiye"] = [];

  // Mevcut depremlerdeki ülke ve illeri al
  earthquakes.forEach((eq) => {
    if (eq.place) {
      const location = parseLocationInfo(eq.place);
      if (location.country && location.region) {
        // Ülke verisi yoksa oluştur
        if (!countryData[location.country]) {
          countryData[location.country] = [];
        }
        // İli ülkeye ekle (eğer yoksa)
        if (!countryData[location.country].includes(location.region)) {
          countryData[location.country].push(location.region);
        }
        // İl verisi ekle
        regionData[location.region] = location.country;
      }
    }
  });

  // Eğer Türkiye verisi yoksa, el ile Türkiye illeri ekle
  if (countryData["Türkiye"].length === 0) {
    countryData["Türkiye"] = [
      "Adana",
      "Adıyaman",
      "Afyon",
      "Ağrı",
      "Amasya",
      "Ankara",
      "Antalya",
      "Artvin",
      "Aydın",
      "Balıkesir",
      "Bilecik",
      "Bingöl",
      "Bitlis",
      "Bolu",
      "Burdur",
      "Bursa",
      "Çanakkale",
      "Çankırı",
      "Çorum",
      "Denizli",
      "Diyarbakır",
      "Edirne",
      "Elazığ",
      "Erzincan",
      "Erzurum",
      "Eskişehir",
      "Gaziantep",
      "Giresun",
      "Gümüşhane",
      "Hakkari",
      "Hatay",
      "Isparta",
      "İçel",
      "İstanbul",
      "İzmir",
      "Kars",
      "Kastamonu",
      "Kayseri",
      "Kırklareli",
      "Kırşehir",
      "Kocaeli",
      "Konya",
      "Kütahya",
      "Malatya",
      "Manisa",
      "Maraş",
      "Mardin",
      "Muğla",
      "Muş",
      "Nevşehir",
      "Niğde",
      "Ordu",
      "Rize",
      "Sakarya",
      "Samsun",
      "Siirt",
      "Sinop",
      "Sivas",
      "Tekirdağ",
      "Tokat",
      "Trabzon",
      "Tunceli",
      "Şanlıurfa",
      "Uşak",
      "Van",
      "Yozgat",
      "Zonguldak",
      "Aksaray",
      "Bayburt",
      "Karaman",
      "Kırıkkale",
      "Batman",
      "Şırnak",
      "Bartın",
      "Ardahan",
      "Iğdır",
      "Yalova",
      "Karabük",
      "Kilis",
      "Osmaniye",
      "Düzce",
    ];
  }
}

// Konum bilgisini parse eden yardımcı fonksiyon
function parseLocationInfo(place) {
  let country = "";
  let region = "";

  // Türkiye için özel kontroller
  if (
    place.toLowerCase().includes("turkey") ||
    place.toLowerCase().includes("türkiye") ||
    place.toLowerCase().includes("eastern turkey") ||
    place.toLowerCase().includes("western turkey") ||
    place.toLowerCase().includes("central turkey") ||
    place.toLowerCase().includes("southern turkey") ||
    place.toLowerCase().includes("northern turkey")
  ) {
    country = "Türkiye";

    // Türkiye'de bölge isimlerini il isimlerine dönüştür
    const turkeyRegions = {
      "EASTERN TURKEY": "Doğu Anadolu",
      "WESTERN TURKEY": "Batı Anadolu",
      "CENTRAL TURKEY": "İç Anadolu",
      "SOUTHERN TURKEY": "Akdeniz",
      "NORTHERN TURKEY": "Karadeniz",
      "AEGEAN SEA": "Ege",
      "DODECANESE ISLANDS": "Ege Adaları",
    };

    const upperPlace = place.toUpperCase();
    for (const [eng, tr] of Object.entries(turkeyRegions)) {
      if (upperPlace.includes(eng)) {
        region = tr;
        break;
      }
    }

    if (!region) {
      region = "Genel Türkiye";
    }
  }
  // Diğer ülkeler için
  else if (place.includes(",")) {
    const parts = place.split(",");
    if (parts.length >= 2) {
      region = parts[0].trim();
      country = parts[parts.length - 1].trim();
    }
  }
  // Tek parça ise ülke olarak kabul et
  else {
    country = place.trim();
    region = "Genel";
  }

  return { country, region };
}

// Filtreleri uygulayan fonksiyon
function applyFilters() {
  countryFilter = $("#country-filter").val();
  regionFilter = $("#region-filter").val();

  // Tüm marker'ları ve tabloyu güncelle
  refreshMapAndTable();

  // Filtre bilgisini göster
  updateFilterInfo();
}

// Filtreleri temizleyen fonksiyon
function clearFilters() {
  countryFilter = "";
  regionFilter = "";

  // Seçimleri sıfırla
  $("#country-filter").val("");
  $("#region-filter").val("").prop("disabled", true);

  // Tüm marker'ları ve tabloyu güncelle
  refreshMapAndTable();

  // Filtre bilgisini güncelle
  updateFilterInfo();
}

// Filtre bilgisini gösteren fonksiyon
function updateFilterInfo() {
  const filterInfo = $("#filter-info");

  if (countryFilter || regionFilter) {
    let infoText = "Filtre: ";

    if (regionFilter) {
      infoText += `${regionFilter}, `;
    }

    if (countryFilter) {
      infoText += countryFilter;
    } else if (regionFilter) {
      infoText = infoText.slice(0, -2); // Son virgülü kaldır
    }

    filterInfo.text(infoText).show();
  } else {
    filterInfo.hide();
  }
}

// Harita ve tabloyu yenileyen fonksiyon
function refreshMapAndTable() {
  // Tüm marker'ları temizle
  earthquakeLayer.clearLayers();

  // Tablo içeriğini temizle
  $("#deprem-listesi").empty();

  // Filtrelenmiş depremleri göster
  earthquakes.forEach((eq) => {
    if (matchesFilter(eq)) {
      addEarthquakeMarker(eq);
      addEarthquakeToTable(eq);
    }
  });
}

// Deprem filtre koşullarını kontrol eden fonksiyon
function matchesFilter(earthquake) {
  // Filtre yoksa tüm depremleri göster
  if (!countryFilter && !regionFilter) {
    return true;
  }

  // Konum bilgisi yoksa gösterme
  if (!earthquake.place) {
    return false;
  }

  const location = parseLocationInfo(earthquake.place);

  // Hem ülke hem de il filtresi varsa
  if (countryFilter && regionFilter) {
    return (
      location.country === countryFilter && location.region === regionFilter
    );
  }

  // Sadece ülke filtresi varsa
  if (countryFilter) {
    return location.country === countryFilter;
  }

  // Sadece il filtresi varsa
  if (regionFilter) {
    return location.region === regionFilter;
  }

  return false;
}

// Yeni deprem ekleyen fonksiyon
function addEarthquakeToTable(earthquake) {
  const row = $("<tr>");
  row.attr("data-earthquake-id", earthquake.id);
  // Tarih formatı
  const date = moment(earthquake.time);
  const localTime = date.tz("Europe/Istanbul").format("DD.MM.YYYY HH:mm:ss");
  // Tablo satırı içeriği
  row.html(`
        <td data-sort="${date.valueOf()}">${localTime}</td>
        <td><span class="magnitude ${getMagnitudeClass(
          earthquake.magnitude
        )}">${earthquake.magnitude.toFixed(1)}</span></td>
        <td>${earthquake.depth.toFixed(1)}</td>
        <td>${earthquake.place || "Bilinmiyor"}</td>
        <td>${earthquake.lat.toFixed(3)}, ${earthquake.lng.toFixed(3)}</td>
        <td>${earthquake.source}</td>
    `);
  // Satıra tıklama olayı
  row.on("click", function () {
    map.setView([earthquake.lat, earthquake.lng], 8);
    const marker = earthquakeLayer
      .getLayers()
      .find((layer) => layer.options.earthquakeId === earthquake.id);
    if (marker) {
      pulseMarker(marker);
    }
  });
  // Mevcut tüm satırları al ve tarihe göre sırala
  const tbody = $("#deprem-listesi");
  const rows = tbody.children("tr").get();
  const currentRow = row.get(0);
  let inserted = false;
  for (let i = 0; i < rows.length; i++) {
    const existingTime = $(rows[i]).find("td:first").data("sort");
    if (date.valueOf() > existingTime) {
      $(rows[i]).before(row);
      inserted = true;
      break;
    }
  }
  if (!inserted) {
    tbody.append(row);
  }
}

// LocalStorage'dan depremleri yükleyen fonksiyon
function loadEarthquakesFromLocalStorage() {
  try {
    const storedData = localStorage.getItem(STORAGE_KEY);

    if (storedData) {
      const parsedData = JSON.parse(storedData);

      // Verilerin geçerli olup olmadığını kontrol et
      if (Array.isArray(parsedData) && parsedData.length > 0) {
        // Depremleri tarih sırasına göre sırala (en yeniler en üstte)
        earthquakes = parsedData.sort(
          (a, b) => new Date(b.time) - new Date(a.time)
        );

        // Tablo ve haritayı temizle
        $("#deprem-listesi").empty();
        if (earthquakeLayer) {
          earthquakeLayer.clearLayers();
        }

        // Verileri haritada ve tabloda göster
        earthquakes.forEach((earthquake) => {
          if (matchesFilter(earthquake)) {
            addEarthquakeMarker(earthquake);
            addEarthquakeToTable(earthquake);
          }
        });

        console.log(
          `${earthquakes.length} deprem verisi localStorage'dan yüklendi`
        );

        // Son 100 deprem verisi ile sınırla
        limitEarthquakeData();

        // Ülke ve il verilerini hazırla
        prepareCountryAndRegionData();
      }
    }
  } catch (error) {
    console.error("LocalStorage veri yükleme hatası:", error);
  }
}

// Depremleri LocalStorage'a kaydeden fonksiyon
function saveEarthquakesToLocalStorage() {
  try {
    // Son 100 deprem ile sınırla
    limitEarthquakeData();

    // LocalStorage'a JSON olarak kaydet
    localStorage.setItem(STORAGE_KEY, JSON.stringify(earthquakes));
    console.log(
      `${earthquakes.length} deprem verisi localStorage'a kaydedildi`
    );
  } catch (error) {
    console.error("LocalStorage veri kaydetme hatası:", error);
  }
}

// Deprem verilerini son 100 ile sınırlayan yardımcı fonksiyon
function limitEarthquakeData() {
  // Depremleri tarih sırasına göre sırala (en yeniler en üstte)
  earthquakes.sort((a, b) => new Date(b.time) - new Date(a.time));

  // Sadece son 100 depremi tut
  if (earthquakes.length > 100) {
    const removedEarthquakes = earthquakes.splice(100);

    // Kaldırılan depremlerin marker'larını ve tablo satırlarını temizle
    removedEarthquakes.forEach((eq) => {
      removeEarthquakeMarker(eq.id);
      $(`tr[data-earthquake-id="${eq.id}"]`).remove();
    });
  }

  // Tablo içeriğini tamamen temizle
  $("#deprem-listesi").empty();

  // Tüm depremleri yeniden ekle (en yeniden en eskiye doğru)
  earthquakes.forEach((eq) => {
    if (matchesFilter(eq)) {
      addEarthquakeToTable(eq);
    }
  });
}

// Geçmiş depremleri API'den alan fonksiyon
function fetchPastEarthquakes() {
  $.ajax({
    url: PAST_EARTHQUAKES_API,
    method: "GET",
    dataType: "json",
    success: function (response) {
      console.log("Geçmiş deprem verileri alındı:", response);

      if (response && response.features && Array.isArray(response.features)) {
        // API'den gelen veriyi işle
        response.features.forEach((feature) => {
          processEarthquakeFromAPI(feature);
        });

        // Verileri kaydet
        saveEarthquakesToLocalStorage();

        // Ülke ve il verilerini güncelle
        prepareCountryAndRegionData();
        setupFilters();
      }
    },
    error: function (error) {
      console.error("Geçmiş deprem verilerini alma hatası:", error);
    },
  });
}

// API'den gelen depremi işleyen fonksiyon
function processEarthquakeFromAPI(feature) {
  try {
    if (
      !feature ||
      !feature.properties ||
      !feature.geometry ||
      !feature.geometry.coordinates
    ) {
      return;
    }

    const properties = feature.properties;
    const coordinates = feature.geometry.coordinates;

    // Gerekli alanların var olduğunu kontrol et
    if (!properties.source_id || !properties.time || !properties.mag) {
      return;
    }

    // Deprem nesnesini oluştur
    const earthquake = {
      id: properties.source_id,
      time: properties.time,
      magnitude: properties.mag,
      depth: coordinates[2], // Koordinatlarda z ekseni derinliktir
      lat: coordinates[1],
      lng: coordinates[0],
      place: properties.flynn_region || "Bilinmeyen Konum",
      source: properties.source_id
        ? properties.source_id.split(":")[0]
        : "Bilinmeyen Kaynak",
      isNew: true, // Yeni gelen deprem olduğunu işaretle
    };

    // Deprem listesine ekle (eğer zaten yoksa)
    const existingIndex = earthquakes.findIndex(
      (eq) => eq.id === earthquake.id
    );

    if (existingIndex !== -1) {
      // Deprem zaten var, güncelle
      earthquakes[existingIndex] = earthquake;

      if (matchesFilter(earthquake)) {
        updateEarthquakeMarker(earthquake);
        updateEarthquakeInTable(earthquake);
      }
    } else {
      // Yeni deprem, ekle
      earthquakes.push(earthquake);

      if (matchesFilter(earthquake)) {
        addEarthquakeMarker(earthquake);
        addEarthquakeToTable(earthquake);
      }
    }
  } catch (error) {
    console.error("API deprem verisi işleme hatası:", error);
  }
}

// Haritayı başlatan fonksiyon
function initMap() {
  // Haritayı oluştur ve merkezi ayarla (Türkiye merkezli başlatıyoruz)
  map = L.map("map").setView([39.0, 35.0], 5);

  // OpenStreetMap katmanını ekle
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);

  // Deprem marker'ları için katman grubu oluştur
  earthquakeLayer = L.layerGroup().addTo(map);
}

// WebSocket bağlantısını kuran fonksiyon
function connectWebSocket() {
  // Eski bağlantıyı kapat
  if (socket) {
    socket.close();
  }

  // Bağlantı durumunu göster
  updateConnectionStatus("connecting");

  // WebSocket bağlantısını oluştur
  socket = new WebSocket("wss://www.seismicportal.eu/standing_order/websocket");

  // Bağlantı açıldığında
  socket.onopen = function (e) {
    console.log("WebSocket bağlantısı kuruldu");
    updateConnectionStatus("connected");
  };

  // Mesaj geldiğinde
  socket.onmessage = function (event) {
    handleWebSocketMessage(event.data);
  };

  // Hata oluştuğunda
  socket.onerror = function (error) {
    console.error("WebSocket hatası:", error);
    updateConnectionStatus("error");
  };

  // Bağlantı kapandığında
  socket.onclose = function (event) {
    if (event.wasClean) {
      console.log(
        `WebSocket bağlantısı temiz bir şekilde kapatıldı, kod=${event.code} neden=${event.reason}`
      );
    } else {
      console.error("WebSocket bağlantısı kesildi");
    }
    updateConnectionStatus("disconnected");

    // 5 saniye sonra yeniden bağlanmayı dene
    setTimeout(function () {
      connectWebSocket();
    }, 5000);
  };
}

// WebSocket mesajını işleyen fonksiyon
function handleWebSocketMessage(data) {
  try {
    // JSON verisini parse et
    const message = JSON.parse(data);

    // Sadece earthquake tipi mesajları işle
    if (message.type === "earthquake") {
      const quakeData = message.data.properties;

      // Eğer veriler eksikse, işleme
      if (
        !quakeData ||
        !quakeData.mag ||
        !quakeData.time ||
        !message.data.geometry ||
        !message.data.geometry.coordinates
      ) {
        return;
      }

      // Depremi işle
      const newEarthquake = processEarthquake(message.data, true); // WebSocket'ten geldiğini belirt

      // Her yeni deprem geldiğinde LocalStorage'ı güncelle
      saveEarthquakesToLocalStorage();

      // Ülke ve il verilerini güncelle
      prepareCountryAndRegionData();
      setupFilters();
    }
  } catch (error) {
    console.error("Mesaj işleme hatası:", error);
  }
}

// Deprem verisini işleyip haritada ve listede gösteren fonksiyon
function processEarthquake(data, isFromWebSocket = false) {
  // Deprem özelliklerini çıkar
  const properties = data.properties;
  const coordinates = data.geometry.coordinates;

  // Temel deprem bilgilerini al
  const earthquake = {
    id: properties.source_id,
    time: properties.time,
    magnitude: properties.mag,
    depth: coordinates[2],
    lat: coordinates[1],
    lng: coordinates[0],
    place: properties.flynn_region || "Bilinmeyen Konum",
    source: properties.source_id
      ? properties.source_id.split(":")[0]
      : "Bilinmeyen Kaynak",
  };

  // Deprem listesine ekle (eğer zaten yoksa)
  const existingIndex = earthquakes.findIndex((eq) => eq.id === earthquake.id);
  let isNewEarthquake = false;

  if (existingIndex !== -1) {
    // Deprem zaten var, güncelle
    earthquakes[existingIndex] = earthquake;

    if (matchesFilter(earthquake)) {
      updateEarthquakeMarker(earthquake);
      updateEarthquakeInTable(earthquake);
    }
  } else {
    // Yeni deprem, ekle
    earthquakes.push(earthquake);
    isNewEarthquake = true;

    // Depremleri sırala ve limitli sayıda tut
    limitEarthquakeData();

    // Eğer WebSocket'ten gelen yeni bir depremse ve bildirim gösterilmeye değerse
    if (
      isFromWebSocket &&
      isNewEarthquake &&
      isEarthquakeNotificationWorthy(earthquake)
    ) {
      showNewEarthquakeModal(earthquake);
    }
  }

  // Son güncelleme zamanını ayarla
  lastUpdateTime = new Date();

  return isNewEarthquake ? earthquake : null;
}

// Haritaya deprem marker'ı ekleyen fonksiyon
function addEarthquakeMarker(earthquake) {
  // Önceki marker'ı temizle (eğer varsa)
  removeEarthquakeMarker(earthquake.id);

  // Marker boyutunu ve rengini belirle
  const markerSize = calculateMarkerSize(earthquake.magnitude);
  const markerClass = getMarkerClass(earthquake.magnitude);

  // Özel marker div'i oluştur
  const markerIcon = L.divIcon({
    html: `<div class="custom-marker-icon ${markerClass}" style="width: ${markerSize}px; height: ${markerSize}px;">${earthquake.magnitude.toFixed(
      1
    )}</div>`,
    className: "",
    iconSize: [markerSize, markerSize],
    iconAnchor: [markerSize / 2, markerSize / 2],
  });

  // Marker'ı oluştur ve katmana ekle
  const marker = L.marker([earthquake.lat, earthquake.lng], {
    icon: markerIcon,
    zIndexOffset: Math.floor(earthquake.magnitude * 100), // Büyük depremler üstte görünsün
  }).addTo(earthquakeLayer);

  // Popup içeriğini oluştur
  const popupContent = createPopupContent(earthquake);

  // Popup'ı ekle
  marker.bindPopup(popupContent);

  // Marker'ı ID ile sakla
  marker.earthquakeId = earthquake.id;

  // Yeni deprem geldiyse animasyon ekle
  const eventTime = new Date(earthquake.time);
  if (Date.now() - eventTime < 3600000) {
    // Son 1 saat içindeyse
    pulseMarker(marker);
  }
}

// Deprem marker'ını güncelleyen fonksiyon
function updateEarthquakeMarker(earthquake) {
  // Eski marker'ı kaldır ve yenisini ekle
  removeEarthquakeMarker(earthquake.id);
  addEarthquakeMarker(earthquake);
}

// Deprem marker'ını kaldıran fonksiyon
function removeEarthquakeMarker(earthquakeId) {
  earthquakeLayer.eachLayer(function (layer) {
    if (layer.earthquakeId === earthquakeId) {
      earthquakeLayer.removeLayer(layer);
    }
  });
}

// Deprem şiddetine göre marker boyutunu hesaplar
function calculateMarkerSize(magnitude) {
  // Büyüklük arttıkça marker boyutu da artsın
  return Math.max(20, Math.min(50, 15 + magnitude * 5));
}

// Deprem şiddetine göre marker sınıfını belirler
function getMarkerClass(magnitude) {
  if (magnitude >= 5.0) {
    return "custom-marker-severe";
  } else if (magnitude >= 3.0) {
    return "custom-marker-moderate";
  } else {
    return "custom-marker-light";
  }
}

// Deprem için popup içeriğini oluşturur
function createPopupContent(earthquake) {
  const magnitudeClass = getMagnitudeClass(earthquake.magnitude);
  const localTime = moment(earthquake.time).format("DD.MM.YYYY HH:mm:ss");

  return `
        <div class="earthquake-popup">
            <div class="magnitude ${magnitudeClass}">M ${earthquake.magnitude.toFixed(
    1
  )}</div>
            <div class="info"><strong>Zaman:</strong> ${localTime}</div>
            <div class="info"><strong>Konum:</strong> ${earthquake.place}</div>
            <div class="info"><strong>Derinlik:</strong> ${earthquake.depth.toFixed(
              1
            )} km</div>
            <div class="info"><strong>Koordinatlar:</strong> ${earthquake.lat.toFixed(
              4
            )}, ${earthquake.lng.toFixed(4)}</div>
            <div class="info"><strong>Kaynak:</strong> ${
              earthquake.source
            }</div>
        </div>
    `;
}

// Deprem şiddetine göre renk sınıfını belirler
function getMagnitudeClass(magnitude) {
  if (magnitude >= 5.0) {
    return "magnitude-severe";
  } else if (magnitude >= 3.0) {
    return "magnitude-moderate";
  } else {
    return "magnitude-light";
  }
}

// Tablodaki depremi güncelleyen fonksiyon
function updateEarthquakeInTable(earthquake) {
  // Tablodan kaldır ve yeniden ekle
  const rowId = `earthquake-${earthquake.id.replace(/[^a-zA-Z0-9]/g, "-")}`;
  $(`#${rowId}`).remove();
  addEarthquakeToTable(earthquake);
}

// Bağlantı durumunu gösteren fonksiyon
function updateConnectionStatus(status) {
  const statusDiv = $("#connection-status");

  switch (status) {
    case "connecting":
      statusDiv.html(
        '<div class="spinner-border spinner-border-sm text-primary" role="status"></div><span class="ms-2">Bağlanıyor...</span>'
      );
      break;
    case "connected":
      statusDiv.html(
        '<span class="text-success"><i class="fas fa-check-circle"></i> Bağlandı</span>'
      );
      statusDiv.addClass("status-connected").removeClass("status-disconnected");
      break;
    case "disconnected":
      statusDiv.html(
        '<span class="text-danger"><i class="fas fa-times-circle"></i> Bağlantı kesildi, yeniden bağlanıyor...</span>'
      );
      statusDiv.addClass("status-disconnected").removeClass("status-connected");
      break;
    case "error":
      statusDiv.html(
        '<span class="text-danger"><i class="fas fa-exclamation-circle"></i> Bağlantı hatası, yeniden bağlanıyor...</span>'
      );
      statusDiv.addClass("status-disconnected").removeClass("status-connected");
      break;
  }
}

// Marker animasyonu ekleyen fonksiyon
function pulseMarker(marker) {
  const icon = marker.getElement();

  if (icon) {
    $(icon).css({
      animation: "none",
    });

    setTimeout(function () {
      $(icon).css({
        animation: "pulse 1.5s ease-in-out",
        "animation-iteration-count": "3",
      });
    }, 10);
  }
}

// Font Awesome ikonları ekle
function loadFontAwesome() {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href =
    "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css";
  document.head.appendChild(link);
}

// Font Awesome ikonlarını yükle
loadFontAwesome();

// Depremin bildirim gösterilmeye değer olup olmadığını kontrol eden fonksiyon
function isEarthquakeNotificationWorthy(earthquake) {
  // Bildirimler kapalıysa gösterme
  if (!$("#enable-notifications").is(":checked")) {
    return false;
  }

  // Konum bilgisi yoksa gösterme
  if (!earthquake.place) {
    return false;
  }

  // Türkiye'deki depremler için kontrol
  const isTurkeyEarthquake =
    earthquake.place.toLowerCase().includes("turkey") ||
    earthquake.place.toLowerCase().includes("türkiye");

  const threshold = isTurkeyEarthquake
    ? NOTIFICATION_THRESHOLDS.TURKEY
    : NOTIFICATION_THRESHOLDS.WORLDWIDE;

  return earthquake.magnitude >= threshold;
}

// Yeni deprem modalını gösteren fonksiyon
function showNewEarthquakeModal(earthquake) {
  const modal = $("#newEarthquakeModal");

  // Modal içeriğini güncelle
  $("#quake-magnitude").text(`M ${earthquake.magnitude.toFixed(1)}`);
  $("#quake-location").text(earthquake.place || "Bilinmiyor");
  $("#quake-time").text(
    moment(earthquake.time).tz("Europe/Istanbul").format("DD.MM.YYYY HH:mm:ss")
  );
  $("#quake-depth").text(`${earthquake.depth.toFixed(1)} km`);
  $("#quake-coords").text(
    `${earthquake.lat.toFixed(3)}, ${earthquake.lng.toFixed(3)}`
  );

  // Büyüklüğe göre sınıf ekle
  $("#quake-magnitude").attr(
    "class",
    `magnitude ${getMagnitudeClass(earthquake.magnitude)}`
  );

  // Haritada göster butonuna tıklama olayı
  $("#goto-earthquake")
    .off("click")
    .on("click", function () {
      modal.modal("hide");
      map.setView([earthquake.lat, earthquake.lng], 8);
      const marker = earthquakeLayer
        .getLayers()
        .find((layer) => layer.options.earthquakeId === earthquake.id);
      if (marker) {
        pulseMarker(marker);
      }
    });

  // Modalı göster
  modal.modal("show");
}

// Test bildirimi fonksiyonu
function testNotification() {
  const testEarthquake = {
    id: "test-" + Date.now(),
    time: new Date().toISOString(),
    magnitude: 4.5,
    depth: 10.0,
    lat: 39.9334,
    lng: 32.8597,
    place: "Ankara, Türkiye",
    source: "TEST",
  };

  showNewEarthquakeModal(testEarthquake);
}
