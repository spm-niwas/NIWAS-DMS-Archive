import React, { useEffect, useRef, useState } from 'react';
import { GripVertical, LogIn, Search, Shield, ShieldCheck } from 'lucide-react';
import type { RoleMode } from '../types/archive';

interface FloatingRoleSwitcherProps {
  role: RoleMode;
  onSwitchRole: (role: RoleMode) => void;
}

export const FloatingRoleSwitcher: React.FC<FloatingRoleSwitcherProps> = ({
  role,
  onSwitchRole,
}) => {
  const switcherRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const dragStartRef = useRef<{
    startX: number;
    startY: number;
    initialLeft: number;
    initialTop: number;
  } | null>(null);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!dragStartRef.current || !switcherRef.current) return;
      const dx = e.clientX - dragStartRef.current.startX;
      const dy = e.clientY - dragStartRef.current.startY;
      const maxLeft = Math.max(8, window.innerWidth - switcherRef.current.offsetWidth - 8);
      const maxTop = Math.max(8, window.innerHeight - switcherRef.current.offsetHeight - 8);
      const nextLeft = Math.min(Math.max(8, dragStartRef.current.initialLeft + dx), maxLeft);
      const nextTop = Math.min(Math.max(8, dragStartRef.current.initialTop + dy), maxTop);
      setPos({ left: nextLeft, top: nextTop });
    };

    const handlePointerUp = () => {
      if (!dragStartRef.current) return;
      dragStartRef.current = null;
      setDragging(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    if (!switcherRef.current) return;
    const rect = switcherRef.current.getBoundingClientRect();
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initialLeft: rect.left,
      initialTop: rect.top,
    };
    setPos({ left: rect.left, top: rect.top });
    setDragging(true);
  };

  return (
    <div
      ref={switcherRef}
      onPointerDown={handlePointerDown}
      style={
        pos
          ? { left: `${pos.left}px`, top: `${pos.top}px`, touchAction: 'none' }
          : { bottom: '24px', left: '24px', touchAction: 'none' }
      }
      className={`fixed z-50 select-none bg-navy-950/95 backdrop-blur-md p-1.5 rounded-2xl border border-navy-700/80 shadow-[0_12px_30px_-5px_rgba(7,17,36,0.45)] inline-flex items-center gap-1 ${
        dragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      <div
        className="px-2 py-1.5 text-slate-400 hover:text-slate-200 flex items-center justify-center"
        title="Drag to reposition"
      >
        <GripVertical className="w-3.5 h-3.5" />
      </div>

      <div className="inline-flex items-center gap-1" role="tablist">
        <button
          type="button"
          onClick={() => onSwitchRole('login')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer whitespace-nowrap shrink-0 ${
            role === 'login'
              ? 'bg-sky-400 text-navy-950 shadow-sm'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <LogIn className="w-3.5 h-3.5" />
          <span>Login</span>
        </button>

        <button
          type="button"
          onClick={() => onSwitchRole('user')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer whitespace-nowrap shrink-0 ${
            role === 'user'
              ? 'bg-white text-navy-900 shadow-sm'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <Search className="w-3.5 h-3.5" />
          <span>User View</span>
        </button>

        <button
          type="button"
          onClick={() => onSwitchRole('admin')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer whitespace-nowrap shrink-0 ${
            role === 'admin'
              ? 'bg-amber-400 text-navy-950 shadow-sm'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          <span>Admin View</span>
        </button>

        <button
          type="button"
          onClick={() => onSwitchRole('superadmin')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer whitespace-nowrap shrink-0 ${
            role === 'superadmin'
              ? 'bg-emerald-400 text-navy-950 shadow-sm'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Super Admin</span>
        </button>
      </div>
    </div>
  );
};
