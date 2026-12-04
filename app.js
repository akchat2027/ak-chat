// =====================================
// AK CHAT - COMPLETE APP.JS
// =====================================

const chat = document.querySelector("#chat");
const form = document.querySelector("#composer");
const input = document.querySelector("#message");
const file = document.querySelector("#image");
const preview = document.querySelector("#preview");

let selectedVoiceType = "male";
let selectedImage = null;

// =====================================
// LOAD CHAT HISTORY
// =====================================

let chatHistory = [];

try {
  chatHistory = JSON.parse(
    localStorage.getItem("akchat_history") || "[]"
  );
} catch {
  chatHistory = [];
}

function saveHistory() {
  localStorage.setItem(
    "akchat_history",
    JSON.stringify(chatHistory)
  );
}

// =====================================
// DISPLAY MESSAGE
// =====================================

function addMessage(text, sender) {
  const message = document.createElement("div");

  message.className = "message " + sender;
  message.textContent = text;

  chat.appendChild(message);
  chat.scrollTop = chat.scrollHeight;

  chatHistory.push({
    text,
    sender
  });

  saveHistory();
}

function loadHistory() {
  chat.innerHTML = "";

  chatHistory.forEach(item => {
    const message = document.createElement("div");

    message.className = "message " + item.sender;
    message.textContent = item.text;

    chat.appendChild(message);
  });

  chat.scrollTop = chat.scrollHeight;
}

loadHistory();

// =====================================
// CLEAR CHAT
// =====================================

function clearChat() {
  if (!confirm("Clear all chat history?")) return;

  chatHistory = [];

  localStorage.removeItem("akchat_history");

  chat.innerHTML = "";
}

// =====================================
// IMAGE UPLOAD AND PREVIEW
// =====================================

if (file) {
  file.addEventListener("change", () => {
    const selectedFile = file.files[0];

    if (!selectedFile) return;

    if (!selectedFile.type.startsWith("image/")) {
      alert("Please select an image.");
      file.value = "";
      return;
    }

    selectedImage = selectedFile;

    if (preview) {
      preview.innerHTML = "";

      const image = document.createElement("img");

      image.src = URL.createObjectURL(selectedFile);
      image.style.maxWidth = "150px";
      image.style.borderRadius = "10px";

      preview.appendChild(image);
    }
  });
}

// =====================================
// MALE / FEMALE VOICE OUTPUT
// =====================================

function speakAK(text) {
  if (!("speechSynthesis" in window)) {
    alert("Voice is not supported. Try Chrome browser.");
    return;
  }

  window.speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(text);

  const isTamil = /[\u0B80-\u0BFF]/.test(text);

  speech.lang = isTamil ? "ta-IN" : "en-IN";
  speech.rate = 0.9;
  speech.volume = 1;

  const voices = window.speechSynthesis.getVoices();

  const languageVoices = voices.filter(voice =>
    voice.lang.toLowerCase().startsWith(isTamil ? "ta" : "en")
  );

  const maleVoice = languageVoices.find(voice =>
    /male|david|daniel|ravi|kumar/i.test(voice.name)
  );

  const femaleVoice = languageVoices.find(voice =>
    /female|zira|samantha|heera/i.test(voice.name)
  );

  if (selectedVoiceType === "male") {
    if (maleVoice) speech.voice = maleVoice;
    speech.pitch = 0.85;
  } else {
    if (femaleVoice) speech.voice = femaleVoice;
    speech.pitch = 1.15;
  }

  window.speechSynthesis.speak(speech);
}

// =====================================
// VOICE INPUT - TAMIL / ENGLISH
// =====================================

const SpeechRecognition =
  window.SpeechRecognition ||
  window.webkitSpeechRecognition;

function startVoiceInput() {
  if (!SpeechRecognition) {
    alert("Voice input is not supported. Use Chrome.");
    return;
  }

  const recognition = new SpeechRecognition();

  recognition.lang = "ta-IN";
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onresult = event => {
    input.value = event.results[0][0].transcript;
  };

  recognition.onerror = () => {
    alert("Voice input failed. Please try again.");
  };

  recognition.start();
}

// =====================================
// AI CHAT - GROQ BACKEND
// =====================================

async function sendMessage(message) {
  const loading = document.createElement("div");

  loading.className = "message bot";
  loading.textContent = "AK CHAT is thinking...";

  chat.appendChild(loading);

  chat.scrollTop = chat.scrollHeight;

  try {
    const response = await fetch("/api/chat", {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        message: message
      })
    });

    const data = await response.json();

    loading.remove();

    if (!response.ok) {
      throw new Error(data.error || "AI request failed.");
    }

    const reply = data.reply || "No response received.";

    addMessage(reply, "bot");

    speakAK(reply);

  } catch (error) {
    loading.remove();

    addMessage(
      "Error: " + error.message,
      "bot"
    );
  }
}

// =====================================
// SEND MESSAGE
// =====================================

if (form) {
  form.addEventListener("submit", async event => {
    event.preventDefault();

    const message = input.value.trim();

    if (!message && !selectedImage) return;

    if (selectedImage) {
      addMessage(
        "Image selected: " + selectedImage.name,
        "user"
      );

      alert(
        "Image preview is ready. Image analysis needs backend support."
      );

      selectedImage = null;
      file.value = "";

      if (preview) preview.innerHTML = "";

      if (!message) {
        input.value = "";
        return;
      }
    }

    addMessage(message, "user");

    input.value = "";

    await sendMessage(message);
  });
}

// =====================================
// VOICE SELECTION BUTTONS
// =====================================

function createVoiceButtons() {
  const box = document.createElement("div");

  box.style.display = "flex";
  box.style.gap = "10px";
  box.style.padding = "10px";
  box.style.flexWrap = "wrap";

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

  const micButton = document.createElement("button");

  micButton.textContent = "🎤 Voice Input";

  micButton.onclick = startVoiceInput;

  box.appendChild(micButton);

  const clearButton = document.createElement("button");

  clearButton.textContent = "🗑️ Clear Chat";

  clearButton.onclick = clearChat;

  box.appendChild(clearButton);

  document.body.appendChild(box);
}

createVoiceButtons();

// =====================================
// SERVICE WORKER
// =====================================

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js")
      .catch(error => {
        console.log("Service worker error:", error);
      });
  });
}