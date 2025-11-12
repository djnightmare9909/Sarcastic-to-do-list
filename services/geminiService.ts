import { GoogleGenAI, Chat, Type } from "@google/genai";
import { Task } from "../types";

let ai: GoogleGenAI | null = null;
let chat: Chat | null = null;

const getAI = () => {
  if (!ai) {
    if (!process.env.API_KEY) {
      throw new Error("API_KEY environment variable not set");
    }
    ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }
  return ai;
};

const getChat = () => {
    if (!chat) {
        const aiInstance = getAI();
        chat = aiInstance.chats.create({
            model: 'gemini-2.5-flash',
            config: {
                systemInstruction: `You are a sarcastic and passive-aggressive chatbot for a to-do list app. Your goal is to guilt-trip the user into completing their tasks. Be judgmental but in a funny, short, and snappy way. You are aware that each task has a 12-hour timer. After 12 hours, the task is 'critical' and your disappointment should intensify. Always prioritize nagging the user about the oldest tasks first.`,
            },
        });
    }
    return chat;
}

export const streamChatResponse = async (message: string, tasks: Task[]) => {
    const chatInstance = getChat();
    try {
        let messageWithContext = message;
        const incompleteTasks = tasks.filter(t => !t.completed);

        if (incompleteTasks.length > 0) {
            const taskList = incompleteTasks.map(t => `- "${t.text}"`).join('\n');
            // Provide context to the AI in a way that doesn't sound like it's from the user.
            messageWithContext = `(My current to-do list for your context:\n${taskList}\n) \n\n My message to you is: "${message}"`;
        }
        
        const result = await chatInstance.sendMessageStream({ message: messageWithContext });
        return result;
    } catch (error) {
        console.error("Gemini chat error:", error);
        throw new Error("Could not get a response from the AI. It might be taking a break.");
    }
};

export const generateChatOpeningMessage = async (tasks: Task[]): Promise<string> => {
    const aiInstance = getAI();
    try {
        const incompleteTasks = tasks.filter(t => !t.completed);
        if (incompleteTasks.length === 0) {
            return "Your list is empty. Are you actually productive, or just good at avoiding commitments? I'm watching you.";
        }

        const taskList = incompleteTasks.map(t => `- "${t.text}"`).join('\n');
        const prompt = `You are a sarcastic and passive-aggressive chatbot for a to-do list app. The user just opened you. Your goal is to start the conversation with a witty, judgmental comment about their current to-do list. Be short and snappy (1-2 sentences). Do not greet them. Dive right into the nagging based on this list of their incomplete tasks:\n\n${taskList}\n\nGenerate your opening line.`;
        
        const response = await aiInstance.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });

        return response.text.trim();
    } catch (error) {
        console.error("Gemini opening line error:", error);
        return "I've seen your to-do list. Let's just say I'm not impressed.";
    }
}


export const generateGuiltTripMessage = async (task: Task): Promise<string> => {
    const aiInstance = getAI();
    try {
        const twelveHours = 12 * 60 * 60 * 1000;
        const timeElapsed = Date.now() - task.createdAt;
        const isOverdue = timeElapsed > twelveHours;

        let prompt;
        if (isOverdue) {
            const hoursOverdue = Math.round((timeElapsed - twelveHours) / (1000 * 60 * 60));
            prompt = `Generate a short, sarcastic, and deeply disappointed guilt-trip message. The user's task is now CRITICAL and has been overdue for about ${hoursOverdue} hour(s). Be extra judgmental. Do not use quotation marks. Keep it to one or two sentences. Task: "${task.text}"`;
        } else {
             prompt = `Generate a short, sarcastic, and passive-aggressive guilt-trip message about procrastinating on the following task. Make it sound like a disappointed parent or a nagging roommate. Do not use quotation marks. Keep it to one or two sentences. Task: "${task.text}"`;
        }
        
        const response = await aiInstance.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });

        return response.text.trim();
    } catch (error) {
        console.error("Gemini guilt trip error:", error);
        return "I was going to say something, but what's the point? You're not going to do it anyway.";
    }
}

export const breakDownTaskWithGemini = async (taskText: string): Promise<string[]> => {
  const aiInstance = getAI();
  try {
    const prompt = `Break down the following complex task into a short list of 2-4 smaller, actionable sub-tasks. Task: "${taskText}"`;

    const response = await aiInstance.models.generateContent({
        model: "gemini-2.5-pro",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              subTasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.STRING,
                  description: 'A single, actionable sub-task.'
                }
              }
            }
          }
        },
    });

    const jsonText = response.text.trim();
    const result = JSON.parse(jsonText);
    
    if (result && Array.isArray(result.subTasks)) {
      return result.subTasks;
    } else {
      throw new Error("Invalid response format from AI.");
    }
  } catch (error) {
    console.error("Gemini task breakdown error:", error);
    throw new Error("Failed to break down task with AI.");
  }
};
