import React, { createContext, useContext, useState, useEffect } from 'react';
import type { Transaction, BudgetCategory, StockQuote, Holding, InvestmentTransaction } from '../types';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '../config/firebase';

interface AppContextProps {
  balance: number;
  transactions: Transaction[];
  budgetCategories: BudgetCategory[];
  holdings: Holding[];
  investmentTransactions: InvestmentTransaction[];
  marketStocks: Record<string, StockQuote>;
  finnhubApiKey: string;
  theme: string;
  updateBalance: (amount: number) => void;
  addTransaction: (tx: Omit<Transaction, 'id' | 'date'>) => void;
  deleteTransaction: (id: string) => void;
  addBudgetCategory: (category: BudgetCategory) => void;
  addOrUpdateHolding: (symbol: string, shares: number, avgPrice: number) => void;
  deleteHolding: (symbol: string) => void;
  buyStock: (symbol: string, shares: number) => boolean;
  sellStock: (symbol: string, shares: number) => boolean;
  updateFinnhubApiKey: (key: string) => void;
  updateTheme: (theme: string) => void;
  resetProfile: () => void;
  importProfile: (state: {
    balance: number;
    transactions: Transaction[];
    budgetCategories: BudgetCategory[];
    holdings: Holding[];
    investmentTransactions: InvestmentTransaction[];
    finnhubApiKey: string;
    theme?: string;
  }) => void;
  user: User | null;
  loadingAuth: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  isFirebaseConfigured: boolean;
}

const AppContext = createContext<AppContextProps | undefined>(undefined);

const INITIAL_STOCKS: Record<string, StockQuote> = {
  AAPL: { symbol: 'AAPL', name: 'Apple Inc.', price: 185.50, change: 1.20, changePercent: 0.65, history: [181.2, 182.5, 183.1, 183.9, 184.2, 184.0, 184.8, 184.5, 185.0, 185.5] },
  TSLA: { symbol: 'TSLA', name: 'Tesla Inc.', price: 178.20, change: -3.40, changePercent: -1.87, history: [185.0, 183.2, 182.1, 180.5, 179.8, 178.5, 179.0, 178.9, 178.4, 178.2] },
  NVDA: { symbol: 'NVDA', name: 'NVIDIA Corp.', price: 920.40, change: 15.60, changePercent: 1.72, history: [895.0, 898.2, 902.5, 905.0, 910.1, 912.4, 911.9, 915.0, 918.2, 920.4] },
  MSFT: { symbol: 'MSFT', name: 'Microsoft Corp.', price: 420.10, change: 2.10, changePercent: 0.50, history: [415.0, 416.2, 417.8, 418.0, 418.5, 419.0, 419.5, 419.2, 419.8, 420.1] },
  BTC: { symbol: 'BTC', name: 'Bitcoin', price: 68500.00, change: -450.00, changePercent: -0.65, history: [69200, 69000, 68900, 68700, 68600, 68550, 68650, 68400, 68300, 68500] },
};

const DEFAULT_CATEGORIES: BudgetCategory[] = [
  { name: 'Food', limit: 500, spent: 125.50, color: '#00d2c4', isCustom: false },
  { name: 'Tech & Gadgets', limit: 800, spent: 450.00, color: '#00a8e8', isCustom: false },
  { name: 'Living Expenses', limit: 1500, spent: 1200.00, color: '#4fc3f7', isCustom: false },
  { name: 'Entertainment', limit: 300, spent: 85.00, color: '#ffb74d', isCustom: false },
  { name: 'Investments', limit: 1000, spent: 0, color: '#00e676', isCustom: false },
];

