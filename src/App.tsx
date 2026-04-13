/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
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
  LogIn
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Toaster, toast } from "sonner";
import { GardenData, Plant, Supply, CareLog, CarePlan } from "./types";
import { analyzePlantPhoto, analyzeSupplyPhoto } from "./services/geminiService";
import { preparePlantData, prepareSupplyData } from "./lib/dataUtils";
import { auth, db, handleFirestoreError, OperationType } from "./firebase";
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User } from "firebase/auth";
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
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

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

    return () => {
      unsubPlants();
      unsubSupplies();
      unsubLogs();
      unsubPlans();
    };
  }, [user]);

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

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, mode: "plant" | "supply" = "plant") => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setAnalyzing(true);
    try {
      // 1. Upload to server (keeping local upload for now as a simple asset store)
      const formData = new FormData();
      formData.append("image", file);
      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      
      if (!uploadRes.ok) {
        const errorText = await uploadRes.text();
        console.error("Upload failed:", errorText.substring(0, 200));
        throw new Error(`Upload failed: ${uploadRes.status} ${uploadRes.statusText}`);
      }
      
      const uploadData = await uploadRes.json();
      const url = uploadData.url;

      // 2. Convert to base64 for Gemini
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve) => {
        reader.onload = () => {
          const base64 = (reader.result as string).split(",")[1];
          resolve(base64);
        };
      });
      reader.readAsDataURL(file);
      const base64 = await base64Promise;

      // 3. Analyze with Gemini
      if (mode === "plant") {
        const result = await analyzePlantPhoto(base64);
        
        // 4. Save to Firestore
        const newPlant = preparePlantData(result, user.uid, url, data.zones);

        const docRef = await addDoc(collection(db, "plants"), newPlant).catch(e => {
          handleFirestoreError(e, OperationType.CREATE, "plants");
          throw e;
        });
        toast.success(`Identified: ${result.name}`);
        navigateToPlant(docRef.id);
      } else {
        const result = await analyzeSupplyPhoto(base64);
        
        const newSupply = prepareSupplyData(result, user.uid);

        await addDoc(collection(db, "supplies"), newSupply).catch(e => {
          handleFirestoreError(e, OperationType.CREATE, "supplies");
          throw e;
        });
        toast.success(`Added: ${result.name}`);
        setView("supplies");
      }
    } catch (err: any) {
      console.error("Analysis Error:", err);
      const errorMessage = err.message || "Unknown error";
      toast.error(`Analysis failed: ${errorMessage}. Please try again.`);
    } finally {
      setAnalyzing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
        // Reset mode for next use
        try {
          delete (fileInputRef.current as any).mode;
        } catch (e) {}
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
      <div className="flex items-center justify-center h-screen bg-[#f5f5f0]">
        <motion.div 
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="flex flex-col items-center gap-4"
        >
          <Leaf className="w-12 h-12 text-[#5A5A40]" />
          <p className="font-serif italic text-[#5A5A40]">Tending to your garden...</p>
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#f5f5f0] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-10 shadow-xl text-center space-y-8">
          <div className="w-20 h-20 bg-[#5A5A40] rounded-2xl flex items-center justify-center text-white mx-auto shadow-lg shadow-[#5A5A40]/20">
            <Leaf className="w-12 h-12" />
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-serif font-bold text-[#5A5A40]">Garden Guardian</h1>
            <p className="text-[#5A5A40]/60 italic">Your personal AI gardener.</p>
          </div>
          <button 
            onClick={handleLogin}
            className="w-full bg-[#5A5A40] text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-[#4a4a35] transition-colors shadow-lg shadow-[#5A5A40]/20"
          >
            <LogIn size={20} />
            Continue with Google
          </button>
        </div>
      </div>
    );
  }

  const renderView = () => {
    switch (view) {
      case "dashboard":
        return <Dashboard 
          data={data} 
          onNavigateToPlant={navigateToPlant} 
          onAddPlant={() => handleCameraClick()} 
          onScanSupply={() => {
            (fileInputRef.current as any).mode = "supply";
            handleCameraClick();
          }} 
        />;
      case "garden":
        return <GardenView data={data} onNavigateToPlant={navigateToPlant} onAddPlant={() => handleCameraClick()} />;
      case "plant-detail":
        const plant = data.plants.find(p => p.id === selectedPlantId);
        return plant ? <PlantDetail plant={plant} supplies={data.supplies} onBack={() => setView("garden")} onRefresh={() => {}} /> : null;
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
          onNavigateToPlant={navigateToPlant} 
          onAddPlant={() => handleCameraClick()} 
          onScanSupply={() => {
            (fileInputRef.current as any).mode = "supply";
            handleCameraClick();
          }} 
        />;
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f0] text-[#1a1a1a] font-sans pb-24 md:pb-0 md:pl-64">
      <Toaster position="top-center" />
      
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col fixed left-0 top-0 bottom-0 w-64 bg-white border-r border-[#e5e5e0] p-6">
        <div className="flex items-center gap-2 mb-10">
          <div className="w-10 h-10 bg-[#5A5A40] rounded-xl flex items-center justify-center text-white">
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
          <div className="p-4 bg-[#f5f5f0] rounded-2xl">
            <p className="text-xs text-[#5A5A40] font-medium uppercase tracking-wider mb-1">Current Zone</p>
            <p className="text-sm font-serif italic">{data.settings.climateZone}</p>
          </div>
          
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[#5A5A40] hover:bg-red-50 hover:text-red-600 transition-all"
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
            className="w-14 h-14 bg-[#5A5A40] rounded-full flex items-center justify-center text-white shadow-lg shadow-[#5A5A40]/30 active:scale-95 transition-transform disabled:opacity-50"
          >
            {analyzing ? <Loader2 className="animate-spin" size={28} /> : <Camera size={28} />}
          </button>
        </div>
        <MobileNavItem active={view === "supplies" || view === "supply-detail"} onClick={() => setView("supplies")} icon={<Package size={24} />} />
        <MobileNavItem active={view === "plans"} onClick={() => setView("plans")} icon={<ClipboardList size={24} />} />
      </nav>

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
                <div className="absolute inset-0 border-4 border-[#5A5A40]/20 rounded-full" />
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                  className="absolute inset-0 border-4 border-t-[#5A5A40] rounded-full"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Sprout className="w-10 h-10 text-[#5A5A40]" />
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-serif font-bold">Analyzing your plant...</h3>
                <p className="text-[#5A5A40]/60 text-sm">Gemini AI is identifying species and assessing health metrics.</p>
              </div>
              <div className="pt-4">
                <div className="h-1.5 bg-[#f5f5f0] rounded-full overflow-hidden">
                  <motion.div 
                    animate={{ x: ["-100%", "100%"] }}
                    transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
                    className="h-full w-1/2 bg-[#5A5A40]"
                  />
                </div>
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
          ? "bg-[#5A5A40] text-white shadow-md shadow-[#5A5A40]/20" 
          : "text-[#5A5A40] hover:bg-[#5A5A40]/5"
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
      className={`p-2 transition-colors ${active ? "text-[#5A5A40]" : "text-[#a5a5a0]"}`}
    >
      {icon}
    </button>
  );
}

