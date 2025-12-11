
import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { ExpenseCategory } from '../../types';

interface Props {
  data: ExpenseCategory[];
}

export const ExpensePieChart: React.FC<Props> = ({ data }) => {
  return (
    <div className="w-full h-full min-h-[220px] min-w-0 flex flex-col items-center justify-center">
      <div className="w-full flex-1 min-h-[160px] min-w-0 relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius="55%"
              outerRadius="80%"
              paddingAngle={4}
              dataKey="value"
              stroke="none"
              cornerRadius={4}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} stroke="rgba(0,0,0,0.2)" strokeWidth={1} />
              ))}
            </Pie>
            <Tooltip 
              contentStyle={{ backgroundColor: '#18181b', borderRadius: '12px', border: '1px solid #27272a', boxShadow: '0 4px 12px rgba(0,0,0,0.5)' }}
              itemStyle={{ color: '#fff', fontSize: '12px', fontWeight: 600 }}
              formatter={(value: number) => [`${value}%`, '']}
              separator=""
            />
          </PieChart>
        </ResponsiveContainer>
        
        {/* Center Text Overlay */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center">
            <span className="text-[10px] text-sphere-muted uppercase tracking-wider block">Total</span>
            <span className="text-lg font-bold text-white">100%</span>
          </div>
        </div>
      </div>
      
      <div className="w-full grid grid-cols-2 gap-x-4 gap-y-2 px-2 mt-2">
        {data.map((item) => (
          <div key={item.name} className="flex items-center justify-between group">
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="w-2 h-2 rounded-full flex-shrink-0 shadow-[0_0_8px_rgba(0,0,0,0.5)]" style={{ backgroundColor: item.color }} />
              <span className="text-[11px] text-sphere-muted group-hover:text-white transition-colors truncate" title={item.name}>{item.name}</span>
            </div>
            <span className="text-[11px] font-mono font-semibold text-white/80">{item.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};
