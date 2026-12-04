const SUPABASE_URL = "https://cljoaitksaxlgyufjtum.supabase.co";
const SUPABASE_KEY = "sb_publishable_6YpeA8qH-Uu5kLQHjMMBEg_KHk-tPcX ";

const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const chat = document.getElementById("chat");
const form = document.getElementById("composer");
const input = document.getElementById("message");
const sendBtn = document.getElementById("send");
const imageInput = document.getElementById("image");
const preview = document.getElementById("preview");
const clearBtn = document.getElementById("clear");
const mic = document.getElementById("mic");

const authBox = document.getElementById("authBox");
const appArea = document.getElementById("appArea");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");
const authMessage = document.getElementById("authMessage");
const historyBox = document.getElementById("history");

let currentUser = null;
let activeChatId = null;
let messages = [];
let lastReply = "";
let availableVoices = [];

const voicePanel = document.createElement("div");
voicePanel.style.cssText =
  "display:flex;gap:8px;padding:8px;align-items:center;flex-wrap:wrap;";

const voiceSelect = document.createElement("select");
voiceSelect.style.cssText =
  "padding:9px;border-radius:10px;background:#101a2d;color:white;max-width:55%;";

const speakBtn = document.createElement("button");
speakBtn.type = "button";
speakBtn.textContent = "🔊 Read";

const stopBtn = document.createElement("button");
stopBtn.type = "button";
stopBtn.textContent = "⏹ Stop";

voicePanel.append(voiceSelect, speakBtn, stopBtn);
form.before(voicePanel);

function loadVoices() {
  if (!("speechSynthesis" in window)) return;

  availableVoices = speechSynthesis.getVoices();
  voiceSelect.innerHTML = "";

  const option = document.createElement("option");
  option.value = "";
  option.textContent = "System default voice";
  voiceSelect.appendChild(option);

  availableVoices.forEach((voice, index) => {
    const item = document.createElement("option");
    item.value = index;
    item.textContent = `${voice.name} (${voice.lang})`;
    voiceSelect.appendChild(item);
  });
}

if ("speechSynthesis" in window) {
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;
}

function speakText(text) {
  if (!("speechSynthesis" in window)) return;

  speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(text);
  if (voiceSelect.value !== "") {
    speech.voice = availableVoices[Number(voiceSelect.value)];
  }

  speechSynthesis.speak(speech);
}

speakBtn.onclick = () => {
  if (lastReply) speakText(lastReply);
};

stopBtn.onclick = () => speechSynthesis.cancel();

function addMessage(text, type, imageUrl = null) {
  const row = document.createElement("div");
  row.className = "msg " + (type === "user" ? "user" : "assistant");

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  if (imageUrl) {
    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = "Uploaded image";
    img.style.cssText = "max-width:220px;width:100%;border-radius:12px;margin-bottom:8px;";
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

function showApp() {
  authBox.hidden = true;
  appArea.hidden = false;
}

function showLogin() {
  authBox.hidden = false;
  appArea.hidden = true;
}

async function signUp() {
  authMessage.textContent = "Creating account...";

  const { error } = await db.auth.signUp({
    email: authEmail.value.trim(),
    password: authPassword.value
  });

  authMessage.textContent = error
    ? error.message
    : "Account created. Check your email if verification is required.";
}

async function signIn() {
  authMessage.textContent = "Logging in...";

  const { data, error } = await db.auth.signInWithPassword({
    email: authEmail.value.trim(),
    password: authPassword.value
  });

  if (error) {
    authMessage.textContent = error.message;
    return;
  }

  currentUser = data.user;
  showApp();
  await loadHistory();
  newChat();
}

document.getElementById("signupBtn").onclick = signUp;
document.getElementById("loginBtn").onclick = signIn;

document.getElementById("logoutBtn").onclick = async () => {
  await db.auth.signOut();
  currentUser = null;
  activeChatId = null;
  messages = [];
  showLogin();
};

async function loadHistory() {
  historyBox.innerHTML = "<p>Loading chats...</p>";

  const { data, error } = await db
    .from("chat_history")
    .select("id,title,created_at")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false });

  historyBox.innerHTML = "";

  if (error) {
    historyBox.textContent = error.message;
    return;
  }

  (data || []).forEach(item => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.title || "New Chat";
    button.onclick = () => openChat(item.id);
    historyBox.appendChild(button);
  });
}

