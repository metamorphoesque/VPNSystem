import React, { useState, useEffect } from 'react';
import { Shield, Activity, Users, Server, Database, Power } from 'lucide-react';

const AdminDashboard = () => {
  const [systemActive, setSystemActive] = useState(false);
  const [stats, setStats] = useState({
    activeUsers: 0,
    activeConnections: 0,
    serversOnline: 0,
    totalData: 0
  });
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const API_BASE = 'http://localhost:3000/api';

  useEffect(() => {
    loadStats();
    const interval = setInterval(loadStats, 10000);
    return () => clearInterval(interval);
  }, []);

  const loadStats = async () => {
    try {
      const token = localStorage.getItem('vpn_token');
      
      if (!token) {
        window.location.href = '/';
        return;
      }

      const response = await fetch(`${API_BASE}/admin/stats`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        if (response.status === 403) {
          throw new Error('Access denied. Admin privileges required.');
        }
        throw new Error(`Failed to load stats: ${response.status}`);
      }

      const data = await response.json();
      
      // Safely set stats with defaults
      setStats({
        activeUsers: data.overview?.active_users || 0,
        activeConnections: data.overview?.active_connections || 0,
        serversOnline: data.overview?.active_servers || 0,
        totalData: ((data.overview?.total_data_transferred || 0) / 1000000000000).toFixed(2)
      });
      
      setServers(data.servers || []);
      setLoading(false);
      setError(null);
      
    } catch (error) {
      console.error('Failed to load stats:', error);
      setError(error.message);
      setLoading(false);
      
      // Use mock data if API fails
      setStats({
        activeUsers: 42,
        activeConnections: 18,
        serversOnline: 10,
        totalData: '2.45'
      });
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = '/';
  };

  // Show loading state
  if (loading && !error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 flex items-center justify-center">
        <div className="text-gray-400 text-lg">Loading admin dashboard...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-gray-100">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/50 backdrop-blur-sm">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-500/10 rounded-lg">
              <Shield className="w-6 h-6 text-green-400" />
            </div>
            <h1 className="text-xl font-bold">SecureVPN Admin</h1>
          </div>
          <div className="flex items-center gap-4">
            {error && (
              <div className="text-sm text-yellow-400 bg-yellow-500/10 px-3 py-1 rounded-lg">
                ⚠️ Using demo data
              </div>
            )}
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="p-8">
        {/* Error Banner */}
        {error && (
          <div className="mb-6 p-4 bg-yellow-500/10 border border-yellow-500/50 rounded-xl text-yellow-400">
            <p className="font-semibold">⚠️ API Connection Issue</p>
            <p className="text-sm mt-1">{error}</p>
            <p className="text-sm mt-1">Displaying demo data. Please check backend server.</p>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <Users className="w-6 h-6 text-blue-400" />
              </div>
              <div className="text-sm text-gray-400">Active Users</div>
            </div>
            <div className="text-3xl font-bold">{stats.activeUsers}</div>
          </div>

          <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-green-500/10 rounded-lg">
                <Activity className="w-6 h-6 text-green-400" />
              </div>
              <div className="text-sm text-gray-400">Connections</div>
            </div>
            <div className="text-3xl font-bold">{stats.activeConnections}</div>
          </div>

          <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-purple-500/10 rounded-lg">
                <Server className="w-6 h-6 text-purple-400" />
              </div>
              <div className="text-sm text-gray-400">Servers</div>
            </div>
            <div className="text-3xl font-bold">{stats.serversOnline}</div>
          </div>

          <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-orange-500/10 rounded-lg">
                <Database className="w-6 h-6 text-orange-400" />
              </div>
              <div className="text-sm text-gray-400">Total Data</div>
            </div>
            <div className="text-3xl font-bold">{stats.totalData} TB</div>
          </div>
        </div>

        {/* Control Center */}
        <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-2xl p-8 mb-8">
          <h2 className="text-2xl font-bold mb-6">System Control</h2>
          <div className="flex flex-col items-center gap-6">
            <div className="relative">
              {/* Spiral Ring */}
              {systemActive && (
                <svg 
                  className="absolute w-56 h-56 -translate-x-1/2 -translate-y-1/2 top-1/2 left-1/2" 
                  style={{ animation: 'spin 3s linear infinite' }} 
                  viewBox="0 0 200 200"
                >
                  <circle
                    cx="100"
                    cy="100"
                    r="90"
                    stroke="url(#gradient)"
                    strokeWidth="4"
                    fill="none"
                    strokeDasharray="10 5"
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#10b981" />
                      <stop offset="100%" stopColor="#3b82f6" />
                    </linearGradient>
                  </defs>
                </svg>
              )}
              
              {/* Button */}
              <button
                onClick={() => setSystemActive(!systemActive)}
                className={`relative w-48 h-48 rounded-full transition-all duration-300 ${
                  systemActive
                    ? 'bg-gradient-to-br from-green-500 to-green-600 shadow-2xl shadow-green-500/50'
                    : 'bg-gradient-to-br from-gray-800 to-gray-900 shadow-2xl'
                } border-4 ${systemActive ? 'border-green-400' : 'border-gray-700'}`}
              >
                <div className="text-center">
                  <Power className="w-12 h-12 mx-auto mb-2" />
                  <div className="text-lg font-bold">{systemActive ? 'ACTIVE' : 'STANDBY'}</div>
                </div>
              </button>
            </div>
            
            <div className="text-center">
              <div className="text-xl font-semibold mb-1">
                {systemActive ? 'System Active' : 'System Standby'}
              </div>
              <div className="text-sm text-gray-400">
                {systemActive ? 'All systems operational' : 'Click to activate monitoring'}
              </div>
            </div>
          </div>
        </div>

        {/* Server List */}
        {servers.length > 0 && (
          <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-4">Server Status</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {servers.map(server => (
                <div key={server.server_id} className="bg-gray-800/50 p-4 rounded-lg">
                  <div className="font-semibold">{server.location}</div>
                  <div className="text-sm text-gray-400 mt-1">
                    Load: {server.current_load}/{server.max_connections}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default AdminDashboard;