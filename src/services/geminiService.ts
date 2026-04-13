import { GoogleGenAI, Type } from "@google/genai";

// Initialize the Gemini AI client
// The platform injects GEMINI_API_KEY into the environment
const apiKey = (process.env as any).GEMINI_API_KEY || (process.env as any).VITE_GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: apiKey || "" });

export async function analyzePlantPhoto(base64Image: string, plantName?: string, history?: any) {
  if (!apiKey) {
    throw new Error("Gemini API Key is missing. Please check your environment settings.");
  }

  const prompt = `
    You are an expert gardener and plant pathologist. Analyze this plant photo.
    ${plantName ? `This is a ${plantName}.` : "Identify this plant if possible."}
    ${history ? `Historical context: ${JSON.stringify(history)}` : ""}

    Provide a detailed health assessment. Be specific about visual evidence. If there are pests or diseases, identify them.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { text: prompt },
          { inlineData: { data: base64Image, mimeType: "image/jpeg" } }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: "Common Name" },
            species: { type: Type.STRING, description: "Scientific Name" },
            variety: { type: Type.STRING, description: "Variety if known" },
            healthScore: { type: Type.NUMBER, description: "0-100" },
            healthTrend: { type: Type.STRING, enum: ["improving", "stable", "declining"] },
            dimensionalScores: {
              type: Type.OBJECT,
              properties: {
                foliage: { type: Type.NUMBER },
                hydration: { type: Type.NUMBER },
                pests: { type: Type.NUMBER },
                disease: { type: Type.NUMBER },
                vigor: { type: Type.NUMBER },
                fruiting: { type: Type.NUMBER }
              }
            },
            assessment: { type: Type.STRING, description: "2-4 sentence description" },
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  priority: { type: Type.STRING, enum: ["urgent", "moderate", "informational"] },
                  action: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  product: { type: Type.STRING }
                }
              }
            },
            watering: {
              type: Type.OBJECT,
              properties: {
                frequency: { type: Type.STRING },
                amount: { type: Type.STRING }
              }
            }
          }
        }
      }
    });

    if (!response.text) {
      throw new Error("No response text received from Gemini");
    }

    return JSON.parse(response.text.trim());
  } catch (error: any) {
    console.error("Gemini Plant Analysis Error:", error);
    throw new Error(error.message || "Plant analysis failed");
  }
}

export async function analyzeSupplyPhoto(base64Image: string) {
  if (!apiKey) {
    throw new Error("Gemini API Key is missing. Please check your environment settings.");
  }

  const prompt = `
    Analyze this garden product label. Extract the following information.
    For storeUrl and thumbnailUrl, provide a Google Search or Home Depot search URL if you can't provide a direct link.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { text: prompt },
          { inlineData: { data: base64Image, mimeType: "image/jpeg" } }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            brand: { type: Type.STRING },
            type: { type: Type.STRING },
            npk: { type: Type.STRING, nullable: true },
            quantity: { type: Type.STRING },
            description: { type: Type.STRING },
            applicationInstructions: { type: Type.STRING },
            storeUrl: { type: Type.STRING },
            thumbnailUrl: { type: Type.STRING },
            alternatives: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  brand: { type: Type.STRING },
                  reason: { type: Type.STRING }
                }
              }
            }
          }
        }
      }
    });

    if (!response.text) {
      throw new Error("No response text received from Gemini");
    }

    return JSON.parse(response.text.trim());
  } catch (error: any) {
    console.error("Gemini Supply Analysis Error:", error);
    throw new Error(error.message || "Supply analysis failed");
  }
}
