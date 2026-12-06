/* ---------- Карта ---------- */
const PLACES = {
  miem:     { name: "МИЭМ НИУ ВШЭ", address: "Таллинская ул., д. 34", coords: [37.4097, 55.8031] },
  pokrovka: { name: "НИУ ВШЭ, Покровка", address: "Покровский бульвар, д. 11", coords: [37.6481, 55.7540] }
};
let map, popup;

function initMap() {
  // метка для каждого места
  const features = Object.keys(PLACES).map(key =>
    new ol.Feature({ geometry: new ol.geom.Point(ol.proj.fromLonLat(PLACES[key].coords)), key: key }));

  popup = new ol.Overlay({ element: document.getElementById("popup"), positioning: "bottom-center", offset: [0, -14] });

  map = new ol.Map({
    target: "map",
    layers: [
      new ol.layer.Tile({ source: new ol.source.OSM() }),
      new ol.layer.Vector({// метки
        source: new ol.source.Vector({ features: features }),
        style: { "circle-radius": 9, "circle-fill-color": "#1b3a8a", "circle-stroke-color": "#f5b700", "circle-stroke-width": 3 }
      })
    ],
    overlays: [popup],
    view: new ol.View({ center: ol.proj.fromLonLat(PLACES.miem.coords), zoom: 15 })
  });
}

function showPopup(key) {
  const p = PLACES[key];
  popup.getElement().innerHTML = "<strong>" + p.name + "</strong><br>" + p.address;
  popup.setPosition(ol.proj.fromLonLat(p.coords));
}

// клик по метке — показать адрес, мимо — скрыть
function onMapClick(event) {
  const f = map.forEachFeatureAtPixel(event.pixel, f => f);
  f ? showPopup(f.get("key")) : popup.setPosition(undefined);
}

function flyTo(key) {
  map.getView().animate({ center: ol.proj.fromLonLat(PLACES[key].coords), zoom: 16 });
  showPopup(key);
}

/* ---------- Чат ---------- */
// ключевые слова и ответ
const REPLIES = [
  [["привет", "здравств"], "Привет! Рада, что вы заглянули"],
  [["вкр", "диплом"], "Тема ВКР — совершенствование работы склада на основе инновационных технологий."],
  [["оценк", "балл"], "Средний балл — 7,56. Таблица есть на главной."],
  [["проект"], "У меня три проекта: орбиты вокруг L2, сверхпластическая формовка и распознавание текста с VLM."],
  [["миэм", "где", "адрес"], "МИЭМ — Москва, Таллинская ул., д. 34. Он есть на карте!"],
  [["спасибо", "пока"], "Пожалуйста! Заходите ещё"]
];
const DEFAULT_REPLY = "Спасибо, отвечу чуть позже";
const VOICE_REPLY = "Спасибо за голосовое! Послушаю позже";

let messages, input, mic, recorder;

function findReply(text) {
  text = text.toLowerCase();
  const found = REPLIES.find(r => r[0].some(word => text.includes(word)));
  return found ? found[1] : DEFAULT_REPLY;
}

function addMessage(who, content) {
  const msg = document.createElement("div");
  msg.className = "msg msg-" + who;
  msg.append(content);
  messages.append(msg);
  messages.scrollTop = messages.scrollHeight;
}

// ответ через секунду
function reply(text) {
  setTimeout(() => addMessage("author", text), 1000);
}

function toggleChat() {
  document.getElementById("chat").classList.toggle("open");
  input.focus();
}

function onSend(event) {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  addMessage("me", text);
  input.value = "";
  reply(findReply(text));
}

// первый клик — запись, второй — отправка 
function onMic() {
  if (recorder && recorder.state === "recording") return recorder.stop();
  navigator.mediaDevices.getUserMedia({ audio: true })
    .then(stream => {
      const chunks = [];
      recorder = new MediaRecorder(stream);
      recorder.ondataavailable = e => chunks.push(e.data);
      recorder.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        mic.classList.remove("recording");
        const audio = document.createElement("audio");
        audio.controls = true;
        audio.src = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }));
        addMessage("me", audio);
        reply(VOICE_REPLY);
      };
      recorder.start();
      mic.classList.add("recording");
    })
    .catch(() => addMessage("author", "Нет доступа к микрофону"));
}

/* ---------- Запуск ---------- */
window.onload = function () {
  messages = document.getElementById("chat-messages");
  input = document.getElementById("chat-input");
  mic = document.getElementById("chat-mic");

  document.getElementById("chat-toggle").onclick = toggleChat;
  document.getElementById("chat-close").onclick = toggleChat;
  document.getElementById("chat-form").onsubmit = onSend;
  mic.onclick = onMic;

  initMap();
  map.on("singleclick", onMapClick);
  document.getElementById("btn-miem").onclick = () => flyTo("miem");
  document.getElementById("btn-pokrovka").onclick = () => flyTo("pokrovka");
};
