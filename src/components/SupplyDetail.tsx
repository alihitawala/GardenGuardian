import React from "react";
import { 
  ArrowLeft, 
  ExternalLink, 
  Info, 
  CheckCircle2, 
  AlertCircle,
  Package,
  Tag,
  Droplets,
  Sprout,
  ShoppingBag
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Supply, Plant } from "../types";
import { motion } from "motion/react";

interface SupplyDetailProps {
  supply: Supply;
  plants: Plant[];
  onBack: () => void;
}

export default function SupplyDetail({ supply, plants, onBack }: SupplyDetailProps) {
  // Find plants that might be compatible based on type or explicit compatibility
  const compatiblePlants = plants.filter(p => {
    if (supply.compatiblePlants?.includes(p.id)) return true;
    // Simple heuristic: if it's a fertilizer, it's compatible with most plants
    if (supply.type.toLowerCase().includes("fertilizer")) return true;
    return false;
  });

  return (
    <div className="space-y-8 pb-12">
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-[#5A5A40] hover:gap-3 transition-all font-medium"
      >
        <ArrowLeft size={20} />
        <span>Back to Inventory</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Product Info */}
        <div className="lg:col-span-2 space-y-8">
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="outline" className="bg-[#5A5A40]/5 text-[#5A5A40] border-[#5A5A40]/20">
                {supply.type}
              </Badge>
              {supply.npk && (
                <Badge className="bg-[#5A5A40] text-white border-none font-mono">
                  NPK {supply.npk}
                </Badge>
              )}
            </div>
            <h2 className="text-4xl font-serif font-bold text-[#5A5A40]">{supply.name}</h2>
            <p className="text-xl text-[#5A5A40]/60 italic">{supply.brand}</p>
          </header>

          <Card className="border-[#e5e5e0] shadow-sm">
            <CardHeader>
              <CardTitle className="font-serif flex items-center gap-2">
                <Info className="text-[#5A5A40]" size={20} />
                About this Product
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="prose prose-stone max-w-none">
                <p className="text-[#5A5A40]/80 leading-relaxed">
                  {supply.description || "No detailed description available for this product."}
                </p>
              </div>

              <div className="bg-[#f5f5f0] p-6 rounded-2xl space-y-3">
                <h4 className="font-bold text-sm uppercase tracking-widest text-[#5A5A40]/60">Application Instructions</h4>
                <p className="text-[#5A5A40] italic">
                  {supply.applicationInstructions || "Always refer to the physical product label for precise application rates and safety warnings."}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Compatible Plants */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-[#5A5A40]">
              <Sprout size={20} />
              <h3 className="font-serif text-2xl font-bold">Compatible Plants</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {compatiblePlants.length > 0 ? (
                compatiblePlants.map(plant => (
                  <div key={plant.id} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-[#e5e5e0]">
                    <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
                      <img src={plant.photos[0]?.url} alt={plant.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div>
                      <p className="font-bold text-sm">{plant.name}</p>
                      <p className="text-xs text-[#5A5A40]/60">{plant.species}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-[#5A5A40]/60 italic">No specific plants identified for this supply yet.</p>
              )}
            </div>
          </section>

          {/* Alternatives */}
          {supply.alternatives && supply.alternatives.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2 text-[#5A5A40]">
                <ShoppingBag size={20} />
                <h3 className="font-serif text-2xl font-bold">Recommended Alternatives</h3>
              </div>
              <div className="space-y-3">
                {supply.alternatives.map((alt, i) => (
                  <div key={i} className="p-4 bg-white rounded-2xl border border-[#e5e5e0] flex justify-between items-center">
                    <div>
                      <p className="font-bold">{alt.name}</p>
                      <p className="text-xs text-[#5A5A40]/60">{alt.brand} • {alt.reason}</p>
                    </div>
                    <button className="text-[#5A5A40] hover:scale-110 transition-transform">
                      <ExternalLink size={18} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Column: Actions & Meta */}
        <div className="space-y-6">
          <Card className="border-[#e5e5e0] shadow-lg overflow-hidden">
            <div className="aspect-square bg-[#f5f5f0] flex items-center justify-center relative">
              {supply.thumbnailUrl ? (
                <img 
                  src={supply.thumbnailUrl} 
                  alt={supply.name} 
                  className="w-full h-full object-contain p-4"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "https://picsum.photos/seed/garden-product/400/400";
                  }}
                />
              ) : (
                <Package size={64} className="text-[#5A5A40]/20" />
              )}
              {supply.depleted && (
                <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex items-center justify-center">
                  <Badge className="bg-red-500 text-white px-4 py-1 text-lg">OUT OF STOCK</Badge>
                </div>
              )}
            </div>
            <CardContent className="p-6 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-[#5A5A40]/60">Quantity</span>
                <span className="font-bold">{supply.quantity}</span>
              </div>
              
              <div className="pt-4 space-y-3">
                {supply.storeUrl && (
                  <a 
                    href={supply.storeUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 bg-[#F96302] text-white py-3 rounded-xl font-bold shadow-lg shadow-[#F96302]/20 hover:bg-[#e85a00] transition-colors"
                  >
                    <ShoppingBag size={18} />
                    <span>View on Home Depot</span>
                  </a>
                )}
                <button className="w-full flex items-center justify-center gap-2 border-2 border-[#5A5A40] text-[#5A5A40] py-3 rounded-xl font-bold hover:bg-[#5A5A40] hover:text-white transition-all">
                  Update Quantity
                </button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-[#e5e5e0] bg-[#f5f5f0]/50">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center gap-2 text-amber-600">
                <AlertCircle size={18} />
                <h4 className="font-bold text-xs uppercase tracking-widest">Safety Note</h4>
              </div>
              <p className="text-xs text-[#5A5A40]/70 leading-relaxed">
                Always wear protective gear when handling garden chemicals. Keep out of reach of children and pets. Store in a cool, dry place away from direct sunlight.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
