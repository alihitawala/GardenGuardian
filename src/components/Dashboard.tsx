import React from "react";
import { 
  AlertTriangle, 
  Droplets, 
  TrendingDown, 
  TrendingUp, 
  ChevronRight,
  Calendar,
  Package,
  Plus,
  Camera,
  Info,
  Sparkles,
  ArrowRight,
  Sprout,
  ThermometerSun,
  CloudRain,
  Wind,
  Sun
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GardenData, Plant, WeatherData } from "../types";
import { motion } from "motion/react";
import { doc, updateDoc, addDoc, collection } from "firebase/firestore";
import { db, auth } from "../firebase";
import { prepareCareLogData } from "../lib/dataUtils";
import { toast } from "sonner";

interface DashboardProps {
  data: GardenData;
  weather: WeatherData | null;
  onNavigateToPlant: (id: string) => void;
  onAddPlant: () => void;
  onScanSupply: () => void;
  onNavigateToSupplies: () => void;
  onSyncWeather: () => void;
  syncingWeather: boolean;
}

function PlantAlertCard({ plant, onClick }: { plant: Plant, onClick: () => void, key?: string }) {
  const [imgError, setImgError] = React.useState(false);
  const [useFallback, setUseFallback] = React.useState(false);
  return (
    <Card className="border-red-100 bg-red-50/30 cursor-pointer hover:bg-red-50/50 transition-colors" onClick={onClick}>
      <CardContent className="p-4 flex items-center gap-4">
        <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 bg-red-100/50 flex items-center justify-center">
          {!imgError && plant.photos[0]?.url ? (
            <img 
              src={plant.photos[0]?.url} 
              alt={plant.name} 
              className="w-full h-full object-cover" 
              referrerPolicy="no-referrer" 
              onError={() => setImgError(true)}
            />
          ) : !useFallback && plant.representativeImageUrl ? (
            <img 
              src={plant.representativeImageUrl} 
              alt={`${plant.name} representative`} 
              className="w-full h-full object-cover opacity-80" 
              referrerPolicy="no-referrer" 
              onError={() => setUseFallback(true)}
            />
          ) : (
            <Sprout className="w-8 h-8 text-red-400/40" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-bold truncate">{plant.name}</h4>
          <p className="text-sm text-red-600/80 truncate">{plant.assessment}</p>
        </div>
        <ChevronRight className="text-red-300" />
      </CardContent>
    </Card>
  );
}

function UpcomingWateringItem({ plant, onClick, onWater }: { plant: Plant, onClick: () => void, onWater: (e: React.MouseEvent) => void, key?: string }) {
  const [imgError, setImgError] = React.useState(false);
  const [useFallback, setUseFallback] = React.useState(false);
  return (
    <div className="p-4 flex items-center justify-between hover:bg-[#f5f5f0]/50 transition-colors cursor-pointer" onClick={onClick}>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#f5f5f0] flex items-center justify-center">
          {!imgError && plant.photos[0]?.url ? (
            <img 
              src={plant.photos[0]?.url} 
              alt={plant.name} 
              className="w-full h-full object-cover" 
              referrerPolicy="no-referrer" 
              onError={() => setImgError(true)}
            />
          ) : !useFallback && plant.representativeImageUrl ? (
            <img 
              src={plant.representativeImageUrl} 
              alt={`${plant.name} representative`} 
              className="w-full h-full object-cover opacity-80" 
              referrerPolicy="no-referrer" 
              onError={() => setUseFallback(true)}
            />
          ) : (
            <Sprout className="w-5 h-5 text-[#5A5A40]/20" />
          )}
        </div>
        <div>
          <p className="font-medium text-sm">{plant.name || "Unnamed Plant"}</p>
          <p className="text-xs text-[#5A5A40]/60">{plant.watering?.amount || "TBD"} • {plant.watering?.frequency || "TBD"}</p>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="text-xs font-bold text-[#5A5A40]">{plant.watering?.nextTimestamp ? new Date(plant.watering.nextTimestamp).toLocaleDateString() : "TBD"}</p>
          <Badge variant="outline" className="text-[10px] h-5 px-1.5 border-[#5A5A40]/20 text-[#5A5A40]">DUE</Badge>
        </div>
        <button 
          onClick={onWater}
          className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center hover:bg-blue-500 hover:text-white transition-colors"
          title="Mark as Watered"
        >
          <Droplets size={18} />
        </button>
      </div>
    </div>
  );
}

export default function Dashboard({ data, weather, onNavigateToPlant, onAddPlant, onScanSupply, onNavigateToSupplies, onSyncWeather, syncingWeather }: DashboardProps) {
  const urgentPlants = data.plants.filter(p => (p.healthScore || 0) < 50 || (p.recommendations || []).some(r => r.priority === "urgent"));
  const allAlerts = data.plants.flatMap(p => p.alerts || []);
  const wateringDue = data.plants.filter(p => {
    if (!p.watering?.nextTimestamp) return false;
    const nextDate = new Date(p.watering.nextTimestamp);
    const today = new Date();
    return nextDate <= today;
  });

  const avgHealth = data.plants.length > 0 
    ? Math.round(data.plants.reduce((acc, p) => acc + (p.healthScore || 0), 0) / data.plants.length)
    : null;

  const isNewUser = data.plants.length === 0;

  const handleQuickWater = async (e: React.MouseEvent, plant: Plant) => {
    e.stopPropagation();
    if (!auth.currentUser) return;
    try {
      const logData = prepareCareLogData(plant.id, auth.currentUser.uid, "Watered");
      await addDoc(collection(db, "careLogs"), logData);
      
      const freqDays = plant.watering?.frequencyDays || 7;
      const nextDate = new Date();
      nextDate.setDate(nextDate.getDate() + freqDays);
      
      const plantRef = doc(db, "plants", plant.id);
      
      if (plant.watering) {
        await updateDoc(plantRef, {
          "watering.nextTimestamp": nextDate.toISOString()
        });
      } else {
        await updateDoc(plantRef, {
          watering: {
            frequencyDays: freqDays,
            frequency: "Weekly",
            amount: "Moderate",
            nextTimestamp: nextDate.toISOString()
          }
        });
      }
      
      toast.success(`Watered ${plant.name}`);
    } catch (err) {
      console.error("Watering log error:", err);
      toast.error("Failed to log watering");
    }
  };

  if (isNewUser) {
    return (
      <div className="space-y-8">
        <header className="space-y-2">
          <h2 className="text-4xl font-serif font-bold text-[#5A5A40]">Welcome to Garden Guardian</h2>
          <p className="text-[#5A5A40]/70 text-lg italic">Your AI-powered companion for a thriving garden.</p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card 
            className="border-2 border-dashed border-[#5A5A40]/20 bg-white/50 hover:border-[#5A5A40]/40 transition-all cursor-pointer group"
            onClick={onAddPlant}
          >
            <CardContent className="p-8 flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 bg-[#5A5A40]/10 rounded-full flex items-center justify-center text-[#5A5A40] group-hover:scale-110 transition-transform">
                <Plus size={32} />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-serif font-bold">Add Your First Plant</h3>
                <p className="text-sm text-[#5A5A40]/60">Take a photo to identify species, assess health, and get personalized care tips.</p>
              </div>
              <div className="flex items-center gap-2 text-[#5A5A40] font-bold text-sm">
                <span>Start Scanning</span>
                <ArrowRight size={16} />
              </div>
            </CardContent>
          </Card>

          <Card 
            className="border-2 border-dashed border-[#5A5A40]/20 bg-white/50 hover:border-[#5A5A40]/40 transition-all cursor-pointer group"
            onClick={onScanSupply}
          >
            <CardContent className="p-8 flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 bg-[#5A5A40]/10 rounded-full flex items-center justify-center text-[#5A5A40] group-hover:scale-110 transition-transform">
                <Package size={32} />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-serif font-bold">Inventory Your Supplies</h3>
                <p className="text-sm text-[#5A5A40]/60">Scan fertilizers or pesticides to track quantities and get application advice.</p>
              </div>
              <div className="flex items-center gap-2 text-[#5A5A40] font-bold text-sm">
                <span>Scan Products</span>
                <ArrowRight size={16} />
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="bg-[#5A5A40] rounded-3xl p-8 text-white space-y-6 shadow-xl shadow-[#5A5A40]/20">
          <div className="flex items-center gap-3">
            <Sparkles className="text-amber-300" />
            <h3 className="text-xl font-serif font-bold">How it works</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            <div className="space-y-2">
              <div className="text-2xl font-serif italic opacity-50">01</div>
              <h4 className="font-bold">Snap a Photo</h4>
              <p className="text-sm text-white/70">Just take a picture of any plant or garden product. No typing required.</p>
            </div>
            <div className="space-y-2">
              <div className="text-2xl font-serif italic opacity-50">02</div>
              <h4 className="font-bold">AI Analysis</h4>
              <p className="text-sm text-white/70">Gemini AI identifies the species and assesses health metrics instantly.</p>
            </div>
            <div className="space-y-2">
              <div className="text-2xl font-serif italic opacity-50">03</div>
              <h4 className="font-bold">Smart Care</h4>
              <p className="text-sm text-white/70">Receive a custom watering schedule and seasonal care plans automatically.</p>
            </div>
          </div>
        </section>

        <Card className="border-[#e5e5e0] bg-[#f5f5f0]/50">
          <CardContent className="p-6 flex items-start gap-4">
            <div className="p-2 bg-white rounded-lg text-[#5A5A40]">
              <Info size={20} />
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-sm uppercase tracking-wider">Pro Tip</h4>
              <p className="text-sm text-[#5A5A40]/70 italic">"The best time to scan your plants is in indirect morning light for the most accurate health assessment."</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h2 className="text-3xl font-serif font-bold text-[#333333]">Garden Overview</h2>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
          <p className="text-[#333333]/60 italic">
            Welcome back{data.settings.location ? ` to ${data.settings.location}` : ""}.
          </p>
          
          {weather && (
            <div className="flex items-center gap-3 text-[#333333]/80">
              <span className="w-1 h-1 rounded-full bg-[#e5e5e0] hidden sm:block" />
              <div className="flex items-center gap-3 bg-[#FAF9F6] px-3 py-1 rounded-full border border-[#e5e5e0]/50">
                <div className="flex items-center gap-1.5">
                  {weather.isRainy ? <CloudRain size={14} className="text-blue-500" /> : 
                   weather.isFrost ? <ThermometerSun size={14} className="text-indigo-500" /> :
                   weather.isHeatwave ? <Sun size={14} className="text-orange-500" /> :
                   <Sun size={14} className="text-yellow-500" />}
                  <span className="font-bold">{weather.currentTemp}°</span>
                </div>
                <div className="w-px h-3 bg-[#e5e5e0]" />
                <div className="flex items-center gap-1">
                  <Droplets size={12} className="text-[#556B2F]/60" />
                  <span className="text-xs font-medium">{weather.precipProb}%</span>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3">
            <span className="w-1 h-1 rounded-full bg-[#e5e5e0] hidden sm:block" />
            <button 
              onClick={onSyncWeather}
              disabled={syncingWeather}
              className="flex items-center gap-1.5 text-[#556B2F] hover:opacity-80 transition-all disabled:opacity-50 group"
            >
              <div className="p-1 rounded-full bg-[#556B2F]/5 group-hover:bg-[#556B2F]/10 transition-colors">
                <Sparkles size={14} className={syncingWeather ? "animate-pulse text-blue-500" : "text-blue-500"} />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider">{syncingWeather ? "Syncing..." : "Sync AI"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Environmental Alert Banner (Only shown if extreme) */}
      {weather && (weather.isFrost || weather.isHeatwave) && (
        <div className={`p-4 rounded-2xl text-white flex items-center gap-4 shadow-lg ${
          weather.isFrost ? 'bg-gradient-to-r from-blue-500 to-indigo-600' : 'bg-gradient-to-r from-orange-500 to-red-600'
        }`}>
          <div className="p-3 bg-white/20 rounded-xl">
            <AlertTriangle size={24} />
          </div>
          <div>
            <h4 className="font-bold uppercase tracking-wider text-sm">Extreme Weather Alert</h4>
            <p className="text-sm opacity-90">
              {weather.isFrost 
                ? `Frost warning! Temperatures dropping to ${weather.lowTemp}°F. Protect sensitive plants.` 
                : `Heatwave alert! Highs of ${weather.highTemp}°F expected. Increase watering frequency.`}
            </p>
          </div>
        </div>
      )}

      {/* Predictive Action Banners */}
      {allAlerts.length > 0 && (
        <div className="space-y-3">
          {allAlerts.map(alert => (
            <div key={alert.id} className={`p-4 rounded-xl flex items-start gap-3 border ${
              alert.type === 'red' ? 'bg-red-50 border-red-200 text-red-800' :
              alert.type === 'blue' ? 'bg-blue-50 border-blue-200 text-blue-800' :
              'bg-yellow-50 border-yellow-200 text-yellow-800'
            }`}>
              <AlertTriangle size={20} className="flex-shrink-0 mt-0.5" />
              <p className="text-sm font-medium">{alert.message}</p>
            </div>
          ))}
        </div>
      )}

      {/* Urgent Alerts */}
      {urgentPlants.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-red-600">
            <AlertTriangle size={20} />
            <h3 className="font-bold uppercase tracking-wider text-sm">Urgent Attention Needed</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {urgentPlants.map(plant => (
              <PlantAlertCard key={plant.id} plant={plant} onClick={() => onNavigateToPlant(plant.id)} />
            ))}
          </div>
        </section>
      )}

      {/* Gallery Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold uppercase tracking-wider text-sm text-[#333333]">My Garden</h3>
          <button onClick={onAddPlant} className="text-sm font-bold text-[#556B2F] flex items-center gap-1">
            <Plus size={16} /> Add
          </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {data.plants.map(plant => (
            <PlantGalleryCard 
              key={plant.id} 
              plant={plant} 
              onClick={() => onNavigateToPlant(plant.id)} 
            />
          ))}
        </div>
      </section>

      {/* Recent Activity & Plans */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="border-[#e5e5e0] shadow-sm">
          <CardHeader>
            <CardTitle className="font-serif">Active Care Plans</CardTitle>
            <CardDescription>Seasonal tasks for your garden</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.carePlans.map(plan => {
              const completed = plan.tasks.filter(t => t.completed).length;
              const total = plan.tasks.length;
              const percent = Math.round((completed / total) * 100);
              
              return (
                <div key={plan.id} className="space-y-2">
                  <div className="flex justify-between text-sm font-medium">
                    <span>{plan.title}</span>
                    <span>{percent}%</span>
                  </div>
                  <div className="h-2 bg-[#f5f5f0] rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${percent}%` }}
                      className="h-full bg-[#5A5A40]"
                    />
                  </div>
                  <p className="text-xs text-[#5A5A40]/60">{completed} of {total} tasks completed</p>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="border-[#e5e5e0] shadow-sm">
          <CardHeader>
            <CardTitle className="font-serif">Upcoming Watering</CardTitle>
            <CardDescription>Next 48 hours</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-[#f0f0f0]">
              {data.plants.slice(0, 4).map(plant => (
                <UpcomingWateringItem 
                  key={plant.id} 
                  plant={plant} 
                  onClick={() => onNavigateToPlant(plant.id)} 
                  onWater={(e) => handleQuickWater(e, plant)}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function PlantGalleryCard({ plant, onClick }: { plant: Plant, onClick: () => void, key?: string }) {
  const [imgError, setImgError] = React.useState(false);
  
  // Use a reliable fallback if both photo and representative image fail
  const imageUrl = !imgError 
    ? (plant.photos[0]?.url || plant.representativeImageUrl) 
    : `https://picsum.photos/seed/${encodeURIComponent(plant.name)}/400/400`;

  return (
    <div 
      className="relative aspect-square rounded-2xl overflow-hidden group cursor-pointer shadow-sm hover:shadow-md transition-all"
      onClick={onClick}
    >
      {imageUrl ? (
        <img 
          src={imageUrl} 
          alt={plant.name} 
          className="w-full h-full object-cover" 
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
        />
      ) : (
        <div className="w-full h-full bg-[#e5e5e0] flex items-center justify-center">
          <Sprout className="w-8 h-8 text-[#556B2F]/40" />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
      <div className="absolute bottom-0 left-0 right-0 p-3">
        <h3 className="text-white font-bold truncate text-sm sm:text-base">{plant.name}</h3>
        <p className="text-white/70 text-[10px] sm:text-xs truncate italic">{plant.species}</p>
      </div>
      <div className={`absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-lg border-2 border-white/20 ${
        (plant.healthScore || 0) >= 80 ? 'bg-green-500' : 
        (plant.healthScore || 0) >= 50 ? 'bg-yellow-500' : 'bg-red-500'
      }`}>
        {plant.healthScore || '--'}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, sublabel, onClick }: { icon: React.ReactNode, label: string, value: string, sublabel: string, onClick?: () => void }) {
  return (
    <Card 
      className={`border-[#e5e5e0] shadow-sm transition-all ${onClick ? "cursor-pointer hover:border-[#556B2F]/40 hover:bg-[#556B2F]/5" : "hover:shadow-md"}`}
      onClick={onClick}
    >
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="p-2 bg-[#FAF9F6] rounded-lg">{icon}</div>
          <span className="text-3xl font-serif font-bold">{value}</span>
        </div>
        <p className="font-bold text-sm uppercase tracking-wider text-[#333333]/40">{label}</p>
        <p className="text-xs text-[#333333]/60">{sublabel}</p>
        {onClick && (
          <div className="mt-4 flex items-center gap-1 text-[10px] font-bold text-[#556B2F] uppercase tracking-widest">
            <span>Get Started</span>
            <ChevronRight size={12} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
