import React from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface MealChartProps {
  data: { name: string; value: number }[];
  height?: number;
  dataKey?: string;
}

const COLORS = ['#F8C8DC', '#B5DDF5', '#FFF2B2', '#91cbe9', '#e58b92', '#d8eee3'];

const MealChart: React.FC<MealChartProps> = ({ data, height = 250 }) => {
  if (!data || data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-[#9aa7ac] text-sm"
        style={{ height }}
      >
        No meal data available
      </div>
    );
  }

  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={90}
          paddingAngle={3}
          dataKey="value"
        >
          {data.map((_, index) => (
            <Cell
              key={`cell-${index}`}
              fill={COLORS[index % COLORS.length]}
              stroke="#FFFCFA"
              strokeWidth={2}
            />
          ))}
        </Pie>
        <Tooltip
          formatter={(value: number, name: string) => [
            `${value} (${total > 0 ? Math.round((value / total) * 100) : 0}%`,
            name,
          ]}
          contentStyle={{
            backgroundColor: '#FFFCFA',
            border: '1px solid #eadfe2',
            borderRadius: '16px',
            fontSize: '12px',
          }}
        />
        <Legend
          wrapperStyle={{ fontSize: '11px' }}
          formatter={(value) => (
            <span className="text-[#65757d]">{value}</span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
};

export default MealChart;
