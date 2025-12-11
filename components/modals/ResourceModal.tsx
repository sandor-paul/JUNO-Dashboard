
import React, { useState } from 'react';
import { Employee } from '../../types';
import { X, Save, Clock, DollarSign, Activity, Battery, BatteryCharging, BatteryWarning } from 'lucide-react';
import { ChromeButton } from '../ui/ChromeButton';
import { updateEmployeeProfile } from '../../services/dataService';

interface Props {
  employee: Employee;
  onClose: () => void;
  onSave: () => void;
}

export const ResourceModal: React.FC<Props> = ({ employee, onClose, onSave }) => {
  const [capacity, setCapacity] = useState(employee.weeklyCapacity || 40);
  const [rate, setRate] = useState(employee.hourlyRate || 0);
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    try {
      await updateEmployeeProfile(employee.id, {
        default_hourly_rate: rate,
        weekly_capacity: capacity
      });
      onSave(); // Trigger data reload in parent
      onClose();
    } catch (e) {
      console.error(e);
      alert('Failed to save changes. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const utilization = capacity > 0 ? Math.round((employee.weeklyHours / capacity) * 100) : 0;
  
  let statusColor = 'text-sphere-accent';
  let StatusIcon = BatteryCharging;
  if (utilization > 90) { statusColor = 'text-red-400'; StatusIcon = BatteryWarning; }
  else if (utilization < 50) { statusColor = 'text-blue-400'; StatusIcon = Battery; }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-md animate-fade-in" 
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-[#09090b] w-full max-w-lg rounded-3xl border border-white/10 shadow-2xl flex flex-col animate-scale-in overflow-hidden">
        
        {/* Header */}
        <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
          <div className="flex items-center gap-4">
            <img src={employee.avatar} alt={employee.name} className="w-12 h-12 rounded-full border border-white/10" />
            <div>
               <h3 className="text-xl font-bold text-white">{employee.name}</h3>
               <p className="text-sm text-sphere-muted">{employee.role} • <span className="uppercase text-[10px] tracking-wider">{employee.type}</span></p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 text-sphere-muted hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-8 space-y-8">
            
            {/* Utilization Viz */}
            <div className="bg-white/5 rounded-2xl p-6 border border-white/5">
                <div className="flex justify-between items-end mb-4">
                    <div>
                        <p className="text-xs text-sphere-muted uppercase tracking-wider font-bold mb-1">Current Load</p>
                        <div className={`text-3xl font-bold flex items-center gap-2 ${statusColor}`}>
                            <StatusIcon className="w-6 h-6" /> {utilization}%
                        </div>
                    </div>
                    <div className="text-right">
                         <p className="text-sm text-white font-mono">{employee.weeklyHours}h / {capacity}h</p>
                    </div>
                </div>
                <div className="h-3 w-full bg-black/50 rounded-full overflow-hidden border border-white/5">
                    <div 
                        className={`h-full transition-all duration-500 ${utilization > 100 ? 'bg-red-500' : 'bg-sphere-accent'}`} 
                        style={{ width: `${Math.min(utilization, 100)}%` }}
                    />
                </div>
                <p className="text-xs text-sphere-muted mt-3 text-center">
                    Based on logged time vs target capacity for the current period.
                </p>
            </div>

            {/* Inputs */}
            <div className="space-y-6">
                <div className="space-y-2">
                    <label className="text-sm font-medium text-white flex items-center gap-2">
                        <Clock className="w-4 h-4 text-sphere-accent" /> Weekly Capacity (Hours)
                    </label>
                    <input 
                        type="number" 
                        value={capacity}
                        onChange={(e) => setCapacity(parseFloat(e.target.value))}
                        className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-sphere-accent/50 text-lg font-mono transition-colors"
                    />
                    <p className="text-[10px] text-sphere-muted pl-1">Max hours assignable before 'Overloaded' status.</p>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium text-white flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-green-400" /> Hourly Rate (USD)
                    </label>
                    <input 
                        type="number" 
                        value={rate}
                        onChange={(e) => setRate(parseFloat(e.target.value))}
                        className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-green-400/50 text-lg font-mono transition-colors"
                    />
                    <p className="text-[10px] text-sphere-muted pl-1">Used for calculating labor costs on projects.</p>
                </div>
            </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-white/10 bg-white/5">
            <ChromeButton onClick={handleSave} className="w-full" active disabled={loading}>
                {loading ? 'Saving Profile...' : 'Update Resource Profile'}
            </ChromeButton>
        </div>

      </div>
    </div>
  );
};
