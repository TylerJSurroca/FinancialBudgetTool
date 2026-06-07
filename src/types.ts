export interface Transaction {
  id: string;
  amount: number;
  description: string;
  category: string;
  type: 'income' | 'expense';
  date: string;
}

export interface BudgetCategory {
  name: string;
  limit: number;
  spent: number;
  color: string;
  isCustom: boolean;
}

export interface StockQuote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  history: number[]; // Last 10 prices for sparkline
}

export interface Holding {
  symbol: string;
  shares: number;
  averageBuyPrice: number;
  totalCost: number;
}

export interface InvestmentTransaction {
  id: string;
  symbol: string;
  type: 'buy' | 'sell';
  shares: number;
  price: number;
  date: string;
}

export interface AppState {
  balance: number; // General cash balance (used for purchases / budget / stocks)
  transactions: Transaction[];
  budgetCategories: BudgetCategory[];
  watchList: string[]; // List of stock symbols
  holdings: Holding[];
  investmentTransactions: InvestmentTransaction[];
  marketStocks: Record<string, StockQuote>;
}
