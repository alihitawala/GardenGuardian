import React, { useState, useEffect } from 'react';
import { X, MapPin, Sun, Search, Loader2 } from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { toast } from 'sonner';
import { getLocationAndZoneFromZip } from '../services/geminiService';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSettings: { location: string; climateZone: string; zipCode: string };
}

export default function SettingsModal({ isOpen, onClose, currentSettings }: SettingsModalProps) {
  const [location, setLocation] = useState(currentSettings.location || '');
  const [climateZone, setClimateZone] = useState(currentSettings.climateZone || 'Zone 9b');
  const [zipCode, setZipCode] = useState(currentSettings.zipCode || '');
  const [saving, setSaving] = useState(false);
  const [isLookingUp, setIsLookingUp] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLocation(currentSettings.location || '');
      setClimateZone(currentSettings.climateZone || 'Zone 9b');
      setZipCode(currentSettings.zipCode || '');
    }
  }, [isOpen, currentSettings]);

  if (!isOpen) return null;

  const handleLookup = async () => {
    if (!zipCode || zipCode.length < 5) {
      toast.error("Please enter a valid zip or postal code");
      return;
    }
    setIsLookingUp(true);
    try {
      const result = await getLocationAndZoneFromZip(zipCode);
      if (result.location) setLocation(result.location);
      if (result.climateZone) setClimateZone(result.climateZone);
      toast.success("Location and zone auto-filled!");
    } catch (err) {
      toast.error("Could not look up zip code. Please enter manually.");
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleSave = async () => {
    if (!auth.currentUser) return;
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', auth.currentUser.uid), {
        location,
        climateZone,
        zipCode
      }, { merge: true });
      toast.success('Settings saved successfully');
      onClose();
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
        <div className="p-6 border-b border-[#e5e5e0] flex justify-between items-center bg-[#FAF9F6]/50">
          <h2 className="text-xl font-serif font-bold text-[#333333]">Garden Settings</h2>
          <button onClick={onClose} className="p-2 hover:bg-white rounded-full transition-colors">
            <X size={20} className="text-[#333333]" />
          </button>
        </div>
        
        <div className="p-6 space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-bold text-[#333333] uppercase tracking-wider flex items-center gap-2">
              <Search size={16} /> Zip / Postal Code
            </label>
            <div className="flex gap-2">
              <input 
                type="text" 
                value={zipCode}
                onChange={(e) => setZipCode(e.target.value)}
                placeholder="e.g., 94105"
                className="flex-1 p-3 rounded-xl border border-[#e5e5e0] focus:outline-none focus:ring-2 focus:ring-[#556B2F]/20"
              />
              <button 
                onClick={handleLookup}
                disabled={isLookingUp || !zipCode}
                className="px-4 py-2 bg-[#556B2F] text-white rounded-xl font-bold hover:bg-[#556B2F]/90 transition-colors disabled:opacity-50 flex items-center justify-center min-w-[100px]"
              >
                {isLookingUp ? <Loader2 size={18} className="animate-spin" /> : "Auto-fill"}
              </button>
            </div>
            <p className="text-xs text-[#333333]/60">Enter your zip code to automatically find your city and hardiness zone.</p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-[#333333] uppercase tracking-wider flex items-center gap-2">
              <MapPin size={16} /> Location (City)
            </label>
            <input 
              type="text" 
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., San Francisco, CA"
              className="w-full p-3 rounded-xl border border-[#e5e5e0] focus:outline-none focus:ring-2 focus:ring-[#556B2F]/20"
            />
            <p className="text-xs text-[#333333]/60">Used to fetch accurate weather forecasts for your garden.</p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-[#333333] uppercase tracking-wider flex items-center gap-2">
              <Sun size={16} /> Hardiness Zone
            </label>
            <input 
              type="text" 
              value={climateZone}
              onChange={(e) => setClimateZone(e.target.value)}
              placeholder="e.g., Zone 9b"
              className="w-full p-3 rounded-xl border border-[#e5e5e0] focus:outline-none focus:ring-2 focus:ring-[#556B2F]/20"
            />
            <p className="text-xs text-[#333333]/60">Helps the AI understand your local climate constraints.</p>
          </div>
        </div>

        <div className="p-6 border-t border-[#e5e5e0] bg-[#FAF9F6]/50 flex justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl font-bold text-[#333333] hover:bg-white transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-2.5 rounded-xl font-bold bg-[#556B2F] text-white hover:bg-[#556B2F]/90 transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
}
