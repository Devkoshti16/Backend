import jwt from 'jsonwebtoken';
const JWT_SECRET = process.env.JWT_SECRET || 'jitesh_secret_key_123';
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'jitesh@123';
// POST /api/auth/login
export function loginHandler(req, res) {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ message: 'Username and password are required' });
    }
    if (username === ADMIN_USER && password === ADMIN_PASSWORD) {
        const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '24h' });
        return res.status(200).json({ token, message: 'Login successful' });
    }
    return res.status(401).json({ message: 'Invalid username or password' });
}
// GET /api/auth/verify
export function verifyHandler(req, res) {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) {
        return res.status(401).json({ valid: false, message: 'Token required' });
    }
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        return res.status(200).json({ valid: true, username: decoded.username });
    } catch (err) {
        return res.status(403).json({ valid: false, message: 'Invalid or expired token' });
    }
}
// Middleware: Authenticate token — used in product routes
export function authenticate(req, res, next) {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) {
        return res.status(401).json({ message: 'Unauthorized: No token provided' });
    }
    try {
        req.user = jwt.verify(token, JWT_SECRET);
        next();
    } catch (err) {
        return res.status(403).json({ message: 'Forbidden: Invalid or expired token' });
    }
}