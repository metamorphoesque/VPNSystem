import React, { useState, useEffect } from 'react';
import { Shield, User, Activity, Signal, Clock, MapPin, Globe, Power } from 'lucide-react';

const VPNDashboard = () => {
  const API_BASE = 'http://localhost:3000/api';
  
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [selectedServer, setSelectedServer] = useState(null);
  const [connectionProgress, setConnectionProgress] = useState(0);
  const [connectionTime, setConnectionTime] = useState(0);
  const [connectionId, setConnectionId] = useState(null);
  const [servers, setServers] = useState([]);
  const [userData, setUserData] = useState(null);
  const [stats, setStats] = useState({
    downloadSpeed: 0,
    uploadSpeed: 0,
    dataTransferred: 0
  });

  // Load user data and servers on mount
  useEffect(() => {
    const token = localStorage.getItem('vpn_token');
    if (!token) {
      window.location.href = '/';
      return;
    }

    const user = JSON.parse(localStorage.getItem('vpn_user'));
    setUserData({
      email: user.email,
      userId: user.userId,
      accountType: 'Premium',
      dataUsed: '45.2 GB',
      dataLimit: '100 GB',
      connectionCount: 127,
      lastLogin: '2 hours ago'
    });

    loadServers();
  }, []);

  const loadServers = async () => {
    try {
      const token = localStorage.getItem('vpn_token');
      const response = await fetch(`${API_BASE}/servers`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();
      
      // Transform backend data to match component format
      const formattedServers = data.servers.map(server => ({
        id: server.server_id,
        country: server.location,
        code: server.country_code,
        flag: getCountryFlag(server.country_code),
        load: Math.round(server.load_percentage),
        ping: Math.floor(Math.random() * 100) + 10, // Mock ping
        ipAddress: server.ip_address
      }));

      setServers(formattedServers);
    } catch (error) {
      console.error('Failed to load servers:', error);
      // Fallback to mock data
      setServers([
        { id: 1, country: 'United States', code: 'US', flag: '🇺🇸', load: 45, ping: 23, ipAddress: '203.0.113.1' },
        { id: 2, country: 'United Kingdom', code: 'GB', flag: '🇬🇧', load: 67, ping: 12, ipAddress: '203.0.113.2' },
        { id: 3, country: 'Germany', code: 'DE', flag: '🇩🇪', load: 34, ping: 18, ipAddress: '203.0.113.3' },
        { id: 4, country: 'Japan', code: 'JP', flag: '🇯🇵', load: 56, ping: 89, ipAddress: '203.0.113.4' },
        { id: 5, country: 'Canada', code: 'CA', flag: '🇨🇦', load: 23, ping: 34, ipAddress: '203.0.113.5' },
      ]);
    }
  };

  const getCountryFlag = (code) => {
    const flags = {
      'US': '🇺🇸', 'GB': '🇬🇧', 'UK': '🇬🇧', 'CA': '🇨🇦', 'DE': '🇩🇪', 
      'FR': '🇫🇷', 'JP': '🇯🇵', 'AU': '🇦🇺', 'SG': '🇸🇬', 'IN': '🇮🇳',
      'NL': '🇳🇱', 'SE': '🇸🇪', 'CH': '🇨🇭', 'ES': '🇪🇸', 'IT': '🇮🇹'
    };
    return flags[code] || '🌐';
  };

  // Connection animation
  useEffect(() => {
    let interval;
    if (isConnecting) {
      interval = setInterval(() => {
        setConnectionProgress(prev => {
          if (prev >= 100) {
            setIsConnecting(false);
            setIsConnected(true);
            return 100;
          }
          return prev + 5;
        });
      }, 100);
    }
    return () => clearInterval(interval);
  }, [isConnecting]);

  // Connection timer
  useEffect(() => {
    let interval;
    if (isConnected) {
      interval = setInterval(() => {
        setConnectionTime(prev => prev + 1);
      }, 1000);
    } else {
      setConnectionTime(0);
    }
    return () => clearInterval(interval);
  }, [isConnected]);

  // Stats simulation
  useEffect(() => {
    let interval;
    if (isConnected) {
      interval = setInterval(() => {
        setStats({
          downloadSpeed: (Math.random() * 50 + 10).toFixed(1),
          uploadSpeed: (Math.random() * 20 + 5).toFixed(1),
          dataTransferred: ((Date.now() - connectionTime * 1000) / 1000000).toFixed(2)
        });
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [isConnected, connectionTime]);

  const handleConnect = async () => {
    if (isConnected) {
      await disconnect();
    } else if (!isConnecting && selectedServer) {
      await connect();
    }
  };

  const connect = async () => {
    const token = localStorage.getItem('vpn_token');
    setIsConnecting(true);
    setConnectionProgress(0);

    try {
      const response = await fetch(`${API_BASE}/connect`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          serverId: selectedServer.id,
          protocol: 'wireguard'
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Connection failed');
      }

      setConnectionId(data.connectionId);
      // Animation will complete via useEffect
    } catch (error) {
      console.error('Connection error:', error);
      alert('Failed to connect: ' + error.message);
      setIsConnecting(false);
      setConnectionProgress(0);
    }
  };

  const disconnect = async () => {
    const token = localStorage.getItem('vpn_token');

    try {
      await fetch(`${API_BASE}/disconnect`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ connectionId })
      });

      setIsConnected(false);
      setConnectionProgress(0);
      setConnectionId(null);
    } catch (error) {
      console.error('Disconnect error:', error);
    }
  };

  const formatTime = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getLoadColor = (load) => {
    if (load < 40) return 'text-green-400';
    if (load < 70) return 'text-yellow-400';
    return 'text-red-400';
  };

  const handleLogout = () => {
    if (isConnected) {
      disconnect();
    }
    localStorage.clear();
    window.location.href = '/';
  };

  if (!userData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 flex items-center justify-center">
        <div className="text-gray-400">Loading...</div>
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
            <h1 className="text-xl font-bold">SecureVPN</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 rounded-lg">
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400 animate-pulse' : 'bg-gray-600'}`} />
              <span className="text-sm">{isConnected ? 'Connected' : 'Disconnected'}</span>
            </div>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="flex h-[calc(100vh-73px)]">
        {/* Left Sidebar - Server List */}
        <aside className="w-80 border-r border-gray-800 bg-gray-900/30 backdrop-blur-sm overflow-y-auto">
          <div className="p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Globe className="w-5 h-5 text-green-400" />
              Available Servers
            </h2>
            <div className="space-y-2">
              {servers.map(server => (
                <button
                  key={server.id}
                  onClick={() => !isConnected && !isConnecting && setSelectedServer(server)}
                  disabled={isConnected || isConnecting}
                  className={`w-full p-4 rounded-xl border transition-all duration-300 ${
                    selectedServer?.id === server.id
                      ? 'bg-green-500/10 border-green-500/50 shadow-lg shadow-green-500/20'
                      : 'bg-gray-800/50 border-gray-700 hover:border-gray-600 hover:bg-gray-800/70'
                  } ${(isConnected || isConnecting) ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{server.flag}</span>
                      <div className="text-left">
                        <div className="font-medium">{server.country}</div>
                        <div className="text-xs text-gray-400">{server.code}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-gray-400">Ping</div>
                      <div className="text-sm font-medium text-green-400">{server.ping}ms</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-400">Load</span>
                    <span className={`font-medium ${getLoadColor(server.load)}`}>{server.load}%</span>
                  </div>
                  <div className="mt-2 w-full bg-gray-700 rounded-full h-1.5">
                    <div 
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        server.load < 40 ? 'bg-green-400' : server.load < 70 ? 'bg-yellow-400' : 'bg-red-400'
                      }`}
                      style={{ width: `${server.load}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Content - Connection Button */}
        <main className="flex-1 flex flex-col items-center justify-center p-8 relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-green-500/5 rounded-full blur-3xl" />
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-green-500/5 rounded-full blur-3xl" />
          </div>

          <div className="relative z-10 text-center">
            {/* Connection Status */}
            <div className="mb-8">
              {selectedServer && (
                <div className="flex items-center justify-center gap-2 text-gray-400 mb-2">
                  <MapPin className="w-4 h-4" />
                  <span className="text-sm">
                    {isConnected ? 'Connected to' : 'Selected'}: {selectedServer.country}
                  </span>
                </div>
              )}
              <h2 className="text-4xl font-bold mb-2">
                {isConnected ? 'Your connection is secure' : isConnecting ? 'Establishing connection...' : 'Select a server to connect'}
              </h2>
              {isConnected && (
                <div className="flex items-center justify-center gap-2 text-green-400">
                  <Clock className="w-4 h-4" />
                  <span className="text-sm font-mono">{formatTime(connectionTime)}</span>
                </div>
              )}
            </div>

            {/* Connection Button with Ring */}
            <div className="relative inline-flex items-center justify-center mb-8">
              {/* Animated Ring */}
              <svg className="absolute w-72 h-72 -rotate-90" viewBox="0 0 200 200">
                {/* Background ring */}
                <circle
                  cx="100"
                  cy="100"
                  r="90"
                  stroke="currentColor"
                  strokeWidth="2"
                  fill="none"
                  className="text-gray-800"
                />
                {/* Progress ring */}
                {(isConnecting || isConnected) && (
                  <circle
                    cx="100"
                    cy="100"
                    r="90"
                    stroke="currentColor"
                    strokeWidth="3"
                    fill="none"
                    strokeDasharray={`${2 * Math.PI * 90}`}
                    strokeDashoffset={`${2 * Math.PI * 90 * (1 - (isConnected ? 1 : connectionProgress / 100))}`}
                    className={`transition-all duration-300 ${isConnected ? 'text-green-400' : 'text-green-500/50'}`}
                    strokeLinecap="round"
                  />
                )}
              </svg>

              {/* Connection Button */}
              <button
                onClick={handleConnect}
                disabled={!selectedServer || isConnecting}
                className={`relative w-48 h-48 rounded-full transition-all duration-300 flex items-center justify-center ${
                  isConnected
                    ? 'bg-gradient-to-br from-green-500 to-green-600 shadow-2xl shadow-green-500/50 hover:shadow-green-500/70'
                    : selectedServer
                    ? 'bg-gradient-to-br from-gray-800 to-gray-900 hover:from-gray-700 hover:to-gray-800 shadow-2xl shadow-gray-900/50'
                    : 'bg-gradient-to-br from-gray-800 to-gray-900 opacity-50 cursor-not-allowed'
                } border-4 ${isConnected ? 'border-green-400' : 'border-gray-700'}`}
              >
                <div className="text-center">
                  {isConnecting ? (
                    <>
                      <Signal className="w-12 h-12 mx-auto mb-2 animate-pulse" />
                      <div className="text-lg font-bold">{Math.round(connectionProgress)}%</div>
                    </>
                  ) : (
                    <>
                      <Power className="w-12 h-12 mx-auto mb-2" />
                      <div className="text-lg font-bold">{isConnected ? 'Disconnect' : 'Connect'}</div>
                    </>
                  )}
                </div>
              </button>
            </div>

            {/* Connection Stats */}
            {isConnected && (
              <div className="flex items-center justify-center gap-8 text-sm">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-green-400" />
                  <div>
                    <div className="text-gray-400">Download</div>
                    <div className="font-mono font-bold text-green-400">{stats.downloadSpeed} MB/s</div>
                  </div>
                </div>
                <div className="w-px h-8 bg-gray-800" />
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-green-400 rotate-180" />
                  <div>
                    <div className="text-gray-400">Upload</div>
                    <div className="font-mono font-bold text-green-400">{stats.uploadSpeed} MB/s</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Right Sidebar - User Info */}
        <aside className="w-80 border-l border-gray-800 bg-gray-900/30 backdrop-blur-sm overflow-y-auto">
          <div className="p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-green-400" />
              Account Details
            </h2>
            
            <div className="space-y-4">
              {/* User Profile */}
              <div className="p-4 bg-gray-800/50 rounded-xl border border-gray-700">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center font-bold text-lg">
                    {userData.email.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{userData.email}</div>
                    <div className="text-xs text-gray-400">ID: {userData.userId}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-400">Plan</span>
                  <span className="px-2 py-1 bg-green-500/10 text-green-400 rounded-md font-medium">
                    {userData.accountType}
                  </span>
                </div>
              </div>

              {/* Data Usage */}
              <div className="p-4 bg-gray-800/50 rounded-xl border border-gray-700">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-400">Data Usage</span>
                  <span className="text-sm font-medium">{userData.dataUsed} / {userData.dataLimit}</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-green-400 to-green-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: '45%' }}
                  />
                </div>
              </div>

              {/* Statistics */}
              <div className="p-4 bg-gray-800/50 rounded-xl border border-gray-700 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-400">Total Connections</span>
                  <span className="text-sm font-medium">{userData.connectionCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-400">Last Login</span>
                  <span className="text-sm font-medium">{userData.lastLogin}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-400">Protocol</span>
                  <span className="text-sm font-medium text-green-400">WireGuard</span>
                </div>
              </div>

              {/* IP Information */}
              {isConnected && selectedServer && (
                <div className="p-4 bg-gradient-to-br from-green-500/10 to-green-600/10 rounded-xl border border-green-500/30">
                  <div className="text-sm font-semibold mb-2 text-green-400">Connection Details</div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Virtual IP</span>
                      <span className="font-mono">10.8.0.142</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Server IP</span>
                      <span className="font-mono">{selectedServer.ipAddress}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Encryption</span>
                      <span>AES-256-GCM</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Quick Actions */}
              <div className="pt-4 space-y-2">
                <button className="w-full px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm transition-colors duration-200">
                  Settings
                </button>
                <button className="w-full px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm transition-colors duration-200">
                  Connection History
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default VPNDashboard;