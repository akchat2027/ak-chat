// AK CHAT - Frontend JavaScript

const SUPABASE_URL = "https://cljoaitksaxlgyufjtum.supabase.co";
const SUPABASE_KEY = "sb_publishable_6YpeA8qH-Uu5kLQHjMMBEg_KHk-tPcX";

const supabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// HTML elements
const authBox = document.getElementById("authBox");
const appArea = document.getElementById("appArea");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");
const authMessage = document.getElementById("authMessage");

const signupBtn = document.getElementById("signupBtn");
const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logoutBtn");

const clearBtn = document.getElementById("clear");
const historyBox = document.getElementById("history");
const chatBox = document.getElementById("chat");

const composer = document.getElementById("composer");
const messageInput = document.getElementById("message");
const sendBtn = document.getElementById("send");

const imageInput = document.getElementById("image");
const preview = document.getElementById("preview");
const micBtn = document.getElementById("mic");

// Chat state
let currentUser = null;
let currentChatId = null;
let messages = [];
let selectedImage = null;
let lastReply = "";

// Display messages
function addMessage(text, sender, image = null) {
  const welcome = chatBox.querySelector(".welcome");
  if (welcome) welcome.remove();

  const bubble = document.createElement("div");
  bubble.className = sender === "user" ? "user-message" : "bot-message";

  const content = document.createElement("p");
  content.textContent = text;
  bubble.appendChild(content);

  if (image) {
    const img = document.createElement("img");
    img.src = image;
    img.style.maxWidth = "200px";
    img.style.borderRadius = "12px";
    bubble.appendChild(img);
  }

  chatBox.appendChild(bubble);
  chatBox.scrollTop = chatBox.scrollHeight;

  return bubble;
}

// Authentication
signupBtn.addEventListener("click", async () => {
  const email = authEmail.value.trim();
  const password = authPassword.value;

  if (!email || !password) {
    authMessage.textContent = "Enter email and password.";
    return;
  }

  signupBtn.disabled = true;
  authMessage.textContent = "Creating account...";

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password
    });

    if (error) throw error;

    authMessage.textContent = data.session
      ? "Account created successfully!"
      : "Account created. Check your email for verification.";

  } catch (error) {
    authMessage.textContent = error.message;
  } finally {
    signupBtn.disabled = false;
  }
});

// Login
loginBtn.addEventListener("click", async () => {
  const email = authEmail.value.trim();
  const password = authPassword.value;

  if (!email || !password) {
    authMessage.textContent = "Enter email and password.";
    return;
  }

  loginBtn.disabled = true;
  authMessage.textContent = "Logging in...";

  try {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

  } catch (error) {
    authMessage.textContent = error.message;
  } finally {
    loginBtn.disabled = false;
  }
});

// Logout
logoutBtn.addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    alert(error.message);
  }
});

// Auth state
supabase.auth.onAuthStateChange(async (event, session) => {
  if (session?.user) {
    currentUser = session.user;
    authBox.hidden = true;
    appArea.hidden = false;

    await loadHistory();
    if (!currentChatId) newChat();
  } else {
    currentUser = null;
    currentChatId = null;
    messages = [];

    authBox.hidden = false;
    appArea.hidden = true;
  }
});

// New Chat
function newChat() {
  currentChatId = null;
  messages = [];
  chatBox.innerHTML = `
    <section class="welcome">
      <div class="orb">AK</div>
      <h1>Hey! I'm AK Chat.</h1>
      <p>Ask me anything. Let's figure it out together.</p>
    </section>
  `;

  messageInput.value = "";
  selectedImage = null;
  preview.innerHTML = "";
}

// Plus button
clearBtn.addEventListener("click", () => {
  newChat();
});

// Save chat
async function saveChat() {
  if (!currentUser || messages.length === 0) return;

  const title = messages.find(m => m.role === "user")?.text
    ?.slice(0, 50) || "New Chat";

  if (currentChatId) {
    const { error } = await supabase
      .from("chat_history")
      .update({ title, messages })
      .eq("id", currentChatId)
      .eq("user_id", currentUser.id);

    if (error) console.error("Chat update:", error);
  } else {
    const { data, error } = await supabase
      .from("chat_history")
      .insert({
        user_id: currentUser.id,
        title,
        messages
      })
      .select()
      .single();

    if (error) {
      console.error("Chat save:", error);
    } else {
      currentChatId = data.id;
    }
  }

  await loadHistory();
}

