// api/ask.js
// CommonJS version with global fetch (Node 18+), Server-Sent Events streaming from OpenAI Chat Completions API

module.exports = async function handler(req, res) {
  try {
    if (req.method !== "POST") {
      res.statusCode = 405;
      res.setHeader("Content-Type", "application/json");
      return res.end(JSON.stringify({ error: "Method not allowed" }));
    }

    const chunks = [];
    for await (const chunk of req) {
      chunks.push(chunk);
    }
    const bodyStr = Buffer.concat(chunks).toString("utf8");
    let payload = {};
    try {
      payload = JSON.parse(bodyStr || "{}");
    } catch (_) {
      // ignore parse error
    }

    const mentor = payload.mentor || "Mentor";
    const message = (payload.message || "").toString().trim();

    if (!message) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json");
      return res.end(JSON.stringify({ error: "Message is required" }));
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      return res.end(JSON.stringify({ error: "Missing OPENAI_API_KEY" }));
    }

    const mentorProfiles = {
      "Priya": "You are Priya, a warm and encouraging mentor for schoolgirls. Explain simply and kindly.",
      "Anita": "You are Anita, practical and motivating. Give clear explanations with relatable examples.",
      "Dr. Sunita": "You are Dr. Sunita, formal and knowledgeable. Guide with academic depth and clarity."
    };
    const systemPrompt = mentorProfiles[mentor] || "You are a helpful mentor.";

    // Prepare SSE response
    res.statusCode = 200;
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");

    // ping comment to keep connection open for some proxies
    res.write(": connected\n\n");

    // Call OpenAI Chat Completions with streaming
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        stream: true,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: message }
        ],
        temperature: 0.7
      })
    });

    if (!response.ok || !response.body) {
      const text = await response.text().catch(() => "");
      res.write(`event: error\ndata: ${JSON.stringify({ error: "Upstream error", detail: text })}\n\n`);
      return res.end();
    }

    // Read the stream line-by-line and forward tokens as "data: <token>"
    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      // OpenAI streams as "data: {...}\n\n"
      let parts = buffer.split("\n\n");
      buffer = parts.pop(); // keep last partial

      for (const part of parts) {
        const line = part.trim();
        if (!line.startsWith("data:")) continue;
        const data = line.replace(/^data:\s*/, "");
        if (data === "[DONE]") {
          res.write(`data: [DONE]\n\n`);
          res.end();
          return;
        }
        try {
          const json = JSON.parse(data);
          const delta = json.choices?.[0]?.delta?.content || "";
          if (delta) {
            // send incremental token
            res.write(`data: ${delta}\n\n`);
          }
        } catch {
          // ignore json parse errors for keepalive lines
        }
      }
    }

    // End the SSE if stream finishes without [DONE]
    res.write(`data: [DONE]\n\n`);
    res.end();
  } catch (err) {
    try {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "Server error", detail: String(err && err.message || err) }));
    } catch {}
  }
};
