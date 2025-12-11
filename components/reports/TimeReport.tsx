
import React, { useState, useMemo } from 'react';
import { TimeLog } from '../../types';
import { GlassCard } from '../ui/GlassCard';
import { ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Download, Printer, Filter, FileText } from 'lucide-react';
import { PieChart as RechartsPie, Pie, Cell, ResponsiveContainer } from 'recharts';

interface TimeReportProps {
  timesheets: TimeLog[];
}

type GroupingMode = 'Project' | 'Client' | 'Team' | 'Task';

export const TimeReport: React.FC<TimeReportProps> = ({ timesheets }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'Month' | 'Year' | 'Week'>('Month');
  const [groupBy, setGroupBy] = useState<GroupingMode>('Project');
  const [filterActiveOnly, setFilterActiveOnly] = useState(false);
  
  // -- NEW STATE FOR INTERACTIVITY --
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [isDetailedMode, setIsDetailedMode] = useState(false);

  // -- DATE LOGIC --
  const handlePrev = () => {
    const newDate = new Date(currentDate);
    if (viewMode === 'Month') newDate.setMonth(newDate.getMonth() - 1);
    if (viewMode === 'Year') newDate.setFullYear(newDate.getFullYear() - 1);
    if (viewMode === 'Week') newDate.setDate(newDate.getDate() - 7);
    setCurrentDate(newDate);
  };

  const handleNext = () => {
    const newDate = new Date(currentDate);
    if (viewMode === 'Month') newDate.setMonth(newDate.getMonth() + 1);
    if (viewMode === 'Year') newDate.setFullYear(newDate.getFullYear() + 1);
    if (viewMode === 'Week') newDate.setDate(newDate.getDate() + 7);
    setCurrentDate(newDate);
  };

  const dateLabel = useMemo(() => {
    if (viewMode === 'Month') return currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    if (viewMode === 'Year') return currentDate.getFullYear().toString();
    const startOfWeek = new Date(currentDate);
    startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    return `${startOfWeek.toLocaleDateString('en-US', { day: 'numeric', month: 'short'})} - ${endOfWeek.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric'})}`;
  }, [currentDate, viewMode]);

  // -- FILTER LOGIC --
  const filteredLogs = useMemo(() => {
    return timesheets.filter(log => {
      const logDate = new Date(log.date);
      let matchDate = false;

      if (viewMode === 'Month') {
        matchDate = logDate.getMonth() === currentDate.getMonth() && logDate.getFullYear() === currentDate.getFullYear();
      } else if (viewMode === 'Year') {
        matchDate = logDate.getFullYear() === currentDate.getFullYear();
      } else if (viewMode === 'Week') {
        const startOfWeek = new Date(currentDate);
        startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
        startOfWeek.setHours(0,0,0,0);
        
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        endOfWeek.setHours(23,59,59,999);
        matchDate = logDate >= startOfWeek && logDate <= endOfWeek;
      }
      return matchDate;
    });
  }, [timesheets, currentDate, viewMode]);

  // -- AGGREGATION LOGIC --
  const stats = useMemo(() => {
    const totalHours = filteredLogs.reduce((acc, log) => acc + log.duration, 0);
    const billableHours = filteredLogs.filter(l => l.isBillable).reduce((acc, log) => acc + log.duration, 0);
    const nonBillableHours = totalHours - billableHours;
    const billableAmount = filteredLogs.filter(l => l.isBillable).reduce((acc, log) => acc + log.cost, 0);
    const uninvoicedAmount = filteredLogs.filter(l => l.isBillable && !l.isInvoiced).reduce((acc, log) => acc + log.cost, 0);

    return { totalHours, billableHours, nonBillableHours, billableAmount, uninvoicedAmount };
  }, [filteredLogs]);

  // -- GROUPING LOGIC --
  const groupedData = useMemo(() => {
    const groups: Record<string, { 
      name: string, 
      id: string, 
      hours: number, 
      billableHours: number, 
      billableAmount: number,
      logs: TimeLog[] 
    }> = {};

    filteredLogs.forEach(log => {
      let key = 'Unknown';
      let name = 'Unknown';

      if (groupBy === 'Project') { key = log.projectName; name = log.projectName; }
      else if (groupBy === 'Client') { key = log.clientName || 'No Client'; name = log.clientName || 'No Client'; }
      else if (groupBy === 'Team') { key = log.employeeId; name = log.employeeName; }
      else if (groupBy === 'Task') { key = log.taskName; name = log.taskName; }

      if (!groups[key]) {
        groups[key] = { name, id: key, hours: 0, billableHours: 0, billableAmount: 0, logs: [] };
      }

      groups[key].hours += log.duration;
      groups[key].logs.push(log);
      if (log.isBillable) {
        groups[key].billableHours += log.duration;
        groups[key].billableAmount += log.cost;
      }
    });

    return Object.values(groups).sort((a, b) => b.billableAmount - a.billableAmount);
  }, [filteredLogs, groupBy]);

  // -- EXPANSION LOGIC --
  const toggleGroup = (id: string) => {
    const newSet = new Set(expandedGroups);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setExpandedGroups(newSet);
  };

  const toggleDetailedMode = () => {
    if (isDetailedMode) {
      setExpandedGroups(new Set()); // Collapse all
    } else {
      const allIds = new Set(groupedData.map(g => g.id));
      setExpandedGroups(allIds); // Expand all
    }
    setIsDetailedMode(!isDetailedMode);
  };

  // -- EXPORT LOGIC --
  const handleExport = () => {
    // 1. Define Headers
    const headers = [
      'Date',
      'Client',
      'Project',
      'Task',
      'Employee',
      'Description',
      'Hours',
      'Billable',
      'Invoiced',
      'Cost'
    ];

    // 2. Format Rows
    const rows = filteredLogs.map(log => [
      new Date(log.date).toLocaleDateString(),
      `"${log.clientName || ''}"`, // Quote strings to handle commas
      `"${log.projectName || ''}"`,
      `"${log.taskName || ''}"`,
      `"${log.employeeName || ''}"`,
      `"${(log.description || '').replace(/"/g, '""')}"`, // Escape double quotes
      log.duration.toFixed(2),
      log.isBillable ? 'Yes' : 'No',
      log.isInvoiced ? 'Yes' : 'No',
      log.cost.toFixed(2)
    ]);

    // 3. Construct CSV Content
    const csvContent = [
      headers.join(','), 
      ...rows.map(r => r.join(','))
    ].join('\n');

    // 4. Trigger Download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `JUNO_TimeReport_${viewMode}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // -- CHART DATA --
  const pieData = [
    { name: 'Billable', value: stats.billableHours, color: '#3b82f6' }, 
    { name: 'Non-billable', value: stats.nonBillableHours, color: '#52525b' }
  ];

  const billablePct = stats.totalHours > 0 ? Math.round((stats.billableHours / stats.totalHours) * 100) : 0;

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* 1. Top Controls */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white/5 p-2 rounded-2xl border border-white/10">
        <div className="flex items-center gap-2">
           <button onClick={handlePrev} className="p-2 hover:bg-white/10 rounded-lg transition-colors"><ChevronLeft className="w-5 h-5 text-sphere-muted" /></button>
           <h2 className="text-xl font-light text-white w-48 text-center tabular-nums">{dateLabel}</h2>
           <button onClick={handleNext} className="p-2 hover:bg-white/10 rounded-lg transition-colors"><ChevronRight className="w-5 h-5 text-sphere-muted" /></button>
        </div>
        
        <div className="flex items-center gap-2">
           <select 
             value={viewMode} 
             onChange={(e) => setViewMode(e.target.value as any)}
             className="bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
           >
             <option value="Week">Week</option>
             <option value="Month">Month</option>
             <option value="Year">Year</option>
           </select>
        </div>
      </div>

      {/* 2. Summary Cards */}
      <GlassCard className="p-0">
         <div className="grid grid-cols-1 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-white/10">
            {/* Total Hours */}
            <div className="p-6">
               <p className="text-xs font-bold text-sphere-muted uppercase tracking-wider mb-2">Total Hours</p>
               <p className="text-4xl font-light text-white tabular-nums">{stats.totalHours.toFixed(2)}</p>
            </div>

            {/* Donut Chart */}
            <div className="p-4 flex items-center justify-center relative min-w-0">
               <div className="w-32 h-32 relative">
                 <ResponsiveContainer width="100%" height="100%">
                   <RechartsPie>
                     <Pie data={pieData} innerRadius={40} outerRadius={55} dataKey="value" stroke="none">
                       {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                     </Pie>
                   </RechartsPie>
                 </ResponsiveContainer>
                 <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="text-sm font-bold text-white">{billablePct}%</span>
                 </div>
               </div>
               
               <div className="ml-6 space-y-1">
                 <div className="flex items-center gap-2 text-xs text-white"><div className="w-2 h-2 bg-blue-500 rounded-full"></div> Billable</div>
                 <div className="flex items-center gap-2 text-xs text-sphere-muted"><div className="w-2 h-2 bg-zinc-600 rounded-full"></div> Internal</div>
               </div>
            </div>

            {/* Billable Amount */}
            <div className="p-6">
               <p className="text-xs font-bold text-sphere-muted uppercase tracking-wider mb-2">Billable Amount</p>
               <p className="text-4xl font-bold text-white tabular-nums">${stats.billableAmount.toLocaleString()}</p>
            </div>

            {/* Uninvoiced Amount */}
            <div className="p-6 bg-sphere-accent/5">
               <p className="text-xs font-bold text-sphere-muted uppercase tracking-wider mb-2">Uninvoiced Amount</p>
               <p className="text-4xl font-bold text-sphere-accent tabular-nums">${stats.uninvoicedAmount.toLocaleString()}</p>
               <p className="text-[10px] text-sphere-muted mt-2">Excludes Fixed Fee projects</p>
            </div>
         </div>
      </GlassCard>

      {/* 3. Detailed Table Controls */}
      <div className="flex flex-col md:flex-row justify-between items-end gap-4 border-b border-white/10 pb-4">
         <div className="flex items-center gap-6">
            <button 
              onClick={() => { setGroupBy('Client'); setExpandedGroups(new Set()); setIsDetailedMode(false); }}
              className={`text-sm font-medium transition-colors ${groupBy === 'Client' ? 'text-sphere-accent border-b-2 border-sphere-accent pb-1' : 'text-sphere-muted hover:text-white'}`}
            >
              Clients
            </button>
            <button 
              onClick={() => { setGroupBy('Project'); setExpandedGroups(new Set()); setIsDetailedMode(false); }}
              className={`text-sm font-medium transition-colors ${groupBy === 'Project' ? 'text-sphere-accent border-b-2 border-sphere-accent pb-1' : 'text-sphere-muted hover:text-white'}`}
            >
              Projects
            </button>
            <button 
              onClick={() => { setGroupBy('Task'); setExpandedGroups(new Set()); setIsDetailedMode(false); }}
              className={`text-sm font-medium transition-colors ${groupBy === 'Task' ? 'text-sphere-accent border-b-2 border-sphere-accent pb-1' : 'text-sphere-muted hover:text-white'}`}
            >
              Tasks
            </button>
             <button 
              onClick={() => { setGroupBy('Team'); setExpandedGroups(new Set()); setIsDetailedMode(false); }}
              className={`text-sm font-medium transition-colors ${groupBy === 'Team' ? 'text-sphere-accent border-b-2 border-sphere-accent pb-1' : 'text-sphere-muted hover:text-white'}`}
            >
              Team
            </button>
         </div>

         <div className="flex items-center gap-2">
            <button 
              onClick={toggleDetailedMode}
              className={`flex items-center gap-2 px-3 py-1.5 border rounded-lg text-xs transition-colors ${isDetailedMode ? 'bg-sphere-accent text-black border-sphere-accent' : 'bg-white/5 hover:bg-white/10 border-white/10 text-white'}`}
            >
               <FileText className="w-3 h-3" /> {isDetailedMode ? 'Summary View' : 'Detailed Report'}
            </button>
            
            <button 
              onClick={handleExport}
              className="flex items-center gap-2 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs text-white transition-colors"
            >
               Export <Download className="w-3 h-3" />
            </button>
         </div>
      </div>

      {/* 4. The Data Table */}
      <div className="bg-sphere-card backdrop-blur-md rounded-xl border border-white/10 overflow-hidden">
         {/* Header */}
         <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-white/5 border-b border-white/10 text-xs font-bold text-sphere-muted uppercase tracking-wider">
            <div className="col-span-6">Name</div>
            <div className="col-span-2 text-right">Hours</div>
            <div className="col-span-2 text-right">Billable Hours</div>
            <div className="col-span-2 text-right">Billable Amount</div>
         </div>

         {/* Rows */}
         <div className="divide-y divide-white/5">
            {groupedData.map((group) => {
               const billablePct = group.hours > 0 ? Math.round((group.billableHours / group.hours) * 100) : 0;
               const isExpanded = expandedGroups.has(group.id);

               return (
                  <div key={group.id} className="group transition-colors">
                     {/* Parent Row */}
                     <div 
                        className={`grid grid-cols-12 gap-4 px-6 py-4 items-center cursor-pointer hover:bg-white/5 ${isExpanded ? 'bg-white/5' : ''}`}
                        onClick={() => toggleGroup(group.id)}
                      >
                        <div className="col-span-6">
                           <div className="flex items-center gap-3">
                              {isExpanded ? <ChevronUp className="w-3 h-3 text-sphere-muted" /> : <ChevronDown className="w-3 h-3 text-sphere-muted" />}
                              
                              {groupBy === 'Team' && group.logs[0]?.employeeAvatar && (
                                <img src={group.logs[0].employeeAvatar} className="w-6 h-6 rounded-full" alt="Avatar" />
                              )}
                              <span className="text-sm font-semibold text-white">{group.name}</span>
                              <span className="text-xs text-sphere-muted ml-2 font-normal">({group.logs.length} entries)</span>
                           </div>
                        </div>
                        <div className="col-span-2 text-right">
                           <span className="text-sm text-white font-mono">{group.hours.toFixed(2)}</span>
                        </div>
                        <div className="col-span-2 text-right">
                           <span className="text-sm text-white font-mono">{group.billableHours.toFixed(2)} <span className="text-xs text-sphere-muted">({billablePct}%)</span></span>
                        </div>
                        <div className="col-span-2 text-right">
                           <span className="text-sm font-bold text-white font-mono">${group.billableAmount.toLocaleString()}</span>
                        </div>
                     </div>

                     {/* Detailed Sub-Rows */}
                     {isExpanded && (
                       <div className="bg-black/20 border-t border-white/5">
                          {/* Use flexbox for tighter control or adjusted grid */}
                          <div className="px-6 py-2 grid grid-cols-12 gap-2 text-[10px] uppercase text-sphere-muted font-bold tracking-wider">
                             <div className="col-span-2 pl-8">Date</div>
                             <div className="col-span-2">Person</div>
                             <div className="col-span-5">Notes</div>
                             <div className="col-span-2 text-right">Task</div>
                             <div className="col-span-1 text-right">Time</div>
                          </div>
                          {group.logs.map((log) => (
                             <div key={log.id} className="px-6 py-2 grid grid-cols-12 gap-2 text-xs border-t border-white/5 hover:bg-white/5 items-center">
                                <div className="col-span-2 pl-8 text-sphere-muted font-mono">{new Date(log.date).toLocaleDateString()}</div>
                                <div className="col-span-2 text-white truncate text-[11px]">{log.employeeName}</div>
                                <div className="col-span-5 text-sphere-muted truncate text-[11px]" title={log.description}>{log.description || '-'}</div>
                                <div className="col-span-2 text-right text-sphere-muted truncate text-[11px]">{log.taskName}</div>
                                <div className="col-span-1 text-right font-mono text-white">
                                  {log.duration.toFixed(2)}
                                </div>
                             </div>
                          ))}
                          <div className="h-2"></div>
                       </div>
                     )}
                  </div>
               );
            })}
            
            {/* Totals Row */}
            <div className="grid grid-cols-12 gap-4 px-6 py-4 bg-white/5 font-bold text-white border-t border-white/10">
               <div className="col-span-6 pl-8">Total</div>
               <div className="col-span-2 text-right">{stats.totalHours.toFixed(2)}</div>
               <div className="col-span-2 text-right">{stats.billableHours.toFixed(2)}</div>
               <div className="col-span-2 text-right">${stats.billableAmount.toLocaleString()}</div>
            </div>
         </div>
      </div>
    </div>
  );
};
