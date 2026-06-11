# 🌸 JYOTHI - AI Mentor for Girls’ Education

This project provides a web-based mentorship platform where schoolgirls can chat with AI mentors (Priya, Anita, Dr. Sunita) for guidance and academic support.

## 🚀 Deployment
- Push to GitHub
- Import into Vercel
- Add environment variable in Vercel settings:
  ```
  OPENAI_API_KEY = your_openai_key_here
  ```
- Deploy → your app will be live at `https://yourproject.vercel.app`

## ✨ Features
- Three mentors with unique personalities
- AI answers powered by OpenAI GPT
- Streaming chat with typing animation
- Fully deployable on Vercel


## 🧪 Local development
- Install Vercel CLI: `npm i -g vercel` (or use `npx vercel dev`)
- Set your API key: on macOS/Linux `export OPENAI_API_KEY=your_key`, on Windows PowerShell `$Env:OPENAI_API_KEY="your_key"`
- Run locally: `npm start` (uses `npx vercel dev`)
- Requires **Node 18+** (for global `fetch`)
