const chat = document.getElementById("chat");
const form = document.getElementById("composer");
const input = document.getElementById("message");
const sendBtn = document.getElementById("send");
const imageInput = document.getElementById("image");
const preview = document.getElementById("preview");
const clearBtn = document.getElementById("clear");
const mic = document.getElementById("mic");

// VOICE OUTPUT CONTROLS
const voicePanel = document.createElement("div");
voicePanel.style.cssText =
  "display:flex;gap:8px;padding:8px;align-items:center;flex-wrap:wrap;";

const voiceSelect = document.createElement("select");
voiceSelect.style.cssText =
  "padding:9px;border-radius:10px;background:#101a2d;color:white;max-width:55%;";

const speakBtn = document.createElement("button");
speakBtn.type = "button";
speakBtn.textContent = "🔊 Read";
speakBtn.style.cssText =
  "padding:9px 14px;border-radius:10px;background:#1769ff;color:white;border:0;";

const stopBtn = document.createElement("button");
stopBtn.type = "button";
stopBtn.textContent = "⏹ Stop";
stopBtn.style.cssText =
  "padding:9px 14px;border-radius:10px;background:#333;color:white;border:0;";

voicePanel.append(voiceSelect, speakBtn, stopBtn);
document.getElementById("composer").before(voicePanel);

let availableVoices = [];
let lastReply = "";

function loadVoices() {
  if (!("speechSynthesis" in window)) return;

  availableVoices = speechSynthesis.getVoices();
  voiceSelect.innerHTML = "";

  const defaultOption = document.createElement("option");
  defaultOption.value = "";
  defaultOption.textContent = "System default voice";
  voiceSelect.appendChild(defaultOption);

  availableVoices.forEach((voice, index) => {
    const option = document.createElement("option");
    option.value = index;
    option.textContent = voice.name + " (" + voice.lang + ")";
    voiceSelect.appendChild(option);
  });
}

if ("speechSynthesis" in window) {
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;
}

function speakText(text) {
  if (!("speechSynthesis" in window)) {
    alert("Voice output is not supported in this browser.");
    return;
  }

  speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(text);
  const selectedVoice = voiceSelect.value;

  if (selectedVoice !== "") {
    speech.voice = availableVoices[Number(selectedVoice)];
  }

  speech.rate = 1;
  speech.pitch = 1;

  speechSynthesis.speak(speech);
}

speakBtn.addEventListener("click", () => {
  if (lastReply) {
    speakText(lastReply);
  } else {
    alert("First send a message and get an AI reply.");
  }
});

stopBtn.addEventListener("click", () => {
  if ("speechSynthesis" in window) {
    speechSynthesis.cancel();
  }
});

// CHAT MESSAGES
function addMessage(text, type, imageUrl = null) {
  const row = document.createElement("div");
  row.className =
    "msg " + (type === "user" ? "user" : "assistant");

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  if (imageUrl) {
    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = "Uploaded image";
    img.style.maxWidth = "220px";
    img.style.width = "100%";
    img.style.borderRadius = "12px";
    img.style.marginBottom = "8px";
    bubble.appendChild(img);
  }

  if (text) {
    const textElement = document.createElement("div");
    textElement.textContent = text;
    bubble.appendChild(textElement);
  }

  row.appendChild(bubble);
  chat.appendChild(row);
  chat.scrollTop = chat.scrollHeight;

  return row;
}

// SEND MESSAGE
async function sendMessage(message, imageFile = null) {
  sendBtn.disabled = true;

  const loading = addMessage("AK CHAT is thinking...", "bot");

  try {
    let image = null;

    if (imageFile) {
      image = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () =>
          reject(new Error("Image reading failed."));
        reader.readAsDataURL(imageFile);
      });
    }

    addMessage(
      message || (image ? "Please describe this image." : ""),
      "user",
      image
    );

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ message, image })
    });

    const raw = await response.text();
    const data = JSON.parse(raw);

    loading.remove();

    if (!response.ok) {
      throw new Error(data.error || "AI request failed.");
    }

    lastReply = data.reply || "No reply received.";
    addMessage(lastReply, "bot");

  } catch (error) {
    loading.remove();
    addMessage("Error: " + error.message, "bot");
  } finally {
    sendBtn.disabled = false;
  }
}

// GO BUTTON
form.addEventListener("submit", function(event) {
  event.preventDefault();

  const message = input.value.trim();
  const imageFile = imageInput.files[0] || null;

  if (!message && !imageFile) return;

  input.value = "";
  imageInput.value = "";
  preview.innerHTML = "";

  sendMessage(message, imageFile);
});

// IMAGE PREVIEW
imageInput.addEventListener("change", function() {
  preview.innerHTML = "";

  const file = imageInput.files[0];
  if (!file) return;

  if (file.size > 3 * 1024 * 1024) {
    alert("Image must be below 3 MB.");
    imageInput.value = "";
    return;
  }

  const img = document.createElement("img");
  img.src = URL.createObjectURL(file);
  img.style.maxWidth = "120px";
  img.style.borderRadius = "12px";
  preview.appendChild(img);
});

// CLEAR CHAT
clearBtn.addEventListener("click", function() {
  chat.innerHTML = "";
  lastReply = "";

  if ("speechSynthesis" in window) {
    speechSynthesis.cancel();
  }
});

// SUGGESTION BUTTONS
document.querySelectorAll(".chips button").forEach(button => {
  button.addEventListener("click", function() {
    input.value = button.textContent;
    input.focus();
  });
});

// VOICE INPUT
if ("webkitSpeechRecognition" in window) {
  mic.addEventListener("click", function() {
    const recognition = new webkitSpeechRecognition();
    recognition.lang = "en-IN";

    recognition.onresult = event => {
      input.value = event.results[0][0].transcript;
    };

    recognition.start();
  });
} else {
  mic.addEventListener("click", () => {
    alert("Voice input is not supported in this browser.");
  });
}