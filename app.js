async function sendMessage(message, imageFile = null) {
  const loading = document.createElement("div");

  loading.className = "message bot";
  loading.textContent = "AK CHAT is thinking...";

  chat.appendChild(loading);

  try {
    let image = null;

    if (imageFile) {
      image = await new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(
          new Error("Image reading failed.")
        );

        reader.readAsDataURL(imageFile);
      });
    }

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message,
        image
      })
    });

    const data = await response.json();

    loading.remove();

    if (!response.ok) {
      throw new Error(data.error || "AI request failed.");
    }

    addMessage(data.reply, "bot");
    speakAK(data.reply);

  } catch (error) {
    loading.remove();
    addMessage("Error: " + error.message, "bot");
  }
}

