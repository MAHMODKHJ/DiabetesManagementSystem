import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  TooltipProps,
} from 'recharts';
import { format } from 'date-fns';

interface GlucoseDataPoint {
  date: string;
  avgGlucose: number;
  minGlucose?: number;
  maxGlucose?: number;
}

interface GlucoseChartProps {
  data: GlucoseDataPoint[];
  targetMin?: number;
  targetMax?: number;
  height?: number;
}

// Custom tooltip component
const CustomTooltip: React.FC<TooltipProps<number, string>> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const value = payload[0].value;
    let statusColor = '#10b981'; // green
    if (value && value < 70) statusColor = '#f59e0b';
    else if (value && value > 180) statusColor = '#ef4444';

    return (
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg p-3 text-sm">
        <p className="font-semibold text-gray-700 dark:text-gray-300 mb-1">
          {label ? format(new Date(label), 'MMM d, yyyy') : ''}
        </p>
        <p style={{ color: statusColor }} className="font-bold text-base">
          {typeof value === 'number' ? value.toFixed(1) : value} mg/dL
        </p>
        {payload[1] && (
          <p className="text-gray-500 text-xs">Min: {typeof payload[1].value === 'number' ? payload[1].value.toFixed(1) : payload[1].value}</p>
        )}
        {payload[2] && (
          <p className="text-gray-500 text-xs">Max: {typeof payload[2].value === 'number' ? payload[2].value.toFixed(1) : payload[2].value}</p>
        )}
      </div>
    );
  }
  return null;
};

const GlucoseChart: React.FC<GlucoseChartProps> = ({
  data,
  targetMin = 70,
  targetMax = 180,
  height = 280,
}) => {
  const formattedData = data.map((d) => ({
    ...d,
    date: d.date,
    label: format(new Date(d.date), 'MMM d'),
  }));

  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-gray-400 dark:text-gray-600 text-sm"
        style={{ height }}
      >
        No glucose data available
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={formattedData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="glucoseGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" strokeOpacity={0.5} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11, fill: '#9ca3af' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: '#9ca3af' }}
          axisLine={false}
          tickLine={false}
          domain={[40, 'auto']}
        />
        <Tooltip content={<CustomTooltip />} />

        {/* Target range reference lines */}
        <ReferenceLine
          y={targetMax}
          stroke="#ef4444"
          strokeDasharray="4 4"
          strokeOpacity={0.6}
          label={{ value: `${targetMax}`, position: 'right', fontSize: 10, fill: '#ef4444' }}
        />
        <ReferenceLine
          y={targetMin}
          stroke="#f59e0b"
          strokeDasharray="4 4"
          strokeOpacity={0.6}
          label={{ value: `${targetMin}`, position: 'right', fontSize: 10, fill: '#f59e0b' }}
        />

        <Area
          type="monotone"
          dataKey="avgGlucose"
          stroke="#3b82f6"
          strokeWidth={2.5}
          fill="url(#glucoseGradient)"
          dot={{ fill: '#3b82f6', strokeWidth: 0, r: 3 }}
          activeDot={{ r: 5, fill: '#2563eb' }}
          name="Avg Glucose"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
};

export default GlucoseChart;
