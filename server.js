const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const { engine } = require('express-handlebars');

dotenv.config(); 
const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI;

// Import Routes
const projectRoutes = require('./routes/projectRoutes');
const authRoutes = require('./routes/authRoutes');

// --- MongoDB Connection ---
mongoose.connect(MONGODB_URI || 'mongodb://localhost:27017/animation_db')
    .then(() => console.log('✅ MongoDB connection successful.'))
    .catch(err => {
        console.error('❌ MongoDB connection error:', err.message);
        process.exit(1);
    });

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.engine('hbs', engine({
    extname: '.hbs',
    defaultLayout: false,
    helpers: {
        eq: (a, b) => a === b // Ensures Handlebars comparison works
    }
}));
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));

// --- Authorization Middleware ---
// Protects the editor route by checking the query flag set on successful client login
function checkAuth(req, res, next) {
    if (req.query.userId === 'authenticated') { 
        return next();
    }
    // Redirects if flag is missing, enforcing login
    res.redirect('/login?message=unauthorized'); 
}

// --- Route Mounting ---
app.use('/api/projects', projectRoutes);
app.use('/api/auth', authRoutes); 

// Page Routes
app.get('/', (req, res) => res.render('index', { page: 'home', title: 'Home' }));
app.get('/login', (req, res) => res.render('index', { page: 'login', title: 'Login' }));
app.get('/register', (req, res) => res.render('index', { page: 'register', title: 'Register' }));

// Editor Route - Protected
app.get('/editor', checkAuth, (req, res) => res.render('editor', { pageTitle: "Animation Studio - Editor" }));

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('SERVER ERROR CAUGHT:', err.stack);
    res.status(500).send({ message: 'Internal Server Error (Check Console for stack trace).' });
});

app.listen(PORT, () => console.log(`🚀 Server running at http://localhost:${PORT}`));