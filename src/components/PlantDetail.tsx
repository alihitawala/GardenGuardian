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
  Package,
  Edit2,
  Save,
  X,
  Sun,
  MapPin,
  ClipboardCheck,
  Sprout,
  CloudRain,
  Trash2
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
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { doc, updateDoc, collection, addDoc, query, where, getDocs, deleteDoc } from "firebase/firestore";
import { ref, deleteObject } from "firebase/storage";
import { db, auth, storage, handleFirestoreError, OperationType } from "../firebase";
import { prepareCareLogData } from "../lib/dataUtils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface PlantDetailProps {
  plant: Plant;
  supplies: Supply[];
  careLogs: any[];
  onBack: () => void;
  onRefresh: () => void;
  onAddPhoto: () => void;
}

function RecommendationCard({ rec, onAction }: { rec: Recommendation, onAction?: () => void | Promise<void>, key?: string }) {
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
          {rec.type === "product" ? <Package size={24} /> : <ClipboardCheck size={24} />}
        </div>
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between">
            <Badge className={`${priorityColors[rec.priority]} border-none font-bold`}>
              {rec.priority.toUpperCase()}
            </Badge>
            <div className="flex gap-2">
              {rec.owned && <Badge className="bg-green-100 text-green-700 border-none font-bold">IN STOCK</Badge>}
              {onAction && (
                <button 
                  onClick={onAction}
                  className="text-[10px] font-bold text-[#556B2F] hover:underline uppercase tracking-widest"
                >
                  Add to Plan
                </button>
              )}
            </div>
          </div>
          <h4 className="font-bold text-lg">{rec.action}</h4>
          <p className="text-sm text-[#333333]/70 leading-relaxed">{rec.explanation}</p>
          {rec.weatherRationale && (
            <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 mt-2 flex items-start gap-2">
              <CloudRain size={16} className="text-blue-500 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-blue-800 leading-relaxed"><span className="font-bold">Weather Context:</span> {rec.weatherRationale}</p>
            </div>
          )}
          {rec.product && (
            <div className="flex items-center gap-2 pt-2">
              <Package size={14} className="text-[#333333]/40" />
              <span className="text-xs font-medium text-[#333333]/60">Recommended: {rec.product}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function TimelinePhotoItem({ photo }: { photo: { id: string, url: string, timestamp: string }, key?: string }) {
  const [imgError, setImgError] = React.useState(false);
  return (
    <div className="group relative aspect-square rounded-2xl overflow-hidden cursor-pointer bg-[#FAF9F6] flex items-center justify-center">
      {!imgError && photo.url ? (
        <img 
          src={photo.url} 
          alt={photo.timestamp} 
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" 
          referrerPolicy="no-referrer" 
          onError={() => setImgError(true)}
        />
      ) : (
        <Camera className="w-8 h-8 text-[#556B2F]/20" />
      )}
      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
        <p className="text-white text-[10px] font-bold">{new Date(photo.timestamp).toLocaleDateString()}</p>
      </div>
    </div>
  );
}

export default function PlantDetail({ plant, supplies, careLogs, onBack, onRefresh, onAddPhoto }: PlantDetailProps) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [imgError, setImgError] = React.useState(false);
  const [useFallback, setUseFallback] = React.useState(false);
  const [showFullAssessment, setShowFullAssessment] = React.useState(false);
  const [editData, setEditData] = React.useState({
    zone: plant.zone || "",
    sun: plant.conditions?.sun || ""
  });

  const logWatering = async () => {
    if (!auth.currentUser) return;
    try {
      const logData = prepareCareLogData(plant.id, auth.currentUser.uid, "Watered");
      await addDoc(collection(db, "careLogs"), logData);
      
      // Update next watering timestamp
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
      
      toast.success("Watering logged & schedule updated");
      onRefresh();
    } catch (err) {
      console.error("Watering log error:", err);
      toast.error("Failed to log watering");
    }
  };

  const handleSaveEdit = async () => {
    try {
      const plantRef = doc(db, "plants", plant.id);
      await updateDoc(plantRef, {
        zone: editData.zone,
        "conditions.sun": editData.sun
      });
      setIsEditing(false);
      toast.success("Plant updated");
      onRefresh();
    } catch (err) {
      console.error("Update error:", err);
      toast.error("Failed to update plant");
    }
  };

  const createCarePlanFromAction = async (rec: Recommendation) => {
    if (!auth.currentUser) return;
    try {
      const planData = {
        uid: auth.currentUser.uid,
        title: `Care for ${plant.name}`,
        description: `Action items from AI assessment`,
        tasks: [{
          id: Math.random().toString(36).substr(2, 9),
          plantId: plant.id,
          action: rec.action,
          completed: false
        }]
      };
      await addDoc(collection(db, "carePlans"), planData);
      toast.success("Added to Care Plans");
    } catch (err) {
      console.error("Care plan error:", err);
      toast.error("Failed to create care plan");
    }
  };

  const handleDelete = async () => {
    if (!auth.currentUser) return;
    setIsDeleting(true);
    
    try {
      // 1. Delete associated care logs
      const qLogs = query(collection(db, "careLogs"), where("plantId", "==", plant.id));
      const logDocs = await getDocs(qLogs);
      const logDeletes = logDocs.docs.map(d => deleteDoc(d.ref));
      
      // 2. Update care plans to remove tasks for this plant, and delete plan if empty
      const qPlans = query(collection(db, "carePlans"), where("uid", "==", auth.currentUser.uid));
      const planDocs = await getDocs(qPlans);
      const planUpdates = planDocs.docs.map(d => {
        const plan = d.data();
        const updatedTasks = (plan.tasks || []).filter((t: any) => t.plantId !== plant.id);
        
        if (updatedTasks.length === 0 && (plan.tasks || []).length > 0) {
          // If the plan is now empty, delete the whole plan
          return deleteDoc(d.ref);
        } else if (updatedTasks.length !== (plan.tasks || []).length) {
          // Otherwise just update the tasks list
          return updateDoc(d.ref, { tasks: updatedTasks });
        }
        return Promise.resolve();
      });

      // 3. Delete images from Storage
      const storageDeletes = plant.photos.map(p => {
        if (p.url.includes('firebasestorage.googleapis.com')) {
          // Extract path from URL or use refFromURL if available
          // For simplicity with Firebase SDK 9+, we can try to create ref from URL
          try {
            const imageRef = ref(storage, p.url);
            return deleteObject(imageRef).catch(e => console.warn("Storage delete failed:", e));
          } catch (e) {
            return Promise.resolve();
          }
        }
        return Promise.resolve();
      });

      // 4. Delete the plant document itself
      const plantDelete = deleteDoc(doc(db, "plants", plant.id));

      await Promise.all([...logDeletes, ...planUpdates, ...storageDeletes, plantDelete]);
      
      toast.success(`${plant.name} removed from your garden`);
      onBack();
    } catch (err) {
      console.error("Delete error:", err);
      toast.error("Failed to delete plant");
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const actions = plant.recommendations.filter(r => r.type === "action");
  const products = plant.recommendations.filter(r => r.type === "product");

  return (
    <div className="space-y-8 pb-10">
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-[#556B2F] hover:text-[#1a1a1a] transition-colors group"
      >
        <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
        <span className="font-medium">Back to Garden</span>
      </button>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Left Column: Image & Basic Info */}
        <div className="lg:w-1/3 space-y-6">
          <div className="aspect-square rounded-3xl overflow-hidden shadow-xl border-4 border-white bg-[#FAF9F6] flex items-center justify-center">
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
              <Sprout className="w-20 h-20 text-[#556B2F]/20" />
            )}
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-serif font-bold">{plant.name || "Unnamed Plant"}</h2>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setIsEditing(!isEditing)}
                  className="p-2 text-[#556B2F]/40 hover:text-[#556B2F] transition-colors"
                >
                  {isEditing ? <X size={20} /> : <Edit2 size={20} />}
                </button>
                <Badge className={`${
                  (plant.healthScore || 0) > 80 ? "bg-green-500" : 
                  (plant.healthScore || 0) > 50 ? "bg-amber-500" : "bg-red-500"
                } text-white`}>
                  {plant.healthScore || 0}
                </Badge>
              </div>
            </div>
            <p className="text-[#556B2F]/60 italic">{plant.species || "Unknown Species"} • {plant.variety || "General"}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-[#e5e5e0] shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#556B2F]/40 mb-1 flex items-center gap-1">
                <MapPin size={10} /> Zone
              </p>
              {isEditing ? (
                <Select 
                  value={editData.zone} 
                  onValueChange={(v) => setEditData(prev => ({ ...prev, zone: v }))}
                >
                  <SelectTrigger className="h-8 border-none p-0 focus:ring-0 font-medium">
                    <SelectValue placeholder="Select Zone" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Front Yard">Front Yard</SelectItem>
                    <SelectItem value="Backyard">Backyard</SelectItem>
                    <SelectItem value="Greenhouse">Greenhouse</SelectItem>
                    <SelectItem value="Patio">Patio</SelectItem>
                    <SelectItem value="Indoor">Indoor</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <p className="font-medium">{plant.zone || "Any"}</p>
              )}
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#e5e5e0] shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#556B2F]/40 mb-1 flex items-center gap-1">
                <Sun size={10} /> Sun
              </p>
              {isEditing ? (
                <Select 
                  value={editData.sun} 
                  onValueChange={(v) => setEditData(prev => ({ ...prev, sun: v }))}
                >
                  <SelectTrigger className="h-8 border-none p-0 focus:ring-0 font-medium">
                    <SelectValue placeholder="Select Sun" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Full Sun">Full Sun</SelectItem>
                    <SelectItem value="Partial Shade">Partial Shade</SelectItem>
                    <SelectItem value="Full Shade">Full Shade</SelectItem>
                    <SelectItem value="Direct Light">Direct Light</SelectItem>
                    <SelectItem value="Indirect Light">Indirect Light</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <p className="font-medium">{plant.conditions?.sun || "Any"}</p>
              )}
            </div>
          </div>

          {isEditing && (
            <div className="space-y-3">
              <button 
                onClick={handleSaveEdit}
                className="w-full flex items-center justify-center gap-2 bg-[#556B2F] text-white py-3 rounded-2xl font-bold shadow-lg shadow-[#556B2F]/20 active:scale-95 transition-transform"
              >
                <Save size={20} />
                <span>Save Changes</span>
              </button>
              <button 
                onClick={() => setShowDeleteConfirm(true)}
                className="w-full flex items-center justify-center gap-2 bg-red-50 text-red-600 py-3 rounded-2xl font-bold border border-red-100 hover:bg-red-100 transition-colors active:scale-95 transition-transform"
              >
                <Trash2 size={20} />
                <span>Delete Plant</span>
              </button>
            </div>
          )}

          <AnimatePresence>
            {showDeleteConfirm && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6"
              >
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="bg-white rounded-3xl p-8 max-w-sm w-full space-y-6 shadow-2xl"
                >
                  <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center text-red-500 mx-auto">
                    <Trash2 size={32} />
                  </div>
                  <div className="text-center space-y-2">
                    <h3 className="text-xl font-serif font-bold text-[#1a1a1a]">Delete {plant.name}?</h3>
                    <p className="text-[#333333]/60 text-sm">
                      This will permanently remove this plant, all its care logs, and associated tasks. This action cannot be undone.
                    </p>
                  </div>
                  <div className="flex flex-col gap-3">
                    <button 
                      onClick={handleDelete}
                      disabled={isDeleting}
                      className="w-full bg-red-600 text-white py-3 rounded-2xl font-bold shadow-lg shadow-red-600/20 active:scale-95 transition-transform disabled:opacity-50"
                    >
                      {isDeleting ? "Deleting..." : "Yes, Delete Plant"}
                    </button>
                    <button 
                      onClick={() => setShowDeleteConfirm(false)}
                      disabled={isDeleting}
                      className="w-full bg-[#FAF9F6] text-[#333333] py-3 rounded-2xl font-bold active:scale-95 transition-transform disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex gap-3">
            <button 
              onClick={logWatering}
              className="flex-1 flex items-center justify-center gap-2 bg-blue-500 text-white py-3 rounded-2xl font-bold shadow-lg shadow-blue-500/20 active:scale-95 transition-transform"
            >
              <Droplets size={20} />
              <span>Watered</span>
            </button>
            <button 
              onClick={onAddPhoto}
              className="w-14 h-14 flex items-center justify-center bg-[#556B2F] text-white rounded-2xl shadow-lg shadow-[#556B2F]/20 active:scale-95 transition-transform"
            >
              <Camera size={24} />
            </button>
          </div>
        </div>

        {/* Right Column: Detailed Stats & Tabs */}
        <div className="lg:flex-1 space-y-8">
          <Card className="border-[#e5e5e0] shadow-sm overflow-hidden">
            <CardHeader className="bg-[#FAF9F6]/50 border-bottom border-[#e5e5e0]">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="font-serif">AI Health Assessment</CardTitle>
                  <CardDescription>Last analyzed on {new Date(plant.lastAssessmentTimestamp).toLocaleDateString()}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {plant.healthTrend === "improving" && <Badge className="bg-green-100 text-green-700 border-green-200"><TrendingUp size={12} className="mr-1" /> Improving</Badge>}
                  {plant.healthTrend === "declining" && <Badge className="bg-red-100 text-red-700 border-red-200"><TrendingDown size={12} className="mr-1" /> Declining</Badge>}
                  {plant.healthTrend === "stable" && <Badge className="bg-amber-100 text-amber-700 border-amber-200"><Minus size={12} className="mr-1" /> Stable</Badge>}
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="relative">
                <p className={`text-lg leading-relaxed font-serif italic text-[#556B2F] ${showFullAssessment ? '' : 'line-clamp-3'}`}>
                  "{plant.assessment}"
                </p>
                <button 
                  onClick={() => setShowFullAssessment(!showFullAssessment)}
                  className="text-xs font-bold text-[#556B2F] uppercase tracking-widest mt-2 hover:underline"
                >
                  {showFullAssessment ? 'Show Less' : 'Show More'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
                <LinearMetric label="Foliage" score={plant.dimensionalScores?.foliage || 0} />
                <LinearMetric label="Hydration" score={plant.dimensionalScores?.hydration || 0} />
                <LinearMetric label="Pests" score={plant.dimensionalScores?.pests || 0} />
                <LinearMetric label="Disease" score={plant.dimensionalScores?.disease || 0} />
                <LinearMetric label="Vigor" score={plant.dimensionalScores?.vigor || 0} />
                <LinearMetric label="Fruiting" score={plant.dimensionalScores?.fruiting || 0} />
              </div>
            </CardContent>
          </Card>

          <Tabs defaultValue="history" className="w-full">
            <TabsList className="bg-white border border-[#e5e5e0] p-1 rounded-xl w-full justify-start h-auto">
              <TabsTrigger value="history" className="rounded-lg py-2 px-4 data-[state=active]:bg-[#FAF9F6] data-[state=active]:text-[#556B2F]">
                <History size={16} className="mr-2" /> History
              </TabsTrigger>
              <TabsTrigger value="recommendations" className="rounded-lg py-2 px-4 data-[state=active]:bg-[#FAF9F6] data-[state=active]:text-[#556B2F]">
                <AlertCircle size={16} className="mr-2" /> Care Needs
              </TabsTrigger>
              <TabsTrigger value="actions" className="rounded-lg py-2 px-4 data-[state=active]:bg-[#FAF9F6] data-[state=active]:text-[#556B2F]">
                <ClipboardCheck size={16} className="mr-2" /> Actions
              </TabsTrigger>
              <TabsTrigger value="timeline" className="rounded-lg py-2 px-4 data-[state=active]:bg-[#FAF9F6] data-[state=active]:text-[#556B2F]">
                <Camera size={16} className="mr-2" /> Timeline
              </TabsTrigger>
            </TabsList>

            <TabsContent value="history" className="mt-6 space-y-6">
              <Card className="border-[#e5e5e0] shadow-sm">
                <CardHeader>
                  <CardTitle className="text-sm font-bold uppercase tracking-widest text-[#556B2F]/40">Health Trend</CardTitle>
                </CardHeader>
                <CardContent className="h-[250px] p-0 pr-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={plant.scores}>
                      <defs>
                        <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#556B2F" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#556B2F" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                      <XAxis dataKey="timestamp" hide />
                      <YAxis domain={[0, 100]} hide />
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                        labelStyle={{ fontFamily: 'serif', fontWeight: 'bold' }}
                        labelFormatter={(label) => new Date(label).toLocaleDateString()}
                      />
                      <Area type="monotone" dataKey="score" stroke="#556B2F" strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <div className="space-y-4">
                <h4 className="font-bold text-sm uppercase tracking-widest text-[#556B2F]/40">Next Watering</h4>
                <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                      <Droplets size={20} />
                    </div>
                    <div>
                      <p className="font-bold text-blue-900">{plant.watering?.nextTimestamp ? new Date(plant.watering.nextTimestamp).toLocaleDateString() : "TBD"}</p>
                      <p className="text-sm text-blue-700">{plant.watering?.amount || "TBD"} • {plant.watering?.frequency || "TBD"}</p>
                    </div>
                  </div>
                  <Badge className="bg-blue-200 text-blue-800 border-none">Scheduled</Badge>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-bold text-sm uppercase tracking-widest text-[#556B2F]/40">Recent Care Logs</h4>
                <div className="space-y-3">
                  {careLogs.length > 0 ? (
                    careLogs.map(log => (
                      <div key={log.id} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-[#e5e5e0]">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#FAF9F6] flex items-center justify-center text-[#556B2F]">
                            {log.action.toLowerCase().includes('water') ? <Droplets size={18} /> : <ClipboardCheck size={18} />}
                          </div>
                          <div>
                            <p className="font-bold text-sm">{log.action}</p>
                            <p className="text-xs text-[#556B2F]/60">{log.notes || "No notes"}</p>
                          </div>
                        </div>
                        <p className="text-xs font-bold text-[#556B2F]/60">{new Date(log.timestamp).toLocaleDateString()}</p>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 bg-white rounded-3xl border border-dashed border-[#e5e5e0]">
                      <p className="text-[#556B2F]/60 italic text-sm">No care logs recorded yet.</p>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="recommendations" className="mt-6 space-y-4">
              <h4 className="font-bold text-sm uppercase tracking-widest text-[#556B2F]/40">Product Recommendations</h4>
              {products.length > 0 ? (
                products.map(rec => (
                  <RecommendationCard key={rec.id} rec={rec} />
                ))
              ) : (
                <div className="text-center py-8 bg-white rounded-3xl border border-dashed border-[#e5e5e0]">
                  <p className="text-[#556B2F]/60 italic text-sm">No products needed right now.</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="actions" className="mt-6 space-y-4">
              <h4 className="font-bold text-sm uppercase tracking-widest text-[#556B2F]/40">Recommended Actions</h4>
              {actions.length > 0 ? (
                actions.map(rec => (
                  <RecommendationCard 
                    key={rec.id} 
                    rec={rec} 
                    onAction={() => createCarePlanFromAction(rec)} 
                  />
                ))
              ) : (
                <div className="text-center py-8 bg-white rounded-3xl border border-dashed border-[#e5e5e0]">
                  <p className="text-[#556B2F]/60 italic text-sm">No manual actions recommended.</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="timeline" className="mt-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {plant.photos.map(photo => (
                  <TimelinePhotoItem key={photo.id} photo={photo} />
                ))}
                <button 
                  onClick={onAddPhoto}
                  className="aspect-square rounded-2xl border-2 border-dashed border-[#e5e5e0] flex flex-col items-center justify-center gap-2 text-[#556B2F]/40 hover:bg-white hover:border-[#556B2F]/20 transition-all"
                >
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

function LinearMetric({ label, score }: { label: string, score: number }) {
  const getColor = (s: number) => {
    if (s > 80) return "bg-green-500";
    if (s > 50) return "bg-amber-500";
    return "bg-red-500";
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-end">
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#556B2F]/40">{label}</span>
        <span className="text-xs font-bold text-[#333333]/60">{score}</span>
      </div>
      <div className="h-1.5 w-full bg-[#FAF9F6] rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className={`h-full rounded-full ${getColor(score)}`}
        />
      </div>
    </div>
  );
}

