import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import {
  LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, Area, AreaChart
} from 'recharts';
import axios from 'axios';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const LocationDashboard = () => {
  // ==================== STATE ====================
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    online: 0,
    offline: 0,
    today: 0,
    updates: 0
  });
  const [connected, setConnected] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [activityFeed, setActivityFeed] = useState([]);
  const [activityData, setActivityData] = useState([]);

  // ==================== SOCKET SETUP ====================
  useEffect(() => {
    const socket = io('http://localhost:5000');

    socket.on('connect', () => {
      setConnected(true);
      addActivity('📡 Dashboard connected to server');
    });

    socket.on('disconnect', () => {
      setConnected(false);
      addActivity('⚠️ Disconnected from server');
    });

    socket.on('location-update', (data) => {
      addActivity(`📍 ${data.name || 'User'} updated location`);
      // Immediately update status to online when location received
      setUsers(prevUsers =>
        prevUsers.map(user =>
          user.Id === data.userId
            ? { ...user, status: 'online', lastUpdate: new Date().toISOString() }
            : user
        )
      );
      fetchUsers(); // Still fetch to get complete data
    });

    socket.on('user-offline', (data) => {
      // Instant offline when app closes
      addActivity(`⚪ ${data.name || 'User'} went offline`);

      // Immediately update the user to offline
      setUsers(prevUsers =>
        prevUsers.map(user =>
          user.Id === data.userId
            ? { ...user, status: 'offline' }
            : user
        )
      );

      // Update stats
      setTimeout(() => {
        fetchUsers(); // Refresh data
      }, 500);
    });

    socket.on('user-location', (data) => {
      addActivity(`🟢 ${data.name} is now online`);
      fetchUsers();
    });

    return () => socket.disconnect();
  }, []);

  // ==================== ONLINE/OFFLINE STATUS UPDATE ====================
  useEffect(() => {
    const updateStatuses = setInterval(() => {
      const now = new Date();
      let statusChanged = false;
      const updatedUsers = [...users];

      updatedUsers.forEach((user, index) => {
        let newStatus = user.status;

        // Check if user has valid lastUpdate
        if (user.lastUpdate && user.lastUpdate !== 'Never' && user.lastUpdate !== null) {
          const lastUpdate = new Date(user.lastUpdate);

          // Check if date is valid
          if (isNaN(lastUpdate.getTime())) {
            newStatus = 'offline';
          } else {
            const diffMinutes = (now - lastUpdate) / (1000 * 60);

            // SIMPLE: Online for first 0.1 minutes (6 seconds), then offline
            if (diffMinutes <= 1) {
              newStatus = 'online';
            } else {
              newStatus = 'offline';
            }
          }
        } else {
          // No lastUpdate = offline
          newStatus = 'offline';
        }

        // Only update if status actually changed
        if (newStatus !== user.status) {
          statusChanged = true;
          console.log(`Status changed for ${user.Name}: ${user.status} -> ${newStatus}`); // Debug log

          // Add activity feed message
          if (newStatus === 'online') {
            addActivity(`🟢 ${user.Name || 'User'} is now online`);
          } else if (newStatus === 'offline') {
            addActivity(`⚪ ${user.Name || 'User'} is now offline`);
          }

          updatedUsers[index] = { ...user, status: newStatus };
        }
      });

      if (statusChanged) {
        setUsers(updatedUsers);
        updateStats(updatedUsers);
      }
    }, 2000); // Check every 2 seconds

    return () => clearInterval(updateStatuses);
  }, []); // Changed from [users] to empty array

  // ==================== FETCH USERS ====================
  useEffect(() => {
    fetchUsers();
    const interval = setInterval(fetchUsers, 2000);
    return () => clearInterval(interval);
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/location/get_users_with_locations');
      console.log(response.data.data)
      if (response.data.status) {
        const now = new Date();
        const usersWithStatus = response.data.data.map(user => {
          if (user.lastUpdate && user.lastUpdate !== 'Never' && user.lastUpdate !== null) {
            const lastUpdate = new Date(user.lastUpdate);

            if (isNaN(lastUpdate.getTime())) {
              return { ...user, status: 'offline' };
            }

            const diffMinutes = (now - lastUpdate) / (1000 * 60);

            // SIMPLE: Online if updated in last 5 minutes, else offline
            if (diffMinutes <= 1) return { ...user, status: 'online' };
            else return { ...user, status: 'offline' };
          }
          return { ...user, status: 'offline' };
        });

        setUsers(usersWithStatus);
        updateStats(usersWithStatus);
        generateActivityData();
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  // ==================== FILTER USERS ====================
  useEffect(() => {
    const filtered = users.filter(user =>
      user.Name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.Phone?.includes(searchTerm)
    );
    setFilteredUsers(filtered);
  }, [users, searchTerm]);

  // ==================== UPDATE STATS ====================
  const updateStats = (userData) => {
    const online = userData.filter(u => u.status === 'online').length;
    const offline = userData.filter(u => u.status === 'offline' || !u.currentLocation).length;
    const today = userData.filter(u => {
      if (!u.lastUpdate) return false;
      return new Date(u.lastUpdate).toDateString() === new Date().toDateString();
    }).length;
    const updates = userData.reduce((sum, u) => sum + (u.updateCount || 0), 0);

    setStats({
      total: userData.length,
      online,
      offline,
      today,
      updates
    });
  };

  // ==================== GENERATE ACTIVITY DATA ====================
  const generateActivityData = () => {
    const hours = Array.from({ length: 12 }, (_, i) => {
      const d = new Date();
      d.setHours(d.getHours() - i);
      return d.getHours() + ':00';
    }).reverse();

    const data = hours.map(hour => ({
      time: hour,
      updates: Math.floor(Math.random() * 15)
    }));

    setActivityData(data);
  };

  // ==================== ADD ACTIVITY ====================
  const addActivity = (message) => {
    setActivityFeed(prev => {
      const newFeed = [
        {
          id: Date.now(),
          message,
          time: new Date().toISOString()
        },
        ...prev
      ].slice(0, 10);
      console.log('Activity added:', message); // Debug log
      return newFeed;
    });
  };

  // ==================== GET TIME AGO ====================
  const getTimeAgo = (timestamp) => {
    const now = new Date();
    const past = new Date(timestamp);
    const diff = Math.floor((now - past) / 1000);

    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;
    return `${Math.floor(diff / 86400)} days ago`;
  };

  // ==================== GET STATUS COLOR ====================
  const getStatusColor = (status) => {
    if (!status) return '#9E9E9E';
    switch (status.toLowerCase()) {
      case 'online': return '#4CAF50';
      case 'offline': return '#9E9E9E';
      default: return '#9E9E9E';
    }
  };

  const getStatusBg = (status) => {
    if (!status) return 'rgba(158, 158, 158, 0.1)';
    switch (status.toLowerCase()) {
      case 'online': return 'rgba(76, 175, 80, 0.1)';
      case 'offline': return 'rgba(158, 158, 158, 0.1)';
      default: return 'rgba(158, 158, 158, 0.1)';
    }
  };

  // ==================== STYLES ====================
  const styles = {
    container: {
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '20px',
      fontFamily: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif'
    },
    dashboard: {
      maxWidth: '1400px',
      margin: '0 auto'
    },
    header: {
      background: 'white',
      borderRadius: '20px',
      padding: '25px 30px',
      marginBottom: '25px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      animation: 'slideDown 0.5s ease'
    },
    headerLeft: {
      display: 'flex',
      alignItems: 'center',
      gap: '15px'
    },
    title: {
      fontSize: '28px',
      margin: 0,
      background: 'linear-gradient(135deg, #667eea, #764ba2)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent'
    },
    liveBadge: {
      background: 'linear-gradient(135deg, #ff6b6b, #ee5253)',
      color: 'white',
      padding: '5px 15px',
      borderRadius: '50px',
      fontSize: '14px',
      fontWeight: 600,
      display: 'flex',
      alignItems: 'center',
      gap: '5px',
      animation: 'pulse 2s infinite'
    },
    connectionStatus: {
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      padding: '8px 20px',
      background: '#f8f9fa',
      borderRadius: '50px'
    },
    statusDot: {
      width: '12px',
      height: '12px',
      borderRadius: '50%',
      background: connected ? '#4CAF50' : '#f44336',
      boxShadow: connected ? '0 0 10px #4CAF50' : '0 0 10px #f44336',
      animation: connected ? 'blink 1.5s infinite' : 'none'
    },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
      gap: '20px',
      marginBottom: '25px'
    },
    statCard: {
      background: 'white',
      borderRadius: '20px',
      padding: '25px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      transition: 'transform 0.3s, box-shadow 0.3s',
      cursor: 'pointer',
      animation: 'fadeInUp 0.5s ease'
    },
    statInfo: {
      flex: 1
    },
    statLabel: {
      color: '#666',
      fontSize: '14px',
      fontWeight: 500,
      marginBottom: '10px'
    },
    statNumber: {
      fontSize: '36px',
      fontWeight: 700,
      color: '#333'
    },
    statIcon: {
      width: '60px',
      height: '60px',
      borderRadius: '15px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '30px',
      color: 'white'
    },
    chartsRow: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '20px',
      marginBottom: '25px'
    },
    chartCard: {
      background: 'white',
      borderRadius: '20px',
      padding: '20px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
      animation: 'fadeInUp 0.6s ease'
    },
    chartTitle: {
      color: '#333',
      marginBottom: '15px',
      fontSize: '18px',
      display: 'flex',
      alignItems: 'center',
      gap: '10px'
    },
    chartContainer: {
      height: '200px'
    },
    usersCard: {
      background: 'white',
      borderRadius: '20px',
      padding: '25px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
      animation: 'fadeInUp 0.7s ease',
      marginBottom: '25px'
    },
    cardHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '20px'
    },
    cardTitle: {
      fontSize: '22px',
      color: '#333',
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      margin: 0
    },
    searchBox: {
      display: 'flex',
      alignItems: 'center',
      background: '#f5f5f5',
      borderRadius: '50px',
      padding: '5px 20px',
      gap: '10px'
    },
    searchInput: {
      border: 'none',
      background: 'none',
      outline: 'none',
      padding: '10px 0',
      width: '250px',
      fontSize: '14px'
    },
    tableContainer: {
      overflowX: 'auto'
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse'
    },
    th: {
      textAlign: 'left',
      padding: '15px 10px',
      color: '#666',
      fontWeight: 600,
      fontSize: '14px',
      borderBottom: '2px solid #f0f0f0'
    },
    td: {
      padding: '15px 10px',
      borderBottom: '1px solid #f0f0f0'
    },
    userInfo: {
      display: 'flex',
      alignItems: 'center',
      gap: '12px'
    },
    userAvatar: {
      width: '40px',
      height: '40px',
      borderRadius: '50%',
      background: 'linear-gradient(135deg, #667eea, #764ba2)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'white',
      fontWeight: 600,
      fontSize: '18px'
    },
    userDetails: {
      display: 'flex',
      flexDirection: 'column'
    },
    userName: {
      color: '#333',
      marginBottom: '4px',
      fontWeight: 600
    },
    userPhone: {
      color: '#999',
      fontSize: '12px'
    },
    statusBadge: (status) => ({
      padding: '5px 12px',
      borderRadius: '50px',
      fontSize: '12px',
      fontWeight: 600,
      display: 'inline-flex',
      alignItems: 'center',
      gap: '5px',
      background: getStatusBg(status),
      color: getStatusColor(status)
    }),
    coordinates: {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#666'
    },
    timeAgo: {
      fontSize: '12px',
      color: '#999'
    },
    actionBtn: {
      padding: '8px 15px',
      border: 'none',
      borderRadius: '50px',
      cursor: 'pointer',
      fontSize: '12px',
      fontWeight: 600,
      display: 'inline-flex',
      alignItems: 'center',
      gap: '5px',
      background: 'linear-gradient(135deg, #667eea, #764ba2)',
      color: 'white',
      transition: 'all 0.3s'
    },
    activityCard: {
      background: 'white',
      borderRadius: '20px',
      padding: '25px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
      animation: 'fadeInUp 0.8s ease'
    },
    timeline: {
      marginTop: '20px',
      maxHeight: '200px',
      overflowY: 'auto'
    },
    timelineItem: {
      display: 'flex',
      alignItems: 'center',
      gap: '15px',
      padding: '10px 0',
      borderBottom: '1px solid #f0f0f0',
      animation: 'slideInRight 0.3s ease'
    },
    timelineDot: {
      width: '10px',
      height: '10px',
      borderRadius: '50%',
      background: '#4CAF50'
    },
    timelineContent: {
      flex: 1
    },
    timelineTitle: {
      fontWeight: 600,
      color: '#333',
      marginBottom: '4px'
    },
    timelineTime: {
      fontSize: '11px',
      color: '#999'
    },
    modal: {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 1000,
      animation: 'fadeIn 0.3s ease'
    },
    modalContent: {
      background: 'white',
      borderRadius: '20px',
      padding: '30px',
      width: '90%',
      maxWidth: '500px',
      animation: 'slideUp 0.3s ease'
    },
    modalHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '20px'
    },
    modalTitle: {
      color: '#333',
      margin: 0
    },
    closeBtn: {
      background: 'none',
      border: 'none',
      fontSize: '24px',
      cursor: 'pointer',
      color: '#999'
    },
    mapLink: {
      background: 'linear-gradient(135deg, #667eea, #764ba2)',
      color: 'white',
      textDecoration: 'none',
      padding: '12px 25px',
      borderRadius: '50px',
      display: 'inline-flex',
      alignItems: 'center',
      gap: '10px',
      marginTop: '15px',
      border: 'none',
      cursor: 'pointer'
    }
  };

  // Chart colors - NOW ONLY 2 COLORS
  const COLORS = ['#4CAF50', '#9E9E9E'];

  // ==================== RENDER ====================
  return (
    <div style={styles.container}>
      <style>{`
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(30px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse {
          0% { transform: scale(1); }
          50% { transform: scale(1.05); }
          100% { transform: scale(1); }
        }
        @keyframes blink {
          0% { opacity: 1; }
          50% { opacity: 0.5; }
          100% { opacity: 1; }
        }
        .leaflet-container {
          width: 100%;
          height: 100%;
          border-radius: 10px;
        }
      `}</style>

      <div style={styles.dashboard}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerLeft}>
            <h1 style={styles.title}>
              <i className="fas fa-map-marker-alt"></i> Live Location Tracker
            </h1>
            <div style={styles.liveBadge}>
              <i className="fas fa-circle"></i> LIVE
            </div>
          </div>
          <div style={styles.connectionStatus}>
            <span style={styles.statusDot}></span>
            <span>{connected ? 'Connected' : 'Disconnected'}</span>
          </div>
        </div>

        {/* Stats Cards */}
        <div style={styles.statsGrid}>
          {[
            { label: 'Total Users', value: stats.total, icon: 'users', color: '#667eea' },
            { label: 'Online Now', value: stats.online, icon: 'circle', color: '#4CAF50' },
            { label: 'Offline', value: stats.offline, icon: 'power-off', color: '#9E9E9E' },
            { label: 'Locations Today', value: stats.today, icon: 'history', color: '#ff6b6b' },
            { label: 'Total Updates', value: stats.updates, icon: 'sync', color: '#f39c12' }
          ].map((stat, index) => (
            <div key={index} style={styles.statCard}>
              <div style={styles.statInfo}>
                <div style={styles.statLabel}>{stat.label}</div>
                <div style={styles.statNumber}>{stat.value}</div>
              </div>
              <div style={{ ...styles.statIcon, background: stat.color }}>
                <i className={`fas fa-${stat.icon}`}></i>
              </div>
            </div>
          ))}
        </div>

        {/* Charts Row */}
        <div style={styles.chartsRow}>
          <div style={styles.chartCard}>
            <h3 style={styles.chartTitle}>
              <i className="fas fa-chart-pie" style={{ color: '#667eea' }}></i> Device Status
            </h3>
            <div style={styles.chartContainer}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Online', value: stats.online },
                      { name: 'Offline', value: stats.offline }
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    fill="#8884d8"
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {[0, 1].map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={styles.chartCard}>
            <h3 style={styles.chartTitle}>
              <i className="fas fa-chart-line" style={{ color: '#667eea' }}></i> Activity Timeline
            </h3>
            <div style={styles.chartContainer}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activityData}>
                  <defs>
                    <linearGradient id="colorUpdates" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#667eea" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#667eea" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="time" />
                  <YAxis />
                  <CartesianGrid strokeDasharray="3 3" />
                  <Tooltip />
                  <Area type="monotone" dataKey="updates" stroke="#667eea" fillOpacity={1} fill="url(#colorUpdates)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div style={styles.usersCard}>
          <div style={styles.cardHeader}>
            <h2 style={styles.cardTitle}>
              <i className="fas fa-users"></i> Users ({filteredUsers.length})
            </h2>
            <div style={styles.searchBox}>
              <i className="fas fa-search"></i>
              <input
                type="text"
                placeholder="Search users..."
                style={styles.searchInput}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div style={styles.tableContainer}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>User</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Location</th>
                  <th style={styles.th}>Last Update</th>
                  <th style={styles.th}>Updates</th>
                  <th style={styles.th}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.Id}>
                    <td style={styles.td}>
                      <div style={styles.userInfo}>
                        <div style={styles.userAvatar}>
                          {user.Name ? user.Name.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div style={styles.userDetails}>
                          <span style={styles.userName}>{user.Name || 'Unknown'}</span>
                          <span style={styles.userPhone}>{user.Phone || 'No phone'}</span>
                        </div>
                      </div>
                    </td>
                    <td style={styles.td}>
                      <span style={styles.statusBadge(user.status || 'offline')}>
                        <i className="fas fa-circle"></i>
                        {user.status || 'offline'}
                      </span>
                    </td>
                    <td style={styles.td}>
                      {user.currentLocation ? (
                        <div style={styles.coordinates}>
                          <div>{user.currentLocation.latitude.toFixed(6)}</div>
                          <div>{user.currentLocation.longitude.toFixed(6)}</div>
                        </div>
                      ) : (
                        <span style={styles.timeAgo}>📍 No location</span>
                      )}
                    </td>
                    <td style={styles.td}>
                      <span style={styles.timeAgo}>
                        {user.lastUpdate ? getTimeAgo(user.lastUpdate) : 'Never'}
                      </span>
                    </td>
                    <td style={styles.td}>{user.updateCount || 0}</td>
                    <td style={styles.td}>
                      {user.currentLocation ? (
                        <button
                          style={styles.actionBtn}
                          onClick={() => {
                            setSelectedUser(user);
                          }}
                        >
                          <i className="fas fa-map-marker-alt"></i> View Map
                        </button>
                      ) : (
                        <span style={{ color: '#999', fontSize: '12px' }}>⏳ No location</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Activity Feed */}
        <div style={styles.activityCard}>
          <h3 style={styles.chartTitle}>
            <i className="fas fa-clock"></i> Live Activity Feed
          </h3>
          <div style={styles.timeline}>
            {activityFeed.map((activity) => (
              <div key={activity.id} style={styles.timelineItem}>
                <div style={styles.timelineDot}></div>
                <div style={styles.timelineContent}>
                  <div style={styles.timelineTitle}>{activity.message}</div>
                  <div style={styles.timelineTime}>{getTimeAgo(activity.time)}</div>
                </div>
              </div>
            ))}
            {activityFeed.length === 0 && (
              <div style={{ textAlign: 'center', color: '#999', padding: '20px' }}>
                No activity yet
              </div>
            )}
          </div>
        </div>
      </div>

      {/* User Modal with Live Map */}
      {selectedUser && selectedUser.currentLocation && (
        <div style={styles.modal} onClick={() => setSelectedUser(null)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>{selectedUser.Name}'s Location</h2>
              <button style={styles.closeBtn} onClick={() => setSelectedUser(null)}>&times;</button>
            </div>

            {/* Live Map */}
            <div style={{ height: '300px', width: '100%', marginBottom: '20px', borderRadius: '10px', overflow: 'hidden' }}>
              <MapContainer
                center={[selectedUser.currentLocation.latitude, selectedUser.currentLocation.longitude]}
                zoom={15}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                />
                <Marker position={[selectedUser.currentLocation.latitude, selectedUser.currentLocation.longitude]}>
                  <Popup>
                    <strong>{selectedUser.Name}</strong><br />
                    Lat: {selectedUser.currentLocation.latitude.toFixed(6)}<br />
                    Lng: {selectedUser.currentLocation.longitude.toFixed(6)}<br />
                    <small>{getTimeAgo(selectedUser.currentLocation.timestamp)}</small>
                  </Popup>
                </Marker>
              </MapContainer>
            </div>

            {/* Location Details */}
            <p style={{ textAlign: 'center', marginBottom: '10px' }}>
              <strong>Latitude:</strong> {selectedUser.currentLocation.latitude.toFixed(6)}<br />
              <strong>Longitude:</strong> {selectedUser.currentLocation.longitude.toFixed(6)}<br />
              <strong>Status:</strong> <span style={{ color: getStatusColor(selectedUser.status) }}>{selectedUser.status}</span><br />
              <strong>Last Update:</strong> {getTimeAgo(selectedUser.currentLocation.timestamp)}
            </p>

            {/* Google Maps Link */}
            <a
              href={`https://www.google.com/maps?q=${selectedUser.currentLocation.latitude},${selectedUser.currentLocation.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              style={styles.mapLink}
            >
              <i className="fas fa-external-link-alt"></i> Open in Google Maps
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default LocationDashboard;