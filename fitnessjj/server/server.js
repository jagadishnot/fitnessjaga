
const express = require("express");
const path = require("path");
const bodyParser = require("body-parser");
const nodemailer = require("nodemailer");
const cors = require("cors");
const OpenAI = require("openai");
require("dotenv").config();

const app = express();

const PORT = process.env.PORT || 5000;


// =====================================================
// MIDDLEWARE
// =====================================================

app.use(cors());

app.use(bodyParser.json());

app.use(
    bodyParser.urlencoded({
        extended: true
    })
);


// =====================================================
// SERVE FRONTEND FILES
// =====================================================

app.use(
    express.static(
        path.join(__dirname, "public")
    )
);


// =====================================================
// OPENAI CONFIGURATION
// =====================================================

let openai;

if (process.env.OPENAI_API_KEY) {

    openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY
    });

} else {

    console.warn(
        "⚠️ OPENAI_API_KEY is missing from .env"
    );
}


// =====================================================
// EMAIL TRANSPORTER
// =====================================================

let transporter;

if (
    process.env.EMAIL_USER &&
    process.env.EMAIL_APP_PASSWORD
) {

    transporter = nodemailer.createTransport({
        service: "gmail",

        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_APP_PASSWORD
        }
    });

} else {

    console.warn(
        "⚠️ Gmail credentials are missing from .env"
    );
}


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


    // ---------------------------------------------
    // Validate required fields
    // ---------------------------------------------

    if (!name || !email || !course) {

        return res.status(400).json({
            success: false,
            message: "Name, email and course are required."
        });

    }


    // ---------------------------------------------
    // Check email configuration
    // ---------------------------------------------

    if (!transporter) {

        return res.status(500).json({
            success: false,
            message: "Email service is not configured."
        });

    }


    try {

        const mailOptions = {

            from: `"FitnessJaga" <${process.env.EMAIL_USER}>`,

            to: email,

            subject: "Fitness Course Confirmation",

            text: `
Hey ${name},

Your enrollment for ${course} is confirmed! 💪

Here are your submitted details:

Name: ${name}
Email: ${email}
Age: ${age || "Not provided"}
Medical Information: ${medical || "Not provided"}
Height: ${height || "Not provided"}
Occupation: ${occupation || "Not provided"}
Course: ${course}

Thank you for choosing FitnessJaga.

Stay fit! 💪
            `

        };


        await transporter.sendMail(mailOptions);


        console.log(
            `✅ Confirmation email sent to ${email}`
        );


        return res.status(200).json({

            success: true,

            message: "Email sent successfully."

        });


    } catch (error) {

        console.error(
            "❌ Email error:",
            error
        );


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

        const { message } = req.body;


        // ---------------------------------------------
        // Validate message
        // ---------------------------------------------

        if (
            !message ||
            typeof message !== "string" ||
            !message.trim()
        ) {

            return res.status(400).json({

                success: false,

                error: "Please enter a valid message."

            });

        }


        // ---------------------------------------------
        // Check OpenAI configuration
        // ---------------------------------------------

        if (!openai) {

            return res.status(500).json({

                success: false,

                error: "OpenAI API is not configured."

            });

        }


        console.log(
            "💬 User:",
            message
        );


        // ---------------------------------------------
        // OpenAI request
        // ---------------------------------------------

        const completion =
            await openai.chat.completions.create({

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
8. If the user asks about unhealthy food, suggest a healthier alternative.
9. Give a short reason for the recommendation when useful.
10. Use simple and friendly language.
11. Do not make unrealistic weight-loss promises.
12. If the question is unrelated to fitness or nutrition, politely redirect the user.

Example:

User:
I want to eat samosa.

Assistant:
Try baked vegetable samosa or a vegetable sandwich instead. 🥗
It can be lighter while still satisfying your snack craving.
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


        // ---------------------------------------------
        // Extract AI response
        // ---------------------------------------------

        const reply =
            completion.choices?.[0]?.message?.content;


        if (!reply) {

            return res.status(500).json({

                success: false,

                error: "No response received from AI."

            });

        }


        console.log(
            "🤖 AI:",
            reply
        );


        // ---------------------------------------------
        // Send response
        // ---------------------------------------------

        return res.status(200).json({

            success: true,

            reply: reply

        });


    } catch (error) {

        console.error(
            "❌ OpenAI error:",
            error
        );


        return res.status(500).json({

            success: false,

            error:
                "Unable to generate a suggestion. Please try again."

        });

    }

});


// =====================================================
// HEALTH CHECK
// =====================================================

app.get("/api/health", (req, res) => {

    res.status(200).json({

        success: true,

        message: "FitnessJaga server is running.",

        port: PORT

    });

});


// =====================================================
// START SERVER
// =====================================================

app.listen(PORT, () => {

    console.log(
        `✅ Server running at http://localhost:${PORT}`
    );

    console.log(
        `💬 AI Chat: http://localhost:${PORT}/api/chat`
    );

});

