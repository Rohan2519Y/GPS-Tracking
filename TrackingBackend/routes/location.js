// ==================== LOCATION ROUTES WITH POSTGRESQL ====================
// Save as: routes/location.js
// This integrates with your Users table and adds location tracking
// ========================================================================

var express = require('express');
var router = express.Router();
const sql = require('./post.js'); // Import your SQL connection

// In-memory storage for real-time locations
let activeLocations = new Map();      // Store current locations
let locationHistory = [];              // Store recent locations
const MAX_HISTORY = 100;               // Keep last 100 locations

// Track connected sockets for instant offline detection
const connectedSockets = new Map();    // Track which socket belongs to which user

// ==================== POST LOCATION (with User validation) ====================
router.post("/post_location", async function (req, res) {
  try {
    const { userId, name, phone, latitude, longitude } = req.body;

    // Validate required fields
    if (!userId || !latitude || !longitude) {
      return res.json({
        data: [],
        message: "Error: Missing required fields (userId, latitude, longitude)",
        status: false
      });
    }

    // Check if user exists in database
    const userExists = await sql`
      SELECT "Id", "Name", "Phone", "Email" FROM "Users" WHERE "Id" = ${userId}
    `;

    if (userExists.count === 0) {
      // If user doesn't exist, create new user if name and phone provided
      if (name && phone) {
        const newUser = await sql`
          INSERT INTO "Users" ("Name", "Phone", "Email") 
          VALUES (${name}, ${phone}, ${req.body.email || ''})
          RETURNING "Id", "Name", "Phone"
        `;
        
        const savedUser = newUser[0];
        
        // Save location with new user
        const location = {
          userId: savedUser.Id,
          name: savedUser.Name,
          phone: savedUser.Phone,
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          timestamp: new Date().toISOString(),
          accuracy: req.body.accuracy || null
        };

        // Store in memory
        activeLocations.set(savedUser.Id, location);
        locationHistory.unshift(location);
        if (locationHistory.length > MAX_HISTORY) locationHistory.pop();

        // Get io instance
        const io = req.app.get('io');
        if (io) {
          io.emit('new-location', location);
          io.emit('user-update', {
            type: 'new',
            user: savedUser,
            location
          });
        }

        return res.json({
          data: { user: savedUser, location },
          message: "New user created and location saved",
          status: true
        });
      } else {
        return res.json({
          data: [],
          message: "Error: User not found. Please provide name and phone to register",
          status: false
        });
      }
    }

    // User exists - save their location
    const user = userExists[0];
    const location = {
      userId: user.Id,
      name: user.Name,
      phone: user.Phone,
      email: user.Email,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      timestamp: new Date().toISOString(),
      accuracy: req.body.accuracy || null
    };

    // Store in memory
    activeLocations.set(user.Id, location);
    locationHistory.unshift(location);
    if (locationHistory.length > MAX_HISTORY) locationHistory.pop();

    // Store in database for history
    await sql`
      INSERT INTO "LocationHistory" ("UserId", "Latitude", "Longitude", "Timestamp") 
      VALUES (${user.Id}, ${latitude}, ${longitude}, ${new Date()})
    `;

    // Broadcast via WebSocket
    const io = req.app.get('io');
    if (io) {
      io.emit('location-update', location);
      io.emit('user-location', {
        userId: user.Id,
        name: user.Name,
        location
      });
    }

    console.log(`📍 Location from ${user.Name} (${user.Phone}): ${latitude}, ${longitude}`);

    res.json({
      data: { user, location },
      message: "Location saved successfully",
      status: true
    });

  } catch (error) {
    console.log("error", error);
    res.json({
      data: [],
      message: "Error: Please contact Database Administrator...",
      status: false
    });
  }
});

// ==================== GET ALL USERS WITH THEIR LATEST LOCATIONS ====================
router.get("/get_users_with_locations", async function (req, res) {
  try {
    // Get all users from database
    const users = await sql`
      SELECT "Id", "Name", "Phone", "Email" FROM "Users" ORDER BY "Id" DESC
    `;

    // Enhance users with their latest location from memory
    const usersWithLocations = users.map(user => {
      const location = activeLocations.get(user.Id) || null;
      
      return {
        ...user,
        currentLocation: location,
        lastUpdate: location?.timestamp || null
        // NO STATUS HERE - Frontend calculates status!
      };
    });

    res.json({
      data: usersWithLocations,
      total: usersWithLocations.length,
      message: "Success",
      status: true
    });

  } catch (error) {
    console.log("error", error);
    res.json({
      data: [],
      message: "Error: Please contact Database Administrator...",
      status: false
    });
  }
});

