document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');

    const updateNavState = () => {
        const userId = localStorage.getItem('userId');
        const isLoggedIn = !!userId;

        if (document.getElementById('nav-login')) document.getElementById('nav-login').style.display = isLoggedIn ? 'none' : 'block';
        if (document.getElementById('nav-register')) document.getElementById('nav-register').style.display = isLoggedIn ? 'none' : 'block';
        if (document.getElementById('nav-logout')) document.getElementById('nav-logout').style.display = isLoggedIn ? 'block' : 'none';
        
        const homeStartBtn = document.getElementById('home-start-btn');
        if (homeStartBtn) homeStartBtn.href = isLoggedIn ? '/editor?userId=authenticated' : '/login';
    };

    const checkAndRedirectToEditor = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        const userId = localStorage.getItem('userId');
        if (userId) {
            window.location.href = '/editor?userId=authenticated'; 
        } else {
            alert('Please login or register to access the editor.');
            window.location.href = '/login';
        }
    };
    
    // Attach check function to necessary links
    if (document.getElementById('home-start-btn')) document.getElementById('home-start-btn').onclick = checkAndRedirectToEditor;
    if (document.getElementById('nav-login')) document.getElementById('nav-login').onclick = checkAndRedirectToEditor;
    if (document.getElementById('nav-register')) document.getElementById('nav-register').onclick = checkAndRedirectToEditor;


    // --- Registration Handler ---
    if (registerForm) {
        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const messageEl = document.getElementById('auth-message');
            messageEl.textContent = '';

            const fullName = document.getElementById('reg-name').value;
            const email = document.getElementById('reg-email').value;
            const password = document.getElementById('reg-password').value;

            try {
                const response = await fetch('/api/auth/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ fullName, email, password })
                });

                const data = await response.json();

                if (response.ok) {
                    messageEl.textContent = 'Registration successful! Logging you in...';
                    localStorage.setItem('userId', data.userId);
                    window.location.href = '/editor?userId=authenticated';
                } else {
                    messageEl.textContent = data.message || 'Registration failed.';
                }
            } catch (error) {
                messageEl.textContent = 'Network error. Could not register.';
            }
        });
    }

    // --- Login Handler ---
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const messageEl = document.getElementById('auth-message');
            messageEl.textContent = '';

            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;

            try {
                const response = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });

                const data = await response.json();

                if (response.ok) {
                    messageEl.textContent = 'Login successful! Redirecting...';
                    localStorage.setItem('userId', data.userId);
                    window.location.href = '/editor?userId=authenticated';
                } else {
                    messageEl.textContent = data.message || 'Login failed. Check credentials.';
                }
            } catch (error) {
                messageEl.textContent = 'Network error. Could not log in.';
            }
        });
    }
    
    // --- Logout Handler ---
    document.getElementById('nav-logout').onclick = function() {
        localStorage.removeItem('userId');
        window.location.href = '/';
    };

    updateNavState();
});