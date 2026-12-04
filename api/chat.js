export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "GROQ_API_KEY is missing in Vercel."
      });
    }

    const { message = "", image = null } = req.body || {};

    if (!message.trim() && !image) {
      return res.status(400).json({
        error: "Please enter a message or upload an image."
      });
    }

    let userContent;

    if (image) {
      if (
        typeof image !== "string" ||
        !/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(image)
      ) {
        return res.status(400).json({
          error: "Invalid image format."
        });
      }

      userContent = [
        {
          type: "text",
          text: message.trim() || "Please describe this image in detail."
        },
        {
          type: "image_url",
          image_url: {
            url: image
          }
        }
      ];
    } else {
      userContent = message;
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
              content: "You are AK CHAT, a friendly AI assistant. Reply naturally in Tamil, Tanglish or English according to the user's language. Understand uploaded images carefully. Identify objects, phones, products and other visible details. If uncertain, clearly say so instead of guessing."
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
      console.error("Invalid Groq response:", raw);

      return res.status(502).json({
        error: "AI service returned an invalid response."
      });
    }

    if (!response.ok) {
      console.error("Groq API error:", data);

      return res.status(response.status).json({
        error: data.error?.message || "AI request failed."
      });
    }

    const reply = data.choices?.[0]?.message?.content;

    return res.status(200).json({
      reply: reply || "No response received."
    });

  } catch (error) {
    console.error("AK CHAT ERROR:", error);

    return res.status(500).json({
      error: error.message || "Server error."
    });
  }
}