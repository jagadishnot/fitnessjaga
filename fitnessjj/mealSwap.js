const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");


// ===============================
// SEND MESSAGE
// ===============================

async function sendMessage(message) {
    addMessageToChat(message, "user");

    // Show temporary loading message
    addMessageToChat("Thinking... 💭", "bot", true);

    try {
        const response = await fetch("/api/chat", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                message: message
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || "Unable to get response from server"
            );
        }

        const reply =
            data.reply ||
            "Sorry, I couldn't generate a meal suggestion.";

        updateLastBotMessage(reply);

    } catch (error) {
        console.error("Chat error:", error);

        updateLastBotMessage(
            "❌ Sorry, I couldn't fetch the suggestion. Please try again."
        );
    }
}


// ===============================
// ADD MESSAGE TO CHAT
// ===============================

function addMessageToChat(message, type, isTemp = false) {
    const msgDiv = document.createElement("div");

    msgDiv.className = `${type}-message`;

    msgDiv.textContent = message;

    if (isTemp) {
        msgDiv.id = "temp-bot-msg";
    }

    chatBox.appendChild(msgDiv);

    chatBox.scrollTop = chatBox.scrollHeight;
}


// ===============================
// UPDATE BOT MESSAGE
// ===============================

function updateLastBotMessage(message) {
    const tempMessage = document.getElementById("temp-bot-msg");

    if (tempMessage) {
        tempMessage.textContent = message;
        tempMessage.removeAttribute("id");
    } else {
        addMessageToChat(message, "bot");
    }
}


// ===============================
// SEND BUTTON
// ===============================

sendBtn.addEventListener("click", () => {
    const message = userInput.value.trim();

    if (!message) {
        return;
    }

    sendMessage(message);

    userInput.value = "";

    userInput.focus();
});


// ===============================
// ENTER KEY
// ===============================

userInput.addEventListener("keypress", (event) => {
    if (event.key === "Enter") {
        event.preventDefault();

        sendBtn.click();
    }
});