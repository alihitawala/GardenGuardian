export interface Plant {
  id: string;
  uid: string;
  name: string;
  species: string;
  variety: string;
  zone: string;
  conditions: {
    sun: string;
    irrigation: string;
    type: string;
  };
  healthScore: number;
  healthTrend: 'improving' | 'stable' | 'declining';
  lastAssessment: string;
  scores: { date: string; score: number }[];
  dimensionalScores: {
    foliage: number;
    hydration: number;
    pests: number;
    disease: number;
    vigor: number;
    fruiting: number;
  };
  assessment: string;
  recommendations: Recommendation[];
  watering: {
    nextDate: string;
    amount: string;
    frequency: string;
  };
  photos: Photo[];
}

export interface Recommendation {
  id: string;
  priority: 'urgent' | 'moderate' | 'informational';
  action: string;
  explanation: string;
  product: string | null;
  owned: boolean;
}

export interface Photo {
  id: string;
  url: string;
  date: string;
  assessment?: string;
}

export interface Supply {
  id: string;
  uid: string;
  name: string;
  brand: string;
  type: string;
  npk: string | null;
  quantity: string;
  depleted: boolean;
  thumbnailUrl?: string;
  storeUrl?: string;
  applicationInstructions?: string;
  description?: string;
  alternatives?: { name: string; brand: string; reason: string }[];
  compatiblePlants?: string[]; // IDs of plants this is good for
}

export interface CareLog {
  id: string;
  uid: string;
  plantId: string;
  date: string;
  action: string;
  notes: string;
  supplyId?: string;
}

export interface CarePlan {
  id: string;
  uid: string;
  title: string;
  description: string;
  tasks: {
    id: string;
    plantId: string;
    action: string;
    completed: boolean;
  }[];
}

export interface GardenData {
  plants: Plant[];
  supplies: Supply[];
  careLogs: CareLog[];
  carePlans: CarePlan[];
  zones: string[];
  settings: {
    location: string;
    zipCode: string;
    climateZone: string;
  };
}
