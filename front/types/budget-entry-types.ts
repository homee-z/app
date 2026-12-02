export interface BudgetEntry {
  id: string;
  householdId: string;
  createdById: string;
  label: string;
  amount: number;
  category: string | null;
  date: string;
  createdAt: string;
}