import type { ReactNode } from "react";

interface EmptyStateProps {
    title: string;
    description?: string;
    className?: string;
    children?: ReactNode;
}

// An empty section should say what to do next, not just that it is empty.
const EmptyState = ({ title, description, className = "", children }: EmptyStateProps) => (
    <div className={`w-full p-6 text-center bg-gray-900/40 rounded-2xl border border-white/5 ${className}`}>
        <p className="text-sm font-semibold text-white">{title}</p>
        {description && <p className="text-xs text-gray-400 mt-1">{description}</p>}
        {children && <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{children}</div>}
    </div>
);

export default EmptyState;
