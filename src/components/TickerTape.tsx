import React from 'react';
import { useApp } from '../context/AppContext';

export const TickerTape: React.FC = () => {
  const { marketStocks } = useApp();
  const stocksList = Object.values(marketStocks);

  // Duplicate list to ensure seamless infinite looping scroll
  const doubledStocks = [...stocksList, ...stocksList, ...stocksList];

  return (
    <div className="ticker-tape-container">
      <div className="ticker-tape-track">
        {doubledStocks.map((stock, index) => {
          const isPositive = stock.change >= 0;
          return (
            <div className="ticker-item" key={`${stock.symbol}-${index}`}>
              <span className="ticker-symbol">{stock.symbol}</span>
              <span className="ticker-price">${stock.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              <span className={`ticker-change ${isPositive ? 'positive' : 'negative'}`}>
                {isPositive ? '▲' : '▼'} {Math.abs(stock.changePercent)}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TickerTape;
