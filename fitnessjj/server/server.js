
const express = require("express");
const path = require("path");
const nodemailer = require("nodemailer");
const cors = require("cors");
const OpenAI = require("openai");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

// =====================================================
// PATHS
// Assumes server.js is inside the server/ folder.
// index.html and the frontend assets are in the root.
// =====================================================

const FRONTEND_PATH = path.resolve(__dirname, "..");

// =====================================================
// MIDDLEWARE
// =====================================================

app.use(cors());
app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: true, limit: "20kb" }));

// =====================================================
// STATIC FRONTEND
// =====================================================

app.use(express.static(FRONTEND_PATH));

// =====================================================
// OPENAI CONFIGURATION
// =====================================================

const openai = process.env.OPENAI_API_KEY
    ? new OpenAI({
          apiKey: process.env.OPENAI_API_KEY
      })
    : null;

if (!openai) {
    console.warn("OPENAI_API_KEY is not configured.");
}

// =====================================================
// EMAIL CONFIGURATION
// =====================================================

const transporter =
    process.env.EMAIL_USER && process.env.EMAIL_APP_PASSWORD
        ? nodemailer.createTransport({
              service: "gmail",
              auth: {
                  user: process.env.EMAIL_USER,
                  pass: process.env.EMAIL_APP_PASSWORD
              }
          })
        : null;

if (!transporter) {
    console.warn("Gmail credentials are not configured.");
}

// =====================================================
// HOMEPAGE
// =====================================================

app.get("/", (req, res) => {
    res.sendFile(path.join(FRONTEND_PATH, "index.html"));
});

// =====================================================
// FITNESS COURSE EMAIL
// =====================================================

app.post("/send-email", async (req, res) => {
    const {
        name,
        email,
        age,
        medical,
        height,
        occupation,
        course
    } = req.body;

    if (
        typeof name !== "string" ||
        !name.trim() ||
        typeof email !== "string" ||
        !email.trim() ||
        typeof course !== "string" ||
        !course.trim()
    ) {
        return res.status(400).json({
            success: false,
            message: "Name, email and course are required."
        });
    }

    if (!transporter) {
        return res.status(503).json({
            success: false,
            message: "Email service is not configured."
        });
    }

    try {
        await transporter.sendMail({
            from: `"FitnessJaga" <${process.env.EMAIL_USER}>`,
            to: email.trim(),
            subject: "Fitness Course Confirmation",
            text: `
Hey ${name.trim()},

Your enrollment for ${course.trim()} is confirmed!

Here are your submitted details:

Name: ${name.trim()}
Email: ${email.trim()}
Age: ${age || "Not provided"}
Medical Information: ${medical || "Not provided"}
Height: ${height || "Not provided"}
Occupation: ${occupation || "Not provided"}
Course: ${course.trim()}

Thank you for choosing FitnessJaga.

Stay fit!
            `
        });

        return res.status(200).json({
            success: true,
            message: "Email sent successfully."
        });
    } catch (error) {
        console.error("Email sending failed:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to send email."
        });
    }
});

// =====================================================
// AI FITNESS / MEAL SWAP CHAT
// =====================================================

app.post("/api/chat", async (req, res) => {
    try {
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

        if (!openai) {
            return res.status(503).json({
                success: false,
                error: "OpenAI API is not configured."
            });
        }

        const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
                {
                    role: "system",
                    content: `
You are FitnessJaga, a friendly fitness and nutrition coach.

Your main purpose is to suggest healthy Indian meal swaps.

Rules:
1. Suggest practical Indian food alternatives.
2. Keep answers short and easy to understand.
3. Prefer commonly available Indian foods.
4. Suggest healthier cooking methods.
5. Focus on balanced nutrition.
6. Do not promote extreme diets.
7. Do not diagnose medical conditions.
8. Suggest healthier alternatives to unhealthy food.
9. Give a short reason when useful.
10. Use simple and friendly language.
11. Do not make unrealistic weight-loss promises.
12. Politely redirect unrelated questions to fitness and nutrition.
13. For medical concerns, recommend consulting a qualified healthcare professional.

Example:
User: I want to eat samosa.
Assistant: Try a baked vegetable samosa or a vegetable sandwich instead.
It can be a lighter alternative while still satisfying your snack craving.
                    `
                },
                {
                    role: "user",
                    content: message.trim()
                }
            ],
            temperature: 0.7,
            max_tokens: 250
        });

        const reply = completion.choices?.[0]?.message?.content;

        if (!reply) {
            return res.status(502).json({
                success: false,
                error: "No response received from AI."
            });
        }

        return res.status(200).json({
            success: true,
            reply
        });
    } catch (error) {
        console.error("OpenAI request failed:", error.message);

        return res.status(500).json({
            success: false,
            error: "Unable to generate a suggestion. Please try again."
        });
    }
});

// =====================================================
// HEALTH CHECK
// =====================================================

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "FitnessJaga server is running."
    });
});

// =====================================================
// 404 HANDLER FOR UNKNOWN API ROUTES
// =====================================================

app.use("/api", (req, res) => {
    res.status(404).json({
        success: false,
        error: "API endpoint not found."
    });
});

// =====================================================
// LOCAL DEVELOPMENT
// Vercel imports the exported app instead of calling listen.
// =====================================================

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`FitnessJaga running at http://localhost:${PORT}`);
    });
}

module.exports = app;
