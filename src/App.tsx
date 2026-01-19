import React, { useState, useEffect, useMemo } from 'react';
import {
    Plus,
    Trash2,
    ChevronLeft,
    ChevronRight,
    Check,
    Pencil,
    X,
    CalendarDays,
    ListTodo,
    Trash
} from 'lucide-react';
import { format, startOfWeek, addWeeks, subWeeks, isSameWeek, eachDayOfInterval, endOfWeek, parseISO, isSameDay } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility for Tailwind class merging
function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

// Types
interface Plan {
    id: string;
    text: string;
    completed: boolean;
    createdAt: number;
}

interface DailyData {
    [dateKey: string]: Plan[];
}

export default function App() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [plans, setPlans] = useState<DailyData>(() => {
        const saved = localStorage.getItem('weekly-planner-data');
        if (!saved) return {};

        try {
            const parsed = JSON.parse(saved);
            // Migration: If keys look like 'yyyy-MM-dd' but the values are plans from the old format
            // We'll keep them as is, but if the app sees a dateKey it will treat it as segments.
            // Old format used weekKey (Monday) to store all plans.
            // We'll let it be; the new UI will just show them on the Monday of that week.
            return parsed;
        } catch (e) {
            console.error("Failed to parse saved data", e);
            return {};
        }
    });
    const [addingToDay, setAddingToDay] = useState<string | null>(null);
    const [inputValue, setInputValue] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editValue, setEditValue] = useState('');
    const [undoItem, setUndoItem] = useState<{ date: string, plan: Plan } | null>(null);
    const [showUndo, setShowUndo] = useState(false);

    // Persistence
    useEffect(() => {
        localStorage.setItem('weekly-planner-data', JSON.stringify(plans));
    }, [plans]);

    const weekDays = useMemo(() => {
        const start = startOfWeek(currentDate, { weekStartsOn: 1 });
        const end = endOfWeek(currentDate, { weekStartsOn: 1 });
        return eachDayOfInterval({ start, end });
    }, [currentDate]);

    const addPlan = (dateKey: string) => {
        if (!inputValue.trim()) return;

        const newPlan: Plan = {
            id: crypto.randomUUID(),
            text: inputValue.trim(),
            completed: false,
            createdAt: Date.now(),
        };

        setPlans(prev => ({
            ...prev,
            [dateKey]: [...(prev[dateKey] || []), newPlan]
        }));
        setInputValue('');
        setAddingToDay(null);
    };

    const togglePlan = (dateKey: string, id: string) => {
        setPlans(prev => ({
            ...prev,
            [dateKey]: prev[dateKey].map(p =>
                p.id === id ? { ...p, completed: !p.completed } : p
            )
        }));
    };

    const deletePlan = (dateKey: string, id: string) => {
        const itemToDelete = plans[dateKey].find(p => p.id === id);
        if (itemToDelete) {
            setUndoItem({ date: dateKey, plan: itemToDelete });
            setShowUndo(true);
            setTimeout(() => setShowUndo(false), 5000);
        }

        setPlans(prev => ({
            ...prev,
            [dateKey]: prev[dateKey].filter(p => p.id !== id)
        }));
    };

    const clearAllForWeek = () => {
        const newPlans = { ...plans };
        weekDays.forEach(day => {
            const dateKey = format(day, 'yyyy-MM-dd');
            delete newPlans[dateKey];
        });
        setPlans(newPlans);
    };

    const undoDelete = () => {
        if (!undoItem) return;
        setPlans(prev => ({
            ...prev,
            [undoItem.date]: [...(prev[undoItem.date] || []), undoItem.plan]
        }));
        setUndoItem(null);
        setShowUndo(false);
    };

    const startEditing = (plan: Plan) => {
        setEditingId(plan.id);
        setEditValue(plan.text);
    };

    const saveEdit = (dateKey: string) => {
        if (!editingId || !editValue.trim()) return;
        setPlans(prev => ({
            ...prev,
            [dateKey]: prev[dateKey].map(p =>
                p.id === editingId ? { ...p, text: editValue.trim() } : p
            )
        }));
        setEditingId(null);
    };

    const changeWeek = (direction: 'prev' | 'next') => {
        setCurrentDate(prev => direction === 'next' ? addWeeks(prev, 1) : subWeeks(prev, 1));
    };

    const goToToday = () => setCurrentDate(new Date());

    return (
        <div className="min-h-screen bg-[#f5f7fa] text-[#111] font-sans selection:bg-primary-100 antialiased">
            <div className="max-w-3xl mx-auto px-6 py-12">

                {/* Header Card */}
                <div className="bg-white rounded-[2rem] p-8 mb-8 shadow-layered border border-black/[0.03] flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                        <h1 className="text-4xl font-black tracking-tighter text-[#1a1a1a] mb-2">
                            My Life <br className="hidden md:block" /> This Week
                        </h1>
                        <p className="text-[#666] font-medium tracking-tight">
                            Week of {format(startOfWeek(currentDate, { weekStartsOn: 1 }), 'MMMM d, yyyy')}
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="relative group">
                            <label htmlFor="jump-to-date" className="sr-only">Jump to date</label>
                            <input
                                id="jump-to-date"
                                type="date"
                                value={format(currentDate, 'yyyy-MM-dd')}
                                onChange={(e) => setCurrentDate(parseISO(e.target.value))}
                                className="bg-white border border-[#eaeaea] rounded-xl px-4 py-2.5 text-sm font-semibold focus:border-black outline-none transition-colors shadow-sm cursor-pointer hover:border-black/20"
                            />
                        </div>
                        <button
                            onClick={() => {
                                if (window.confirm("Are you sure you want to clear all plans for this week?")) {
                                    clearAllForWeek();
                                }
                            }}
                            className="bg-red-500 text-white rounded-xl px-4 py-2.5 text-sm font-bold shadow-layered hover:bg-red-600 transition-colors flex items-center gap-2 focus-ring"
                        >
                            <Trash size={16} aria-hidden="true" />
                            <span>Clear All</span>
                        </button>
                    </div>
                </div>

                {/* Week Navigation */}
                <div className="flex items-center justify-between mb-8 px-2">
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => changeWeek('prev')}
                            className="p-3 hover:bg-white/50 rounded-xl transition-[background-color,border-color] focus-ring shadow-sm border border-transparent hover:border-black/5"
                            aria-label="Previous week"
                        >
                            <ChevronLeft size={20} aria-hidden="true" />
                        </button>
                        <button
                            onClick={() => changeWeek('next')}
                            className="p-3 hover:bg-white/50 rounded-xl transition-[background-color,border-color] focus-ring shadow-sm border border-transparent hover:border-black/5"
                            aria-label="Next week"
                        >
                            <ChevronRight size={20} aria-hidden="true" />
                        </button>
                    </div>

                    <button
                        onClick={goToToday}
                        className={cn(
                            "px-6 py-2.5 rounded-xl text-xs font-black transition-[background-color,color,border-color,box-shadow] focus-ring uppercase tracking-widest",
                            isSameWeek(currentDate, new Date(), { weekStartsOn: 1 })
                                ? "bg-black text-white shadow-layered"
                                : "bg-white border border-[#eaeaea] hover:border-black text-[#666] hover:text-black shadow-sm"
                        )}
                    >
                        Today
                    </button>
                </div>

                {/* Daily Sections */}
                <div className="space-y-6">
                    {weekDays.map((day) => {
                        const dateKey = format(day, 'yyyy-MM-dd');
                        const dayPlans = plans[dateKey] || [];
                        const isAdding = addingToDay === dateKey;
                        const isToday = isSameDay(day, new Date());

                        return (
                            <div key={dateKey} className="group">
                                <div className={cn(
                                    "bg-white rounded-2xl p-6 shadow-layered border transition-[border-color,box-shadow,ring] duration-300",
                                    isToday ? "border-primary-500/30 ring-1 ring-primary-500/10" : "border-black/[0.03]"
                                )}>
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="flex items-center gap-3">
                                            <h2 className={cn(
                                                "text-xl font-bold tracking-tight",
                                                isToday ? "text-primary-600" : "text-[#111]"
                                            )}>
                                                {format(day, 'EEEE')}
                                            </h2>
                                            {isToday && (
                                                <span className="bg-primary-50 text-primary-600 text-[10px] font-black uppercase tracking-tighter px-2 py-0.5 rounded-full">
                                                    Today
                                                </span>
                                            )}
                                        </div>
                                        <button
                                            onClick={() => {
                                                setAddingToDay(isAdding ? null : dateKey);
                                                setInputValue('');
                                            }}
                                            className={cn(
                                                "w-10 h-10 rounded-xl flex items-center justify-center transition-[background-color,color,transform,box-shadow] focus-ring",
                                                isAdding
                                                    ? "bg-[#fafafa] text-[#999] rotate-45 shadow-inner"
                                                    : "bg-primary-500 text-white shadow-md hover:bg-primary-600 hover:shadow-lg active:scale-95"
                                            )}
                                            aria-label={isAdding ? "Close" : `Add task for ${format(day, 'EEEE')}`}
                                        >
                                            <Plus size={20} strokeWidth={3} aria-hidden="true" />
                                        </button>
                                    </div>

                                    {/* Add Input */}
                                    <AnimatePresence>
                                        {isAdding && (
                                            <motion.form
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: 'auto', opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                onSubmit={(e) => { e.preventDefault(); addPlan(dateKey); }}
                                                className="mb-4 overflow-hidden"
                                            >
                                                <div className="relative pt-2">
                                                    <input
                                                        autoFocus
                                                        value={inputValue}
                                                        onChange={(e) => setInputValue(e.target.value)}
                                                        placeholder={`Something to do on ${format(day, 'EEEE')}...`}
                                                        className="w-full bg-[#fcfcfc] border border-primary-500/20 rounded-xl px-4 py-3 text-sm font-medium focus:border-primary-500 outline-none transition-colors pr-12"
                                                    />
                                                    <button
                                                        type="submit"
                                                        aria-label="Confirm add"
                                                        className="absolute right-2 top-[50%] -translate-y-[40%] p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors focus-ring"
                                                    >
                                                        <Check size={20} strokeWidth={3} aria-hidden="true" />
                                                    </button>
                                                </div>
                                            </motion.form>
                                        )}
                                    </AnimatePresence>

                                    {/* List */}
                                    <div className="space-y-2">
                                        <AnimatePresence mode="popLayout">
                                            {dayPlans.length === 0 && !isAdding ? (
                                                <p className="text-xs font-semibold text-[#999] uppercase tracking-widest italic py-2">
                                                    No plans yet
                                                </p>
                                            ) : (
                                                dayPlans.sort((a, b) => a.createdAt - b.createdAt).map((plan) => (
                                                    <motion.div
                                                        key={plan.id}
                                                        layout
                                                        initial={{ opacity: 0, y: 5 }}
                                                        animate={{ opacity: 1, y: 0 }}
                                                        exit={{ opacity: 0, scale: 0.98 }}
                                                        className={cn(
                                                            "group/item flex items-center gap-4 py-3 px-1 border-b border-[#f5f5f5] last:border-0 transition-opacity",
                                                            plan.completed && "opacity-60"
                                                        )}
                                                    >
                                                        <button
                                                            onClick={() => togglePlan(dateKey, plan.id)}
                                                            className={cn(
                                                                "w-6 h-6 rounded-md border-2 flex items-center justify-center transition-[background-color,border-color] shrink-0 focus-ring",
                                                                plan.completed
                                                                    ? "bg-black border-black text-white"
                                                                    : "border-[#ddd] group-hover/item:border-black/30"
                                                            )}
                                                        >
                                                            {plan.completed && <Check size={14} strokeWidth={3} aria-hidden="true" />}
                                                        </button>

                                                        <div className="flex-1 min-w-0">
                                                            {editingId === plan.id ? (
                                                                <>
                                                                    <label htmlFor={`edit-${plan.id}`} className="sr-only">Edit task</label>
                                                                    <input
                                                                        id={`edit-${plan.id}`}
                                                                        autoFocus
                                                                        value={editValue}
                                                                        onChange={(e) => setEditValue(e.target.value)}
                                                                        onKeyDown={(e) => e.key === 'Enter' && saveEdit(dateKey)}
                                                                        onBlur={() => saveEdit(dateKey)}
                                                                        className="w-full bg-transparent border-b border-black py-0.5 text-sm font-semibold outline-none transition-colors"
                                                                    />
                                                                </>
                                                            ) : (
                                                                <span className={cn(
                                                                    "block truncate text-sm font-semibold tracking-tight transition-all",
                                                                    plan.completed ? "line-through text-[#999]" : "text-[#1a1a1a]"
                                                                )}>
                                                                    {plan.text}
                                                                </span>
                                                            )}
                                                        </div>

                                                        <div className="flex items-center gap-1 opacity-0 group-hover/item:opacity-100 focus-within:opacity-100 transition-opacity">
                                                            <button
                                                                onClick={() => startEditing(plan)}
                                                                className="p-2 text-[#999] hover:text-black hover:bg-[#fafafa] rounded-lg transition-colors focus-ring"
                                                                aria-label="Edit task"
                                                            >
                                                                <Pencil size={16} aria-hidden="true" />
                                                            </button>
                                                            <button
                                                                onClick={() => deletePlan(dateKey, plan.id)}
                                                                className="p-2 text-[#999] hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors focus-ring"
                                                                aria-label="Delete task"
                                                            >
                                                                <Trash2 size={16} aria-hidden="true" />
                                                            </button>
                                                        </div>
                                                    </motion.div>
                                                ))
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Undo Toast */}
            <AnimatePresence>
                {showUndo && (
                    <motion.div
                        initial={{ opacity: 0, y: 20, x: '-50%' }}
                        animate={{ opacity: 1, y: 0, x: '-50%' }}
                        exit={{ opacity: 0, y: 20, x: '-50%' }}
                        className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 glass px-6 py-4 rounded-xl shadow-layered border border-black/10 flex items-center gap-6"
                    >
                        <span className="text-sm font-medium text-black flex items-center gap-2">
                            Plan deleted.
                        </span>
                        <button
                            onClick={undoDelete}
                            className="text-xs font-black text-black uppercase tracking-widest hover:opacity-70 transition-opacity focus-ring rounded-md px-2"
                        >
                            Undo
                        </button>
                        <button
                            onClick={() => setShowUndo(false)}
                            className="text-[#999] hover:text-black transition-colors focus-ring rounded-md"
                        >
                            <X size={16} />
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
