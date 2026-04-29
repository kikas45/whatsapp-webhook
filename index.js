const functions = require("firebase-functions");
const express = require("express");
const bodyParser = require("body-parser");
const axios = require("axios");

const app = express();
app.use(bodyParser.json());

// 🔐 Tokens
const VERIFY_TOKEN = "my_verify_token";
const ACCESS_TOKEN = "EAF13ZBZCILTdcBRMm7N0cG295gd5Lk86lpFkR7iNdDbbZAGcOZAagVca12gs3gy38kWCKZCB06HrB9OqVvgVh07NXpndZBcOM438ws5ZBU6e21QDsLecfwsMQs0fMbvRLR5xjkQqNnuV8TSicTwFcp59bUhecb5U1itCySPKLjFCFTvdUv3I34Hz3bMUThe645Yxz58idcZAVFb1bFBnqbEtkgNhlp1CJjdn4No4BoX9pLZC2TwGZCLljpZA2xqq1h8NNFzyNrDSNJaxrZC57UP9tjPY";
const PHONE_NUMBER_ID = "1062403376953352";

// ===============================
// QUESTION BANK / FAQ
// ===============================
const FAQ = [
  {
    question: /what does mooreadvice do\??/i,
    answer: "MooreAdvice provides personalized business consulting and advice to help companies grow efficiently. Learn more at https://www.mooreadvice.com/"
  },
  {
    question: /how can i contact mooreadvice\??/i,
    answer: "You can contact MooreAdvice via their contact page: https://www.mooreadvice.com/contact or send an email to info@mooreadvice.com"
  },
  {
    question: /where is mooreadvice located\??/i,
    answer: "MooreAdvice is based online, providing global consulting services. Check their website for more details: https://www.mooreadvice.com/"
  },
  {
    question: /services/i,
    answer: "MooreAdvice offers business strategy consulting, financial advice, and growth support. More info here: https://www.mooreadvice.com/services"
  },
  {
    question: /who founded mooreadvice/i,
    answer: "You can find information about the MooreAdvice team on their About page: https://www.mooreadvice.com/about"
  }
];

// ===============================
// GREETINGS & NAME DETECTION
// ===============================
const GREETINGS = [
  /^(hi|hello|hey|good morning|good afternoon|good evening)$/i,
  /^greetings$/i,
  /^yo$/i,
  /^what's up\??$/i
];

const NAME_INTRO = [
  /my name is (\w+)/i,
  /i am (\w+)/i,
  /^i'm (\w+)/i
];

// ===============================
// HUMAN-LIKE REPLY FOR RANDOM MESSAGES
// ===============================
const DEFAULT_GUIDANCE = `Hmm, we didn't quite catch that 😅. 
Are you asking about MooreAdvice's services, consulting support, or how to contact the company? 
Here are some things we can help with:
- Business consulting & strategy
- Financial advice
- Growth support
- Contact information
Please let us know what you'd like to know!`;

// ===============================
// VERIFY WEBHOOK
// ===============================
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    console.log("Webhook verified!");
    return res.status(200).send(challenge);
  } else {
    return res.sendStatus(403);
  }
});

// ===============================
// RECEIVE + REPLY
// ===============================
app.post("/webhook", async (req, res) => {
  console.log("Incoming:", JSON.stringify(req.body, null, 2));
  res.sendStatus(200); // acknowledge immediately

  try {
    const messages = req.body.entry?.[0]?.changes?.[0]?.value?.messages;
    if (!messages) return;

    const message = messages[0];
    const from = message.from;
    const text = message.text?.body?.trim() || "";

    let reply;

    // 1️⃣ Name detection
    let nameDetected = false;
    for (const pattern of NAME_INTRO) {
      const match = text.match(pattern);
      if (match) {
        const userName = match[1];
        reply = `Nice to meet you, ${userName}! How can we help you today?`;
        nameDetected = true;
        break;
      }
    }

    // 2️⃣ Greeting detection
    if (!reply) {
      for (const greet of GREETINGS) {
        if (greet.test(text)) {
          reply = `Welcome to MooreAdvice 👋 How can we assist you today?`;
          break;
        }
      }
    }

    // 3️⃣ FAQ check
    if (!reply) {
      const matchedFAQ = FAQ.find(faq => faq.question.test(text));
      if (matchedFAQ) {
        reply = matchedFAQ.answer;
      }
    }

    // 4️⃣ Default guidance
    if (!reply) {
      reply = DEFAULT_GUIDANCE;
    }

    // Send reply via WhatsApp API
    await axios.post(
      `https://graph.facebook.com/v22.0/${PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: from,
        text: { body: reply }
      },
      {
        headers: {
          Authorization: `Bearer ${ACCESS_TOKEN}`,
          "Content-Type": "application/json"
        }
      }
    );

    console.log(`Replied to ${from}: ${reply}`);
  } catch (err) {
    console.error(err.response?.data || err.message);
  }
});

// 🔥 EXPORT (Firebase function)
exports.whatpaspwebhook = functions.https.onRequest(app);