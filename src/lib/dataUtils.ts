import { Plant, Supply, CareLog, CarePlan } from "../types";

export function preparePlantData(result: any, userId: string, url: string, existingZones: string[]): Partial<Plant> {
  const timestamp = new Date().toISOString();
  const healthScore = typeof result.healthScore === 'number' ? result.healthScore : 50;

  const freqDays = result.watering?.frequencyDays || 7;
  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + freqDays);
  
  const watering = {
    frequencyDays: freqDays,
    frequency: result.watering?.frequency || "Weekly",
    amount: result.watering?.amount || "Moderate",
    nextTimestamp: nextDate.toISOString()
  };

  return {
    ...result,
    name: result.name || "Unknown Plant",
    species: result.species || "Unknown Species",
    healthScore,
    uid: userId,
    representativeImageUrl: result.representativeImageUrl || null,
    photos: [{ id: Date.now().toString(), url, timestamp }],
    scores: [{ timestamp, score: healthScore }],
    lastAssessmentTimestamp: timestamp,
    zone: existingZones[0] || "Front Yard",
    watering,
    conditions: result.conditions || { sun: "Full Sun", type: "Outdoor" },
    dimensionalScores: result.dimensionalScores || { foliage: 50, hydration: 50, pests: 100, disease: 100, vigor: 50, fruiting: 0 },
    recommendations: (result.recommendations || []).map((r: any) => ({
      id: Math.random().toString(36).substr(2, 9),
      priority: r.priority || "moderate",
      type: r.type || (r.product ? "product" : "action"),
      action: r.action || "Care needed",
      explanation: r.explanation || "",
      product: r.product || null,
      owned: false,
      weatherRationale: r.weatherRationale || undefined
    })),
    alerts: (result.dashboardAlerts || []).map((a: any) => ({
      id: Math.random().toString(36).substr(2, 9),
      type: a.type || 'yellow',
      message: a.message || 'Alert'
    }))
  };
}

export function prepareSupplyData(result: any, userId: string, url?: string): any {
  let hqUrl = result.highQualityImageUrl;
  if (hqUrl && !hqUrl.match(/\.(jpeg|jpg|gif|png|webp)(\?.*)?$/i)) {
    // If it doesn't look like a direct image URL, discard it to prevent broken images
    hqUrl = null;
  }

  return {
    ...result,
    name: result.name || "Unknown Supply",
    brand: result.brand || "Unknown Brand",
    type: result.type || "Other",
    quantity: result.quantity || "Unknown Quantity",
    uid: userId,
    depleted: false,
    description: result.description || "No description available.",
    applicationInstructions: result.applicationInstructions || "Follow label instructions.",
    alternatives: result.alternatives || [],
    compatiblePlants: result.compatiblePlants || [],
    uploadedImgUrl: url || "",
    highQualityImageUrl: hqUrl
  };
}

export function prepareCareLogData(plantId: string, userId: string, action: string, notes: string = "Quick action log"): any {
  return {
    plantId,
    uid: userId,
    timestamp: new Date().toISOString(),
    action,
    notes
  };
}
