import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { format } from 'date-fns';

interface ActivityDataPoint {
  date: string;
  totalDuration: number;
  totalCalories: number;
  activityCount: number;
}

interface ActivityChartProps {
  data: ActivityDataPoint[];
  height?: number;
}

const ActivityChart: React.FC<ActivityChartProps> = ({ data, height = 280 }) => {
  const formattedData = data.map((d) => ({
    ...d,
    label: format(new Date(d.date), 'MMM d'),
  }));

  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-[#9aa7ac] text-sm"
        style={{ height }}
      >
        No activity data available
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={formattedData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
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
        />
        <Tooltip
          contentStyle={{
            backgroundColor: '#FFFCFA',
            border: '1px solid #eadfe2',
            borderRadius: '16px',
            fontSize: '12px',
            boxShadow: '0 12px 30px -18px rgba(91,76,99,.35)',
          }}
        />
        <Legend wrapperStyle={{ fontSize: '11px' }} />
        <Bar
          dataKey="totalDuration"
          name="Duration (min)"
          fill="#F8C8DC"
          radius={[8, 8, 0, 0]}
          maxBarSize={40}
        />
        <Bar
          dataKey="totalCalories"
          name="Calories"
          fill="#B5DDF5"
          radius={[8, 8, 0, 0]}
          maxBarSize={40}
        />
      </BarChart>
    </ResponsiveContainer>
  );
};

export default ActivityChart;