function newChat() {
  activeChatId = null;
  messages = [];
  lastReply = "";
  chat.innerHTML = `
    <section class="welcome">
      <div class="orb">AK</div>
      <h1>Hey! I'm AK Chat.</h1>
      <p>Ask me anything. Let's figure it out together.</p>
    </section>`;
}

async function openChat(id) {
  const { data, error } = await db
    .from("chat_history")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    alert(error.message);
    return;
  }

  activeChatId = data.id;
  messages = data.messages || [];
  lastReply = "";

  chat.innerHTML = "";

  messages.forEach(item => {
    addMessage(item.text, item.role);
    if (item.role === "assistant") lastReply = item.text;
  });
}

async function saveChat() {
  if (!currentUser || messages.length === 0) return;

  const title = messages.find(item => item.role === "user")?.text
    ?.slice(0, 45) || "New Chat";

  if (!activeChatId) {
    const { data, error } = await db
      .from("chat_history")
      .insert({
        user_id: currentUser.id,
        title,
        messages
      })
      .select("id")
      .single();

    if (error) {
      console.error("Chat save error:", error.message);
      return;
    }

    activeChatId = data.id;
  } else {
    const { error } = await db
      .from("chat_history")
      .update({ title, messages })
      .eq("id", activeChatId);

    if (error) console.error("Chat update error:", error.message);
  }

  await loadHistory();
}

async function sendMessage(message, imageFile = null) {
  sendBtn.disabled = true;

  const loading = addMessage("AK CHAT is thinking...", "bot");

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

    const userText = message || (image ? "Please describe this image." : "");

    addMessage(userText, "user", image);

    messages.push({
      role: "user",
      text: userText
    });

    await saveChat();

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, image })
    });

    const data = await response.json();

    loading.remove();

    if (!response.ok) {
      throw new Error(data.error || "AI request failed.");
    }

    lastReply = data.reply || "No reply received.";
    addMessage(lastReply, "bot");

    messages.push({
      role: "assistant",
      text: lastReply
    });

    await saveChat();

  } catch (error) {
    loading.remove();
    addMessage("Error: " + error.message, "bot");
  } finally {
    sendBtn.disabled = false;
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();

  const message = input.value.trim();
  const imageFile = imageInput.files[0] || null;

  if (!message && !imageFile) return;

  input.value = "";
  imageInput.value = "";
  preview.innerHTML = "";

  sendMessage(message, imageFile);
});

imageInput.addEventListener("change", () => {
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

clearBtn.addEventListener("click", () => {
  newChat();
  if ("speechSynthesis" in window) speechSynthesis.cancel();
});

document.querySelectorAll(".chips button").forEach(button => {
  button.onclick = () => {
    input.value = button.textContent;
    input.focus();
  };
});

if ("webkitSpeechRecognition" in window) {
  mic.onclick = () => {
    const recognition = new webkitSpeechRecognition();
    recognition.lang = "en-IN";
    recognition.onresult = event => {
      input.value = event.results[0][0].transcript;
    };
    recognition.start();
  };
} else {
  mic.onclick = () => alert("Voice input is not supported in this browser.");
}

async function startApp() {
  const { data } = await db.auth.getSession();

  if (data.session) {
    currentUser = data.session.user;
    showApp();
    await loadHistory();
    newChat();
  } else {
    showLogin();
  }
}

db.auth.onAuthStateChange((_event, session) => {
  if (!session) {
    currentUser = null;
    showLogin();
  }
});

startApp();