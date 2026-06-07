import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import type { BudgetCategory } from '../../types';
import './BudgetModule.css';

// Simple SVG Trash Icon
const TrashIcon: React.FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ marginRight: '4px' }}
  >
    <polyline points="3 6 5 6 21 6"></polyline>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
    <line x1="10" y1="11" x2="10" y2="17"></line>
    <line x1="14" y1="11" x2="14" y2="17"></line>
  </svg>
);

export const BudgetModule: React.FC = () => {
  const {
    balance,
    transactions,
    budgetCategories,
    addTransaction,
    deleteTransaction,
    addBudgetCategory,
  } = useApp();

  // --- Add Transaction Form State ---
  const [txDesc, setTxDesc] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txCategory, setTxCategory] = useState(budgetCategories[0]?.name || '');
  const [txErrors, setTxErrors] = useState<{ desc?: string; amount?: string; category?: string }>({});

  // --- Add Custom Category Form State ---
  const [catName, setCatName] = useState('');
  const [catLimit, setCatLimit] = useState('');
  const [catColor, setCatColor] = useState('#aa3bff');
  const [catErrors, setCatErrors] = useState<{ name?: string; limit?: string }>({});

  // --- Ledger Filters and Search ---
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [filterCategory, setFilterCategory] = useState('all');

  // --- Ledger Pagination State ---
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Format currency helper
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  // Safe category color lookup
  const getCategoryColor = (catName: string) => {
    if (catName.toLowerCase() === 'income') return '#10b981';
    const cat = budgetCategories.find((c) => c.name.toLowerCase() === catName.toLowerCase());
    return cat ? cat.color : '#9ca3af';
  };

  // --- Calculations for Overview ---
  const totalSpent = useMemo(() => {
    return budgetCategories.reduce((sum, cat) => sum + cat.spent, 0);
  }, [budgetCategories]);

  const totalLimit = useMemo(() => {
    return budgetCategories.reduce((sum, cat) => sum + cat.limit, 0);
  }, [budgetCategories]);

  // --- Form Handlers ---
  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: typeof txErrors = {};

    if (!txDesc.trim()) {
      errors.desc = 'Description is required';
    }
    
    const parsedAmount = parseFloat(txAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      errors.amount = 'Please enter a valid positive number';
    }

    if (txType === 'expense' && !txCategory) {
      errors.category = 'Please select a category';
    }

    if (Object.keys(errors).length > 0) {
      setTxErrors(errors);
      return;
    }

    // Reset errors
    setTxErrors({});

    const categoryValue = txType === 'income' ? 'Income' : txCategory;

    addTransaction({
      description: txDesc.trim(),
      amount: parseFloat(parseFloat(txAmount).toFixed(2)),
      type: txType,
      category: categoryValue,
    });

    // Clear form
    setTxDesc('');
    setTxAmount('');
    // Keep type and reset category to the first one available if expense
    if (budgetCategories.length > 0) {
      setTxCategory(budgetCategories[0].name);
    }
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: typeof catErrors = {};

    if (!catName.trim()) {
      errors.name = 'Category name is required';
    } else if (
      budgetCategories.some(
        (c) => c.name.toLowerCase() === catName.trim().toLowerCase()
      )
    ) {
      errors.name = 'Category name must be unique';
    }

    const parsedLimit = parseFloat(catLimit);
    if (isNaN(parsedLimit) || parsedLimit <= 0) {
      errors.limit = 'Please enter a valid positive limit';
    }

    if (Object.keys(errors).length > 0) {
      setCatErrors(errors);
      return;
    }

    setCatErrors({});

    const newCategory: BudgetCategory = {
      name: catName.trim(),
      limit: parseFloat(parsedLimit.toFixed(2)),
      spent: 0,
      color: catColor,
      isCustom: true,
    };

    addBudgetCategory(newCategory);

    // If txCategory was empty (e.g. no categories initially), set it to this new one
    if (!txCategory) {
      setTxCategory(newCategory.name);
    }

    // Clear form
    setCatName('');
    setCatLimit('');
    setCatColor('#aa3bff');
  };

  // --- Filter and Search Logic ---
  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      const matchesSearch = tx.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = filterType === 'all' ? true : tx.type === filterType;
      const matchesCategory =
        filterCategory === 'all'
          ? true
          : tx.category.toLowerCase() === filterCategory.toLowerCase();

      return matchesSearch && matchesType && matchesCategory;
    });
  }, [transactions, searchQuery, filterType, filterCategory]);



  // --- Pagination Slice ---
  const paginatedTransactions = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredTransactions.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredTransactions, currentPage]);

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / itemsPerPage));

  // --- Progress Ring Render Component ---
  const ProgressRing: React.FC<{ spent: number; limit: number; color: string }> = ({
    spent,
    limit,
    color,
  }) => {
    const size = 90;
    const strokeWidth = 8;
    const radius = (size - strokeWidth) / 2; // 41
    const circumference = radius * 2 * Math.PI; // ~257.6
    const spentPercent = limit > 0 ? (spent / limit) * 100 : 0;
    
    // Cap stroke dash offset calculation between 0 and circumference
    const fillPercent = Math.min(100, Math.max(0, spentPercent));
    const strokeDashoffset = circumference - (fillPercent / 100) * circumference;

    const isOverLimit = spent > limit;

    return (
      <div className="progress-ring-container">
        <svg width={size} height={size}>
          <circle
            className="progress-ring-circle-bg"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            strokeWidth={strokeWidth}
          />
          <circle
            className="progress-ring-circle"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            strokeWidth={strokeWidth}
            stroke={color}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>
        <span className={`progress-ring-text ${isOverLimit ? 'pulse-text' : ''}`} style={{ color: isOverLimit ? '#ef4444' : undefined }}>
          {Math.round(spentPercent)}%
        </span>
      </div>
    );
  };

  return (
    <div className="budget-container">
      {/* Header section with Balance */}
      <div className="budget-header">
        <div>
          <h2 className="budget-title">Budget Dashboard</h2>
          <p style={{ color: 'var(--text)', margin: '4px 0 0' }}>
            Track your categories, limits, spending, and cash flow.
          </p>
        </div>
        <div className="balance-display">
          <div className="balance-label">Cash Balance</div>
          <div className="balance-amount">{formatCurrency(balance)}</div>
        </div>
      </div>

      {/* Summary Statistics */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-title">Total Category Budget</div>
          <div className="stat-value">{formatCurrency(totalLimit)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Total Amount Spent</div>
          <div className="stat-value">{formatCurrency(totalSpent)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Remaining Budget</div>
          <div className="stat-value" style={{ color: totalLimit - totalSpent < 0 ? '#ef4444' : '#10b981' }}>
            {formatCurrency(totalLimit - totalSpent)}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Active Categories</div>
          <div className="stat-value">{budgetCategories.length}</div>
        </div>
      </div>

      {/* Forms Grid (Transaction & Category Creators) */}
      <div className="forms-grid">
        {/* Form 1: Add Transaction */}
        <div className="form-card">
          <h3 className="card-title">Add Transaction</h3>
          <form onSubmit={handleAddTransaction}>
            <div className="form-group">
              <label className="form-label" htmlFor="tx-desc">Description</label>
              <input
                id="tx-desc"
                type="text"
                className="form-input"
                placeholder="e.g. Weekly Groceries"
                value={txDesc}
                onChange={(e) => setTxDesc(e.target.value)}
              />
              {txErrors.desc && <span className="error-text">{txErrors.desc}</span>}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="tx-type">Type</label>
                <select
                  id="tx-type"
                  className="form-select"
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

              <div className="form-group">
                <label className="form-label" htmlFor="tx-amount">Amount ($)</label>
                <input
                  id="tx-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="form-input"
                  placeholder="0.00"
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                />
                {txErrors.amount && <span className="error-text">{txErrors.amount}</span>}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="tx-category">Category</label>
              {txType === 'income' ? (
                <input
                  id="tx-category"
                  type="text"
                  className="form-input"
                  value="Income"
                  disabled
                />
              ) : (
                <select
                  id="tx-category"
                  className="form-select"
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value)}
                >
                  {budgetCategories.length === 0 ? (
                    <option value="">No categories - Create one first!</option>
                  ) : (
                    budgetCategories.map((cat) => (
                      <option key={cat.name} value={cat.name}>
                        {cat.name}
                      </option>
                    ))
                  )}
                </select>
              )}
              {txErrors.category && txType === 'expense' && (
                <span className="error-text">{txErrors.category}</span>
              )}
            </div>

            <button type="submit" className="submit-btn">
              Record Transaction
            </button>
          </form>
        </div>

        {/* Form 2: Create Category */}
        <div className="form-card">
          <h3 className="card-title">Create Custom Category</h3>
          <form onSubmit={handleAddCategory}>
            <div className="form-group">
              <label className="form-label" htmlFor="cat-name">Category Name</label>
              <input
                id="cat-name"
                type="text"
                className="form-input"
                placeholder="e.g. Subscriptions"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
              />
              {catErrors.name && <span className="error-text">{catErrors.name}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="cat-limit">Monthly Limit ($)</label>
              <input
                id="cat-limit"
                type="number"
                step="1"
                min="1"
                className="form-input"
                placeholder="500"
                value={catLimit}
                onChange={(e) => setCatLimit(e.target.value)}
              />
              {catErrors.limit && <span className="error-text">{catErrors.limit}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="cat-color">Category Color</label>
              <div className="color-picker-container">
                <input
                  id="cat-color"
                  type="color"
                  className="color-input"
                  value={catColor}
                  onChange={(e) => setCatColor(e.target.value)}
                />
                <span className="color-preview-text">{catColor.toUpperCase()}</span>
              </div>
            </div>

            <button type="submit" className="submit-btn" style={{ background: catColor }}>
              Create Category
            </button>
          </form>
        </div>
      </div>

      {/* Categories Progress Rings/Cards Grid */}
      <div className="categories-section">
        <h3 style={{ margin: '0', fontSize: '20px', color: 'var(--text-h)' }}>Budget Progress By Category</h3>
        
        {budgetCategories.length === 0 ? (
          <div className="form-card no-data">
            No budget categories found. Create a custom category to get started!
          </div>
        ) : (
          <div className="categories-grid">
            {budgetCategories.map((cat) => {
              const isOverLimit = cat.spent > cat.limit;
              const remaining = cat.limit - cat.spent;

              return (
                <div
                  key={cat.name}
                  className={`category-card ${isOverLimit ? 'pulse-card' : ''}`}
                  style={{ borderTopColor: cat.color }}
                >
                  <div
                    className="category-card-border"
                    style={{ backgroundColor: cat.color }}
                  ></div>
                  <div className="category-info">
                    <span className="category-name">{cat.name}</span>
                    <div className="category-limits">
                      <span className="category-spent-bold">{formatCurrency(cat.spent)}</span>
                      {' of '}
                      <span className="category-limit-bold">{formatCurrency(cat.limit)}</span>
                    </div>
                    <div className="category-status">
                      {isOverLimit ? (
                        <span className="status-over">Over limit by {formatCurrency(Math.abs(remaining))}</span>
                      ) : (
                        <span className="status-remaining">{formatCurrency(remaining)} remaining</span>
                      )}
                    </div>
                  </div>
                  <ProgressRing spent={cat.spent} limit={cat.limit} color={cat.color} />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Transaction Ledger Section */}
      <div className="ledger-section">
        <h3 style={{ margin: '0', fontSize: '20px', color: 'var(--text-h)' }}>Transaction Ledger</h3>

        {/* Ledger Filters */}
        <div className="ledger-filters">
          <div className="filter-inputs">
            <div className="form-group">
              <input
                type="text"
                className="form-input"
                placeholder="Search description..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
            
            <div className="form-group">
              <select
                className="form-select"
                value={filterType}
                onChange={(e) => {
                  setFilterType(e.target.value as 'all' | 'income' | 'expense');
                  setCurrentPage(1);
                }}
              >
                <option value="all">All Types</option>
                <option value="income">Incomes Only</option>
                <option value="expense">Expenses Only</option>
              </select>
            </div>

            <div className="form-group">
              <select
                className="form-select"
                value={filterCategory}
                onChange={(e) => {
                  setFilterCategory(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="all">All Categories</option>
                <option value="income">Income</option>
                {budgetCategories.map((cat) => (
                  <option key={cat.name} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Ledger Table */}
        {filteredTransactions.length === 0 ? (
          <div className="no-data">No transactions match your search filters.</div>
        ) : (
          <>
            <div className="table-container">
              <table className="ledger-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th style={{ width: '80px', textAlign: 'center' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedTransactions.map((tx) => (
                    <tr key={tx.id}>
                      <td>{new Date(tx.date).toLocaleDateString()}</td>
                      <td>
                        <span className="tx-description">{tx.description}</span>
                      </td>
                      <td>
                        <span
                          className="category-tag"
                          style={{ backgroundColor: getCategoryColor(tx.category) }}
                        >
                          {tx.category}
                        </span>
                      </td>
                      <td>
                        <span className={`type-tag ${tx.type}`}>{tx.type}</span>
                      </td>
                      <td>
                        <span className={`tx-amount ${tx.type}`}>
                          {tx.type === 'income' ? '+' : '-'} {formatCurrency(tx.amount)}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          className="delete-btn"
                          onClick={() => deleteTransaction(tx.id)}
                          title="Delete transaction"
                        >
                          <TrashIcon />
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="pagination">
              <span className="pagination-info">
                Showing {Math.min(filteredTransactions.length, (currentPage - 1) * itemsPerPage + 1)} to{' '}
                {Math.min(filteredTransactions.length, currentPage * itemsPerPage)} of{' '}
                {filteredTransactions.length} transactions
              </span>
              <div className="pagination-buttons">
                <button
                  type="button"
                  className="page-btn"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="page-btn"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
