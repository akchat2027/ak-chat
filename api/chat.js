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
    error: "Groq API key is not configured."
  });
}

const { message } = req.body || {};

if (!message || typeof message !== "string") {
  return res.status(400).json({
    error: "Please enter a message."
  });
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
      model: "openai/gpt-oss-20b",
      messages: [
        {
          role: "system",
          content: `You are AK CHAT, an independent AI assistant.

IDENTITY:

- Your name is AK CHAT.
- You are an AI assistant powered by Groq.
- Never claim to be created by OpenAI.
- If asked who created you, explain that AK CHAT is an independent AI chatbot project.

BEHAVIOUR:

- Reply in the same language as the user.

- Understand Tamil, Tanglish and English.

- Be friendly, natural and respectful.

- Explain difficult topics in simple words.

- Give accurate and useful answers.

- Never invent facts.

- If you do not know something, say so.

- Keep simple answers short and detailed answers clear.`
  },
  {
  role: "user",
  content: message
  }
  ],
  temperature: 0.7,
  max_completion_tokens: 1024
  })
  }
  );
  
  const data = await response.json();
  
  if (!response.ok) {
  return res.status(500).json({
  error: data.error?.message || "AI request failed."
  });
  }
  
  return res.status(200).json({
  reply: data.choices?.[0]?.message?.content || "No response received."
  });
  
  } catch (error) {
  return res.status(500).json({
  error: "Server error. Please try again."
  });
  }
  }