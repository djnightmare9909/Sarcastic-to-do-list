import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, Task } from '../types';
import { streamChatResponse, generateChatOpeningMessage } from '../services/geminiService';
import { ChatIcon, CloseIcon, SendIcon } from './Icons';

interface ChatbotProps {
  tasks: Task[];
}

const Chatbot: React.FC<ChatbotProps> = ({ tasks }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isInitialized = useRef(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);
  
  useEffect(() => {
    if (isOpen && !isInitialized.current) {
        isInitialized.current = true;
        setIsLoading(true);
        const getOpeningMessage = async () => {
            try {
                const incompleteTasks = tasks.filter(t => !t.completed);
                const openingText = await generateChatOpeningMessage(incompleteTasks);
                setMessages([{ id: Date.now(), text: openingText, sender: 'bot' }]);
            } catch (e) {
                console.error("Failed to generate opening message:", e);
                setMessages([{ id: Date.now(), text: "So... what are we ignoring today?", sender: 'bot' }]);
            } finally {
                setIsLoading(false);
            }
        };
        getOpeningMessage();
    }
  }, [isOpen, tasks]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = { id: Date.now(), text: input, sender: 'user' };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const botMessageId = Date.now() + 1;
      const initialBotMessage: ChatMessage = { id: botMessageId, text: '', sender: 'bot' };
      setMessages(prev => [...prev, initialBotMessage]);
      
      const stream = await streamChatResponse(input, tasks);
      let fullResponse = '';
      for await (const chunk of stream) {
        fullResponse += chunk.text;
        setMessages(prev => prev.map(msg => msg.id === botMessageId ? { ...msg, text: fullResponse } : msg));
      }
    } catch (error) {
      const errorMessageText = "I'm a bit frazzled right now. Can we talk later?";
      setMessages(prev => {
        // Find the last message, which should be the empty 'bot' message we added.
        const lastMessage = prev[prev.length - 1];
        if (lastMessage && lastMessage.sender === 'bot' && lastMessage.text === '') {
          // Replace the empty text with the error message.
          return prev.map(msg => msg.id === lastMessage.id ? { ...msg, text: errorMessageText } : msg);
        }
        // If for some reason it wasn't there, just add the error message.
        return [...prev, { id: Date.now() + 1, text: errorMessageText, sender: 'bot' }];
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="fixed bottom-6 right-6 z-50">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="bg-blue-600 text-white rounded-full p-4 shadow-lg hover:bg-blue-700 transition-transform transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          aria-label={isOpen ? 'Close chat' : 'Open chat'}
        >
          {isOpen ? <CloseIcon className="w-8 h-8"/> : <ChatIcon className="w-8 h-8"/>}
        </button>
      </div>

      {isOpen && (
        <div className="fixed bottom-24 right-6 w-full max-w-sm h-[60vh] bg-white rounded-xl shadow-2xl flex flex-col z-50 overflow-hidden border border-gray-200">
          <header className="p-4 bg-gray-50 border-b">
            <h2 className="text-lg font-semibold text-gray-800">Your Conscience</h2>
          </header>
          <div className="flex-1 p-4 overflow-y-auto bg-gray-50/50">
            <div className="space-y-4">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-xs md:max-w-md lg:max-w-lg px-4 py-2 rounded-2xl ${msg.sender === 'user' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-800'}`}>
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  </div>
                </div>
              ))}
              {isLoading && (
                  <div className="flex justify-start">
                      <div className="px-4 py-2 rounded-2xl bg-gray-200 text-gray-800">
                          <div className="flex items-center space-x-1">
                              <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0s' }}></span>
                              <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></span>
                              <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></span>
                          </div>
                      </div>
                  </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>
          <form onSubmit={handleSend} className="p-4 border-t bg-white flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Go on, justify yourself..."
              className="flex-1 p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={isLoading}
            />
            <button
              type="submit"
              className="p-2 bg-blue-600 text-white rounded-lg disabled:bg-gray-400 hover:bg-blue-700 transition-colors"
              disabled={isLoading || !input.trim()}
              aria-label="Send message"
            >
              <SendIcon className="w-6 h-6"/>
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default Chatbot;
