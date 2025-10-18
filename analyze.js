// Vercel Serverless Function
// This file will be placed in the /api directory

const { GoogleGenerativeAI } = require('@google/generative-ai');

export default async function handler(req, res) {
    // Set CORS headers for all responses
    res.setHeader('Access-Control-Allow-Origin', '*'); // Allow any origin
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // Handle preflight requests for CORS
    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    try {
        const { question, userAnswer } = req.body;

        if (!question || !userAnswer) {
            return res.status(400).json({ error: 'Question and user answer are required.' });
        }

        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        const systemPrompt = `אתה מורה מומחה לביולוגיה, בודק תשובה של תלמיד/ה לשאלה פתוחה במבחן מעבדה.
השאלה היא: "${question}".
תשובת התלמיד/ה היא: "${userAnswer}".
הנחיות למשוב:
1.  התחל בפנייה ישירה ומעודדת.
2.  נתח את התשובה: ציין אם היא נכונה במהותה, חלקית או שגויה.
3.  התייחס לנקודות חיוביות (אם ישנן).
4.  אם יש טעות, הסבר אותה בקצרה ובבהירות.
5.  אם הניסוח לא מדויק או חסר, הצע ניסוח משופר ומלא יותר.
6.  שמור על טון תומך ובגובה העיניים. אל תוסיף כותרות כמו "משוב" או "הערכה". התחל ישירות במשוב.`;
        
        const result = await model.generateContent(systemPrompt);
        const response = await result.response;
        const feedback = response.text();

        // Simple markdown to HTML conversion
        let htmlFeedback = feedback.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>'); // Bold
        htmlFeedback = htmlFeedback.replace(/\n/g, '<br>'); // New lines

        res.status(200).json({ feedback: htmlFeedback });

    } catch (error) {
        console.error('Error calling Gemini API:', error);
        res.status(500).json({ error: 'Failed to get feedback from AI.' });
    }
}

