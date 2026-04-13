import { Plant, Supply, CareLog, CarePlan } from "../types";

export function preparePlantData(result: any, userId: string, url: string, existingZones: string[]): Partial<Plant> {
  const date = new Date().toISOString().split('T')[0];
  const healthScore = typeof result.healthScore === 'number' ? result.healthScore : 50;

  return {
    ...result,
    name: result.name || "Unknown Plant",
    species: result.species || "Unknown Species",
    healthScore,
    uid: userId,
    photos: [{ id: Date.now().toString(), url, date }],
    scores: [{ date, score: healthScore }],
    lastAssessment: date,
    zone: existingZones[0] || "Front Yard",
    watering: result.watering || { nextDate: "TBD", frequency: "Weekly", amount: "Moderate" },
    conditions: result.conditions || { sun: "Full Sun", type: "Outdoor" },
    dimensionalScores: result.dimensionalScores || { foliage: 50, hydration: 50, pests: 0, disease: 0, vigor: 50, fruiting: 0 },
    recommendations: result.recommendations || []
  };
}

export function prepareSupplyData(result: any, userId: string): any {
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
    compatiblePlants: result.compatiblePlants || []
  };
}

export function prepareCareLogData(plantId: string, userId: string, action: string, notes: string = "Quick action log"): any {
  return {
    plantId,
    uid: userId,
    date: new Date().toISOString().split('T')[0],
    action,
    notes
  };
}
