
import React from 'react';
import { Project } from '../../types';
import { X, Calendar, DollarSign, Clock, Layers, Receipt, User, Bot, Briefcase } from 'lucide-react';
import { GlassCard } from '../ui/GlassCard';
import { ChromeButton } from '../ui/ChromeButton';

interface Props {
  project: Project;
  onClose: () => void;
  onGenerateReport: () => void;
}

export const ProjectDetailModal: React.FC<Props> = ({ project, onClose, onGenerateReport }) => {
  const safeBudget = project.budget > 0 ? project.budget : 1;
  const laborPct = (project.laborCost / safeBudget) * 100;
  const materialPct = (project.materialCost / safeBudget) * 100;

  // Extract unique team members from tasks
  const teamMembers = Array.from(new Set(project.tasks.map(t => t.assigneeName).filter(Boolean)));

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-md animate-fade-in" 
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="relative bg-[#09090b] w-full max-w-4xl h-[90vh] rounded-3xl border border-white/10 shadow-2xl flex flex-col animate-scale-in overflow-hidden">
        
        {/* Header */}
        <div className="p-6 border-b border-white/10 flex justify-between items-start bg-white/5 backdrop-blur-xl z-20">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border border-white/10 
                ${project.status === 'Active' ? 'bg-sphere-accent/20 text-sphere-accent' : ''}
                ${project.status === 'Completed' ? 'bg-blue-500/20 text-blue-400' : ''}
                ${project.status === 'Review' ? 'bg-yellow-500/20 text-yellow-400' : ''}
              `}>
                {project.status}
              </span>
              <span className="text-xs text-sphere-muted flex items-center gap-1">
                <Briefcase className="w-3 h-3" /> {project.client}
              </span>
            </div>
            <h2 className="text-3xl font-light text-white">{project.name}</h2>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 text-sphere-muted hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6">
          
          {/* Top Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <p className="text-[10px] text-sphere-muted uppercase tracking-wider mb-1">Net Margin</p>
              <p className={`text-2xl font-bold ${project.profitMargin >= 20 ? 'text-sphere-accent' : 'text-red-400'}`}>
                {project.profitMargin}%
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <p className="text-[10px] text-sphere-muted uppercase tracking-wider mb-1">Total Budget</p>
              <p className="text-xl font-bold text-white">${project.budget.toLocaleString()}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <p className="text-[10px] text-sphere-muted uppercase tracking-wider mb-1">Labor Cost</p>
              <p className="text-xl font-bold text-blue-400">${project.laborCost.toLocaleString()}</p>
            </div>
             <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <p className="text-[10px] text-sphere-muted uppercase tracking-wider mb-1">Expenses</p>
              <p className="text-xl font-bold text-white/70">${project.materialCost.toLocaleString()}</p>
            </div>
          </div>

          {/* Budget Visual */}
          <GlassCard className="p-6">
            <h3 className="text-sm font-bold text-white mb-4">Budget Consumption</h3>
            <div className="h-4 w-full bg-gray-800 rounded-full overflow-hidden flex mb-2">
              <div 
                className="h-full bg-blue-500 relative group" 
                style={{ width: `${laborPct}%` }}
              >
                 <div className="absolute opacity-0 group-hover:opacity-100 bottom-full mb-2 left-1/2 -translate-x-1/2 bg-black text-xs px-2 py-1 rounded text-white whitespace-nowrap pointer-events-none">
                   Labor: ${project.laborCost.toLocaleString()}
                 </div>
              </div>
              <div 
                className="h-full bg-white/80 relative group" 
                style={{ width: `${materialPct}%` }}
              >
                 <div className="absolute opacity-0 group-hover:opacity-100 bottom-full mb-2 left-1/2 -translate-x-1/2 bg-black text-xs px-2 py-1 rounded text-white whitespace-nowrap pointer-events-none">
                   Expenses: ${project.materialCost.toLocaleString()}
                 </div>
              </div>
            </div>
            <div className="flex justify-between text-xs text-sphere-muted">
              <span>0%</span>
              <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-blue-500"/> Labor</span>
              <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-white/80"/> Expenses</span>
              <span>100%</span>
            </div>
          </GlassCard>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Task List */}
            <div className="space-y-4">
              <h3 className="text-lg font-light text-white flex items-center gap-2">
                <Layers className="w-5 h-5 text-sphere-muted" /> Task Breakdown
              </h3>
              <div className="space-y-2">
                {project.tasks.length === 0 ? (
                  <p className="text-sm text-sphere-muted italic">No tasks synced yet.</p>
                ) : (
                  project.tasks.map((task, i) => (
                    <div key={task.id || i} className="p-3 rounded-xl bg-white/5 border border-white/5 flex justify-between items-center group hover:bg-white/10 transition-colors">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate pr-2">{task.name}</p>
                        <div className="flex items-center gap-2 text-[10px] text-sphere-muted">
                          <span className="uppercase">{task.status}</span>
                          <span>•</span>
                          <span className="flex items-center gap-1"><User className="w-3 h-3" /> {task.assigneeName}</span>
                        </div>
                      </div>
                      <div className="text-right whitespace-nowrap pl-2">
                        <p className="text-xs font-bold text-blue-400">${Math.round(task.laborCost).toLocaleString()}</p>
                        <p className="text-[10px] text-sphere-muted">{task.timeTracked.toFixed(1)}h</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Expenses List */}
            <div className="space-y-4">
               <h3 className="text-lg font-light text-white flex items-center gap-2">
                <Receipt className="w-5 h-5 text-sphere-muted" /> Expense Ledger
              </h3>
              <div className="space-y-2">
                {project.expenses.length === 0 ? (
                   <p className="text-sm text-sphere-muted italic">No expenses logged.</p>
                ) : (
                  project.expenses.map((exp, i) => (
                    <div key={exp.id || i} className="p-3 rounded-xl bg-white/5 border border-white/5 flex justify-between items-center group hover:bg-white/10 transition-colors">
                      <div>
                        <p className="text-sm font-medium text-white">{exp.name}</p>
                        <p className="text-[10px] text-sphere-muted">{new Date(exp.date).toLocaleDateString()} • {exp.category}</p>
                      </div>
                      <p className="text-sm font-bold text-white/80">${exp.amount.toLocaleString()}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* AI Report Section */}
          <div className="pt-6 border-t border-white/10">
             <ChromeButton onClick={onGenerateReport} className="w-full" icon={<Bot className="w-4 h-4"/>}>
                Generate AI Status Report for {project.name}
             </ChromeButton>
          </div>

        </div>
      </div>
    </div>
  );
};
