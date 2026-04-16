import { GoogleGenAI } from "@google/genai";
import * as dotenv from "dotenv";

dotenv.config();

async function listModels() {
  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  const genAI = new GoogleGenAI({ apiKey });
  
  try {
    const response = await genAI.models.list();
    console.log("Models:");
    for await (const model of response) {
        console.log(model.name);
    }
  } catch (e) {
    console.error(e);
  }
}

listModels();
