const chat = document.querySelector("#chat");
const form = document.querySelector("#composer");
const input = document.querySelector("#message");
const file = document.querySelector("#image");
const preview = document.querySelector("#preview");

let selectedVoiceType = "male";

// DISPLAY MESSAGE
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

// CHAT HISTORY
const oldHistory = localStorage.getItem("akchat-history");

if (oldHistory) {
  chat.innerHTML = oldHistory;
}

// VOICE OUTPUT
function speakAK(text) {
  if (!("speechSynthesis" in window)) {
    alert("Voice is not supported. Try Chrome browser.");
    return;
  }

  window.speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();

  const isTamil = /[\u0B80-\u0BFF]/.test(text);
  speech.lang = isTamil ? "ta-IN" : "en-IN";

  const matchingVoices = voices.filter(voice =>
    voice.lang.toLowerCase().startsWith(isTamil ? "ta" : "en")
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

  speech.pitch = selectedVoiceType === "male" ? 0.85 : 1.15;
  speech.rate = 1;

  window.speechSynthesis.speak(speech);
}

// SEND MESSAGE TO AI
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

    const reply = data.reply || "No reply received.";

    addMessage(reply);
    speakAK(reply);

  } catch (error) {
    loading.remove();
    addMessage("Sorry! " + error.message);
  }
});

// SUGGESTION BUTTONS
document.querySelectorAll(".chips button").forEach(button => {
  button.addEventListener("click", () => {
    input.value = button.textContent;
    input.focus();
  });
});

// CLEAR CHAT
document.querySelector("#clear").addEventListener("click", () => {
  localStorage.removeItem("akchat-history");
  window.speechSynthesis?.cancel();
  location.reload();
});

// IMAGE PREVIEW
file.addEventListener("change", () => {
  preview.innerHTML = "";

  const selected = file.files[0];

  if (selected) {
    const image = document.createElement("img");
    image.src = URL.createObjectURL(selected);
    preview.appendChild(image);
  }
});

// VOICE INPUT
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

// MALE / FEMALE VOICE BUTTONS
window.addEventListener("load", () => {
  const box = document.createElement("div");

  box.style.cssText =
    "display:flex;gap:10px;justify-content:center;padding:12px;";

  ["male", "female"].forEach(type => {
    const button = document.createElement("button");

    button.textContent =
      type === "male" ? "👨 Male Voice" : "👩 Female Voice";

    button.onclick = () => {
      selectedVoiceType = type;
      alert(type.toUpperCase() + " voice selected");
    };

    box.appendChild(button);
  });

  document.body.appendChild(box);
});

// SERVICE WORKER
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js");
  });
}