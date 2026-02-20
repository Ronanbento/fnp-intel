import { FnpPosition } from '@/lib/types';
import clsx from 'clsx';

const BADGE_CONFIG: Record<FnpPosition, { classes: string; label: string }> = {
    SUPPORT: { classes: 'bg-green-100 text-green-800 border-green-200', label: 'Apoio' },
    BLOCK: { classes: 'bg-red-100 text-red-800 border-red-200', label: 'Barrar' },
    WATCH: { classes: 'bg-yellow-100 text-yellow-800 border-yellow-200', label: 'Monitorar' },
    NEUTRAL: { classes: 'bg-slate-100 text-slate-800 border-slate-200', label: 'Neutro' },
};

export function FnpPositionBadge({ position }: { position: FnpPosition }) {
    const config = BADGE_CONFIG[position] || BADGE_CONFIG.NEUTRAL;
    return (
        <span className={clsx('fnp-badge border', config.classes)}>
            {config.label}
        </span>
    );
}
