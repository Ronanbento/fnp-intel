
import React from 'react';
import { RiskLevel } from '@/lib/types';

interface RiskMeterProps {
    level: RiskLevel;
}

export const RiskMeter: React.FC<RiskMeterProps> = ({ level }) => {
    const colors = {
        CRITICAL: 'bg-red-600',
        HIGH: 'bg-orange-500',
        MEDIUM: 'bg-yellow-500',
        LOW: 'bg-green-500'
    };

    const labels = {
        CRITICAL: 'Crítico',
        HIGH: 'Alto',
        MEDIUM: 'Médio',
        LOW: 'Baixo'
    };

    return (
        <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${colors[level]}`} />
            <span className={`text-xs font-medium ${level === 'CRITICAL' ? 'text-red-700 font-bold' : 'text-gray-600'}`}>
                {labels[level]}
            </span>
        </div>
    );
};
