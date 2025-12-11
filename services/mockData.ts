
import { DashboardData } from '../types';

export const mockData: DashboardData = {
  employees: [
    { 
      id: '1', 
      name: 'Alex Chen', 
      role: 'Senior UI Designer', 
      type: 'Internal',
      avatar: 'https://picsum.photos/100/100?random=1', 
      hourlyRate: 150, 
      weeklyCapacity: 40,
      utilizationRate: 92, 
      weeklyHours: 42, 
      activeTasks: 5 
    },
    { 
      id: '2', 
      name: 'Sarah Jones', 
      role: 'Project Manager', 
      type: 'Internal',
      avatar: 'https://picsum.photos/100/100?random=2', 
      hourlyRate: 110, 
      weeklyCapacity: 40,
      utilizationRate: 85, 
      weeklyHours: 38, 
      activeTasks: 12 
    },
    { 
      id: '3', 
      name: 'Marcus Ford', 
      role: 'Frontend Dev', 
      type: 'Contractor',
      avatar: 'https://picsum.photos/100/100?random=3', 
      hourlyRate: 135, 
      weeklyCapacity: 40,
      utilizationRate: 78, 
      weeklyHours: 35, 
      activeTasks: 4 
    },
    { 
      id: '4', 
      name: 'Emily Wu', 
      role: 'UX Researcher', 
      type: 'Internal',
      avatar: 'https://picsum.photos/100/100?random=4', 
      hourlyRate: 125, 
      weeklyCapacity: 40,
      utilizationRate: 95, 
      weeklyHours: 45, 
      activeTasks: 3 
    },
  ],
  projects: [
    { 
      id: 'p1', 
      name: '1343 Branding', 
      client: 'Oliver Logan', 
      status: 'Active', 
      budget: 45000, 
      laborCost: 18500, // High labor
      materialCost: 1200, // Fonts, licenses
      totalCost: 19700,
      deadline: '2023-12-15', 
      profitMargin: 56,
      billingType: 'Time & Materials',
      tasks: [],
      expenses: [] 
    },
    { 
      id: 'p2', 
      name: '2002 Brand Strategy', 
      client: 'Peaches Studio', 
      status: 'Review', 
      budget: 30000, 
      laborCost: 22000, 
      materialCost: 5000, // Travel, workshops
      totalCost: 27000,
      deadline: '2023-11-30', 
      profitMargin: 10,
      billingType: 'Fixed Fee',
      tasks: [],
      expenses: [] 
    },
    { 
      id: 'p3', 
      name: '1344 Website', 
      client: 'Oliver Logan', 
      status: 'Active', 
      budget: 55000, 
      laborCost: 12000, 
      materialCost: 1500, // Hosting, plugins
      totalCost: 13500,
      deadline: '2024-01-20', 
      profitMargin: 75,
      billingType: 'Time & Materials',
      tasks: [],
      expenses: [] 
    },
    { 
      id: 'p4', 
      name: 'Gourmet Launch', 
      client: 'Gourmet Firebrands', 
      status: 'Completed', 
      budget: 15000, 
      laborCost: 8000, 
      materialCost: 3000, // Print materials
      totalCost: 11000,
      deadline: '2023-10-15', 
      profitMargin: 26,
      billingType: 'Fixed Fee',
      tasks: [],
      expenses: [] 
    },
  ],
  financials: [
    { month: 'Jun', revenue: 68000, laborCosts: 18000, laborCost: 18000, materialCosts: 4000, profit: 46000 },
    { month: 'Jul', revenue: 72000, laborCosts: 19000, laborCost: 19000, materialCosts: 5000, profit: 48000 },
    { month: 'Aug', revenue: 65000, laborCosts: 17500, laborCost: 17500, materialCosts: 3500, profit: 44000 },
    { month: 'Sep', revenue: 85000, laborCosts: 21000, laborCost: 21000, materialCosts: 5000, profit: 59000 },
    { month: 'Oct', revenue: 92000, laborCosts: 22000, laborCost: 22000, materialCosts: 6000, profit: 64000 },
    { month: 'Nov', revenue: 88000, laborCosts: 20000, laborCost: 20000, materialCosts: 5000, profit: 63000 },
  ],
  expenses: [
    { name: 'Contractor Fees', value: 45, color: '#a3e635' }, // Derived from laborCost of contractors
    { name: 'Software Subscriptions', value: 25, color: '#ffffff' }, // From Expense Lists
    { name: 'Travel & Client', value: 15, color: '#a1a1aa' }, // From Expense Lists
    { name: 'Office Operations', value: 15, color: '#52525b' }, // From Expense Lists
  ],
  kpi: {
    revenue: 145000,
    labor: 60500,
    materials: 10700,
    profit: 73800,
    margin: 51
  },
  timesheets: [
    {
      id: 't1',
      employeeId: '1',
      employeeName: 'Alex Chen',
      employeeAvatar: 'https://picsum.photos/100/100?random=1',
      taskName: 'Homepage Hero Design',
      projectName: '1344 Website',
      clientName: 'Oliver Logan',
      duration: 4.5,
      cost: 675,
      date: new Date().toISOString(),
      description: 'Worked on the main hero section animations',
      isBillable: true,
      isInvoiced: false
    },
    {
      id: 't2',
      employeeId: '2',
      employeeName: 'Sarah Jones',
      employeeAvatar: 'https://picsum.photos/100/100?random=2',
      taskName: 'Client Meeting',
      projectName: '1343 Branding',
      clientName: 'Oliver Logan',
      duration: 1.5,
      cost: 165,
      date: new Date().toISOString(),
      description: 'Weekly sync with client',
      isBillable: true,
      isInvoiced: true
    },
    {
      id: 't3',
      employeeId: '3',
      employeeName: 'Marcus Ford',
      employeeAvatar: 'https://picsum.photos/100/100?random=3',
      taskName: 'Internal Code Review',
      projectName: 'Internal Ops',
      clientName: 'JUNO Internal',
      duration: 2.0,
      cost: 270,
      date: new Date(Date.now() - 86400000).toISOString(),
      description: 'Reviewing PRs',
      isBillable: false,
      isInvoiced: false
    }
  ]
};
