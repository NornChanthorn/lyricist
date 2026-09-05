require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');

const aiClient = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

console.log("Using API Key:", process.env.GEMINI_API_KEY);

aiClient.models.generateContent({
  model: "gemini-3.5-flash",
  contents: "Tell me a joke"
})
.then(res => console.log(res.text))
.catch(err => console.error("Error length:", err.message.length, err));
