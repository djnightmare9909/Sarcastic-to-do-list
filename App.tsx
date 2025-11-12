import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Task } from './types';
import { useAnxiety } from './hooks/useAnxiety';
import { breakDownTaskWithGemini, generateGuiltTripMessage } from './services/geminiService';
import Header from './components/Header';
import TaskInput from './components/TaskInput';
import TaskList from './components/TaskList';
import Chatbot from './components/Chatbot';

// Modal component defined in the same file to adhere to file constraints
interface GuiltTripModalProps {
  message: string;
  onClose: () => void;
}

const GuiltTripModal: React.FC<GuiltTripModalProps> = ({ message, onClose }) => {
  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      style={{ animation: 'fadeIn 0.3s ease-out forwards' }}
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full relative"
        style={{ animation: 'scaleIn 0.3s ease-out forwards' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center">
          <p className="text-2xl font-serif text-gray-700 mb-6">
            <span className="text-4xl block mb-2" role="img" aria-label="Unamused face">😒</span>
            "{message}"
          </p>
          <button
            onClick={onClose}
            className="bg-gray-800 text-white font-bold py-2 px-6 rounded-lg hover:bg-black focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-all transform hover:scale-105"
          >
            Fine, I'll do it...
          </button>
        </div>
      </div>
       <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes scaleIn { from { transform: scale(0.9); opacity: 0; } to { transform: scale(1); opacity: 1; } }
      `}</style>
    </div>
  );
};


const App: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [guiltTripMessage, setGuiltTripMessage] = useState<string | null>(null);
  const guiltTripTimerRef = useRef<number | null>(null);
  
  const incompleteTasks = tasks.filter(task => !task.completed);
  const guilt = useAnxiety(incompleteTasks);

  useEffect(() => {
    if (guiltTripTimerRef.current) {
      clearTimeout(guiltTripTimerRef.current);
    }

    if (incompleteTasks.length > 0 && !guiltTripMessage) {
      guiltTripTimerRef.current = window.setTimeout(async () => {
        // Find the oldest, incomplete task to guilt-trip about
        const oldestTask = incompleteTasks.sort((a, b) => a.createdAt - b.createdAt)[0];
        
        if (oldestTask && !oldestTask.text.startsWith('✅') && !oldestTask.text.startsWith('↳')) {
          try {
            const message = await generateGuiltTripMessage(oldestTask);
            setGuiltTripMessage(message);
          } catch (error) {
            console.error("Couldn't generate a guilt trip message. Lucky you.", error);
          }
        }
      }, 30000); // Trigger after 30 seconds of inactivity
    }

    return () => {
      if (guiltTripTimerRef.current) {
        clearTimeout(guiltTripTimerRef.current);
      }
    };
  }, [tasks, guiltTripMessage]);

  const addTask = (text: string) => {
    if (!text.trim()) return;
    const newTask: Task = {
      id: Date.now(),
      text,
      completed: false,
      createdAt: Date.now(),
    };
    setTasks(prevTasks => [newTask, ...prevTasks]);
  };

  const toggleTask = (id: number) => {
    setTasks(tasks.map(task =>
      task.id === id ? { ...task, completed: !task.completed } : task
    ));
  };

  const deleteTask = (id: number) => {
    setTasks(tasks.filter(task => task.id !== id));
  };
  
  const handleBreakDownTask = useCallback(async (taskToBreakDown: Task) => {
    try {
      const subTasksTexts = await breakDownTaskWithGemini(taskToBreakDown.text);
      const subTasks: Task[] = subTasksTexts.map((text, index) => ({
        id: Date.now() + index + 1,
        text: `↳ ${text}`,
        completed: false,
        createdAt: taskToBreakDown.createdAt, // Subtasks inherit parent's timestamp
      }));

      setTasks(currentTasks => {
        const taskIndex = currentTasks.findIndex(t => t.id === taskToBreakDown.id);
        if (taskIndex === -1) return currentTasks;
        
        const newTasks = [...currentTasks];
        newTasks[taskIndex] = { ...newTasks[taskIndex], text: `✅ ${newTasks[taskIndex].text}`, completed: true };
        newTasks.splice(taskIndex + 1, 0, ...subTasks);
        
        return newTasks;
      });

    } catch (error) {
      console.error("Failed to break down task:", error);
      alert("Oops! The AI seems to be judging your task too hard to break it down. Try again later.");
    }
  }, []);


  return (
    <div className={`min-h-screen font-sans transition-colors duration-1000 ${guilt.bgColor} ${guilt.animationClass}`}>
      <main className="container mx-auto max-w-2xl p-4 md:p-8 relative z-10">
        <Header guilt={guilt} />

        <div className="bg-white/50 backdrop-blur-sm rounded-xl shadow-2xl p-6 mt-8">
          <TaskInput onAddTask={addTask} />
          <TaskList 
            tasks={tasks} 
            onToggleTask={toggleTask} 
            onDeleteTask={deleteTask}
            onBreakDownTask={handleBreakDownTask}
          />
        </div>
        <p className="text-center text-sm text-gray-600 mt-8">
          The longer you wait, the more disappointed I get.
        </p>
      </main>
      <Chatbot tasks={tasks} />
      {guiltTripMessage && <GuiltTripModal message={guiltTripMessage} onClose={() => setGuiltTripMessage(null)} />}
    </div>
  );
};

export default App;
