import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import type { StockQuote, Holding } from '../../types';
import './Investments.css';

// SVG Sparkline Component
interface SparklineProps {
  history: number[];
  isPositive: boolean;
}

const StockSparkline: React.FC<SparklineProps> = ({ history, isPositive }) => {
  const sparkId = React.useId();
  if (!history || history.length === 0) return null;
  
  const min = Math.min(...history);
  const max = Math.max(...history);
  
  const width = 120;
  const height = 40;
  const padding = 3;
  
  const points = history.map((val, idx) => {
    const x = (idx / (history.length - 1)) * width;
    // Prevent division by zero if max === min
    const y = max === min 
      ? height / 2 
      : height - padding - ((val - min) / (max - min)) * (height - 2 * padding);
    return { x, y };
  });
  
  const pathData = `M ${points.map(p => `${p.x} ${p.y}`).join(' L ')}`;
  const areaPathData = `${pathData} L ${width} ${height} L 0 ${height} Z`;
  
  const color = isPositive ? '#10B981' : '#EF4444';
  const gradientId = `grad-${sparkId.replace(/:/g, '')}`;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ display: 'block' }}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.2" />
          <stop offset="100%" stopColor={color} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaPathData} fill={`url(#${gradientId})`} />
      <path d={pathData} fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

// Stock Card Component with Flashing on Price Ticks
interface StockCardProps {
  stock: StockQuote;
  onSelect: () => void;
}

