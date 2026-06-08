import React from 'react';
import { useApp } from '../context/AppContext';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const { balance, user, signInWithGoogle, logout, isFirebaseConfigured } = useApp();

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'transactions', label: 'Transactions', icon: '💸' },
    { id: 'budget', label: 'Budget Planner', icon: '🌱' },
    { id: 'stocks', label: 'Stock Market', icon: '📈' },
    { id: 'settings', label: 'Settings', icon: '⚙️' },
  ];

  return (
    <aside className="sidebar-container">
      <div className="sidebar-logo-area">
        <div className="logo-orb-wrapper">
          <div className="logo-orb">
            <div className="logo-orb-reflection"></div>
          </div>
          <span className="logo-text">Nexus Ledger</span>
        </div>
        <div className="status-badge">
          <span className="status-dot"></span>
          Live Sync Active
        </div>
      </div>

      {/* User profile card */}
      <div className="sidebar-profile-card">
        {user ? (
          <div className="profile-layout">
            <img 
              src={user.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`} 
              alt="Avatar" 
              className="profile-avatar" 
            />
            <div className="profile-details">
              <span className="profile-name" title={user.displayName || 'Google User'}>
                {user.displayName || 'Google User'}
              </span>
              <span className="profile-role">Cloud Sync Active</span>
            </div>
            <button className="profile-logout-btn" onClick={logout} title="Sign Out">
              🚪
            </button>
          </div>
        ) : (
          <div className="profile-layout">
            <div className="profile-avatar guest">👤</div>
            <div className="profile-details">
              <span className="profile-name">Guest Profile</span>
              <span className="profile-role">Local Storage Mode</span>
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              {isFirebaseConfigured && (
                <button className="profile-login-btn" onClick={signInWithGoogle} title="Log In with Google">
                  🔑
                </button>
              )}
              <button 
                className="profile-logout-btn" 
                onClick={() => {
                  sessionStorage.removeItem('nl_skip_welcome');
                  window.location.reload();
                }} 
                title="Exit Guest Mode"
              >
                🚪
              </button>
            </div>
          </div>
        )}
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
            onClick={() => setActiveTab(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-footer-card glass-card">
        <div className="footer-card-glow"></div>
        <span className="footer-label">Available Balance</span>
        <div className="footer-balance">
          ${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
        <div className="balance-indicator-bar">
          <div className="balance-indicator-fill" style={{ width: '75%' }}></div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
