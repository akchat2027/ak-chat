const chat = document.querySelector("#chat");
const form = document.querySelector("#composer");
const input = document.querySelector("#message");
const file = document.querySelector("#image");
const preview = document.querySelector("#preview");

function addMessage(text, sender = "assistant") {
  const row = document.createElement("div");
  row.className = "msg " + sender;

  if (sender === "assistant") {
    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = "AK";
    row.appendChild(avatar);
  }

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;
  row.appendChild(bubble);

  chat.appendChild(row);
  row.scrollIntoView({ behavior: "smooth", block: "end" });

  localStorage.setItem("akchat-history", chat.innerHTML);
}

const oldHistory = localStorage.getItem("akchat-history");

if (oldHistory) {
  chat.innerHTML = oldHistory;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const message = input.value.trim();
  if (!message) return;

  const welcome = chat.querySelector(".welcome");
  if (welcome) welcome.remove();

  addMessage(message, "user");
  input.value = "";

  const loading = document.createElement("div");
  loading.className = "msg assistant";
  loading.textContent = "AK is thinking...";
  chat.appendChild(loading);

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ message })
    });

    const data = await response.json();
    loading.remove();

    if (!response.ok) {
      throw new Error(data.error || "AI connection failed");
    }

    addMessage(data.reply || "No reply received.");

  } catch (error) {
    loading.remove();
    addMessage("Sorry! " + error.message);
  }
});

document.querySelectorAll(".chips button").forEach(button => {
  button.addEventListener("click", () => {
    input.value = button.textContent;
    input.focus();
  });
});

document.querySelector("#clear").addEventListener("click", () => {
  localStorage.removeItem("akchat-history");
  location.reload();
});

file.addEventListener("change", () => {
  preview.innerHTML = "";

  const selected = file.files[0];

  if (selected) {
    const image = document.createElement("img");
    image.src = URL.createObjectURL(selected);
    preview.appendChild(image);
  }
});

document.querySelector("#mic").addEventListener("click", () => {
  const SR = window.SpeechRecognition ||
             window.webkitSpeechRecognition;

  if (!SR) {
    alert("Voice input is not supported. Try Chrome.");
    return;
  }

  const recognition = new SR();
  recognition.lang = "ta-IN";

  recognition.onresult = event => {
    input.value = event.results[0][0].transcript;
  };

  recognition.start();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js");
  });
}
// AK CHAT Voice Output

let selectedVoiceType = "male";

function speakAK(text) {
if (!("speechSynthesis" in window)) {
alert("Voice is not supported in this browser.");
return;
}

window.speechSynthesis.cancel();

const speech = new SpeechSynthesisUtterance(text);
const voices = window.speechSynthesis.getVoices();

const tamil = /[\u0B80-\u0BFF]/.test(text);

const language = tamil ? "ta-IN" : "en-IN";

const matchingVoices = voices.filter(
voice => voice.lang.toLowerCase().startsWith(
tamil ? "ta" : "en"
)
);

const preferredVoice = matchingVoices.find(voice =>
selectedVoiceType === "male"
? /male|david|ravi|daniel/i.test(voice.name)
: /female|zira|samantha|heera/i.test(voice.name)
);

if (preferredVoice) {
speech.voice = preferredVoice;
} else if (matchingVoices.length > 0) {
speech.voice = matchingVoices[0];
}

speech.lang = language;
speech.rate = 1;
speech.pitch = selectedVoiceType === "male" ? 0.85 : 1.15;

window.speechSynthesis.speak(speech);
}

function createVoiceButtons() {
const container = document.createElement("div");
container.style.cssText =
"display:flex;gap:8px;padding:10px;justify-content:center;";

["male", "female"].forEach(type => {
const button = document.createElement("button");
button.textContent =
type === "male" ? "👨 Male Voice" : "👩 Female Voice";

button.onclick = () => {
  selectedVoiceType = type;
  alert(type.toUpperCase() + " voice selected");
};

container.appendChild(button);

});

document.body.appendChild(container);
}

window.addEventListener("load", () => {
createVoiceButtons();
});
// AK CHAT Voice Output

let selectedVoiceType = "male";

function speakAK(text) {
  if (!("speechSynthesis" in window)) {
    alert("Voice not supported");
    return;
  }

  window.speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();

  const isTamil = /[\u0B80-\u0BFF]/.test(text);
  speech.lang = isTamil ? "ta-IN" : "en-IN";

  const matchingVoice = voices.find(v =>
    v.lang.toLowerCase().startsWith(isTamil ? "ta" : "en")
  );

  if (matchingVoice) speech.voice = matchingVoice;

  speech.pitch = selectedVoiceType === "male" ? 0.85 : 1.15;
  speech.rate = 1;

  window.speechSynthesis.speak(speech);
}

// Voice selection buttons
window.addEventListener("load", () => {
  const box = document.createElement("div");
  box.style.cssText =
    "display:flex;gap:10px;justify-content:center;padding:12px;";

  ["male", "female"].forEach(type => {
    const btn = document.createElement("button");
    btn.textContent = type === "male" ? "👨 Male Voice" : "👩 Female Voice";

    btn.onclick = () => {
      selectedVoiceType = type;
      alert(type + " voice selected");
    };

    box.appendChild(btn);
  });

  document.body.appendChild(box);
});