// ==================== GET SINGLE USER WITH LOCATION ====================
router.get("/get_user_location/:userId", async function (req, res) {
  try {
    const { userId } = req.params;

    // Get user from database
    const user = await sql`
      SELECT "Id", "Name", "Phone", "Email" FROM "Users" WHERE "Id" = ${userId}
    `;

    if (user.count === 0) {
      return res.json({
        data: [],
        message: "User not found",
        status: false
      });
    }

    const userData = user[0];
    const currentLocation = activeLocations.get(parseInt(userId)) || null;
    
    // Get location history from database
    const locationHistory = await sql`
      SELECT "Latitude", "Longitude", "Timestamp" 
      FROM "LocationHistory" 
      WHERE "UserId" = ${userId}
      ORDER BY "Timestamp" DESC
      LIMIT 10
    `;

    res.json({
      data: {
        user: userData,
        currentLocation,
        history: locationHistory
        // NO STATUS HERE
      },
      message: "Success",
      status: true
    });

  } catch (error) {
    console.log("error", error);
    res.json({
      data: [],
      message: "Error: Please contact Database Administrator...",
      status: false
    });
  }
});

// ==================== GET ONLINE USERS ====================
router.get("/get_online_users", async function (req, res) {
  try {
    const onlineUsers = [];
    const now = Date.now();

    activeLocations.forEach((location, userId) => {
      const timeDiff = now - new Date(location.timestamp).getTime();
      if (timeDiff < 300000) { // 5 minutes
        onlineUsers.push({
          userId,
          ...location
        });
      }
    });

    res.json({
      data: onlineUsers,
      count: onlineUsers.length,
      message: "Success",
      status: true
    });

  } catch (error) {
    console.log("error", error);
    res.json({
      data: [],
      message: "Error",
      status: false
    });
  }
});

// ==================== GET LOCATION HISTORY FOR USER ====================
router.get("/get_user_history/:userId", async function (req, res) {
  try {
    const { userId } = req.params;
    const { limit = 50 } = req.query;

    const history = await sql`
      SELECT "Latitude", "Longitude", "Timestamp" 
      FROM "LocationHistory" 
      WHERE "UserId" = ${userId}
      ORDER BY "Timestamp" DESC
      LIMIT ${limit}
    `;

    res.json({
      data: history,
      count: history.count,
      message: "Success",
      status: true
    });

  } catch (error) {
    console.log("error", error);
    res.json({
      data: [],
      message: "Error",
      status: false
    });
  }
});

// ==================== UPDATE USER LOCATION ====================
router.put("/update_user_location/:userId", async function (req, res) {
  try {
    const { userId } = req.params;
    const { latitude, longitude } = req.body;

    // Check if user exists
    const user = await sql`
      SELECT "Id", "Name" FROM "Users" WHERE "Id" = ${userId}
    `;

    if (user.count === 0) {
      return res.json({
        data: [],
        message: "User not found",
        status: false
      });
    }

    const userData = user[0];
    const location = {
      userId: userData.Id,
      name: userData.Name,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      timestamp: new Date().toISOString()
    };

    // Update in memory
    activeLocations.set(parseInt(userId), location);
    
    // Save to history
    await sql`
      INSERT INTO "LocationHistory" ("UserId", "Latitude", "Longitude", "Timestamp") 
      VALUES (${userId}, ${latitude}, ${longitude}, ${new Date()})
    `;

    // Broadcast update
    const io = req.app.get('io');
    if (io) {
      io.emit('location-update', location);
    }

    res.json({
      data: location,
      message: "Location updated",
      status: true
    });

  } catch (error) {
    console.log("error", error);
    res.json({
      data: [],
      message: "Error",
      status: false
    });
  }
});

// ==================== DELETE USER LOCATION ====================
router.delete("/clear_user_location/:userId", async function (req, res) {
  try {
    const { userId } = req.params;
    
    activeLocations.delete(parseInt(userId));
    
    const io = req.app.get('io');
    if (io) {
      io.emit('user-offline', { userId });
    }

    res.json({
      data: [],
      message: "User location cleared",
      status: true
    });

  } catch (error) {
    console.log("error", error);
    res.json({
      data: [],
      message: "Error",
      status: false
    });
  }
});

// ==================== GET LOCATION STATISTICS ====================
router.get("/location_stats", async function (req, res) {
  try {
    const now = Date.now();
    let online = 0, offline = 0;

    activeLocations.forEach(location => {
      const diff = now - new Date(location.timestamp).getTime();
      const minutes = diff / 60000;
      
      if (minutes < 5) online++;
      else offline++;
    });

    // Get total users from database
    const totalUsers = await sql`SELECT COUNT(*) FROM "Users"`;

    res.json({
      data: {
        totalUsers: totalUsers[0].count,
        activeTracking: activeLocations.size,
        online,
        offline,
        timestamp: new Date().toISOString()
      },
      message: "Success",
      status: true
    });

  } catch (error) {
    console.log("error", error);
    res.json({
      data: [],
      message: "Error",
      status: false
    });
  }
});

// Cleanup inactive locations every 5 minutes
setInterval(() => {
  const now = Date.now();
  let removed = 0;

  activeLocations.forEach((location, userId) => {
    const diff = now - new Date(location.timestamp).getTime();
    const minutes = diff / 60000;
    
    // Remove if inactive for more than 1 hour
    if (minutes > 60) {
      activeLocations.delete(userId);
      removed++;
    }
  });

  if (removed > 0) {
    console.log(`🧹 Cleaned up ${removed} inactive locations`);
  }
}, 300000);

module.exports = router;