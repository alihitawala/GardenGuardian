/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { generateThumbnailDataUrl } from "./lib/imageUtils";
import { 
  Leaf, 
  LayoutDashboard, 
  Sprout, 
  Package, 
  ShoppingCart, 
  ClipboardList, 
  Plus, 
  Camera,
  ChevronRight,
  Droplets,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  Minus,
  Loader2,
  X,
  LogOut,
  LogIn,
  Settings
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Toaster, toast } from "sonner";
import { GardenData, Plant, Supply, CareLog, CarePlan } from "./types";
import { analyzePlantPhoto, analyzeSupplyPhoto } from "./services/geminiService";
import { preparePlantData, prepareSupplyData } from "./lib/dataUtils";
import { auth, db, storage, handleFirestoreError, OperationType } from "./firebase";
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User } from "firebase/auth";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  getDocs,
  setDoc
} from "firebase/firestore";

// Components
import Dashboard from "./components/Dashboard";
import GardenView from "./components/GardenView";
import PlantDetail from "./components/PlantDetail";
import SupplyView from "./components/SupplyView";
import ShoppingList from "./components/ShoppingList";
import CarePlansView from "./components/CarePlansView";
import SupplyDetail from "./components/SupplyDetail";
import SettingsModal from "./components/SettingsModal";

import { getWeatherData } from "./services/weatherService";
import { refreshGardenWeather } from "./services/geminiService";

type View = "dashboard" | "garden" | "plant-detail" | "supplies" | "supply-detail" | "shopping" | "plans";

