import React, { useState } from "react";
import { 
  Plus, 
  Camera, 
  Package, 
  Search, 
  Tag, 
  Trash2,
  AlertCircle
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { GardenData, Supply } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { doc, deleteDoc, updateDoc } from "firebase/firestore";

interface SupplyViewProps {
  data: GardenData;
  onRefresh: () => void;
  onScanSupply: () => void;
  onNavigateToSupply: (id: string) => void;
}

export default function SupplyView({ data, onRefresh, onScanSupply, onNavigateToSupply }: SupplyViewProps) {
  const [search, setSearch] = useState("");

  const filteredSupplies = data.supplies.filter(s => 
    (s.name || "").toLowerCase().includes(search.toLowerCase()) || 
    (s.brand || "").toLowerCase().includes(search.toLowerCase()) ||
    (s.type || "").toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, "supplies", id));
      toast.success("Supply deleted");
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `supplies/${id}`);
    }
  };

  const handleToggleDepleted = async (supply: Supply) => {
    try {
      await updateDoc(doc(db, "supplies", supply.id), {
        depleted: !supply.depleted
      });
      toast.success(supply.depleted ? "Marked as in stock" : "Marked as depleted");
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `supplies/${supply.id}`);
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-serif font-bold text-[#333333]">Supply Inventory</h2>
          <p className="text-[#333333]/70 italic">Manage your fertilizers, pesticides, and amendments.</p>
        </div>
        <button 
          onClick={onScanSupply}
          className="flex items-center gap-2 bg-[#556B2F] text-white px-4 py-2 rounded-xl font-medium shadow-lg shadow-[#556B2F]/20 active:scale-95 transition-transform"
        >
          <Camera size={20} />
          <span>Scan Product</span>
        </button>
      </header>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#556B2F]/40" size={18} />
        <Input 
          placeholder="Search supplies..." 
          className="pl-10 bg-white border-[#e5e5e0] rounded-xl"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSupplies.map(supply => (
          <SupplyCard 
            key={supply.id} 
            supply={supply} 
            onDelete={() => handleDelete(supply.id)}
            onToggleDepleted={() => handleToggleDepleted(supply)}
            onClick={() => onNavigateToSupply(supply.id)}
          />
        ))}

        <button 
          onClick={onScanSupply}
          className="flex flex-col items-center justify-center gap-4 p-8 rounded-3xl border-2 border-dashed border-[#e5e5e0] hover:bg-white hover:border-[#556B2F]/20 transition-all group"
        >
          <div className="w-12 h-12 rounded-full bg-[#FAF9F6] flex items-center justify-center text-[#556B2F]/40 group-hover:bg-[#556B2F] group-hover:text-white transition-colors">
            <Plus size={24} />
          </div>
          <p className="font-bold text-sm uppercase tracking-widest text-[#556B2F]/40">Add Manually</p>
        </button>
      </div>

      {filteredSupplies.length === 0 && (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-[#e5e5e0]">
          <Package className="w-12 h-12 text-[#5A5A40]/20 mx-auto mb-4" />
          <p className="text-[#5A5A40]/60 italic">No supplies found matching your search.</p>
        </div>
      )}
    </div>
  );
}

interface SupplyCardProps {
  supply: Supply;
  onDelete: () => any;
  onToggleDepleted: () => any;
  onClick: () => void;
  key?: string;
}

function SupplyCard({ supply, onDelete, onToggleDepleted, onClick }: SupplyCardProps) {
  const [hqImgError, setHqImgError] = React.useState(false);
  const [thumbImgError, setThumbImgError] = React.useState(false);

  return (
    <Card 
      className={`border-[#e5e5e0] shadow-sm hover:shadow-md transition-all overflow-hidden cursor-pointer group ${supply.depleted ? "opacity-60" : ""}`}
      onClick={onClick}
    >
      <div className="aspect-video bg-[#f5f5f0] relative overflow-hidden flex items-center justify-center">
        {!hqImgError && supply.highQualityImageUrl ? (
          <img 
            src={supply.highQualityImageUrl} 
            alt={supply.name} 
            className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform"
            referrerPolicy="no-referrer"
            onError={() => setHqImgError(true)}
          />
        ) : !thumbImgError && supply.uploadedImgUrl ? (
          <img 
            src={supply.uploadedImgUrl} 
            alt={supply.name} 
            className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform"
            referrerPolicy="no-referrer"
            onError={() => setThumbImgError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#5A5A40]/20">
            <Package size={48} />
          </div>
        )}
      </div>
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <Badge variant="outline" className="text-[10px] h-5 border-[#5A5A40]/20 text-[#5A5A40]">
            {supply.type || "Other"}
          </Badge>
          {supply.depleted && <Badge className="bg-red-100 text-red-700 border-none">DEPLETED</Badge>}
        </div>
        <CardTitle className="font-serif text-xl mt-2">{supply.name || "Unknown Supply"}</CardTitle>
        <CardDescription>{supply.brand || "Unknown Brand"}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#5A5A40]/60">
            <Tag size={14} />
            <span className="text-xs font-medium">Quantity: {supply.quantity || "Unknown"}</span>
          </div>
          {supply.npk && (
            <Badge className="bg-[#5A5A40]/10 text-[#5A5A40] border-none font-mono">
              NPK {supply.npk}
            </Badge>
          )}
        </div>
        
        <div className="flex gap-2 pt-2">
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onToggleDepleted();
            }}
            className={`flex-1 text-xs font-bold uppercase tracking-widest py-2 rounded-lg transition-colors ${
              supply.depleted 
                ? "bg-green-100 text-green-700 hover:bg-green-200" 
                : "bg-[#f5f5f0] text-[#5A5A40] hover:bg-[#5A5A40] hover:text-white"
            }`}
          >
            {supply.depleted ? "Restock" : "Mark Depleted"}
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="p-2 text-red-400 hover:text-red-600 transition-colors"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </CardContent>
    </Card>
  );
}
