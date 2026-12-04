const chat = document.getElementById("chat");
const form = document.getElementById("composer");
const input = document.getElementById("message");
const sendBtn = document.getElementById("send");
const imageInput = document.getElementById("image");
const preview = document.getElementById("preview");
const clearBtn = document.getElementById("clear");

function addMessage(text, type, imageUrl = null) {
  const row = document.createElement("div");
  row.className = "msg " + (type === "user" ? "user" : "assistant");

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
} {
  const row = document.createElement("div");
  row.className = "msg " + (type === "user" ? "user" : "assistant");

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;

  row.appendChild(bubble);
  chat.appendChild(row);

  chat.scrollTop = chat.scrollHeight;
  return row;
}

async function sendMessage(message, imageFile = null) {
  let loading;

  

  loading = addMessage("AK CHAT is thinking...", "bot");
  sendBtn.disabled = true;

  try {
    let image = null;

    if (imageFile) {
      image = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Image reading failed."));
        reader.readAsDataURL(imageFile);
      });
    }
addMessage(
  message || "Please describe this image.",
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
    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error("Server returned an invalid response.");
    }

    loading.remove();

    if (!response.ok) {
      throw new Error(data.error || "AI request failed.");
    }

    addMessage(data.reply || "No reply received.", "bot");

  } catch (error) {
    loading.remove();
    addMessage("Error: " + error.message, "bot");
  } finally {
    sendBtn.disabled = false;
  }
}

// GO button and Enter key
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

// Image preview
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

// Clear chat
clearBtn.addEventListener("click", function() {
  chat.innerHTML = "";
});

// Welcome suggestion buttons
document.querySelectorAll(".chips button").forEach(button => {
  button.addEventListener("click", function() {
    input.value = button.textContent;
    input.focus();
  });
});

// Voice input
const mic = document.getElementById("mic");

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
