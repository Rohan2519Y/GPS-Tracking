var express = require('express');
var router = express.Router();
var sql = require("./post.js")

router.get("/postgre_test", async function (req, res) {
  try {
    const result = await sql`SELECT * FROM "Users"`

    res.json({
      data: result,
      message: "Success",
      status: true
    })
  } catch (error) {
    console.log("error", error)

    res.json({
      data: [],
      message: "Error: Pls Contact to Database Administrator...",
      status: false
    })
  }
})

router.post("/postgre_insert_test", async function (req, res) {
  try {

    const result = await sql`
      Insert into "Users" ("Name", "Phone", "Email") 
      values (${req.body.name}, ${req.body.phone}, ${req.body.email})
    `

    res.json({
      data: result,
      message: "Success",
      status: true
    })

  } catch (error) {
    console.log("error", error)

    res.json({
      data: [],
      message: "Error: Pls Contact to Database Administrator...",
      status: false
    })
  }
})

router.post('/login', async function (req, res) {
  try {
    const { username, password } = req.body;

    console.log('Login attempt:', username); // For debugging

    // Check if user exists
    const user = await sql`
      SELECT "Id", "Name", "Phone", "Email" 
      FROM "Users" 
      WHERE "Name" = ${username} AND "Password" = ${password}
    `;

    if (user.count === 0) {
      return res.json({
        success: false,
        message: 'Invalid username or password',
        data: null
      });
    }

    // Login successful
    res.json({
      success: true,
      message: 'Login successful',
      data: {
        id: user[0].Id,
        name: user[0].Name,
        phone: user[0].Phone,
        email: user[0].Email
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.json({
      success: false,
      message: 'Server error',
      data: null
    });
  }
});

// REGISTER - Create new user
router.post('/register', async function (req, res) {
  try {
    const { name, phone, email, password } = req.body;

    // Check if user already exists
    const existing = await sql`
      SELECT "Id" FROM "Users" WHERE "Name" = ${name}
    `;

    if (existing.count > 0) {
      return res.json({
        success: false,
        message: 'Username already exists'
      });
    }

    // Insert new user
    const result = await sql`
      INSERT INTO "Users" ("Name", "Phone", "Email", "Password") 
      VALUES (${name}, ${phone}, ${email}, ${password})
      RETURNING "Id", "Name", "Phone", "Email"
    `;

    res.json({
      success: true,
      message: 'Registration successful',
      data: result[0]
    });

  } catch (error) {
    console.error('Register error:', error);
    res.json({
      success: false,
      message: 'Server error'
    });
  }
});

// GET ALL USERS (for testing)
router.get('/users', async function (req, res) {
  try {
    const users = await sql`
      SELECT "Id", "Name", "Phone", "Email" FROM "Users"
    `;

    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    res.json({
      success: false,
      message: 'Error fetching users'
    });
  }
});

module.exports = router