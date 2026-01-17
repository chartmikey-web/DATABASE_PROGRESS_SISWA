import React from 'react';

interface StatCardProps {
  label: string;
  value: number;
  unit: string;
  trend: 'up' | 'down' | 'neutral';
  isGood: boolean; // True if 'up' is good (e.g., Growth), False if 'up' is bad (e.g., Inflation)
  colorClass: string;
}

export const StatCard: React.FC<StatCardProps> = ({ label, value, unit, trend, isGood, colorClass }) => {
  // Determine text color based on whether the trend is desirable
  let trendColor = 'text-gray-500';
  if (trend !== 'neutral') {
    if (isGood) {
        trendColor = trend === 'up' ? 'text-green-600' : 'text-red-600';
    } else {
        trendColor = trend === 'up' ? 'text-red-600' : 'text-green-600';
    }
  }

  const ArrowIcon = () => {
    if (trend === 'up') return <span className="text-lg">▲</span>;
    if (trend === 'down') return <span className="text-lg">▼</span>;
    return <span className="text-lg">-</span>;
  };

  return (
    <div className={`p-4 rounded-xl bg-white shadow-sm border border-gray-100 ${colorClass}`}>
      <p className="text-sm text-gray-500 uppercase font-bold tracking-wider">{label}</p>
      <div className="flex items-end space-x-2 mt-1">
        <h3 className="text-3xl font-extrabold text-gray-800">
          {value.toFixed(1)}{unit}
        </h3>
        <div className={`flex items-center mb-1 ${trendColor}`}>
          <ArrowIcon />
        </div>
      </div>
    </div>
  );
};
