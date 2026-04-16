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
  lastAssessmentTimestamp: string;
  scores: { timestamp: string; score: number }[];
  dimensionalScores: {
    foliage: number;
    hydration: number;
    pests: number;
    disease: number;
    vigor: number;
    fruiting: number;
  };
  assessment: string;
  representativeImageUrl?: string;
  recommendations: Recommendation[];
  watering: {
    nextTimestamp: string;
    amount: string;
    frequency: string;
    frequencyDays: number;
  };
  alerts?: DashboardAlert[];
  photos: Photo[];
}

export interface WeatherData {
  currentTemp: number;
  highTemp: number;
  lowTemp: number;
  precipProb: number;
  uvIndex: number;
  windSpeed: number;
  isHeatwave: boolean;
  isFrost: boolean;
  isRainy: boolean;
  isWindy: boolean;
}

export interface DashboardAlert {
  id: string;
  type: 'red' | 'blue' | 'yellow';
  message: string;
}

export interface Recommendation {
  id: string;
  priority: 'urgent' | 'moderate' | 'informational';
  type: 'product' | 'action';
  action: string;
  explanation: string;
  product: string | null;
  owned: boolean;
  weatherRationale?: string;
}

export interface Photo {
  id: string;
  url: string;
  timestamp: string;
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
  uploadedImgUrl?: string;
  highQualityImageUrl?: string;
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
  timestamp: string;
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
