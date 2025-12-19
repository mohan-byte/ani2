const express = require('express');
const User = require('../models/User'); 
const router = express.Router();

// --- POST /api/auth/register ---
router.post('/register', async (req, res) => {
    const { fullName, email, password } = req.body;
    
    if (!fullName || !email || !password || password.length < 6) {
        return res.status(400).json({ message: "Invalid input. Full Name, Email, and Password (min 6 chars) are required." });
    }

    try {
        const newUser = new User({ fullName, email, password });
        await newUser.save();
        
        console.log(`User registered: ${email}`);

        res.status(201).json({ 
            message: "Registration successful!",
            userId: newUser._id,
            email: newUser.email
        });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ message: "Email already registered." });
        }
        console.error('FATAL SERVER ERROR during registration:', err);
        res.status(500).json({ message: "Server error during registration. Check server console for details." });
    }
});

// --- POST /api/auth/login ---
router.post('/login', async (req, res) => {
    const { email, password } = req.body;
    
    if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required." });
    }

    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: "Invalid credentials." });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: "Invalid credentials." });
        }

        console.log(`User logged in: ${email}`);

        res.status(200).json({ 
            message: "Login successful!",
            userId: user._id,
            email: user.email
        });
    } catch (err) {
        console.error('Server error during login:', err);
        res.status(500).json({ message: "Server error during login." });
    }
});

module.exports = router;