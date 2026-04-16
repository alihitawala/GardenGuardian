import { GoogleGenAI, Type } from "@google/genai";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";

// Initialize the Gemini AI client
// The platform injects GEMINI_API_KEY into the environment
const getApiKey = () => {
  const key = (process.env as any).GEMINI_API_KEY || (process.env as any).VITE_GEMINI_API_KEY;
  console.log("Gemini API Key check:", key ? `Present (starts with ${key.substring(0, 4)})` : "MISSING");
  return key;
};

const WITH_TIMEOUT = <T>(promise: Promise<T>, timeoutMs: number = 60000): Promise<T> => {
  let timeoutId: any;
  const timeoutPromise = new Promise<T>((_, reject) => {
    timeoutId = setTimeout(() => {
      console.error(`[FLOW] WITH_TIMEOUT ERROR: Request timed out after ${timeoutMs}ms`);
      reject(new Error(`Request timed out after ${timeoutMs/1000} seconds. The AI might be overloaded or the connection is unstable.`));
    }, timeoutMs);
  });

  return Promise.race([
    promise.then(val => {
      console.log(`[FLOW] WITH_TIMEOUT SUCCESS: Promise resolved before timeout`);
      clearTimeout(timeoutId);
      return val;
    }).catch(err => {
      console.error(`[FLOW] WITH_TIMEOUT ERROR: Promise rejected before timeout`, err);
      clearTimeout(timeoutId);
      throw err;
    }),
    timeoutPromise
  ]);
};

