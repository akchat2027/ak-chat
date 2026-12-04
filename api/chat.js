export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ error: "Groq API key missing." });
    }

    const { message = "", image = null } = req.body || {};

    if (!message.trim() && !image) {
      return res.status(400).json({ error: "Enter a message or upload an image." });
    }

    let userContent = message;

    if (image) {
      if (
        typeof image !== "string" ||
        !/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(image)
      ) {
        return res.status(400).json({ error: "Invalid image format." });
      }

      userContent = [
        {
          type: "text",
          text: message.trim() || "Describe this image."
        },
        {
          type: "image_url",
          image_url: { url: image }
        }
      ];
    }

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "qwen/qwen3.8-27b",
          messages: [
            {
              role: "system",
              content: "You are AK CHAT. Reply in Tamil, Tanglish or English according to the user. Understand images and describe visible objects accurately. Do not guess uncertain details."
            },
            {
              role: "user",
              content: userContent
            }
          ],
          temperature: 0.7,
          max_completion_tokens: 1024,
          stream: false
        })
      }
    );

    const raw = await response.text();
    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      return res.status(502).json({
        error: "Invalid response from AI service."
      });
    }

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "AI request failed."
      });
    }

    return res.status(200).json({
      reply: data.choices?.[0]?.message?.content || "No reply received."
    });

  } catch (error) {
    console.error("AK CHAT ERROR:", error);

    return res.status(500).json({
      error: error.message || "Server error."
    });
  }
}