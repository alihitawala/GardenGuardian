import { GoogleGenAI } from "@google/genai";
import * as dotenv from "dotenv";

dotenv.config();

async function testVision() {
  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  const genAI = new GoogleGenAI({ apiKey });
  
  try {
    const response = await fetch("https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/React-icon.svg/1200px-React-icon.svg.png");
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64 = buffer.toString('base64');

    const result = await genAI.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { text: "What is this logo?" },
          { inlineData: { data: base64, mimeType: "image/jpeg" } } // WRONG MIME TYPE
        ]
      }
    });
    console.log("Success:", result.text);
  } catch (e: any) {
    console.error("Failed:", e.message);
  }
}

testVision();
