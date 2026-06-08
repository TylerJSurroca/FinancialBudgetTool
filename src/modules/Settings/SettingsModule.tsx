import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import './Settings.css';

export const SettingsModule: React.FC = () => {
  const {
    balance,
    transactions,
    budgetCategories,
    holdings,
    investmentTransactions,
    finnhubApiKey,
    theme,
    updateBalance,
    updateFinnhubApiKey,
    updateTheme,
    resetProfile,
    importProfile,
    user,
    signInWithGoogle,
    logout,
    isFirebaseConfigured,
  } = useApp();

  const [newBalance, setNewBalance] = useState<string>(balance.toString());
  const [apiKeyInput, setApiKeyInput] = useState<string>(finnhubApiKey);
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [testMsg, setTestMsg] = useState<string>('');

  // Cash Override Submit
  const handleBalanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(newBalance);
    if (isNaN(val) || val < 0) {
      alert('Please enter a valid cash balance amount.');
      return;
    }
    updateBalance(val);
    alert('Cash balance updated successfully.');
  };

  // Finnhub Key Save
  const handleKeySave = (e: React.FormEvent) => {
    e.preventDefault();
    updateFinnhubApiKey(apiKeyInput);
    alert('Finnhub API Key configuration saved.');
  };

  // Test Finnhub Connectivity
  const testConnection = async () => {
    if (!apiKeyInput.trim()) {
      setTestStatus('error');
      setTestMsg('API Key cannot be blank.');
      return;
    }
    setTestStatus('testing');
    setTestMsg('');
    try {
      const response = await fetch(`https://finnhub.io/api/v1/quote?symbol=AAPL&token=${apiKeyInput.trim()}`);
      if (response.ok) {
        const data = await response.json();
        if (data && data.c) {
          setTestStatus('success');
          setTestMsg(`Connected! Apple Inc. (AAPL) current price: $${data.c}`);
        } else {
          setTestStatus('error');
          setTestMsg('Invalid API Key response. Check code authorization.');
        }
      } else {
        setTestStatus('error');
        setTestMsg('Request failed. Verify network connectivity.');
      }
    } catch (err) {
      setTestStatus('error');
      setTestMsg('Network/CORS error. Please try again.');
    }
  };

  // Export state to JSON file
  const handleExport = () => {
    const stateData = {
      balance,
      transactions,
      budgetCategories,
      holdings,
      investmentTransactions,
      finnhubApiKey,
    };
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(stateData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', 'nexus_ledger_profile.json');
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Import state from JSON file
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], 'UTF-8');
      fileReader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          if (parsed && typeof parsed.balance === 'number') {
            importProfile(parsed);
            setNewBalance(parsed.balance.toString());
            setApiKeyInput(parsed.finnhubApiKey || '');
            alert('Profile loaded successfully!');
          } else {
            alert('Invalid profile data structure.');
          }
        } catch (err) {
          alert('Failed to read backup profile file.');
        }
      };
    }
  };

  const handleResetClick = () => {
    if (window.confirm('WARNING: Are you sure you want to reset your profile? This deletes all transaction history, stock holdings, and API configurations.')) {
      resetProfile();
      setNewBalance('0');
      setApiKeyInput('');
      setTestStatus('idle');
      setTestMsg('');
      alert('Data reset complete.');
    }
  };

  return (
    <div className="settings-container">
      <div className="settings-header">
        <h2 className="settings-title">Profile Settings</h2>
        <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0' }}>
          Customize cash flow balance, manage stock market API tokens, and backup local storage profiles.
        </p>
      </div>

      <div className="settings-grid">
        {/* Card: Google Account Cloud Sync */}
        <div className="glass-card settings-card" style={{ borderTop: '4px solid var(--primary-teal)' }}>
          <h3 className="card-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2a10 10 0 0 0-7.07 17.07A10 10 0 1 0 19.07 4.93 9.93 9.93 0 0 0 12 2zm0 18a8 8 0 1 1 5.66-13.66A8 8 0 0 1 12 20z"/>
              <path d="M12 6a4 4 0 1 0 4 4 4 4 0 0 0-4-4zm0 6a2 2 0 1 1 2-2 2 2 0 0 1-2 2zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
            </svg>
            Cloud Account Sync
          </h3>
          
          {!isFirebaseConfigured ? (
            <div className="connection-status-panel error" style={{ padding: '12px', borderRadius: '10px', fontSize: '13px' }}>
              <strong style={{ display: 'block', marginBottom: '6px' }}>⚠️ Cloud Sync is Unconfigured</strong>
              To enable secure cloud backups and Google sign-in:
              <ol style={{ paddingLeft: '20px', margin: '8px 0', lineHeight: '1.4' }}>
                <li>Create a project on the <a href="https://console.firebase.google.com/" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-blue)', textDecoration: 'underline' }}>Firebase Console</a>.</li>
                <li>Add a Web App to get your config parameters.</li>
                <li>Create a <code>.env</code> file in your project root using the templates in <code>.env.example</code>.</li>
                <li>Restart the development server.</li>
              </ol>
              Currently falling back to local storage browser cache.
            </div>
          ) : (
            <div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                Link your Google account to automatically store transaction logs, budgets, and stock holdings in Firestore.
              </p>
              {user ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(0, 200, 83, 0.08)', padding: '12px', borderRadius: '12px', border: '1px solid rgba(0, 200, 83, 0.15)' }}>
                    <img 
                      src={user.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`} 
                      alt="User photo" 
                      style={{ width: '40px', height: '40px', borderRadius: '50%', border: '1px solid var(--primary-teal)' }} 
                    />
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ fontWeight: '700', fontSize: '14px', color: 'var(--text-primary)' }}>{user.displayName || 'Google User'}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{user.email}</div>
                    </div>
                  </div>
                  <button className="btn-glossy btn-danger" onClick={logout} style={{ width: '100%' }}>
                    Disconnect Google Account
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <button 
                    type="button"
                    className="btn-glossy" 
                    onClick={signInWithGoogle} 
                    style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12.24 10.285V13.4h6.887C18.2 15.614 15.645 18 12.24 18c-3.86 0-7-3.14-7-7s3.14-7 7-7c1.7 0 3.3.6 4.6 1.8l2.4-2.4C17.3 1.6 14.9 1 12.24 1 6.58 1 2 5.58 2 11.24s4.58 10.24 10.24 10.24c5.79 0 10.24-4.06 10.24-10.24 0-.69-.08-1.35-.22-1.95H12.24z"/>
                    </svg>
                    Sign In with Google
                  </button>
                  <button 
                    type="button"
                    className="btn-glossy btn-guest" 
                    onClick={() => {
                      sessionStorage.removeItem('nl_skip_welcome');
                      window.location.reload();
                    }}
                    style={{ width: '100%', fontSize: '13px', padding: '10px 16px' }}
                  >
                    Exit Guest Mode
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Card 1: Available Liquidity direct override */}
        <div className="glass-card settings-card">
          <h3 className="card-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="4" width="20" height="16" rx="2" ry="2" />
              <line x1="12" y1="18" x2="12" y2="18.01" />
              <line x1="16" y1="18" x2="16" y2="18.01" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
            Adjust Liquid Balance
          </h3>
          <form onSubmit={handleBalanceSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="new-bal-input">Total Available Cash ($)</label>
              <input
                id="new-bal-input"
                type="number"
                step="0.01"
                min="0"
                className="input-glossy"
                value={newBalance}
                onChange={(e) => setNewBalance(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn-glossy">
              Save Cash Balance
            </button>
          </form>
        </div>

        {/* Card 2: API Config */}
        <div className="glass-card settings-card">
          <h3 className="card-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="2" width="20" height="8" rx="2" ry="2" />
              <rect x="2" y="14" width="20" height="8" rx="2" ry="2" />
              <line x1="6" y1="6" x2="6.01" y2="6" />
              <line x1="6" y1="18" x2="6.01" y2="18" />
            </svg>
            Finnhub Stock API Configuration
          </h3>
          <form onSubmit={handleKeySave}>
            <div className="form-group">
              <label className="form-label" htmlFor="api-key-input">Finnhub API Key (Token)</label>
              <input
                id="api-key-input"
                type="password"
                className="input-glossy"
                placeholder="Enter Finnhub Token Key"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
              />
              <span className="helper-text" style={{ fontSize: '11px', color: 'var(--text-light)', marginTop: '4px', display: 'block' }}>
                Create a free account on <a href="https://finnhub.io/" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-blue)' }}>Finnhub.io</a> to fetch real quotes.
              </span>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="submit" className="btn-glossy">
                Save Token
              </button>
              <button
                type="button"
                className="btn-glossy btn-green"
                onClick={testConnection}
              >
                Test Connection
              </button>
            </div>
          </form>

          {testStatus !== 'idle' && (
            <div className={`connection-status-panel ${testStatus}`} style={{ marginTop: '16px', padding: '12px', borderRadius: '10px', fontSize: '13px' }}>
              {testStatus === 'testing' && <span style={{ color: 'var(--text-secondary)' }}>⌛ Fetching Apple Quote...</span>}
              {testStatus === 'success' && <span style={{ color: '#00c853', fontWeight: '500' }}>{testMsg}</span>}
              {testStatus === 'error' && <span style={{ color: '#ff3b30', fontWeight: '500' }}>⚠️ {testMsg}</span>}
            </div>
          )}
        </div>

        {/* Card 3: Profile backup & management */}
        <div className="glass-card settings-card">
          <h3 className="card-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            Export & Import Profile Backups
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
            Download your profile state to local backups, or upload previously saved settings to reload your workspace.
          </p>
          <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
            <button className="btn-glossy" onClick={handleExport}>
              Export Profile
            </button>
            
            <label className="btn-glossy btn-green" style={{ cursor: 'pointer', margin: 0 }}>
              Import Profile
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                style={{ display: 'none' }}
              />
            </label>
          </div>
        </div>

        {/* Card: Theme Customization */}
        <div className="glass-card settings-card" style={{ borderTop: '4px solid var(--accent-blue)' }}>
          <h3 className="card-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 2v20" />
              <path d="M12 12h10" />
              <path d="M12 12v10" />
            </svg>
            Select Dashboard Theme
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
            Change the layout aesthetics, glass gradients, and visual elements.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
            <button 
              type="button"
              className={`theme-btn ${theme === 'light-aero' ? 'active' : ''}`}
              onClick={() => updateTheme('light-aero')}
              style={{ 
                padding: '10px', 
                borderRadius: '10px', 
                fontSize: '12px', 
                fontWeight: '600', 
                cursor: 'pointer', 
                border: '1px solid rgba(0,0,0,0.1)', 
                background: theme === 'light-aero' ? 'linear-gradient(to bottom, #dbeafe, #e0f2fe)' : 'rgba(255,255,255,0.4)',
                boxShadow: theme === 'light-aero' ? '0 0 8px rgba(0,168,232,0.3)' : 'none'
              }}
            >
              🫧 Light Aero
            </button>
            <button 
              type="button"
              className={`theme-btn ${theme === 'dark-aero' ? 'active' : ''}`}
              onClick={() => updateTheme('dark-aero')}
              style={{ 
                padding: '10px', 
                borderRadius: '10px', 
                fontSize: '12px', 
                fontWeight: '600', 
                cursor: 'pointer', 
                border: '1px solid rgba(255,255,255,0.1)', 
                background: theme === 'dark-aero' ? 'linear-gradient(to bottom, #0f172a, #1e293b)' : 'rgba(0,0,0,0.1)', 
                color: theme === 'dark-aero' ? '#fff' : 'var(--text-primary)',
                boxShadow: theme === 'dark-aero' ? '0 0 8px rgba(0,168,232,0.3)' : 'none'
              }}
            >
              🌌 Dark Aero
            </button>
            <button 
              type="button"
              className={`theme-btn ${theme === 'cyberpunk' ? 'active' : ''}`}
              onClick={() => updateTheme('cyberpunk')}
              style={{ 
                padding: '10px', 
                borderRadius: '10px', 
                fontSize: '12px', 
                fontWeight: '600', 
                cursor: 'pointer', 
                border: '1px solid #ff007f', 
                background: theme === 'cyberpunk' ? 'linear-gradient(to bottom, #06020c, #0d041c)' : 'rgba(0,0,0,0.2)', 
                color: theme === 'cyberpunk' ? '#00ffff' : 'var(--text-primary)',
                boxShadow: theme === 'cyberpunk' ? '0 0 8px rgba(255,0,127,0.3)' : 'none'
              }}
            >
              🧬 Cyberpunk
            </button>
          </div>
        </div>

        {/* Card 4: Administrative wipe */}
        <div className="glass-card settings-card admin-card" style={{ borderTop: '4px solid #ff3d00' }}>
          <h3 className="card-title" style={{ color: '#ff3d00' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
            Danger Zone
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
            Permanently erase all transaction data, custom categories, stock assets, and API key config. This cannot be undone.
          </p>
          <button className="btn-glossy btn-danger" onClick={handleResetClick}>
            Reset All Profile Data
          </button>
        </div>
      </div>
    </div>
  );
};
