import React from "react";
import { 
  ClipboardList, 
  CheckCircle2, 
  Circle, 
  Calendar,
  Plus,
  Info
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GardenData, CarePlan } from "../types";
import { motion } from "motion/react";
import { toast } from "sonner";

interface CarePlansViewProps {
  data: GardenData;
  onRefresh: () => void;
}

export default function CarePlansView({ data, onRefresh }: CarePlansViewProps) {
  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-serif font-bold text-[#5A5A40]">Care Plans</h2>
          <p className="text-[#5A5A40]/70 italic">Structured tasks for your garden's success.</p>
        </div>
        <button className="flex items-center gap-2 bg-[#5A5A40] text-white px-4 py-2 rounded-xl font-medium shadow-lg shadow-[#5A5A40]/20 active:scale-95 transition-transform">
          <Plus size={20} />
          <span>New Plan</span>
        </button>
      </header>

      <div className="grid grid-cols-1 gap-8">
        {data.carePlans.map(plan => (
          <PlanCard key={plan.id} plan={plan} plants={data.plants} />
        ))}
      </div>

      {/* Seasonal Advice */}
      <Card className="bg-[#5A5A40] text-white border-none overflow-hidden">
        <CardContent className="p-8 flex flex-col md:flex-row items-center gap-8">
          <div className="flex-1 space-y-4 text-center md:text-left">
            <Badge className="bg-white/20 text-white border-none uppercase tracking-widest">Seasonal Tip</Badge>
            <h3 className="text-2xl font-serif font-bold">Prepare for the Summer Heat</h3>
            <p className="text-white/80 leading-relaxed">
              As temperatures rise in {data.settings.location}, consider applying a thick layer of organic mulch around your fruit trees to retain moisture and keep roots cool.
            </p>
            <button className="px-6 py-2 bg-white text-[#5A5A40] rounded-xl font-bold text-sm uppercase tracking-widest hover:bg-white/90 transition-colors">
              Generate Summer Plan
            </button>
          </div>
          <div className="w-48 h-48 bg-white/10 rounded-full flex items-center justify-center flex-shrink-0">
            <Calendar size={80} className="text-white/20" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function PlanCard({ plan, plants }: { plan: CarePlan, plants: any[], key?: string }) {
  const completed = plan.tasks.filter(t => t.completed).length;
  const total = plan.tasks.length;
  const percent = Math.round((completed / total) * 100);

  return (
    <Card className="border-[#e5e5e0] shadow-sm overflow-hidden">
      <CardHeader className="bg-[#f5f5f0]/30 border-b border-[#e5e5e0]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <CardTitle className="font-serif text-2xl">{plan.title}</CardTitle>
            <CardDescription>{plan.description}</CardDescription>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs font-bold uppercase tracking-widest text-[#5A5A40]/40">Progress</p>
              <p className="text-xl font-serif font-bold">{percent}%</p>
            </div>
            <div className="w-16 h-16 relative">
              <svg className="w-full h-full" viewBox="0 0 36 36">
                <path
                  className="text-[#e5e5e0] stroke-current"
                  strokeWidth="3"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <motion.path
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: percent / 100 }}
                  className="text-[#5A5A40] stroke-current"
                  strokeWidth="3"
                  strokeDasharray="100, 100"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y divide-[#f0f0f0]">
          {plan.tasks.map(task => {
            const plant = plants.find(p => p.id === task.plantId);
            return (
              <div key={task.id} className="p-4 flex items-center justify-between hover:bg-[#f5f5f0]/50 transition-colors">
                <div className="flex items-center gap-4">
                  <button className={`transition-colors ${task.completed ? "text-green-500" : "text-[#5A5A40]/20 hover:text-[#5A5A40]/40"}`}>
                    {task.completed ? <CheckCircle2 size={24} /> : <Circle size={24} />}
                  </button>
                  <div>
                    <p className={`font-medium ${task.completed ? "line-through text-[#5A5A40]/40" : ""}`}>{task.action}</p>
                    <p className="text-xs text-[#5A5A40]/60">{plant?.name || "Unknown Plant"}</p>
                  </div>
                </div>
                <button className="p-2 text-[#5A5A40]/40 hover:text-[#5A5A40] transition-colors">
                  <Info size={18} />
                </button>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
