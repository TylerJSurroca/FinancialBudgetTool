import { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/Sidebar';
import { TickerTape } from './components/TickerTape';
import { BudgetModule } from './modules/Budget/BudgetModule';
import { InvestmentsModule } from './modules/Investments/InvestmentsModule';
import { SettingsModule } from './modules/Settings/SettingsModule';

function Dashboard() {
  const {
    balance,
    transactions,
    budgetCategories,
    holdings,
    marketStocks,
    addTransaction,
    deleteTransaction,
  } = useApp();

  const [activeTab, setActiveTab] = useState<string>('dashboard');

  // Add Transaction Form State
  const [txDescription, setTxDescription] = useState('');
  const [txCategory, setTxCategory] = useState(budgetCategories[0]?.name || 'Food');
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txAmount, setTxAmount] = useState('');
  const [txError, setTxError] = useState('');

  // Calculations
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const stockValue = holdings.reduce((sum, h) => {
    const stock = marketStocks[h.symbol];
    return sum + h.shares * (stock ? stock.price : h.averageBuyPrice);
  }, 0);

  const netWorth = balance + stockValue;

  const totalSpentInCategories = budgetCategories.reduce((sum, cat) => sum + cat.spent, 0);
  const totalLimitInCategories = budgetCategories.reduce((sum, cat) => sum + cat.limit, 0);
  const remainingBudget = totalLimitInCategories - totalSpentInCategories;

  // Handle Add Transaction Submit
  const handleTxSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTxError('');
    const amount = parseFloat(txAmount);
    if (!txDescription.trim()) {
      setTxError('Please enter a description.');
      return;
    }
    if (isNaN(amount) || amount <= 0) {
      setTxError('Please enter a valid positive amount.');
      return;
    }

    addTransaction({
      description: txDescription.trim(),
      category: txType === 'income' ? 'Income' : txCategory,
      type: txType,
      amount: parseFloat(amount.toFixed(2)),
    });

    // Reset Form
    setTxDescription('');
    setTxAmount('');
  };

  return (
    <div className="app-layout">
      {/* Background animated bubbles */}
      <div className="bg-bubbles">
        <div className="bg-bubble bg-bubble-1"></div>
        <div className="bg-bubble bg-bubble-2"></div>
        <div className="bg-bubble bg-bubble-3"></div>
      </div>

      {/* Sidebar Navigation */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Container */}
      <main className="main-content">
        {/* Real-time Ticker Tape */}
        <TickerTape />

        {/* Tab View Container */}
        <div className="tab-pane-container">
          
          {/* DASHBOARD OVERVIEW */}
          {activeTab === 'dashboard' && (
            <div>
              {/* Welcome and Net Worth */}
              <div style={{ marginBottom: '28px', textAlign: 'left' }}>
                <h2 style={{ fontSize: '28px', fontWeight: '700', color: 'var(--text-primary)', margin: '0' }}>
                  Financial Command Center
                </h2>
                <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0' }}>
                  Overview of your liquidity, budgeting status, and investments portfolio.
                </p>
              </div>

              {/* Master Stats Cards */}
              <div className="dashboard-grid">
                <div className="glass-card summary-card" style={{ borderTop: '4px solid var(--primary-blue)' }}>
                  <span className="summary-subtitle">Total Net Worth</span>
                  <span className="summary-value">
                    ${netWorth.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className="summary-subtitle">Cash + Investments</span>
                </div>

                <div className="glass-card summary-card" style={{ borderTop: '4px solid var(--primary-teal)' }}>
                  <span className="summary-subtitle">Available Cash</span>
                  <span className="summary-value">
                    ${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className="summary-subtitle">Liquid funds</span>
                </div>

                <div className="glass-card summary-card" style={{ borderTop: '4px solid var(--primary-green)' }}>
                  <span className="summary-subtitle">Portfolio Holdings</span>
                  <span className="summary-value">
                    ${stockValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className="summary-subtitle">{holdings.length} Active assets</span>
                </div>
              </div>

              {/* Secondary Details Section */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
                {/* Cash Flow Summary */}
                <div className="glass-card" style={{ textAlign: 'left', marginBottom: '0' }}>
                  <h3 className="card-title">Cash Flow Ledger</h3>
                  <div style={{ display: 'flex', gap: '20px', margin: '10px 0' }}>
                    <div style={{ flex: 1 }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-light)', textTransform: 'uppercase' }}>Inflow</span>
                      <div style={{ fontSize: '20px', fontWeight: '600', color: '#00c853', marginTop: '4px' }}>
                        +${totalIncome.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                    <div style={{ flex: 1 }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-light)', textTransform: 'uppercase' }}>Outflow</span>
                      <div style={{ fontSize: '20px', fontWeight: '600', color: 'var(--text-primary)', marginTop: '4px' }}>
                        -${totalExpense.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>
                  <div className="balance-indicator-bar" style={{ marginTop: '16px' }}>
                    <div 
                      className="balance-indicator-fill" 
                      style={{ 
                        width: `${totalIncome + totalExpense > 0 ? (totalIncome / (totalIncome + totalExpense)) * 100 : 50}%`,
                        background: 'linear-gradient(to right, #00e676, #007aff)'
                      }}
                    ></div>
                  </div>
                </div>

                {/* Budget Limit warning */}
                <div className={`glass-card ${remainingBudget < 0 ? 'over-budget-warning' : ''}`} style={{ textAlign: 'left', marginBottom: '0' }}>
                  <h3 className="card-title">Remaining Budget</h3>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '22px', fontWeight: '700', color: remainingBudget < 0 ? '#ff3b30' : '#007aff' }}>
                        ${remainingBudget.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </div>
                      <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                        {remainingBudget < 0 ? 'Exceeded limit' : 'Under category limits'}
                      </span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '13px', fontWeight: '500' }}>
                        Spent: ${totalSpentInCategories.toLocaleString(undefined, { maximumFractionDigits: 0 })} / ${totalLimitInCategories.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </span>
                    </div>
                  </div>
                  <div className="budget-progress-track" style={{ marginTop: '16px' }}>
                    <div 
                      className="budget-progress-fill" 
                      style={{ 
                        width: `${Math.min(100, totalLimitInCategories > 0 ? (totalSpentInCategories / totalLimitInCategories) * 100 : 0)}%`,
                        backgroundColor: remainingBudget < 0 ? '#ff3b30' : 'var(--primary-teal)'
                      }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Transactions list and quick stock watcher */}
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
                
                {/* Recent Transactions */}
                <div className="glass-card" style={{ marginBottom: '0', textAlign: 'left' }}>
                  <h3 className="card-title">Recent Activity</h3>
                  <div className="tx-list">
                    {transactions.length === 0 ? (
                      <div className="empty-state">No transactions recorded yet.</div>
                    ) : (
                      transactions.slice(0, 4).map((tx) => (
                        <div className="tx-row" key={tx.id}>
                          <div className="tx-info">
                            <span className="tx-desc">{tx.description}</span>
                            <div className="tx-meta">
                              <span>{new Date(tx.date).toLocaleDateString()}</span>
                              <span 
                                className="tx-cat-badge"
                                style={{
                                  backgroundColor: tx.category === 'Income' ? '#00c853' : '#00a8e8'
                                }}
                              >
                                {tx.category}
                              </span>
                            </div>
                          </div>
                          <div className="tx-right">
                            <span className={`tx-amount ${tx.type}`}>
                              {tx.type === 'income' ? '+' : '-'}${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                            <button 
                              className="btn-icon-only" 
                              onClick={() => deleteTransaction(tx.id)}
                              title="Delete"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Stock Quick Look */}
                <div className="glass-card" style={{ marginBottom: '0', textAlign: 'left' }}>
                  <h3 className="card-title">Assets Watch</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {Object.values(marketStocks).slice(0, 3).map((stock) => {
                      const isPositive = stock.change >= 0;
                      return (
                        <div 
                          key={stock.symbol} 
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '10px 12px',
                            background: 'rgba(255, 255, 255, 0.35)',
                            borderRadius: '10px',
                            border: '1px solid rgba(255, 255, 255, 0.5)'
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: '600', fontSize: '14px' }}>{stock.symbol}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-light)' }}>{stock.name}</div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontWeight: '700', fontSize: '14px' }}>
                              ${stock.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </div>
                            <span style={{ fontSize: '11px', color: isPositive ? '#00c853' : '#ff3b30', fontWeight: '600' }}>
                              {isPositive ? '▲' : '▼'} {Math.abs(stock.changePercent).toFixed(2)}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <button 
                    className="btn-glossy btn-green" 
                    style={{ width: '100%', marginTop: '16px', borderRadius: '12px' }}
                    onClick={() => setActiveTab('stocks')}
                  >
                    Go to Stocks Market
                  </button>
                </div>

              </div>
            </div>
          )}

          {/* TRANSACTIONS LEDGER */}
          {activeTab === 'transactions' && (
            <div>
              <div style={{ marginBottom: '28px', textAlign: 'left' }}>
                <h2 style={{ fontSize: '28px', fontWeight: '700', color: 'var(--text-primary)', margin: '0' }}>
                  Transaction Ledger
                </h2>
                <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0' }}>
                  Record new incomes/expenses and review your history.
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
                
                {/* Detailed transactions list with simple filters */}
                <div className="glass-card" style={{ textAlign: 'left' }}>
                  <h3 className="card-title">Ledger Logs</h3>
                  <div className="tx-list">
                    {transactions.length === 0 ? (
                      <div className="empty-state">No transaction logs recorded.</div>
                    ) : (
                      transactions.map((tx) => (
                        <div className="tx-row" key={tx.id}>
                          <div className="tx-info">
                            <span className="tx-desc">{tx.description}</span>
                            <div className="tx-meta">
                              <span>{new Date(tx.date).toLocaleDateString()}</span>
                              <span 
                                className="tx-cat-badge"
                                style={{
                                  backgroundColor: tx.category === 'Income' ? '#00c853' : '#00a8e8'
                                }}
                              >
                                {tx.category}
                              </span>
                            </div>
                          </div>
                          <div className="tx-right">
                            <span className={`tx-amount ${tx.type}`}>
                              {tx.type === 'income' ? '+' : '-'}${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                            <button 
                              className="btn-icon-only" 
                              onClick={() => deleteTransaction(tx.id)}
                              title="Delete"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Add Transaction form widget */}
                <div className="glass-card" style={{ textAlign: 'left', height: 'fit-content' }}>
                  <h3 className="card-title">Add Transaction</h3>
                  <form onSubmit={handleTxSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {txError && (
                      <div style={{ padding: '8px 12px', background: 'rgba(255, 59, 48, 0.1)', color: '#ff3b30', fontSize: '13px', borderRadius: '8px', border: '1px solid rgba(255, 59, 48, 0.2)' }}>
                        {txError}
                      </div>
                    )}
                    
                    <div className="form-group">
                      <label className="form-label" htmlFor="tx-desc-input">Description</label>
                      <input 
                        id="tx-desc-input"
                        type="text" 
                        className="input-glossy" 
                        placeholder="e.g. Server hosting"
                        value={txDescription}
                        onChange={(e) => setTxDescription(e.target.value)}
                        required
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '12px' }}>
                      <div className="form-group" style={{ flex: 1 }}>
                        <label className="form-label" htmlFor="tx-type-input">Type</label>
                        <select 
                          id="tx-type-input"
                          className="input-glossy"
                          value={txType}
                          onChange={(e) => {
                            const val = e.target.value as 'income' | 'expense';
                            setTxType(val);
                            if (val === 'income') {
                              setTxCategory('Income');
                            } else if (budgetCategories.length > 0) {
                              setTxCategory(budgetCategories[0].name);
                            }
                          }}
                        >
                          <option value="expense">Expense</option>
                          <option value="income">Income</option>
                        </select>
                      </div>

                      <div className="form-group" style={{ flex: 1 }}>
                        <label className="form-label" htmlFor="tx-cat-input">Category</label>
                        <select 
                          id="tx-cat-input"
                          className="input-glossy"
                          value={txCategory}
                          onChange={(e) => setTxCategory(e.target.value)}
                          disabled={txType === 'income'}
                        >
                          {budgetCategories.map((cat) => (
                            <option key={cat.name} value={cat.name}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="tx-amt-input">Amount ($)</label>
                      <input 
                        id="tx-amt-input"
                        type="number" 
                        step="0.01" 
                        min="0.01"
                        className="input-glossy" 
                        placeholder="0.00"
                        value={txAmount}
                        onChange={(e) => setTxAmount(e.target.value)}
                        required
                      />
                    </div>

                    <button type="submit" className="btn-glossy" style={{ marginTop: '6px' }}>
                      Record to Ledger
                    </button>
                  </form>
                </div>

              </div>
            </div>
          )}

          {/* BUDGET PLANNER MODULE */}
          {activeTab === 'budget' && (
            <BudgetModule />
          )}

          {/* STOCK MARKET / INVESTMENTS MODULE */}
          {activeTab === 'stocks' && (
            <InvestmentsModule />
          )}

          {/* SETTINGS MODULE */}
          {activeTab === 'settings' && (
            <SettingsModule />
          )}
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Dashboard />
    </AppProvider>
  );
}
