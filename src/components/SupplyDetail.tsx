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

function CompatiblePlantItem({ plant }: { plant: Plant, key?: string }) {
  const [imgError, setImgError] = React.useState(false);
  
  const imageUrl = !imgError 
    ? (plant.photos[0]?.url || plant.representativeImageUrl) 
    : `https://picsum.photos/seed/${encodeURIComponent(plant.name)}/400/400`;

  return (
    <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-[#e5e5e0]">
      <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-[#FAF9F6] flex items-center justify-center">
        {imageUrl ? (
          <img 
            src={imageUrl} 
            alt={plant.name} 
            className="w-full h-full object-cover" 
            referrerPolicy="no-referrer" 
            onError={() => setImgError(true)}
          />
        ) : (
          <Sprout className="w-6 h-6 text-[#556B2F]/20" />
        )}
      </div>
      <div>
        <p className="font-bold text-sm">{plant.name}</p>
        <p className="text-xs text-[#333333]/60">{plant.species}</p>
      </div>
    </div>
  );
}

export default function SupplyDetail({ supply, plants, onBack }: SupplyDetailProps) {
  const [imgError, setImgError] = React.useState(false);
  const [useFallback, setUseFallback] = React.useState(false);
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
        className="flex items-center gap-2 text-[#556B2F] hover:gap-3 transition-all font-medium"
      >
        <ArrowLeft size={20} />
        <span>Back to Inventory</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Product Info */}
        <div className="lg:col-span-2 space-y-8">
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="outline" className="bg-[#556B2F]/5 text-[#556B2F] border-[#556B2F]/20">
                {supply.type}
              </Badge>
              {supply.npk && (
                <Badge className="bg-[#556B2F] text-white border-none font-mono">
                  NPK {supply.npk}
                </Badge>
              )}
            </div>
            <h2 className="text-4xl font-serif font-bold text-[#333333]">{supply.name}</h2>
            <p className="text-xl text-[#333333]/60 italic">{supply.brand}</p>
          </header>

          <Card className="border-[#e5e5e0] shadow-sm">
            <CardHeader>
              <CardTitle className="font-serif flex items-center gap-2">
                <Info className="text-[#556B2F]" size={20} />
                About this Product
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="prose prose-stone max-w-none">
                <p className="text-[#333333]/80 leading-relaxed">
                  {supply.description || "No detailed description available for this product."}
                </p>
              </div>

              <div className="bg-[#FAF9F6] p-6 rounded-2xl space-y-3">
                <h4 className="font-bold text-sm uppercase tracking-widest text-[#556B2F]/60">Application Instructions</h4>
                <p className="text-[#556B2F] italic">
                  {supply.applicationInstructions || "Always refer to the physical product label for precise application rates and safety warnings."}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Compatible Plants */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-[#556B2F]">
              <Sprout size={20} />
              <h3 className="font-serif text-2xl font-bold">Compatible Plants</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {compatiblePlants.length > 0 ? (
                compatiblePlants.map(plant => (
                  <CompatiblePlantItem key={plant.id} plant={plant} />
                ))
              ) : (
                <p className="text-[#556B2F]/60 italic">No specific plants identified for this supply yet.</p>
              )}
            </div>
          </section>

          {/* Alternatives */}
          {supply.alternatives && supply.alternatives.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2 text-[#556B2F]">
                <ShoppingBag size={20} />
                <h3 className="font-serif text-2xl font-bold">Recommended Alternatives</h3>
              </div>
              <div className="space-y-3">
                {supply.alternatives.map((alt, i) => (
                  <div key={i} className="p-4 bg-white rounded-2xl border border-[#e5e5e0] flex justify-between items-center">
                    <div>
                      <p className="font-bold">{alt.name}</p>
                      <p className="text-xs text-[#556B2F]/60">{alt.brand} • {alt.reason}</p>
                    </div>
                    <button 
                      onClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(alt.name + ' ' + alt.brand)}`, '_blank')}
                      className="text-[#556B2F] hover:scale-110 transition-transform"
                    >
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
            <div className="aspect-square bg-[#FAF9F6] flex items-center justify-center relative">
              {!useFallback && supply.highQualityImageUrl ? (
                <img 
                  src={supply.highQualityImageUrl} 
                  alt={`${supply.name} high quality`} 
                  className="w-full h-full object-contain p-4 opacity-80" 
                  referrerPolicy="no-referrer" 
                  onError={() => setUseFallback(true)}
                />
              ) : !imgError && supply.uploadedImgUrl ? (
                <img 
                  src={supply.uploadedImgUrl} 
                  alt={supply.name} 
                  className="w-full h-full object-contain p-4"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                />
              ) : (
                <Package size={64} className="text-[#556B2F]/20" />
              )}
              {supply.depleted && (
                <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex items-center justify-center">
                  <Badge className="bg-red-500 text-white px-4 py-1 text-lg">OUT OF STOCK</Badge>
                </div>
              )}
            </div>
            <CardContent className="p-6 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-[#556B2F]/60">Quantity</span>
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
                <button 
                  onClick={() => {
                    const newQuantity = prompt("Enter new quantity:", supply.quantity);
                    if (newQuantity) {
                      import("firebase/firestore").then(({ doc, updateDoc }) => {
                        import("../firebase").then(({ db, handleFirestoreError, OperationType }) => {
                          updateDoc(doc(db, "supplies", supply.id), { quantity: newQuantity })
                            .then(() => import("sonner").then(({ toast }) => toast.success("Quantity updated")))
                            .catch(err => handleFirestoreError(err, OperationType.UPDATE, `supplies/${supply.id}`));
                        });
                      });
                    }
                  }}
                  className="w-full flex items-center justify-center gap-2 border-2 border-[#556B2F] text-[#556B2F] py-3 rounded-xl font-bold hover:bg-[#556B2F] hover:text-white transition-all"
                >
                  Update Quantity
                </button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-[#e5e5e0] bg-[#FAF9F6]/50">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center gap-2 text-amber-600">
                <AlertCircle size={18} />
                <h4 className="font-bold text-xs uppercase tracking-widest">Safety Note</h4>
              </div>
              <p className="text-xs text-[#556B2F]/70 leading-relaxed">
                Always wear protective gear when handling garden chemicals. Keep out of reach of children and pets. Store in a cool, dry place away from direct sunlight.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