export async function analyzePlantPhoto(base64Image: string, mimeType: string = "image/jpeg", plantName?: string, history?: any, weatherData?: any) {
  console.log(`[FLOW] analyzePlantPhoto: Starting with mimeType ${mimeType}, base64 length: ${base64Image.length}`);
  const apiKey = getApiKey();
  if (!apiKey) {
    console.error("[FLOW] analyzePlantPhoto ERROR: API Key missing");
    throw new Error("Gemini API Key is missing. Please ensure it is set in your environment variables.");
  }

  console.log("[FLOW] analyzePlantPhoto: Initializing GoogleGenAI client");
  const ai = new GoogleGenAI({ apiKey });
  
  const prompt = `
    You are an expert gardener and plant pathologist. Analyze this plant photo.
    ${plantName ? `This is a ${plantName}.` : "Identify this plant if possible."}
    ${history ? `Historical context: ${JSON.stringify(history)}` : ""}

    Provide a detailed health assessment. Be specific about visual evidence. If there are pests or diseases, identify them.
    
    Current Weather Context:
    ${weatherData ? JSON.stringify(weatherData) : "No local weather data available."}

    Return ONLY a JSON object with the following structure:
    {
      "name": "Common Name",
      "species": "Scientific Name",
      "variety": "Variety if known",
      "healthScore": 0-100,
      "healthTrend": "improving" | "stable" | "declining",
      "dimensionalScores": {
        "foliage": 0-100,
        "hydration": 0-100,
        "pests": 0-100 (100 is completely pest-free, 0 is severe infestation),
        "disease": 0-100 (100 is completely disease-free, 0 is severe disease),
        "vigor": 0-100,
        "fruiting": 0-100
      },
      "assessment": "2-4 sentence description",
      "representativeImageUrl": "A high-quality web image URL of a healthy specimen of this plant species/variety",
      "dashboardAlerts": [{"type": "red"|"blue"|"yellow", "message": "string"}],
      "recommendations": [
        {
          "priority": "urgent" | "moderate" | "informational",
          "type": "product" | "action",
          "action": "Task name",
          "explanation": "Why this is needed",
          "product": "Specific product name if applicable",
          "weatherRationale": "How current weather affects this"
        }
      ],
      "watering": {
        "frequency": "Human readable frequency",
        "frequencyDays": number,
        "amount": "string"
      }
    }
  `;

  try {
    const modelName = "gemini-3-flash-preview";
    console.log(`[AI] Starting Gemini plant analysis with model: ${modelName}`);
    console.log(`[AI] Prompt length: ${prompt.length} characters`);
    
    console.log(`[FLOW] analyzePlantPhoto: Calling WITH_TIMEOUT for generateContent...`);
    const response = await WITH_TIMEOUT(ai.models.generateContent({
      model: modelName,
      contents: {
        parts: [
          { text: prompt },
          { inlineData: { data: base64Image, mimeType } }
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
                pests: { type: Type.NUMBER, description: "100 is pest-free, 0 is severe infestation" },
                disease: { type: Type.NUMBER, description: "100 is disease-free, 0 is severe disease" },
                vigor: { type: Type.NUMBER },
                fruiting: { type: Type.NUMBER }
              },
              required: ["foliage", "hydration", "pests", "disease", "vigor", "fruiting"]
            },
            assessment: { type: Type.STRING, description: "2-4 sentence description" },
            representativeImageUrl: { type: Type.STRING, description: "A high-quality web image URL of a healthy specimen of this plant species/variety" },
            dashboardAlerts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING, enum: ["red", "blue", "yellow"] },
                  message: { type: Type.STRING }
                }
              }
            },
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  priority: { type: Type.STRING, enum: ["urgent", "moderate", "informational"] },
                  type: { type: Type.STRING, enum: ["product", "action"], description: "Whether this is a physical product to buy (e.g., 'Fertilizer', 'Pesticide') or a manual action to take (e.g., 'Pruning', 'Manual hand thinning', 'Repotting'). Categorize strictly." },
                  action: { type: Type.STRING, description: "The specific task or item name" },
                  explanation: { type: Type.STRING },
                  product: { type: Type.STRING, description: "Specific product recommendation if applicable" },
                  weatherRationale: { type: Type.STRING, description: "Explanation of why the weather influenced this task" }
                }
              }
            },
            watering: {
              type: Type.OBJECT,
              properties: {
                frequency: { type: Type.STRING, description: "Human readable frequency, e.g., 'Every 7 days'" },
                frequencyDays: { type: Type.NUMBER, description: "Estimated number of days between watering based on species, size, and typical conditions" },
                amount: { type: Type.STRING }
              }
            }
          }
        }
      }
    }));
    console.log(`[FLOW] analyzePlantPhoto: WITH_TIMEOUT resolved successfully.`);

    if (!response.text) {
      console.error("[FLOW] analyzePlantPhoto ERROR: Gemini returned empty response");
      throw new Error("No response text received from Gemini. This can happen if the safety filters blocked the content.");
    }
    
    console.log("[FLOW] analyzePlantPhoto: Gemini analysis successful.");
    return JSON.parse(response.text.trim());
  } catch (error: any) {
    console.error("[FLOW] analyzePlantPhoto ERROR: Gemini Plant Analysis Error:", error);
    if (error.message?.includes("RESOURCE_EXHAUSTED") || error.status === 429) {
      throw new Error("Gemini API quota exceeded. Please check your billing or wait for the quota to reset.");
    }
    throw new Error(error.message || "Plant analysis failed");
  }
}

export async function refreshGardenWeather(plants: any[], weatherData: any) {
  const apiKey = getApiKey();
  if (!apiKey) return;

  const ai = new GoogleGenAI({ apiKey });
  
  const prompt = `
    Analyze the current weather data and update the care recommendations for these plants.
    Weather: ${JSON.stringify(weatherData)}
    Plants: ${JSON.stringify(plants.map(p => ({ id: p.id, name: p.name, species: p.species, healthScore: p.healthScore })))}

    Return a JSON object where keys are plant IDs and values are objects with updated "dashboardAlerts" and "recommendations".
  `;

  try {
    const modelName = "gemini-3-flash-preview";
    console.log(`[AI] Starting garden weather refresh with model: ${modelName}`);
    const response = await WITH_TIMEOUT(ai.models.generateContent({
      model: modelName,
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          additionalProperties: {
            type: Type.OBJECT,
            properties: {
              dashboardAlerts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    type: { type: Type.STRING, enum: ["red", "blue", "yellow"] },
                    message: { type: Type.STRING }
                  }
                }
              },
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    priority: { type: Type.STRING, enum: ["urgent", "moderate", "informational"] },
                    type: { type: Type.STRING, enum: ["product", "action"] },
                    action: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                    product: { type: Type.STRING },
                    weatherRationale: { type: Type.STRING }
                  }
                }
              }
            }
          }
        }
      }
    }));

    if (!response.text) throw new Error("No response");
    const updates = JSON.parse(response.text.trim());
    
    for (const [plantId, updateData] of Object.entries(updates)) {
      const plantRef = doc(db, "plants", plantId);
      const data = updateData as any;
      
      const formattedAlerts = (data.dashboardAlerts || []).map((a: any) => ({
        id: Math.random().toString(36).substr(2, 9),
        type: a.type || 'yellow',
        message: a.message || 'Alert'
      }));

      const formattedRecs = (data.recommendations || []).map((r: any) => ({
        id: Math.random().toString(36).substr(2, 9),
        priority: r.priority || "moderate",
        type: r.type || (r.product ? "product" : "action"),
        action: r.action || "Care needed",
        explanation: r.explanation || "",
        product: r.product || null,
        owned: false,
        weatherRationale: r.weatherRationale || undefined
      }));

      await updateDoc(plantRef, {
        alerts: formattedAlerts,
        recommendations: formattedRecs
      });
    }
    console.log("Weather refresh complete.");
  } catch (error) {
    console.error("Weather refresh error:", error);
    throw error;
  }
}

