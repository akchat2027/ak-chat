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

function sendMessage(event) {
  event.preventDefault();

  const message = input.value.trim();
  if (!message) return;

  const welcome = chat.querySelector(".welcome");
  if (welcome) welcome.remove();

  addMessage(message, "user");
  input.value = "";

  setTimeout(() => {
    addMessage(
      "Hi! I'm AK Chat. I received your message. Real AI connection is coming soon!"
    );
  }, 400);
}

form.addEventListener("submit", sendMessage);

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

const oldHistory = localStorage.getItem("akchat-history");
if (oldHistory) {
  chat.innerHTML = oldHistory;
}

file.addEventListener("change", () => {
  preview.innerHTML = "";
  const selected = file.files[0];

  if (selected) {
    const image = document.createElement("img");
    image.src = URL.createObjectURL(selected);
    preview.appendChild(image);
  }
});