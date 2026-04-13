import React from "react";
import { 
  ShoppingCart, 
  CheckCircle2, 
  ExternalLink, 
  Package,
  AlertCircle
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GardenData, Recommendation } from "../types";

interface ShoppingListProps {
  data: GardenData;
}

export default function ShoppingList({ data }: ShoppingListProps) {
  // Aggregate recommendations across all plants that need a product and are not owned
  const shoppingItems = data.plants.reduce((acc, plant) => {
    plant.recommendations.forEach(rec => {
      if (rec.product && !rec.owned) {
        acc.push({ ...rec, plantName: plant.name });
      }
    });
    return acc;
  }, [] as (Recommendation & { plantName: string })[]);

  return (
    <div className="space-y-8">
      <header>
        <h2 className="text-3xl font-serif font-bold text-[#5A5A40]">Smart Shopping List</h2>
        <p className="text-[#5A5A40]/70 italic">Aggregated needs based on AI health assessments.</p>
      </header>

      {shoppingItems.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {shoppingItems.map((item, idx) => (
            <Card key={idx} className="border-[#e5e5e0] shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-6 flex gap-4">
                <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center flex-shrink-0">
                  <ShoppingCart size={24} />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge className={`${
                      item.priority === "urgent" ? "bg-red-100 text-red-700" : 
                      item.priority === "moderate" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"
                    } border-none`}>
                      {item.priority.toUpperCase()}
                    </Badge>
                    <span className="text-[10px] font-bold text-[#5A5A40]/40 uppercase tracking-widest">For {item.plantName}</span>
                  </div>
                  <h4 className="font-bold text-lg">{item.product}</h4>
                  <p className="text-sm text-[#5A5A40]/70 leading-relaxed">Required for: {item.action}</p>
                  
                  <div className="flex gap-2 pt-3">
                    <button className="flex-1 flex items-center justify-center gap-2 bg-[#5A5A40] text-white py-2 rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-[#4A4A30] transition-colors">
                      <CheckCircle2 size={14} />
                      Mark Bought
                    </button>
                    <button className="px-3 py-2 border border-[#e5e5e0] text-[#5A5A40] rounded-lg hover:bg-[#f5f5f0] transition-colors">
                      <ExternalLink size={14} />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-[#e5e5e0]">
          <CheckCircle2 className="w-12 h-12 text-green-500/20 mx-auto mb-4" />
          <p className="text-[#5A5A40]/60 italic">Your shopping list is empty. Your garden has everything it needs!</p>
        </div>
      )}

      {/* Suggested Additions */}
      <section className="space-y-4 pt-4">
        <h3 className="font-serif text-xl font-bold text-[#5A5A40]">Suggested for Season</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <SuggestionCard title="Worm Castings" reason="Great for spring soil health" />
          <SuggestionCard title="Yellow Sticky Traps" reason="Prevent fungus gnats in pots" />
          <SuggestionCard title="Seaweed Extract" reason="Boost heat tolerance for summer" />
        </div>
      </section>
    </div>
  );
}

function SuggestionCard({ title, reason }: { title: string, reason: string }) {
  return (
    <div className="p-4 bg-white rounded-2xl border border-[#e5e5e0] flex items-start gap-3">
      <div className="p-2 bg-[#f5f5f0] rounded-lg text-[#5A5A40]">
        <Package size={16} />
      </div>
      <div>
        <p className="font-bold text-sm">{title}</p>
        <p className="text-xs text-[#5A5A40]/60">{reason}</p>
      </div>
    </div>
  );
}
