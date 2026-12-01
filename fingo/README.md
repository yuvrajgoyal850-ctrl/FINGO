# FINGO

FINGO is a Next.js finance-learning chat app connected to Google AI Studio (Gemini).

## 1. Install dependencies

```bash
npm install
```

## 2. Add your Google AI Studio API key

1. Create or copy a Gemini API key from https://aistudio.google.com/app/apikey
2. In the project root (same folder as `package.json`), create a file named `.env.local`.
3. Add:

```env
GEMINI_API_KEY=PASTE_YOUR_GOOGLE_AI_STUDIO_KEY_HERE
GEMINI_MODEL=gemini-3.8-flash
```

Do not add quotes unless your key itself requires them. Do not prefix the variable with `NEXT_PUBLIC_`. Never commit `.env.local` or share your key.

## 3. Run FINGO

```bash
npm run dev
```

Open http://localhost:3000. If the dev server was already running when you changed `.env.local`, stop it with Ctrl+C and start it again.

## Troubleshooting

- `AI_NOT_CONFIGURED`: `.env.local` is missing, in the wrong folder, or the server was not restarted.
- `GEMINI_AUTH_ERROR` / HTTP 401 or 403: Google rejected the key. Make sure it is a Gemini API key from AI Studio, that the Generative Language API is available to the project, and that API-key restrictions do not block it. Do not paste the key into chat.
- `GEMINI_QUOTA` / HTTP 429: check your AI Studio quota/rate limits and billing for the Google Cloud project.
- `GEMINI_BAD_REQUEST`: the model or request was not accepted. Check `GEMINI_MODEL` and use a model available to your project.
- `GEMINI_UPSTREAM_ERROR`: inspect the server terminal for further details.

The key is read only by the Next.js server route at `/api/chat`; it is not sent to the browser.