// Load history
async function loadHistory() {
  if (!currentUser) return;

  const { data, error } = await supabase
    .from("chat_history")
    .select("id,title,created_at")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("History:", error);
    return;
  }

  historyBox.innerHTML = "";

  (data || []).forEach(chat => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = chat.title || "New Chat";
    button.addEventListener("click", () => openChat(chat.id));
    historyBox.appendChild(button);
  });
}

// Open previous chat
async function openChat(id) {
  const { data, error } = await supabase
    .from("chat_history")
    .select("*")
    .eq("id", id)
    .eq("user_id", currentUser.id)
    .single();

  if (error) {
    alert(error.message);
    return;
  }

  currentChatId = data.id;
  messages = Array.isArray(data.messages) ? data.messages : [];

  chatBox.innerHTML = "";

  messages.forEach(item => {
    addMessage(item.text, item.role);
  });
}

// Image selection
imageInput.addEventListener("change", () => {
  const file = imageInput.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("Please select an image.");
    imageInput.value = "";
    return;
  }

  if (file.size > 3 * 1024 * 1024) {
    alert("Image must be below 3 MB.");
    imageInput.value = "";
    return;
  }

  selectedImage = file;

  preview.textContent = "Image selected: " + file.name;
});

// Send message
composer.addEventListener("submit", async (event) => {
  event.preventDefault();

  const message = messageInput.value.trim();
  const imageFile = selectedImage;

  if (!message && !imageFile) return;

  sendBtn.disabled = true;

  const loading = addMessage("AK CHAT is thinking...", "bot");

  try {
    let image = null;

    if (imageFile) {
      image = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(imageFile);
      });
    }

    const userText = message || "Please describe this image.";

    addMessage(userText, "user", image);

    messages.push({
      role: "user",
      text: userText
    });

    messageInput.value = "";
    selectedImage = null;
    imageInput.value = "";
    preview.innerHTML = "";

    await saveChat();

    const history = messages.slice(0, -1).slice(-12).map(item => ({
      role: item.role,
      content: item.text
    }));

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: userText,
        image,
        history
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "AI request failed.");
    }

    loading.remove();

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
});

// Voice output
function speak(text) {
  if (!("speechSynthesis" in window)) {
    alert("Voice output is not supported.");
    return;
  }

  speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-IN";
  utterance.rate = 1;

  speechSynthesis.speak(utterance);
}

// Read last AI reply
const readBtn = document.createElement("button");
readBtn.type = "button";
readBtn.textContent = "🔊 Read";
readBtn.addEventListener("click", () => {
  if (lastReply) speak(lastReply);
});

const stopBtn = document.createElement("button");
stopBtn.type = "button";
stopBtn.textContent = "⏹ Stop";
stopBtn.addEventListener("click", () => speechSynthesis.cancel());

composer.after(readBtn, stopBtn);

// Voice input
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.lang = "en-IN";
  recognition.interimResults = false;

  micBtn.addEventListener("click", () => {
    recognition.start();
    micBtn.textContent = "🎙 Listening...";
  });

  recognition.onresult = event => {
    messageInput.value = event.results[0][0].transcript;
    micBtn.textContent = "🎙";
  };

  recognition.onerror = () => {
    micBtn.textContent = "🎙";
  };

  recognition.onend = () => {
    micBtn.textContent = "🎙";
  };
} else {
  micBtn.addEventListener("click", () => {
    alert("Voice input is not supported in this browser.");
  });
}

// Suggestion buttons
document.querySelectorAll(".chips button").forEach(button => {
  button.addEventListener("click", () => {
    messageInput.value = button.textContent.trim();
    messageInput.focus();
  });
});

// Start app
async function startApp() {
  authMessage.textContent = "Checking account...";

  const { data, error } = await supabase.auth.getSession();

  if (error) {
    authMessage.textContent = error.message;
    return;
  }

  if (data.session) {
    currentUser = data.session.user;
    authBox.hidden = true;
    appArea.hidden = false;
    await loadHistory();
    newChat();
  } else {
    authMessage.textContent = "";
  }
}

startApp();