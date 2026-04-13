import React from "react";
import { 
  ArrowLeft, 
  Droplets, 
  Calendar, 
  AlertCircle, 
  CheckCircle2, 
  History, 
  Camera,
  Info,
  TrendingUp,
  TrendingDown,
  Minus,
  Plus,
  Package
} from "lucide-react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Plant, Supply, Recommendation } from "../types";
import { motion } from "motion/react";
import { toast } from "sonner";
import { auth, handleFirestoreError, OperationType } from "../firebase";
import { prepareCareLogData } from "../lib/dataUtils";

interface PlantDetailProps {
  plant: Plant;
  supplies: Supply[];
  onBack: () => void;
  onRefresh: () => void;
}

export default function PlantDetail({ plant, supplies, onBack, onRefresh }: PlantDetailProps) {
  const logWatering = async () => {
    if (!auth.currentUser) return;
    try {
      const logData = prepareCareLogData(plant.id, auth.currentUser.uid, "Watered");
      const res = await fetch("/api/care-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(logData)
      });
      if (res.ok) {
        toast.success("Watering logged");
        onRefresh();
      } else {
        const err = await res.json();
        throw new Error(err.error || "Failed to log watering");
      }
    } catch (err) {
      console.error("Watering log error:", err);
      toast.error("Failed to log watering");
    }
  };

  return (
    <div className="space-y-8 pb-10">
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-[#5A5A40] hover:text-[#1a1a1a] transition-colors group"
      >
        <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
        <span className="font-medium">Back to Garden</span>
      </button>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Left Column: Image & Basic Info */}
        <div className="lg:w-1/3 space-y-6">
          <div className="aspect-square rounded-3xl overflow-hidden shadow-xl border-4 border-white">
            <img src={plant.photos[0]?.url} alt={plant.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-serif font-bold">{plant.name || "Unnamed Plant"}</h2>
              <Badge className={`${
                (plant.healthScore || 0) > 80 ? "bg-green-500" : 
                (plant.healthScore || 0) > 50 ? "bg-amber-500" : "bg-red-500"
              } text-white`}>
                {plant.healthScore || 0}
              </Badge>
            </div>
            <p className="text-[#5A5A40]/60 italic">{plant.species || "Unknown Species"} • {plant.variety || "General"}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-[#e5e5e0] shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#5A5A40]/40 mb-1">Zone</p>
              <p className="font-medium">{plant.zone || "Any"}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#e5e5e0] shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#5A5A40]/40 mb-1">Sun</p>
              <p className="font-medium">{plant.conditions?.sun || "Any"}</p>
            </div>
          </div>

          <div className="flex gap-3">
            <button 
              onClick={logWatering}
              className="flex-1 flex items-center justify-center gap-2 bg-blue-500 text-white py-3 rounded-2xl font-bold shadow-lg shadow-blue-500/20 active:scale-95 transition-transform"
            >
              <Droplets size={20} />
              <span>Watered</span>
            </button>
            <button className="w-14 h-14 flex items-center justify-center bg-[#5A5A40] text-white rounded-2xl shadow-lg shadow-[#5A5A40]/20 active:scale-95 transition-transform">
              <Camera size={24} />
            </button>
          </div>
        </div>

        {/* Right Column: Detailed Stats & Tabs */}
        <div className="lg:flex-1 space-y-8">
          <Card className="border-[#e5e5e0] shadow-sm overflow-hidden">
            <CardHeader className="bg-[#f5f5f0]/50 border-bottom border-[#e5e5e0]">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="font-serif">AI Health Assessment</CardTitle>
                  <CardDescription>Last analyzed on {plant.lastAssessment}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {plant.healthTrend === "improving" && <Badge className="bg-green-100 text-green-700 border-green-200"><TrendingUp size={12} className="mr-1" /> Improving</Badge>}
                  {plant.healthTrend === "declining" && <Badge className="bg-red-100 text-red-700 border-red-200"><TrendingDown size={12} className="mr-1" /> Declining</Badge>}
                  {plant.healthTrend === "stable" && <Badge className="bg-amber-100 text-amber-700 border-amber-200"><Minus size={12} className="mr-1" /> Stable</Badge>}
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <p className="text-lg leading-relaxed font-serif italic text-[#5A5A40]">
                "{plant.assessment}"
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
                <ScoreMetric label="Foliage" score={plant.dimensionalScores?.foliage || 0} />
                <ScoreMetric label="Hydration" score={plant.dimensionalScores?.hydration || 0} />
                <ScoreMetric label="Pests" score={plant.dimensionalScores?.pests || 0} />
                <ScoreMetric label="Disease" score={plant.dimensionalScores?.disease || 0} />
                <ScoreMetric label="Vigor" score={plant.dimensionalScores?.vigor || 0} />
                <ScoreMetric label="Fruiting" score={plant.dimensionalScores?.fruiting || 0} />
              </div>
            </CardContent>
          </Card>

          <Tabs defaultValue="history" className="w-full">
            <TabsList className="bg-white border border-[#e5e5e0] p-1 rounded-xl w-full justify-start h-auto">
              <TabsTrigger value="history" className="rounded-lg py-2 px-4 data-[state=active]:bg-[#f5f5f0] data-[state=active]:text-[#5A5A40]">
                <History size={16} className="mr-2" /> History
              </TabsTrigger>
              <TabsTrigger value="recommendations" className="rounded-lg py-2 px-4 data-[state=active]:bg-[#f5f5f0] data-[state=active]:text-[#5A5A40]">
                <AlertCircle size={16} className="mr-2" /> Care Needs
              </TabsTrigger>
              <TabsTrigger value="timeline" className="rounded-lg py-2 px-4 data-[state=active]:bg-[#f5f5f0] data-[state=active]:text-[#5A5A40]">
                <Camera size={16} className="mr-2" /> Timeline
              </TabsTrigger>
            </TabsList>

            <TabsContent value="history" className="mt-6 space-y-6">
              <Card className="border-[#e5e5e0] shadow-sm">
                <CardHeader>
                  <CardTitle className="text-sm font-bold uppercase tracking-widest text-[#5A5A40]/40">Health Trend</CardTitle>
                </CardHeader>
                <CardContent className="h-[250px] p-0 pr-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={plant.scores}>
                      <defs>
                        <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#5A5A40" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#5A5A40" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                      <XAxis dataKey="date" hide />
                      <YAxis domain={[0, 100]} hide />
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                        labelStyle={{ fontFamily: 'serif', fontWeight: 'bold' }}
                      />
                      <Area type="monotone" dataKey="score" stroke="#5A5A40" strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <div className="space-y-4">
                <h4 className="font-bold text-sm uppercase tracking-widest text-[#5A5A40]/40">Next Watering</h4>
                <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                      <Droplets size={20} />
                    </div>
                    <div>
                      <p className="font-bold text-blue-900">{plant.watering?.nextDate || "TBD"}</p>
                      <p className="text-sm text-blue-700">{plant.watering?.amount || "TBD"} • {plant.watering?.frequency || "TBD"}</p>
                    </div>
                  </div>
                  <Badge className="bg-blue-200 text-blue-800 border-none">Scheduled</Badge>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="recommendations" className="mt-6 space-y-4">
              {plant.recommendations.length > 0 ? (
                plant.recommendations.map(rec => (
                  <RecommendationCard key={rec.id} rec={rec} />
                ))
              ) : (
                <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-[#e5e5e0]">
                  <CheckCircle2 className="w-12 h-12 text-green-500/20 mx-auto mb-4" />
                  <p className="text-[#5A5A40]/60 italic">No urgent care needs detected. Looking good!</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="timeline" className="mt-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {plant.photos.map(photo => (
                  <div key={photo.id} className="group relative aspect-square rounded-2xl overflow-hidden cursor-pointer">
                    <img src={photo.url} alt={photo.date} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" referrerPolicy="no-referrer" />
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                      <p className="text-white text-[10px] font-bold">{photo.date}</p>
                    </div>
                  </div>
                ))}
                <button className="aspect-square rounded-2xl border-2 border-dashed border-[#e5e5e0] flex flex-col items-center justify-center gap-2 text-[#5A5A40]/40 hover:bg-white hover:border-[#5A5A40]/20 transition-all">
                  <Plus size={24} />
                  <span className="text-xs font-bold uppercase tracking-widest">Add Photo</span>
                </button>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

function ScoreMetric({ label, score }: { label: string, score: number }) {
  const getColor = (s: number) => {
    if (s > 80) return "bg-green-500";
    if (s > 50) return "bg-amber-500";
    return "bg-red-500";
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-[#5A5A40]/40">
        <span>{label}</span>
        <span>{score}</span>
      </div>
      <div className="h-1.5 bg-[#f5f5f0] rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          className={`h-full ${getColor(score)}`}
        />
      </div>
    </div>
  );
}

function RecommendationCard({ rec }: { rec: Recommendation, key?: string }) {
  const priorityColors = {
    urgent: "bg-red-100 text-red-700 border-red-200",
    moderate: "bg-amber-100 text-amber-700 border-amber-200",
    informational: "bg-blue-100 text-blue-700 border-blue-200"
  };

  return (
    <Card className="border-[#e5e5e0] shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-5 flex gap-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
          rec.priority === "urgent" ? "bg-red-50 text-red-500" : 
          rec.priority === "moderate" ? "bg-amber-50 text-amber-500" : "bg-blue-50 text-blue-500"
        }`}>
          <Info size={24} />
        </div>
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between">
            <Badge className={`${priorityColors[rec.priority]} border-none`}>
              {rec.priority.toUpperCase()}
            </Badge>
            {rec.owned && <Badge className="bg-green-100 text-green-700 border-none">IN STOCK</Badge>}
          </div>
          <h4 className="font-bold text-lg">{rec.action}</h4>
          <p className="text-sm text-[#5A5A40]/70 leading-relaxed">{rec.explanation}</p>
          {rec.product && (
            <div className="flex items-center gap-2 pt-2">
              <Package size={14} className="text-[#5A5A40]/40" />
              <span className="text-xs font-medium text-[#5A5A40]/60">Recommended: {rec.product}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
