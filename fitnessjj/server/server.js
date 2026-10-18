
const express = require("express");
const path = require("path");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 5000;

// =====================================================
// FRONTEND PATH
// Assumes server.js is inside the server/ directory.
// =====================================================

const FRONTEND_PATH = path.resolve(__dirname, "..");

// =====================================================
// MIDDLEWARE
// =====================================================

app.use(cors());
app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: true, limit: "20kb" }));

// =====================================================
// SERVE STATIC FRONTEND FILES
// =====================================================

app.use(express.static(FRONTEND_PATH));

// =====================================================
// HOMEPAGE
// =====================================================

app.get("/", (req, res) => {
    res.sendFile(path.join(FRONTEND_PATH, "index.html"));
});

// =====================================================
// EMAIL SERVICE — TEMPORARILY DISABLED
// No Gmail credentials required.
// =====================================================

app.post("/send-email", (req, res) => {
    return res.status(503).json({
        success: false,
        message: "Email service is temporarily unavailable."
    });
});

// =====================================================
// AI FITNESS / MEAL SWAP CHAT — TEMPORARILY DISABLED
// No OpenAI API key required.
// =====================================================

app.post("/api/chat", (req, res) => {
    const { message } = req.body || {};

    if (
        typeof message !== "string" ||
        !message.trim() ||
        message.length > 4000
    ) {
        return res.status(400).json({
            success: false,
            error: "Please enter a valid message of up to 4000 characters."
        });
    }

    return res.status(503).json({
        success: false,
        error: "AI chat is temporarily unavailable. Please try again later."
    });
});

// =====================================================
// HEALTH CHECK
// =====================================================

app.get("/api/health", (req, res) => {
    return res.status(200).json({
        success: true,
        message: "FitnessJaga server is running."
    });
});

// =====================================================
// UNKNOWN API ROUTES
// =====================================================

app.use("/api", (req, res) => {
    return res.status(404).json({
        success: false,
        error: "API endpoint not found."
    });
});

// =====================================================
// LOCAL DEVELOPMENT
// Vercel uses the exported Express app.
// =====================================================

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`FitnessJaga running at http://localhost:${PORT}`);
    });
}

module.exports = app;
