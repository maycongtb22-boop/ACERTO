
export type Employee = 'Nadson' | 'Renilson' | 'Andre';

export interface Note {
  id: string;
  employee: Employee;
  text: string;
  date: string; // ISO string format YYYY-MM-DD
  priority: 'low' | 'medium' | 'high';
  createdAt: number;
}

export interface DayData {
  date: Date;
  isCurrentMonth: boolean;
  notes: Note[];
}

export const EMPLOYEE_CONFIG: Record<Employee, { color: string; bg: string; border: string; text: string }> = {
  Nadson: { 
    color: '#3b82f6', 
    bg: 'bg-blue-100', 
    border: 'border-blue-300', 
    text: 'text-blue-700' 
  },
  Renilson: { 
    color: '#10b981', 
    bg: 'bg-emerald-100', 
    border: 'border-emerald-300', 
    text: 'text-emerald-700' 
  },
  Andre: { 
    color: '#f59e0b', 
    bg: 'bg-amber-100', 
    border: 'border-amber-300', 
    text: 'text-amber-700' 
  }
};
