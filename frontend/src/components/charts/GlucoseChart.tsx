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
    const statusColor =
      typeof value === 'number' && value < 70
        ? '#d99a28'
        : typeof value === 'number' && value > 180
        ? '#c96f72'
        : '#63b89a';

    return (
      <div className="bg-[#FFFCFA] dark:bg-gray-800 border border-[#eadfe2] dark:border-gray-700 rounded-2xl shadow-pastel p-3 text-sm">
        <p className="font-bold text-[#65757d] mb-1">
          {label ? format(new Date(label), 'MMM d, yyyy') : ''}
        </p>
        <p style={{ color: statusColor }} className="font-extrabold text-base">
          {typeof value === 'number' ? value.toFixed(1) : value} mg/dL
        </p>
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
  const formattedData = data
    .map((d) => {
      const date = new Date(d.date);
      return {
        ...d,
        avgGlucose: Number(d.avgGlucose),
        date: d.date,
        label: Number.isNaN(date.getTime()) ? d.date : format(date, 'MMM d'),
      };
    })
    .filter((d) => Number.isFinite(d.avgGlucose))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  if (formattedData.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-[#9aa7ac] text-sm"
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
            <stop offset="5%" stopColor="#91cbe9" stopOpacity={0.34} />
            <stop offset="95%" stopColor="#B5DDF5" stopOpacity={0.04} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 7" stroke="#e8dfe2" strokeOpacity={0.7} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11, fill: '#91a1a9' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: '#91a1a9' }}
          axisLine={false}
          tickLine={false}
          domain={[40, 'auto']}
        />
        <Tooltip content={<CustomTooltip />} />

        {/* Target range reference lines */}
        <ReferenceLine
          y={targetMax}
          stroke="#e58b92"
          strokeDasharray="5 5"
          strokeOpacity={0.75}
        />
        <ReferenceLine
          y={targetMin}
          stroke="#d99a28"
          strokeDasharray="5 5"
          strokeOpacity={0.75}
        />

        <Area
          type="monotone"
          dataKey="avgGlucose"
          stroke="#78bcde"
          strokeWidth={3}
          fill="url(#glucoseGradient)"
          dot={{ fill: '#FFFCFA', stroke: '#78bcde', strokeWidth: 2, r: 3 }}
          activeDot={{ r: 6, fill: '#91cbe9', stroke: '#FFFCFA', strokeWidth: 3 }}
          name="Avg Glucose"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
};

export default GlucoseChart;
