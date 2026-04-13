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
  ArrowRight
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GardenData, Plant } from "../types";
import { motion } from "motion/react";

interface DashboardProps {
  data: GardenData;
  onNavigateToPlant: (id: string) => void;
  onAddPlant: () => void;
  onScanSupply: () => void;
}

export default function Dashboard({ data, onNavigateToPlant, onAddPlant, onScanSupply }: DashboardProps) {
  const urgentPlants = data.plants.filter(p => (p.healthScore || 0) < 50 || (p.recommendations || []).some(r => r.priority === "urgent"));
  const wateringDue = data.plants.filter(p => {
    if (!p.watering?.nextDate) return false;
    const nextDate = new Date(p.watering.nextDate);
    const today = new Date();
    return nextDate <= today;
  });

  const avgHealth = data.plants.length > 0 
    ? Math.round(data.plants.reduce((acc, p) => acc + (p.healthScore || 0), 0) / data.plants.length)
    : null;

  const isNewUser = data.plants.length === 0;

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
      <header>
        <h2 className="text-3xl font-serif font-bold text-[#5A5A40]">Garden Overview</h2>
        <p className="text-[#5A5A40]/70 italic">Welcome back to your garden{data.settings.location ? ` in ${data.settings.location}` : ""}.</p>
      </header>

      {/* Urgent Alerts */}
      {urgentPlants.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-red-600">
            <AlertTriangle size={20} />
            <h3 className="font-bold uppercase tracking-wider text-sm">Urgent Attention Needed</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {urgentPlants.map(plant => (
              <Card key={plant.id} className="border-red-100 bg-red-50/30 cursor-pointer hover:bg-red-50/50 transition-colors" onClick={() => onNavigateToPlant(plant.id)}>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0">
                    <img src={plant.photos[0]?.url} alt={plant.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold truncate">{plant.name}</h4>
                    <p className="text-sm text-red-600/80 truncate">{plant.assessment}</p>
                  </div>
                  <ChevronRight className="text-red-300" />
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatCard 
          icon={<Droplets className="text-blue-500" />} 
          label="Watering Due" 
          value={wateringDue.length.toString()} 
          sublabel={wateringDue.length === 0 ? "All plants hydrated" : "Plants need water today"}
        />
        <StatCard 
          icon={<Package className="text-amber-600" />} 
          label="Supplies" 
          value={data.supplies.length.toString()} 
          sublabel={data.supplies.length === 0 ? "No products scanned" : "Products in inventory"}
          onClick={data.supplies.length === 0 ? onScanSupply : undefined}
        />
        <StatCard 
          icon={<TrendingUp className="text-green-600" />} 
          label="Garden Health" 
          value={avgHealth !== null ? avgHealth.toString() : "--"} 
          sublabel="Average health score"
        />
      </div>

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
                <div key={plant.id} className="p-4 flex items-center justify-between hover:bg-[#f5f5f0]/50 transition-colors cursor-pointer" onClick={() => onNavigateToPlant(plant.id)}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg overflow-hidden">
                      <img src={plant.photos[0]?.url} alt={plant.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{plant.name || "Unnamed Plant"}</p>
                      <p className="text-xs text-[#5A5A40]/60">{plant.watering?.amount || "TBD"} • {plant.watering?.frequency || "TBD"}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-[#5A5A40]">{plant.watering?.nextDate || "TBD"}</p>
                    <Badge variant="outline" className="text-[10px] h-5 px-1.5 border-[#5A5A40]/20 text-[#5A5A40]">DUE</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, sublabel, onClick }: { icon: React.ReactNode, label: string, value: string, sublabel: string, onClick?: () => void }) {
  return (
    <Card 
      className={`border-[#e5e5e0] shadow-sm transition-all ${onClick ? "cursor-pointer hover:border-[#5A5A40]/40 hover:bg-[#5A5A40]/5" : "hover:shadow-md"}`}
      onClick={onClick}
    >
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="p-2 bg-[#f5f5f0] rounded-lg">{icon}</div>
          <span className="text-3xl font-serif font-bold">{value}</span>
        </div>
        <p className="font-bold text-sm uppercase tracking-wider text-[#5A5A40]/40">{label}</p>
        <p className="text-xs text-[#5A5A40]/60">{sublabel}</p>
        {onClick && (
          <div className="mt-4 flex items-center gap-1 text-[10px] font-bold text-[#5A5A40] uppercase tracking-widest">
            <span>Get Started</span>
            <ChevronRight size={12} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
