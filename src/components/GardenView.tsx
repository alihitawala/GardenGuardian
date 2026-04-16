import React, { useState } from "react";
import { 
  Plus, 
  Search, 
  Filter, 
  MapPin, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Droplets,
  Sprout
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GardenData, Plant } from "../types";
import { motion } from "motion/react";

interface GardenViewProps {
  data: GardenData;
  onNavigateToPlant: (id: string) => void;
  onAddPlant: () => void;
}

export default function GardenView({ data, onNavigateToPlant, onAddPlant }: GardenViewProps) {
  const [search, setSearch] = useState("");
  const [zoneFilter, setZoneFilter] = useState<string>("all");

  const filteredPlants = data.plants.filter(p => {
    const matchesSearch = (p.name || "").toLowerCase().includes(search.toLowerCase()) || 
                         (p.species || "").toLowerCase().includes(search.toLowerCase());
    const matchesZone = zoneFilter === "all" || p.zone === zoneFilter;
    return matchesSearch && matchesZone;
  });

  const plantsByZone = data.zones.reduce((acc, zone) => {
    const zonePlants = filteredPlants.filter(p => p.zone === zone);
    if (zonePlants.length > 0) acc[zone] = zonePlants;
    return acc;
  }, {} as Record<string, Plant[]>);

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-serif font-bold text-[#333333]">My Garden</h2>
          <p className="text-[#333333]/70 italic">{filteredPlants.length} plants across {data.zones.length} zones.</p>
        </div>
        <button 
          onClick={onAddPlant}
          className="flex items-center gap-2 bg-[#556B2F] text-white px-4 py-2 rounded-xl font-medium shadow-lg shadow-[#556B2F]/20 active:scale-95 transition-transform"
        >
          <Plus size={20} />
          <span>Add Plant</span>
        </button>
      </header>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#556B2F]/40" size={18} />
          <Input 
            placeholder="Search plants..." 
            className="pl-10 bg-white border-[#e5e5e0] rounded-xl"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={zoneFilter} onValueChange={setZoneFilter}>
          <SelectTrigger className="w-full sm:w-[180px] bg-white border-[#e5e5e0] rounded-xl">
            <Filter className="w-4 h-4 mr-2 opacity-50" />
            <SelectValue placeholder="All Zones" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Zones</SelectItem>
            {data.zones.map(zone => (
              <SelectItem key={zone} value={zone}>{zone}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Plant Grid by Zone */}
      <div className="space-y-10">
        {Object.entries(plantsByZone).map(([zone, plants]) => (
          <section key={zone} className="space-y-4">
            <div className="flex items-center gap-2 text-[#556B2F]/60">
              <MapPin size={16} />
              <h3 className="font-bold uppercase tracking-widest text-xs">{zone}</h3>
              <div className="flex-1 h-px bg-[#e5e5e0] ml-2" />
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {plants.map(plant => (
                <PlantCard key={plant.id} plant={plant} onClick={() => onNavigateToPlant(plant.id)} />
              ))}
            </div>
          </section>
        ))}

        {filteredPlants.length === 0 && (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-[#e5e5e0]">
            <Sprout className="w-12 h-12 text-[#5A5A40]/20 mx-auto mb-4" />
            <p className="text-[#5A5A40]/60 italic">No plants found matching your criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function PlantCard({ plant, onClick }: { plant: Plant, onClick: () => void, key?: string }) {
  const [imgError, setImgError] = React.useState(false);
  
  const imageUrl = !imgError 
    ? (plant.photos[0]?.url || plant.representativeImageUrl) 
    : `https://picsum.photos/seed/${encodeURIComponent(plant.name)}/400/400`;

  return (
    <motion.div
      whileHover={{ y: -5 }}
      transition={{ duration: 0.2 }}
    >
      <Card 
        className="overflow-hidden border-[#e5e5e0] shadow-sm hover:shadow-md transition-all cursor-pointer group"
        onClick={onClick}
      >
        <div className="aspect-[4/3] relative overflow-hidden bg-[#FAF9F6] flex items-center justify-center">
          {imageUrl ? (
            <img 
              src={imageUrl} 
              alt={plant.name} 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
            />
          ) : (
            <Sprout className="w-16 h-16 text-[#556B2F]/20" />
          )}
          <div className="absolute top-3 right-3">
            <Badge className={`${
              (plant.healthScore || 0) > 80 ? "bg-green-500" : 
              (plant.healthScore || 0) > 50 ? "bg-amber-500" : "bg-red-500"
            } text-white border-none shadow-lg`}>
              {plant.healthScore || 0}
            </Badge>
          </div>
          <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/60 to-transparent">
            <div className="flex items-center gap-2 text-white/90 text-xs font-medium">
              <Droplets size={12} />
              <span>Next: {plant.watering?.nextTimestamp ? new Date(plant.watering.nextTimestamp).toLocaleDateString() : "TBD"}</span>
            </div>
          </div>
        </div>
        <CardContent className="p-4">
          <div className="flex justify-between items-start mb-1">
            <h4 className="font-serif font-bold text-lg leading-tight text-[#333333]">{plant.name || "Unnamed Plant"}</h4>
            {plant.healthTrend === "improving" && <TrendingUp size={16} className="text-green-600" />}
            {plant.healthTrend === "declining" && <TrendingDown size={16} className="text-red-600" />}
            {plant.healthTrend === "stable" && <Minus size={16} className="text-amber-600" />}
          </div>
          <p className="text-xs text-[#556B2F]/60 italic mb-3">{plant.species || "Unknown Species"}</p>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary" className="bg-[#FAF9F6] text-[#556B2F] text-[10px] h-5 px-2 font-medium border-none">
              {plant.conditions?.sun || "Any Light"}
            </Badge>
            <Badge variant="secondary" className="bg-[#FAF9F6] text-[#556B2F] text-[10px] h-5 px-2 font-medium border-none">
              {plant.conditions?.type || "General"}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
