
import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { MonthlyMetric } from '../../types';

interface Props {
  data: MonthlyMetric[];
}

export const FinancialChart: React.FC<Props> = ({ data }) => {
  return (
    // min-w-0 is crucial to prevent flexbox items from overflowing and causing the "width(-1)" error in Recharts
    <div className="w-full h-full min-h-[250px] min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#a3e635" stopOpacity={0.4}/>
              <stop offset="95%" stopColor="#a3e635" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ffffff" stopOpacity={0.1}/>
              <stop offset="95%" stopColor="#ffffff" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} strokeOpacity={0.4} />
          <XAxis 
            dataKey="month" 
            stroke="#666" 
            tick={{fill: '#71717a', fontSize: 11, fontWeight: 500}} 
            axisLine={false}
            tickLine={false}
            dy={10}
          />
          <YAxis 
            stroke="#666" 
            tick={{fill: '#71717a', fontSize: 11, fontWeight: 500}} 
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => `$${value/1000}k`}
            dx={-5}
          />
          <Tooltip 
            contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '12px', color: '#fff', fontSize: '12px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.5)' }}
            itemStyle={{ color: '#fff', paddingBottom: '2px' }}
            cursor={{ stroke: '#a3e635', strokeWidth: 1, strokeDasharray: '4 4' }}
          />
          <Area 
            type="monotone" 
            dataKey="revenue" 
            stroke="#a3e635" 
            strokeWidth={3} 
            fillOpacity={1} 
            fill="url(#colorRev)"
            activeDot={{ r: 6, strokeWidth: 0, fill: '#a3e635' }} 
          />
          <Area 
            type="monotone" 
            dataKey="expenses" 
            stroke="#ffffff" 
            strokeOpacity={0.5}
            strokeWidth={2} 
            strokeDasharray="4 4"
            fillOpacity={1} 
            fill="url(#colorExp)"
            activeDot={{ r: 4, strokeWidth: 0, fill: '#fff' }} 
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
