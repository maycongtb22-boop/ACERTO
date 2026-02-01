
import React from 'react';
import { Employee, EMPLOYEE_CONFIG } from '../types';

interface Props {
  employee: Employee;
  size?: 'sm' | 'md';
}

const EmployeeBadge: React.FC<Props> = ({ employee, size = 'md' }) => {
  const config = EMPLOYEE_CONFIG[employee];
  const sizeClass = size === 'sm' ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-xs';
  
  return (
    <span className={`${config.bg} ${config.text} ${config.border} border rounded-full font-semibold uppercase tracking-wider ${sizeClass}`}>
      {employee}
    </span>
  );
};

export default EmployeeBadge;