export async function getLocationAndZoneFromZip(zipCode: string) {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("API Key missing");

  const ai = new GoogleGenAI({ apiKey });
  
  const prompt = `Identify the City, State and USDA Hardiness Zone for zip code: ${zipCode}. Return ONLY a JSON object with "location" and "climateZone".`;
  
  try {
    const modelName = "gemini-3-flash-preview";
    console.log(`[AI] Starting zip lookup with model: ${modelName}`);
    const response = await WITH_TIMEOUT(ai.models.generateContent({
      model: modelName,
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            location: { type: Type.STRING, description: "City, State (e.g., 'San Francisco, CA')" },
            climateZone: { type: Type.STRING, description: "USDA Hardiness Zone (e.g., 'Zone 9b')" }
          }
        }
      }
    }));

    if (!response.text) throw new Error("No response");
    return JSON.parse(response.text.trim());
  } catch (error) {
    console.error("Zip lookup error:", error);
    throw error;
  }
}

export async function analyzeSupplyPhoto(base64Image: string, mimeType: string = "image/jpeg") {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("Gemini API Key is missing. Please ensure it is set in your environment variables.");
  }

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `
    Analyze this garden supply photo (fertilizer, pesticide, soil, etc.).
    Identify the product, brand, and type. Extract NPK ratio if visible.
    Provide application instructions and a brief description.
    
    Return ONLY a JSON object with the following structure:
    {
      "name": "Product Name",
      "brand": "Brand Name",
      "type": "Fertilizer" | "Pesticide" | "Soil" | "Tool" | "Other",
      "npk": "N-P-K ratio if applicable",
      "quantity": "Size/Weight",
      "description": "Brief description",
      "applicationInstructions": "How to use",
      "storeUrl": "Search URL for this product",
      "highQualityImageUrl": "A high-quality web image URL of the product",
      "alternatives": [{"name": "string", "brand": "string", "reason": "string"}]
    }
  `;

  try {
    const modelName = "gemini-3-flash-preview";
    console.log(`[AI] Starting Gemini supply analysis with model: ${modelName}`);
    const response = await WITH_TIMEOUT(ai.models.generateContent({
      model: modelName,
      contents: {
        parts: [
          { text: prompt },
          { inlineData: { data: base64Image, mimeType } }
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
            highQualityImageUrl: { type: Type.STRING, nullable: true, description: "A high-quality web image URL of the product if found" },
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
    }));

    if (!response.text) {
      console.error("Gemini returned empty response");
      throw new Error("No response text received from Gemini");
    }
    
    console.log("Supply analysis successful.");
    return JSON.parse(response.text.trim());
  } catch (error: any) {
    console.error("Gemini Supply Analysis Error:", error);
    if (error.message?.includes("RESOURCE_EXHAUSTED") || error.status === 429) {
      throw new Error("Gemini API quota exceeded. Please check your billing or wait for the quota to reset.");
    }
    throw new Error(error.message || "Supply analysis failed");
  }
}
