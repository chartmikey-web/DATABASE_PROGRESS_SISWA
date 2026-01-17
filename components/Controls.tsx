import React from 'react';
import { PolicyState } from '../types';

interface ControlsProps {
  policies: PolicyState;
  onChange: (key: keyof PolicyState, value: number) => void;
  disabled: boolean;
}

export const Controls: React.FC<ControlsProps> = ({ policies, onChange, disabled }) => {
  const Slider = ({ label, id, min, max, value, unit }: { label: string; id: keyof PolicyState; min: number; max: number; value: number, unit?: string }) => (
    <div className="mb-4">
      <div className="flex justify-between mb-1">
        <label htmlFor={id} className="text-sm font-medium text-gray-700">{label}</label>
        <span className="text-sm font-bold text-blue-600">{value}{unit}</span>
      </div>
      <input
        type="range"
        id={id}
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(id, parseInt(e.target.value))}
        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600 hover:bg-gray-300 transition-colors disabled:opacity-50"
      />
    </div>
  );

  return (
    <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100 h-full">
      <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
        <span className="mr-2">⚙️</span> Kebijakan Fiskal
      </h2>
      
      <div className="mb-6">
        <h3 className="text-xs font-bold text-gray-400 uppercase mb-3 border-b pb-1">Pendapatan Negara (Pajak)</h3>
        <Slider label="Pajak Penghasilan (PPh)" id="taxIncome" min={5} max={40} value={policies.taxIncome} unit="%" />
        <Slider label="Pajak Perusahaan (Korporasi)" id="taxCorporate" min={10} max={40} value={policies.taxCorporate} unit="%" />
      </div>

      <div>
        <h3 className="text-xs font-bold text-gray-400 uppercase mb-3 border-b pb-1">Belanja Negara</h3>
        <Slider label="Kesehatan" id="spendingHealth" min={10} max={100} value={policies.spendingHealth} />
        <Slider label="Pendidikan" id="spendingEducation" min={10} max={100} value={policies.spendingEducation} />
        <Slider label="Infrastruktur" id="spendingInfrastructure" min={10} max={100} value={policies.spendingInfrastructure} />
        <Slider label="Pertahanan" id="spendingDefense" min={10} max={100} value={policies.spendingDefense} />
      </div>
    </div>
  );
};