const StockCard: React.FC<StockCardProps> = ({ stock, onSelect }) => {
  const { symbol, name, price, change, changePercent, history } = stock;
  const [flashClass, setFlashClass] = useState<string>('');
  const prevPriceRef = useRef<number>(price);

  useEffect(() => {
    if (price > prevPriceRef.current) {
      setFlashClass('flash-up');
      const timer = setTimeout(() => setFlashClass(''), 800);
      prevPriceRef.current = price;
      return () => clearTimeout(timer);
    } else if (price < prevPriceRef.current) {
      setFlashClass('flash-down');
      const timer = setTimeout(() => setFlashClass(''), 800);
      prevPriceRef.current = price;
      return () => clearTimeout(timer);
    }
  }, [price]);

  const isPositive = change >= 0;

  return (
    <div className="stock-card" onClick={onSelect} title="Click to add/edit asset">
      <div className="stock-card-header">
        <div>
          <span className="stock-symbol">{symbol}</span>
          <span className="stock-name">{name}</span>
        </div>
        <span className={`stock-pct ${isPositive ? 'positive' : 'negative'}`}>
          {isPositive ? '▲' : '▼'} {Math.abs(changePercent).toFixed(2)}%
        </span>
      </div>
      
      <div className="stock-card-chart">
        <StockSparkline history={history} isPositive={isPositive} />
      </div>

      <div className="stock-card-footer">
        <span className={`stock-price ${flashClass}`}>
          ${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
        <span className={`stock-change ${isPositive ? 'positive' : 'negative'}`}>
          {isPositive ? '+' : ''}{change.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      </div>
    </div>
  );
};

// Main Investments Module Component
export const InvestmentsModule: React.FC = () => {
  const { 
    holdings, 
    marketStocks, 
    addOrUpdateHolding, 
    deleteHolding, 
    investmentTransactions 
  } = useApp();

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [modalSymbol, setModalSymbol] = useState<string>('');
  const [modalShares, setModalShares] = useState<string>('');
  const [modalPrice, setModalPrice] = useState<string>('');
  
  // Collapsible Holding row state
  const [expandedHolding, setExpandedHolding] = useState<string | null>(null);

  // Toast system
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // watch list tickers
  const watchListSymbols = ['AAPL', 'NVDA', 'TSLA', 'MSFT', 'BTC'];

  // Portfolio Stat Computations
  const totalCost = holdings.reduce((sum, h) => sum + h.totalCost, 0);
  const currentValue = holdings.reduce((sum, h) => {
    const currentPrice = marketStocks[h.symbol]?.price || h.averageBuyPrice;
    return sum + h.shares * currentPrice;
  }, 0);
  const totalProfitLoss = currentValue - totalCost;
  const totalProfitLossPct = totalCost > 0 ? (totalProfitLoss / totalCost) * 100 : 0;

  // Real-time validation computed dynamically during render
  const sharesNum = parseFloat(modalShares);
  const priceNum = parseFloat(modalPrice);
  let validationError = '';
  if (isModalOpen) {
    if (modalSymbol.trim() === '') {
      validationError = 'Please enter a stock symbol.';
    } else if (modalShares !== '' && (isNaN(sharesNum) || sharesNum <= 0)) {
      validationError = 'Shares owned must be a positive number.';
    } else if (modalPrice !== '' && (isNaN(priceNum) || priceNum <= 0)) {
      validationError = 'Average purchase price must be a positive number.';
    }
  }

  // Prepopulate form and open modal for Edit
  const handleEditAssetClick = (holding: Holding) => {
    setIsEditMode(true);
    setModalSymbol(holding.symbol);
    setModalShares(holding.shares.toString());
    setModalPrice(holding.averageBuyPrice.toString());
    setIsModalOpen(true);
  };

  // Prepopulate form and open modal for Add
  const handleAddAssetClick = () => {
    setIsEditMode(false);
    setModalSymbol('');
    setModalShares('');
    setModalPrice('');
    setIsModalOpen(true);
  };

  // Prefill symbol and current price when clicking a watchlist stock
  const handleWatchlistCardClick = (symbol: string) => {
    const existingHolding = holdings.find(h => h.symbol.toUpperCase() === symbol.toUpperCase());
    if (existingHolding) {
      handleEditAssetClick(existingHolding);
    } else {
      setIsEditMode(false);
      setModalSymbol(symbol);
      setModalShares('');
      const currentPrice = marketStocks[symbol]?.price || 0;
      setModalPrice(currentPrice > 0 ? currentPrice.toString() : '');
      setIsModalOpen(true);
    }
  };

  // Handle Delete holding
  const handleDeleteClick = (symbol: string) => {
    if (window.confirm(`Are you sure you want to stop tracking ${symbol}?`)) {
      deleteHolding(symbol);
      showToast('success', `Stopped tracking ${symbol}.`);
    }
  };

  // Handle Form Submission
  const handleModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const symbolStr = modalSymbol.trim().toUpperCase();

    if (!symbolStr || isNaN(sharesNum) || sharesNum <= 0 || isNaN(priceNum) || priceNum <= 0 || validationError) {
      return;
    }

    addOrUpdateHolding(symbolStr, sharesNum, priceNum);
    showToast('success', isEditMode ? `Successfully updated ${symbolStr} holding!` : `Successfully added ${symbolStr} holding!`);
    setIsModalOpen(false);
  };

  return (
    <div className="investments-container">
      {/* Toast Notification */}
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>
            {toast.type === 'success' ? '✓' : '⚠'} {toast.text}
          </div>
        </div>
      )}

      {/* Portfolio Key Stats */}
      <div className="investments-stats-grid">
        <div className="stat-card">
          <span className="stat-card-title">Total Cost Basis</span>
          <span className="stat-card-value">
            ${totalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="stat-card-subtitle neutral">Total capital invested</span>
        </div>

        <div className="stat-card">
          <span className="stat-card-title">Portfolio Value</span>
          <span className="stat-card-value">
            ${currentValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="stat-card-subtitle neutral">
            Current market value
          </span>
        </div>

        <div className="stat-card">
          <span className="stat-card-title">Total Profit / Loss</span>
          <span className="stat-card-value">
            ${totalProfitLoss.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className={`stat-card-subtitle ${totalProfitLoss >= 0 ? 'positive' : 'negative'}`}>
            {totalProfitLoss >= 0 ? '+' : ''}{totalProfitLossPct.toFixed(2)}% overall
          </span>
        </div>
      </div>

      {/* Watchlist Grid Section */}
      <div>
        <h3 className="section-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="20" x2="18" y2="10" />
            <line x1="12" y1="20" x2="12" y2="4" />
            <line x1="6" y1="20" x2="6" y2="14" />
          </svg>
          Market Watchlist
        </h3>
        <div className="watchlist-grid">
          {watchListSymbols.map((symbol) => {
            const stock = marketStocks[symbol];
            if (!stock) return null;
            return (
              <StockCard
                key={symbol}
                stock={stock}
                onSelect={() => handleWatchlistCardClick(symbol)}
              />
            );
          })}
        </div>
      </div>

      {/* Portfolio Holdings Section */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <h3 className="section-title" style={{ margin: 0, borderBottom: 'none', paddingBottom: 0 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <line x1="9" y1="3" x2="9" y2="21" />
              <line x1="15" y1="3" x2="15" y2="21" />
              <line x1="3" y1="9" x2="21" y2="9" />
              <line x1="3" y1="15" x2="21" y2="15" />
            </svg>
            My Portfolio Holdings
          </h3>
          <button 
            className="portfolio-action-btn"
            style={{ marginRight: 0, padding: '8px 16px', borderRadius: '12px' }}
            onClick={handleAddAssetClick}
          >
            + Add Asset
          </button>
        </div>
        
        <div className="portfolio-table-wrapper">
          <table className="portfolio-table">
            <thead>
              <tr>
                <th>Stock</th>
                <th className="align-right">Shares</th>
                <th className="align-right">Avg Price</th>
                <th className="align-right">Current Price</th>
                <th className="align-right">Total Cost</th>
                <th className="align-right">Market Value</th>
                <th className="align-right">Profit / Loss</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {holdings.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-secondary)', fontStyle: 'italic', padding: '24px' }}>
                    No stock holdings yet. Click "+ Add Asset" or select a stock from the watchlist to import your assets!
                  </td>
                </tr>
              ) : (
                holdings.map((h) => {
                  const currentPrice = marketStocks[h.symbol]?.price || h.averageBuyPrice;
                  const holdingValue = h.shares * currentPrice;
                  const profitLoss = holdingValue - h.totalCost;
                  const profitLossPct = h.totalCost > 0 ? (profitLoss / h.totalCost) * 100 : 0;
                  const isExpanded = expandedHolding === h.symbol;
                  const stockQuote = marketStocks[h.symbol];

                  return (
                    <React.Fragment key={h.symbol}>
                      {/* Main Holding Row */}
                      <tr 
                        className={`portfolio-row-clickable ${isExpanded ? 'portfolio-row-expanded' : ''}`}
                        onClick={() => setExpandedHolding(isExpanded ? null : h.symbol)}
                      >
                        <td>
                          <span className="holding-symbol">{h.symbol}</span>
                          <span className="holding-name">{stockQuote?.name || ''}</span>
                        </td>
                        <td className="align-right font-mono">
                          {h.shares.toLocaleString(undefined, { maximumFractionDigits: 4 })}
                        </td>
                        <td className="align-right font-mono">
                          ${h.averageBuyPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="align-right font-mono">
                          ${currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="align-right font-mono">
                          ${h.totalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="align-right font-mono">
                          ${holdingValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className={`align-right font-mono ${profitLoss >= 0 ? 'value-positive' : 'value-negative'}`}>
                          <div>{profitLoss >= 0 ? '+' : ''}${profitLoss.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                          <div style={{ fontSize: '11px' }}>{profitLoss >= 0 ? '▲' : '▼'} {profitLossPct.toFixed(2)}%</div>
                        </td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                          <button 
                            className="portfolio-action-btn"
                            onClick={() => handleEditAssetClick(h)}
                          >
                            Edit
                          </button>
                          <button 
                            className="portfolio-action-btn delete-btn"
                            onClick={() => handleDeleteClick(h.symbol)}
                          >
                            Delete
                          </button>
                          <span 
                            className={`expand-arrow ${isExpanded ? 'expanded' : ''}`} 
                            style={{ marginLeft: '8px', cursor: 'pointer' }}
                            onClick={() => setExpandedHolding(isExpanded ? null : h.symbol)}
                          >
                            ▼
                          </span>
                        </td>
                      </tr>

                      {/* Collapsible Details Drawer */}
                      {isExpanded && (
                        <tr>
                          <td colSpan={8} className="holding-details-cell">
                            <div className="holding-details-container">
                              <div className="holding-details-grid">
                                
                                {/* Holding Statistics */}
                                <div>
                                  <h4 className="holding-detail-section-title">Holding Details</h4>
                                  
                                  {/* Progress breakdown: Cost vs Value */}
                                  <div className="holding-breakdown-stats">
                                    <span>Cost Basis: <strong>${h.totalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></span>
                                    <span>Value: <strong>${holdingValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></span>
                                  </div>
                                  <div className="holding-breakdown-bar-container">
                                    <div 
                                      className="holding-breakdown-bar-cost" 
                                      style={{ width: `${Math.min(100, (h.totalCost / Math.max(h.totalCost, holdingValue)) * 100)}%` }} 
                                    />
                                    {profitLoss >= 0 ? (
                                      <div 
                                        className="holding-breakdown-bar-value profit" 
                                        style={{ width: `${Math.min(100, (profitLoss / Math.max(h.totalCost, holdingValue)) * 100)}%` }} 
                                      />
                                    ) : (
                                      <div 
                                        className="holding-breakdown-bar-value loss" 
                                        style={{ width: `${Math.min(100, (Math.abs(profitLoss) / h.totalCost) * 100)}%` }} 
                                      />
                                    )}
                                  </div>

                                  <div className="holding-details-metrics">
                                    <div className="holding-metric-item">
                                      <span className="holding-metric-label">Shares Held</span>
                                      <span className="holding-metric-value">{h.shares}</span>
                                    </div>
                                    <div className="holding-metric-item">
                                      <span className="holding-metric-label">Portfolio Weight</span>
                                      <span className="holding-metric-value">
                                        {currentValue > 0 ? ((holdingValue / currentValue) * 100).toFixed(2) : '0.00'}%
                                      </span>
                                    </div>
                                    <div className="holding-metric-item">
                                      <span className="holding-metric-label">Avg Buy Price</span>
                                      <span className="holding-metric-value">${h.averageBuyPrice.toFixed(2)}</span>
                                    </div>
                                    <div className="holding-metric-item">
                                      <span className="holding-metric-label">Total Return</span>
                                      <span className={`holding-metric-value ${profitLoss >= 0 ? 'value-positive' : 'value-negative'}`}>
                                        {profitLoss >= 0 ? '+' : ''}${profitLoss.toFixed(2)} ({profitLossPct.toFixed(2)}%)
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Transaction History for this stock */}
                                <div>
                                  <h4 className="holding-detail-section-title">Transaction History</h4>
                                  <div className="holding-tx-list">
                                    {investmentTransactions.filter(tx => tx.symbol === h.symbol).length === 0 ? (
                                      <div className="no-tx-message">No transaction records found.</div>
                                    ) : (
                                      investmentTransactions
                                        .filter(tx => tx.symbol === h.symbol)
                                        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                                        .map((tx) => (
                                          <div className="holding-tx-item" key={tx.id}>
                                            <div className="holding-tx-details">
                                              <span className={`holding-tx-badge ${tx.type}`}>
                                                {tx.type}
                                              </span>
                                              <span className="holding-tx-date">
                                                {new Date(tx.date).toLocaleDateString()} at {new Date(tx.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                              </span>
                                            </div>
                                            <div style={{ textAlign: 'right' }}>
                                              <div className="holding-tx-amount">
                                                {tx.shares} shares @ ${tx.price.toFixed(2)}
                                              </div>
                                              <span style={{ color: 'var(--text)', fontSize: '11px' }}>
                                                Total: ${(tx.shares * tx.price).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                              </span>
                                            </div>
                                          </div>
                                        ))
                                    )}
                                  </div>
                                </div>

                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Asset Modal Dialog */}
      {isModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {isEditMode ? `Edit Asset: ${modalSymbol}` : 'Add New Asset'}
              </h3>
              <button className="close-btn" onClick={() => setIsModalOpen(false)}>
                &times;
              </button>
            </div>
            
            <form onSubmit={handleModalSubmit}>
              <div className="modal-body">
                
                {/* Stock Symbol */}
                <div className="form-group">
                  <label className="form-label" htmlFor="symbol-input">Stock Symbol</label>
                  <input
                    id="symbol-input"
                    type="text"
                    className="trade-input"
                    placeholder="e.g. AAPL"
                    value={modalSymbol}
                    onChange={(e) => setModalSymbol(e.target.value.toUpperCase())}
                    required
                    disabled={isEditMode}
                    autoFocus={!isEditMode}
                  />
                </div>

                {/* Shares Owned */}
                <div className="form-group">
                  <label className="form-label" htmlFor="shares-input">Shares Owned</label>
                  <input
                    id="shares-input"
                    type="number"
                    step="any"
                    min="0"
                    className="trade-input"
                    placeholder="0.0"
                    value={modalShares}
                    onChange={(e) => setModalShares(e.target.value)}
                    required
                    autoFocus={isEditMode}
                  />
                </div>

                {/* Average Purchase Price */}
                <div className="form-group">
                  <label className="form-label" htmlFor="price-input">Average Purchase Price ($)</label>
                  <input
                    id="price-input"
                    type="number"
                    step="any"
                    min="0"
                    className="trade-input"
                    placeholder="0.00"
                    value={modalPrice}
                    onChange={(e) => setModalPrice(e.target.value)}
                    required
                  />
                </div>

                {/* Estimation section */}
                {parseFloat(modalShares) > 0 && parseFloat(modalPrice) > 0 && (
                  <div className="trade-info-panel" style={{ marginTop: '5px' }}>
                    <div className="trade-info-row" style={{ fontWeight: '600' }}>
                      <span>Total Cost Basis</span>
                      <span className="trade-info-value">
                        ${(parseFloat(modalShares) * parseFloat(modalPrice)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    {marketStocks[modalSymbol.toUpperCase()] && (
                      <>
                        <div className="trade-info-row">
                          <span>Current Market Price</span>
                          <span className="trade-info-value">
                            ${marketStocks[modalSymbol.toUpperCase()].price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                        <div className="trade-info-row">
                          <span>Current Market Value</span>
                          <span className="trade-info-value">
                            ${(parseFloat(modalShares) * marketStocks[modalSymbol.toUpperCase()].price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Inline Validation Banner */}
                {validationError && (
                  <div className="error-banner">
                    <span>⚠️</span>
                    <span>{validationError}</span>
                  </div>
                )}

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={!!validationError}
                  className="submit-trade-btn buy-btn"
                >
                  {isEditMode ? 'Save Changes' : 'Add Asset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