const INITIAL_TRANSACTIONS: Transaction[] = [
  { id: '1', amount: 125.50, description: 'Weekly Groceries', category: 'Food', type: 'expense', date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
  { id: '2', amount: 450.00, description: 'Mechanical Keyboard & Desk Mat', category: 'Tech & Gadgets', type: 'expense', date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString() },
  { id: '3', amount: 1200.00, description: 'Monthly Rent', category: 'Living Expenses', type: 'expense', date: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString() },
  { id: '4', amount: 85.00, description: 'Movie night & snacks', category: 'Entertainment', type: 'expense', date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() },
  { id: '5', amount: 2500.00, description: 'Bi-weekly Salary', category: 'Income', type: 'income', date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() },
];

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [balance, setBalanceState] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('nl_balance');
      const val = saved ? parseFloat(saved) : 10000;
      return isNaN(val) ? 10000 : val;
    } catch {
      return 10000;
    }
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const saved = localStorage.getItem('nl_transactions');
      return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
    } catch {
      return INITIAL_TRANSACTIONS;
    }
  });

  const [budgetCategories, setBudgetCategories] = useState<BudgetCategory[]>(() => {
    try {
      const saved = localStorage.getItem('nl_categories');
      return saved ? JSON.parse(saved) : DEFAULT_CATEGORIES;
    } catch {
      return DEFAULT_CATEGORIES;
    }
  });

  const [holdings, setHoldings] = useState<Holding[]>(() => {
    try {
      const saved = localStorage.getItem('nl_holdings');
      return saved ? JSON.parse(saved) : [
        { symbol: 'AAPL', shares: 5, averageBuyPrice: 180.00, totalCost: 900.00 },
        { symbol: 'NVDA', shares: 2, averageBuyPrice: 850.00, totalCost: 1700.00 },
      ];
    } catch {
      return [];
    }
  });

  const [investmentTransactions, setInvestmentTransactions] = useState<InvestmentTransaction[]>(() => {
    try {
      const saved = localStorage.getItem('nl_inv_transactions');
      return saved ? JSON.parse(saved) : [
        { id: 'inv-1', symbol: 'AAPL', type: 'buy', shares: 5, price: 180.00, date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString() },
        { id: 'inv-2', symbol: 'NVDA', type: 'buy', shares: 2, price: 850.00, date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() },
      ];
    } catch {
      return [];
    }
  });

  const [finnhubApiKey, setFinnhubApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem('nl_finnhub_key') || '';
    } catch {
      return '';
    }
  });

  const [theme, setTheme] = useState<string>(() => {
    try {
      return localStorage.getItem('nl_theme') || 'light-aero';
    } catch {
      return 'light-aero';
    }
  });

  const [marketStocks, setMarketStocks] = useState<Record<string, StockQuote>>(INITIAL_STOCKS);

  // Auth & cloud sync states
  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState<boolean>(true);

  // Authentication state listener
  useEffect(() => {
    if (!auth) {
      setLoadingAuth(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setLoadingAuth(true);
      if (currentUser) {
        setUser(currentUser);
        const firestoreDb = db;
        if (firestoreDb) {
          try {
            const userDocRef = doc(firestoreDb, 'users', currentUser.uid);
            const docSnap = await getDoc(userDocRef);
            if (docSnap.exists()) {
              const data = docSnap.data();
              if (typeof data.balance === 'number') setBalanceState(data.balance);
              if (Array.isArray(data.transactions)) setTransactions(data.transactions);
              if (Array.isArray(data.budgetCategories)) setBudgetCategories(data.budgetCategories);
              if (Array.isArray(data.holdings)) setHoldings(data.holdings);
              if (Array.isArray(data.investmentTransactions)) setInvestmentTransactions(data.investmentTransactions);
              if (typeof data.finnhubApiKey === 'string') setFinnhubApiKey(data.finnhubApiKey);
              if (typeof data.theme === 'string') setTheme(data.theme);
            } else {
              // Populate new cloud profile with existing guest data
              await setDoc(userDocRef, {
                balance,
                transactions,
                budgetCategories,
                holdings,
                investmentTransactions,
                finnhubApiKey,
                theme
              });
            }
          } catch (err) {
            console.error('Error fetching user document from Firestore:', err);
          }
        }
      } else {
        setUser(null);
        // Restore guest user data from LocalStorage
        try {
          const savedBalance = localStorage.getItem('nl_balance');
          const savedTx = localStorage.getItem('nl_transactions');
          const savedCat = localStorage.getItem('nl_categories');
          const savedHoldings = localStorage.getItem('nl_holdings');
          const savedInvTx = localStorage.getItem('nl_inv_transactions');
          const savedKey = localStorage.getItem('nl_finnhub_key');
          const savedTheme = localStorage.getItem('nl_theme');

          setBalanceState(savedBalance ? parseFloat(savedBalance) : 10000);
          setTransactions(savedTx ? JSON.parse(savedTx) : INITIAL_TRANSACTIONS);
          setBudgetCategories(savedCat ? JSON.parse(savedCat) : DEFAULT_CATEGORIES);
          setHoldings(savedHoldings ? JSON.parse(savedHoldings) : [
            { symbol: 'AAPL', shares: 5, averageBuyPrice: 180.00, totalCost: 900.00 },
            { symbol: 'NVDA', shares: 2, averageBuyPrice: 850.00, totalCost: 1700.00 },
          ]);
          setInvestmentTransactions(savedInvTx ? JSON.parse(savedInvTx) : [
            { id: 'inv-1', symbol: 'AAPL', type: 'buy', shares: 5, price: 180.00, date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString() },
            { id: 'inv-2', symbol: 'NVDA', type: 'buy', shares: 2, price: 850.00, date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() },
          ]);
          setFinnhubApiKey(savedKey || '');
          setTheme(savedTheme || 'light-aero');
        } catch (err) {
          console.error('Error restoring guest local storage data:', err);
        }
      }
      setLoadingAuth(false);
    });

    return () => unsubscribe();
  }, []);

  // Debounced cloud sync on state updates
  useEffect(() => {
    const firestoreDb = db;
    if (!user || !firestoreDb) return;

    const saveData = async () => {
      try {
        await setDoc(doc(firestoreDb, 'users', user.uid), {
          balance,
          transactions,
          budgetCategories,
          holdings,
          investmentTransactions,
          finnhubApiKey,
          theme
        });
      } catch (err) {
        console.error('Error saving data to Firestore:', err);
      }
    };

    const timer = setTimeout(saveData, 1000);
    return () => clearTimeout(timer);
  }, [balance, transactions, budgetCategories, holdings, investmentTransactions, finnhubApiKey, theme, user]);

  const signInWithGoogle = async () => {
    if (!auth) {
      alert('Firebase Authentication is not configured. Please supply keys in your .env file.');
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error('Sign-in failed:', err);
      if (err.code !== 'auth/popup-closed-by-user') {
        alert(`Authentication failed: ${err.message || err}`);
      }
    }
  };

  const logout = async () => {
    if (!auth) return;
    await signOut(auth);
  };

  // Persistence - Only write to guest LocalStorage if the user is not authenticated.
  useEffect(() => {
    if (user) return;
    localStorage.setItem('nl_balance', balance.toString());
  }, [balance, user]);

  useEffect(() => {
    if (user) return;
    localStorage.setItem('nl_transactions', JSON.stringify(transactions));
  }, [transactions, user]);

  useEffect(() => {
    if (user) return;
    localStorage.setItem('nl_categories', JSON.stringify(budgetCategories));
  }, [budgetCategories, user]);

  useEffect(() => {
    if (user) return;
    localStorage.setItem('nl_holdings', JSON.stringify(holdings));
  }, [holdings, user]);

  useEffect(() => {
    if (user) return;
    localStorage.setItem('nl_inv_transactions', JSON.stringify(investmentTransactions));
  }, [investmentTransactions, user]);

  useEffect(() => {
    if (user) return;
    localStorage.setItem('nl_finnhub_key', finnhubApiKey);
  }, [finnhubApiKey, user]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    if (user) return;
    localStorage.setItem('nl_theme', theme);
  }, [theme, user]);

  // Market Price Simulation - Only run if no Finnhub API Key is active
  useEffect(() => {
    if (finnhubApiKey.trim()) return;

    const interval = setInterval(() => {
      setMarketStocks((prev) => {
        const next = { ...prev };
        Object.keys(next).forEach((symbol) => {
          const stock = next[symbol];
          const volatility = symbol === 'BTC' ? 0.012 : 0.006;
          const pct = (Math.random() - 0.5) * 2 * volatility;
          const priceChange = stock.price * pct;
          const newPrice = Math.max(0.01, parseFloat((stock.price + priceChange).toFixed(2)));
          const totalChange = parseFloat((newPrice - INITIAL_STOCKS[symbol].price).toFixed(2));
          const totalPct = parseFloat(((totalChange / INITIAL_STOCKS[symbol].price) * 100).toFixed(2));
          
          const newHistory = [...stock.history.slice(1), newPrice];

          next[symbol] = {
            ...stock,
            price: newPrice,
            change: totalChange,
            changePercent: totalPct,
            history: newHistory,
          };
        });
        return next;
      });
    }, 4000);

    return () => clearInterval(interval);
  }, [finnhubApiKey]);

  // Finnhub API Quotes Syncing - Runs every 30 seconds if key is provided
  useEffect(() => {
    if (!finnhubApiKey.trim()) return;

    const fetchQuotes = async () => {
      // Get all tickers we need to fetch: initial ones + user holdings
      const activeHoldings = holdings.map(h => h.symbol.toUpperCase());
      const baseSymbols = ['AAPL', 'TSLA', 'NVDA', 'MSFT', 'BTC'];
      const uniqueSymbols = Array.from(new Set([...baseSymbols, ...activeHoldings]));

      for (const symbol of uniqueSymbols) {
        try {
          // BTC is queried in crypto format for finnhub or binance if finnhub fails.
          // Finnhub stocks are queried using quote endpoint
          const response = await fetch(`https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${finnhubApiKey}`);
          if (!response.ok) continue;

          const data = await response.json();
          // Finnhub returns c = current price, d = change, dp = pct change
          if (data && data.c) {
            const currentPrice = data.c;
            const change = data.d || 0;
            const changePercent = data.dp || 0;

            setMarketStocks((prev) => {
              const prevStock = prev[symbol];
              const history = prevStock 
                ? [...prevStock.history.slice(1), currentPrice]
                : Array(10).fill(currentPrice);

              const name = prevStock ? prevStock.name : `${symbol} Corp.`;

              return {
                ...prev,
                [symbol]: {
                  symbol,
                  name,
                  price: currentPrice,
                  change,
                  changePercent,
                  history
                }
              };
            });
          }
        } catch (err) {
          console.error(`Error syncing price for ${symbol}:`, err);
        }
      }
    };

    fetchQuotes(); // Fetch immediately on load/key-change
    const interval = setInterval(fetchQuotes, 30000); // Poll every 30 seconds

    return () => clearInterval(interval);
  }, [finnhubApiKey, holdings]);

  const updateBalance = (amount: number) => {
    setBalanceState(parseFloat(amount.toFixed(2)));
  };

  const addTransaction = (tx: Omit<Transaction, 'id' | 'date'>) => {
    const id = Math.random().toString(36).substring(2, 9);
    const date = new Date().toISOString();
    const newTx: Transaction = { ...tx, id, date };

    setTransactions((prev) => [newTx, ...prev]);

    if (tx.type === 'expense') {
      setBalanceState((prev) => parseFloat((prev - tx.amount).toFixed(2)));
      setBudgetCategories((prev) =>
        prev.map((cat) =>
          cat.name.toLowerCase() === tx.category.toLowerCase()
            ? { ...cat, spent: parseFloat((cat.spent + tx.amount).toFixed(2)) }
            : cat
        )
      );
    } else {
      setBalanceState((prev) => parseFloat((prev + tx.amount).toFixed(2)));
    }
  };

  const deleteTransaction = (id: string) => {
    const tx = transactions.find((t) => t.id === id);
    if (!tx) return;

    setTransactions((prev) => prev.filter((t) => t.id !== id));

    if (tx.type === 'expense') {
      setBalanceState((prev) => parseFloat((prev + tx.amount).toFixed(2)));
      setBudgetCategories((prev) =>
        prev.map((cat) =>
          cat.name.toLowerCase() === tx.category.toLowerCase()
            ? { ...cat, spent: Math.max(0, parseFloat((cat.spent - tx.amount).toFixed(2))) }
            : cat
        )
      );
    } else {
      setBalanceState((prev) => Math.max(0, parseFloat((prev - tx.amount).toFixed(2))));
    }
  };

  const addBudgetCategory = (category: BudgetCategory) => {
    setBudgetCategories((prev) => {
      if (prev.some((c) => c.name.toLowerCase() === category.name.toLowerCase())) {
        return prev;
      }
      return [...prev, category];
    });
  };

  const addOrUpdateHolding = (symbol: string, shares: number, avgPrice: number) => {
    const formattedSymbol = symbol.toUpperCase().trim();
    if (!formattedSymbol || shares <= 0 || avgPrice <= 0) return;

    setHoldings((prev) => {
      const existingIdx = prev.findIndex((h) => h.symbol === formattedSymbol);
      const totalCost = parseFloat((shares * avgPrice).toFixed(2));
      
      const newHolding: Holding = {
        symbol: formattedSymbol,
        shares,
        averageBuyPrice: avgPrice,
        totalCost,
      };

      if (existingIdx >= 0) {
        return prev.map((h, idx) => (idx === existingIdx ? newHolding : h));
      } else {
        return [...prev, newHolding];
      }
    });

    // Automatically initialize a record in marketStocks if not present, to prevent layout crashes
    setMarketStocks((prev) => {
      if (prev[formattedSymbol]) return prev;
      return {
        ...prev,
        [formattedSymbol]: {
          symbol: formattedSymbol,
          name: `${formattedSymbol} Holdings`,
          price: avgPrice,
          change: 0,
          changePercent: 0,
          history: Array(10).fill(avgPrice),
        },
      };
    });
  };

  const deleteHolding = (symbol: string) => {
    const formattedSymbol = symbol.toUpperCase().trim();
    setHoldings((prev) => prev.filter((h) => h.symbol !== formattedSymbol));
  };

  const buyStock = (symbol: string, shares: number): boolean => {
    const stock = marketStocks[symbol];
    if (!stock) return false;
    const price = stock.price;
    const cost = parseFloat((shares * price).toFixed(2));
    if (balance < cost) return false;

    setBalanceState((prev) => parseFloat((prev - cost).toFixed(2)));

    setHoldings((prev) => {
      const existingIdx = prev.findIndex((h) => h.symbol === symbol);
      if (existingIdx >= 0) {
        const existing = prev[existingIdx];
        const newShares = parseFloat((existing.shares + shares).toFixed(4));
        const newTotalCost = parseFloat((existing.totalCost + cost).toFixed(2));
        const newAvgPrice = parseFloat((newTotalCost / newShares).toFixed(2));
        const updated = [...prev];
        updated[existingIdx] = {
          symbol,
          shares: newShares,
          averageBuyPrice: newAvgPrice,
          totalCost: newTotalCost,
        };
        return updated;
      } else {
        return [
          ...prev,
          {
            symbol,
            shares,
            averageBuyPrice: price,
            totalCost: cost,
          },
        ];
      }
    });

    const newTx: InvestmentTransaction = {
      id: 'inv-' + Math.random().toString(36).substring(2, 9),
      symbol,
      type: 'buy',
      shares,
      price,
      date: new Date().toISOString(),
    };
    setInvestmentTransactions((prev) => [newTx, ...prev]);

    return true;
  };

  const sellStock = (symbol: string, shares: number): boolean => {
    const stock = marketStocks[symbol];
    if (!stock) return false;
    const price = stock.price;
    const holdingIdx = holdings.findIndex((h) => h.symbol === symbol);
    if (holdingIdx < 0) return false;
    const holding = holdings[holdingIdx];
    if (holding.shares < shares) return false;

    const proceeds = parseFloat((shares * price).toFixed(2));
    setBalanceState((prev) => parseFloat((prev + proceeds).toFixed(2)));

    setHoldings((prev) => {
      const existing = prev[holdingIdx];
      if (existing.shares === shares) {
        return prev.filter((_, idx) => idx !== holdingIdx);
      } else {
        const newShares = parseFloat((existing.shares - shares).toFixed(4));
        const newTotalCost = parseFloat((newShares * existing.averageBuyPrice).toFixed(2));
        const updated = [...prev];
        updated[holdingIdx] = {
          ...existing,
          shares: newShares,
          totalCost: newTotalCost,
        };
        return updated;
      }
    });

    const newTx: InvestmentTransaction = {
      id: 'inv-' + Math.random().toString(36).substring(2, 9),
      symbol,
      type: 'sell',
      shares,
      price,
      date: new Date().toISOString(),
    };
    setInvestmentTransactions((prev) => [newTx, ...prev]);

    return true;
  };

  const updateFinnhubApiKey = (key: string) => {
    setFinnhubApiKey(key.trim());
  };

  const updateTheme = (newTheme: string) => {
    setTheme(newTheme);
  };

  const resetProfile = () => {
    setBalanceState(10000);
    setTransactions([]);
    setBudgetCategories(DEFAULT_CATEGORIES.map(c => ({ ...c, spent: 0 })));
    setHoldings([]);
    setInvestmentTransactions([]);
    setFinnhubApiKey('');
    setTheme('light-aero');
    setMarketStocks(INITIAL_STOCKS);
    try {
      localStorage.removeItem('nl_balance');
      localStorage.removeItem('nl_transactions');
      localStorage.removeItem('nl_categories');
      localStorage.removeItem('nl_holdings');
      localStorage.removeItem('nl_inv_transactions');
      localStorage.removeItem('nl_finnhub_key');
      localStorage.removeItem('nl_theme');
    } catch (err) {
      console.error('Failed to clear localStorage:', err);
    }
  };

  const importProfile = (state: {
    balance: number;
    transactions: Transaction[];
    budgetCategories: BudgetCategory[];
    holdings: Holding[];
    investmentTransactions: InvestmentTransaction[];
    finnhubApiKey: string;
    theme?: string;
  }) => {
    if (typeof state.balance === 'number') setBalanceState(state.balance);
    if (Array.isArray(state.transactions)) setTransactions(state.transactions);
    if (Array.isArray(state.budgetCategories)) setBudgetCategories(state.budgetCategories);
    if (Array.isArray(state.holdings)) setHoldings(state.holdings);
    if (Array.isArray(state.investmentTransactions)) setInvestmentTransactions(state.investmentTransactions);
    if (typeof state.finnhubApiKey === 'string') setFinnhubApiKey(state.finnhubApiKey);
    if (typeof state.theme === 'string') setTheme(state.theme);
  };

  return (
    <AppContext.Provider
      value={{
        balance,
        transactions,
        budgetCategories,
        holdings,
        investmentTransactions,
        marketStocks,
        finnhubApiKey,
        theme,
        updateBalance,
        addTransaction,
        deleteTransaction,
        addBudgetCategory,
        addOrUpdateHolding,
        deleteHolding,
        buyStock,
        sellStock,
        updateFinnhubApiKey,
        updateTheme,
        resetProfile,
        importProfile,
        user,
        loadingAuth,
        signInWithGoogle,
        logout,
        isFirebaseConfigured,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