export default function App() {
  const [view, setView] = useState<View>("dashboard");
  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [selectedSupplyId, setSelectedSupplyId] = useState<string | null>(null);
  const [data, setData] = useState<GardenData>({
    plants: [],
    supplies: [],
    careLogs: [],
    carePlans: [],
    zones: ["Front Yard", "Backyard", "Greenhouse", "Patio"],
    settings: { location: "", zipCode: "", climateZone: "Zone 9b" }
  });
  const [weather, setWeather] = useState<any>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [syncingWeather, setSyncingWeather] = useState(false);
  const [analysisMode, setAnalysisMode] = useState<"plant" | "supply">("plant");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const isAnalyzingRef = React.useRef(false);
  const abortControllerRef = React.useRef<AbortController | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    
    // Real-time listeners for all collections
    const qPlants = query(collection(db, "plants"), where("uid", "==", user.uid));
    const unsubPlants = onSnapshot(qPlants, (snapshot) => {
      const plants = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Plant));
      setData(prev => ({ ...prev, plants }));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "plants");
    });

    const qSupplies = query(collection(db, "supplies"), where("uid", "==", user.uid));
    const unsubSupplies = onSnapshot(qSupplies, (snapshot) => {
      const supplies = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Supply));
      setData(prev => ({ ...prev, supplies }));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "supplies");
    });

    const qLogs = query(collection(db, "careLogs"), where("uid", "==", user.uid));
    const unsubLogs = onSnapshot(qLogs, (snapshot) => {
      const careLogs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as CareLog));
      setData(prev => ({ ...prev, careLogs }));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "careLogs");
    });

    const qPlans = query(collection(db, "carePlans"), where("uid", "==", user.uid));
    const unsubPlans = onSnapshot(qPlans, (snapshot) => {
      const carePlans = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as CarePlan));
      setData(prev => ({ ...prev, carePlans }));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "carePlans");
    });

    const unsubSettings = onSnapshot(doc(db, "settings", user.uid), (docSnap) => {
      if (docSnap.exists()) {
        setData(prev => ({ ...prev, settings: docSnap.data() as any }));
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `settings/${user.uid}`);
    });

    return () => {
      unsubPlants();
      unsubSupplies();
      unsubLogs();
      unsubPlans();
      unsubSettings();
    };
  }, [user]);

  useEffect(() => {
    const fetchWeather = async () => {
      const loc = data.settings.location || "San Francisco";
      const w = await getWeatherData(loc);
      setWeather(w);
      if (!w && data.settings.location) {
        toast.error(`Could not fetch weather for "${loc}". Please check the location spelling.`);
      }
    };
    fetchWeather();
  }, [data.settings.location]);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      // Force account selection to help with some state issues
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error("Login error:", err);
      if (err.code === 'auth/popup-blocked') {
        toast.error("Popup blocked! Please allow popups for this site.");
      } else if (err.message?.includes('missing initial state') || err.code === 'auth/internal-error') {
        toast.error("Login issue detected. If you're using an in-app browser (like WhatsApp), please open this link in Safari or Chrome instead.", {
          duration: 6000
        });
      } else {
        toast.error("Login failed. Please try again.");
      }
    }
  };

  const handleLogout = () => signOut(auth);
  
  const handleCameraClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, mode: "plant" | "supply" | "plant-update" = "plant") => {
    if (isAnalyzingRef.current) {
      console.warn("Analysis already in progress, ignoring request.");
      return;
    }
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // Client-side size check (e.g., 15MB to allow high-res without compression)
    if (file.size > 15 * 1024 * 1024) {
      toast.error("File is too large. Please select an image under 15MB.");
      return;
    }

    console.log(`[ANALYSIS START] Mode: ${mode}, File: ${file.name}, Size: ${(file.size / 1024 / 1024).toFixed(2)} MB, Type: ${file.type}`);
    isAnalyzingRef.current = true;
    setAnalyzing(true);
    setAnalysisMode(mode);
    
    abortControllerRef.current = new AbortController();

    // Global safety timeout (120 seconds)
    const globalTimeout = setTimeout(() => {
      if (isAnalyzingRef.current) {
        console.error("[TIMEOUT] Global analysis timeout triggered (120s)");
        setAnalyzing(false);
        isAnalyzingRef.current = false;
        toast.error("Analysis is taking too long. It has been cancelled.");
      }
    }, 120000);

    try {
      // Step 1: Convert to base64 for Gemini analysis
      console.log("[FLOW] Step 1: Reading file...");
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        const readerTimeout = setTimeout(() => {
          console.error("[FLOW] Step 1 ERROR: Image reading timed out");
          reject(new Error("Image reading timed out"));
        }, 30000);
        reader.onload = () => {
          clearTimeout(readerTimeout);
          const base64 = (reader.result as string).split(",")[1];
          console.log(`[FLOW] Step 1 SUCCESS: Base64 string generated (length: ${base64.length})`);
          resolve(base64);
        };
        reader.onerror = () => {
          clearTimeout(readerTimeout);
          console.error("[FLOW] Step 1 ERROR: Failed to read file");
          reject(new Error("Failed to read file"));
        };
      });
      reader.readAsDataURL(file);
      const base64 = await base64Promise;
      console.log("[FLOW] Step 1 Complete: File read successfully.");

      if (!isAnalyzingRef.current) {
        console.warn("[FLOW] Cancelled after Step 1");
        throw new Error("Analysis cancelled by user");
      }

      // Step 2: Analyze with Gemini FIRST
      console.log(`[FLOW] Step 2: Calling Gemini AI Service for mode: ${mode}...`);
      let aiResult: any;
      if (mode === "plant" || mode === "plant-update") {
        const plantToUpdate = mode === "plant-update" ? data.plants.find(p => p.id === selectedPlantId) : null;
        console.log(`[FLOW] Step 2: Calling analyzePlantPhoto...`);
        aiResult = await analyzePlantPhoto(base64, file.type, plantToUpdate?.name, undefined, weather);
        console.log(`[FLOW] Step 2: analyzePlantPhoto returned successfully.`);
      } else {
        console.log(`[FLOW] Step 2: Calling analyzeSupplyPhoto...`);
        aiResult = await analyzeSupplyPhoto(base64, file.type);
        console.log(`[FLOW] Step 2: analyzeSupplyPhoto returned successfully.`);
      }
      console.log("[FLOW] Step 2 Complete: AI Analysis Result received.", aiResult?.name);

      if (!isAnalyzingRef.current) {
        console.warn("[FLOW] Cancelled after Step 2");
        throw new Error("Analysis cancelled by user");
      }

      // Step 3: Upload to Firebase Storage
      console.log("[FLOW] Step 3: Uploading to Firebase Storage...");
      const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      const storageRef = ref(storage, `users/${user.uid}/${mode}/${Date.now()}-${safeFileName}`);
      console.log(`[FLOW] Step 3: Storage ref created: ${storageRef.fullPath}`);
      const uploadResult = await uploadBytes(storageRef, file);
      console.log(`[FLOW] Step 3: uploadBytes completed.`);
      const serverUrl = await getDownloadURL(uploadResult.ref);
      console.log("[FLOW] Step 3 Complete: Image uploaded to Storage.", serverUrl);

      if (!isAnalyzingRef.current) {
        console.warn("[FLOW] Cancelled after Step 3");
        throw new Error("Analysis cancelled by user");
      }

      // Step 4: Save to Firestore
      console.log("[FLOW] Step 4: Saving results to Firestore...");
      const date = new Date().toISOString();
      
      if (mode === "plant" || mode === "plant-update") {
        if (mode === "plant-update" && selectedPlantId) {
          const plantToUpdate = data.plants.find(p => p.id === selectedPlantId);
          const updatedPhotos = [{ id: Date.now().toString(), url: serverUrl, timestamp: date }, ...(plantToUpdate?.photos || [])];
          const updatedScores = [...(plantToUpdate?.scores || []), { timestamp: date, score: aiResult.healthScore || 50 }];
          
          await updateDoc(doc(db, "plants", selectedPlantId), {
            ...aiResult,
            photos: updatedPhotos,
            scores: updatedScores,
            lastAssessmentTimestamp: date
          });
          toast.success(`Updated assessment for ${plantToUpdate?.name}`);
        } else {
          const newPlant = preparePlantData(aiResult, user.uid, serverUrl, data.zones);
          const docRef = await addDoc(collection(db, "plants"), newPlant).catch(e => {
            handleFirestoreError(e, OperationType.CREATE, "plants");
            throw e;
          });
          toast.success(`Identified: ${aiResult.name}`);
          navigateToPlant(docRef.id);
        }
      } else {
        const newSupply = prepareSupplyData(aiResult, user.uid, serverUrl);
        await addDoc(collection(db, "supplies"), newSupply).catch(e => {
          handleFirestoreError(e, OperationType.CREATE, "supplies");
          throw e;
        });
        toast.success(`Added: ${aiResult.name}`);
        setView("supplies");
      }
      console.log("[ANALYSIS SUCCESS] Process completed successfully.");
    } catch (err: any) {
      if (err.message === "Analysis cancelled by user") {
        console.log("[FLOW] [ANALYSIS CANCELLED] User stopped the process.");
      } else {
        console.error("[FLOW] [ANALYSIS ERROR] Details:", err);
        console.error("[FLOW] [ANALYSIS ERROR] Stack:", err.stack);
        const errorMessage = err.message || "Unknown error";
        toast.error(`Analysis failed: ${errorMessage}`);
      }
    } finally {
      console.log("[FLOW] Cleaning up analysis state...");
      clearTimeout(globalTimeout);
      isAnalyzingRef.current = false;
      setAnalyzing(false);
      abortControllerRef.current = null;
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const navigateToPlant = (id: string) => {
    setSelectedPlantId(id);
    setView("plant-detail");
  };

  const navigateToSupply = (id: string) => {
    setSelectedSupplyId(id);
    setView("supply-detail");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#FAF9F6]">
        <motion.div 
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="flex flex-col items-center gap-4"
        >
          <Leaf className="w-12 h-12 text-[#556B2F]" />
          <p className="font-serif italic text-[#556B2F]">Tending to your garden...</p>
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-10 shadow-xl text-center space-y-8">
          <div className="w-20 h-20 bg-[#556B2F] rounded-2xl flex items-center justify-center text-white mx-auto shadow-lg shadow-[#556B2F]/20">
            <Leaf className="w-12 h-12" />
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-serif font-bold text-[#556B2F]">Garden Guardian</h1>
            <p className="text-[#556B2F]/60 italic">Your personal AI gardener.</p>
          </div>
          <button 
            onClick={handleLogin}
            className="w-full bg-[#556B2F] text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-[#4a5e29] transition-colors shadow-lg shadow-[#556B2F]/20"
          >
            <LogIn size={20} />
            Continue with Google
          </button>
        </div>
      </div>
    );
  }

  const handleSyncWeather = async () => {
    if (syncingWeather || isAnalyzingRef.current) return;
    if (!weather || data.plants.length === 0) {
      toast.error("No weather data or plants to sync.");
      return;
    }
    setSyncingWeather(true);
    isAnalyzingRef.current = true;
    try {
      await refreshGardenWeather(data.plants, weather);
      toast.success("Garden intelligence updated with latest weather!");
    } catch (err) {
      console.error("Sync error:", err);
      toast.error("Failed to sync weather intelligence.");
    } finally {
      setSyncingWeather(false);
      isAnalyzingRef.current = false;
    }
  };

  const renderView = () => {
    switch (view) {
      case "dashboard":
        return <Dashboard 
          data={data} 
          weather={weather}
          onNavigateToPlant={navigateToPlant} 
          onAddPlant={() => handleCameraClick()} 
          onScanSupply={() => {
            (fileInputRef.current as any).mode = "supply";
            handleCameraClick();
          }} 
          onNavigateToSupplies={() => setView("supplies")}
          onSyncWeather={handleSyncWeather}
          syncingWeather={syncingWeather}
        />;
      case "garden":
        return <GardenView data={data} onNavigateToPlant={navigateToPlant} onAddPlant={() => handleCameraClick()} />;
      case "plant-detail":
        const plant = data.plants.find(p => p.id === selectedPlantId);
        const plantLogs = data.careLogs.filter(log => log.plantId === selectedPlantId).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        return plant ? (
          <PlantDetail 
            plant={plant} 
            supplies={data.supplies} 
            careLogs={plantLogs}
            onBack={() => setView("garden")} 
            onRefresh={() => {}} 
            onAddPhoto={() => {
              if (fileInputRef.current) {
                (fileInputRef.current as any).mode = "plant-update";
                fileInputRef.current.click();
              }
            }}
          />
        ) : null;
      case "supplies":
        return <SupplyView 
          data={data} 
          onRefresh={() => {}} 
          onScanSupply={() => {
            (fileInputRef.current as any).mode = "supply";
            handleCameraClick();
          }} 
          onNavigateToSupply={(id) => {
            setSelectedSupplyId(id);
            setView("supply-detail");
          }}
        />;
      case "supply-detail":
        const supply = data.supplies.find(s => s.id === selectedSupplyId);
        return supply ? <SupplyDetail supply={supply} plants={data.plants} onBack={() => setView("supplies")} /> : null;
      case "shopping":
        return <ShoppingList data={data} />;
      case "plans":
        return <CarePlansView data={data} onRefresh={() => {}} />;
      default:
        return <Dashboard 
          data={data} 
          weather={weather}
          onNavigateToPlant={navigateToPlant} 
          onAddPlant={() => handleCameraClick()} 
          onScanSupply={() => {
            (fileInputRef.current as any).mode = "supply";
            handleCameraClick();
          }} 
          onNavigateToSupplies={() => setView("supplies")}
          onSyncWeather={handleSyncWeather}
          syncingWeather={syncingWeather}
        />;
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#333333] font-sans pb-24 md:pb-0 md:pl-64">
      <Toaster position="top-center" />
      
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col fixed left-0 top-0 bottom-0 w-64 bg-white border-r border-[#e5e5e0] p-6">
        <div className="flex items-center gap-2 mb-10">
          <div className="w-10 h-10 bg-[#556B2F] rounded-xl flex items-center justify-center text-white">
            <Leaf className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-serif font-bold tracking-tight">Garden Guardian</h1>
        </div>

        <nav className="flex flex-col gap-2">
          <NavItem active={view === "dashboard"} onClick={() => setView("dashboard")} icon={<LayoutDashboard size={20} />} label="Dashboard" />
          <NavItem active={view === "garden" || view === "plant-detail"} onClick={() => setView("garden")} icon={<Sprout size={20} />} label="My Garden" />
          <NavItem active={view === "supplies" || view === "supply-detail"} onClick={() => setView("supplies")} icon={<Package size={20} />} label="Supplies" />
          <NavItem active={view === "shopping"} onClick={() => setView("shopping")} icon={<ShoppingCart size={20} />} label="Shopping List" />
          <NavItem active={view === "plans"} onClick={() => setView("plans")} icon={<ClipboardList size={20} />} label="Care Plans" />
        </nav>

        <div className="mt-auto space-y-4">
          <div className="p-4 bg-[#FAF9F6] rounded-2xl cursor-pointer hover:bg-[#e5e5e0] transition-colors" onClick={() => setIsSettingsOpen(true)}>
            <p className="text-xs text-[#556B2F] font-medium uppercase tracking-wider mb-1 flex items-center justify-between">
              Current Zone <Settings size={12} />
            </p>
            <p className="text-sm font-serif italic">{data.settings.climateZone}</p>
            {data.settings.location && <p className="text-xs text-[#556B2F]/70 mt-1">{data.settings.location}</p>}
          </div>
          
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[#556B2F] hover:bg-red-50 hover:text-red-600 transition-all"
          >
            <LogOut size={20} />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-[#e5e5e0] px-4 py-3 flex justify-between items-center z-50">
        <MobileNavItem active={view === "dashboard"} onClick={() => setView("dashboard")} icon={<LayoutDashboard size={24} />} />
        <MobileNavItem active={view === "garden" || view === "plant-detail"} onClick={() => setView("garden")} icon={<Sprout size={24} />} />
        <div className="relative -top-6">
          <input 
            type="file" 
            accept="image/*" 
            className="hidden" 
            ref={fileInputRef}
            onChange={(e) => {
              const mode = (fileInputRef.current as any).mode || "plant";
              handleFileChange(e, mode);
              (fileInputRef.current as any).mode = "plant"; // Reset
            }}
          />
          <button 
            onClick={handleCameraClick}
            disabled={analyzing}
            className="w-14 h-14 bg-[#556B2F] rounded-full flex items-center justify-center text-white shadow-lg shadow-[#556B2F]/30 active:scale-95 transition-transform disabled:opacity-50"
          >
            {analyzing ? <Loader2 className="animate-spin" size={28} /> : <Camera size={28} />}
          </button>
        </div>
        <MobileNavItem active={view === "supplies" || view === "supply-detail"} onClick={() => setView("supplies")} icon={<Package size={24} />} />
        <MobileNavItem active={isSettingsOpen} onClick={() => setIsSettingsOpen(true)} icon={<Settings size={24} />} />
      </nav>

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        currentSettings={data.settings} 
      />

      {/* Analysis Overlay */}
      <AnimatePresence>
        {analyzing && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6"
          >
            <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center space-y-6 shadow-2xl">
              <div className="relative w-24 h-24 mx-auto">
                <div className="absolute inset-0 border-4 border-[#556B2F]/20 rounded-full" />
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                  className="absolute inset-0 border-4 border-t-[#556B2F] rounded-full"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  {analysisMode === "plant" ? (
                    <Sprout className="w-10 h-10 text-[#556B2F]" />
                  ) : (
                    <Package className="w-10 h-10 text-[#556B2F]" />
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-serif font-bold">
                  {analysisMode === "plant" ? "Analyzing your plant..." : "Analyzing your supply..."}
                </h3>
                <p className="text-[#556B2F]/60 text-sm">
                  {analysisMode === "plant" 
                    ? "Gemini AI is identifying species and assessing health metrics."
                    : "Gemini AI is identifying the product and extracting usage details."}
                </p>
              </div>
              <div className="pt-4 space-y-4">
                <div className="h-1.5 bg-[#FAF9F6] rounded-full overflow-hidden">
                  <motion.div 
                    animate={{ x: ["-100%", "100%"] }}
                    transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
                    className="h-full w-1/2 bg-[#556B2F]"
                  />
                </div>
                <button 
                  onClick={() => {
                    isAnalyzingRef.current = false;
                    setAnalyzing(false);
                  }}
                  className="text-xs font-bold text-[#556B2F]/40 uppercase tracking-widest hover:text-red-500 transition-colors"
                >
                  Cancel Analysis
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="max-w-5xl mx-auto p-6 md:p-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={view + (selectedPlantId || "")}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

function NavItem({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
        active 
          ? "bg-[#556B2F] text-white shadow-md shadow-[#556B2F]/20" 
          : "text-[#333333] hover:bg-[#556B2F]/5"
      }`}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  );
}

function MobileNavItem({ active, onClick, icon }: { active: boolean, onClick: () => void, icon: React.ReactNode }) {
  return (
    <button 
      onClick={onClick}
      className={`p-2 transition-colors ${active ? "text-[#556B2F]" : "text-[#a5a5a0]"}`}
    >
      {icon}
    </button>
  );
}

