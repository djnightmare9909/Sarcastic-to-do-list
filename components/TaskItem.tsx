import React, { useState, useEffect } from 'react';
import { Task } from '../types';
import { SparkleIcon } from './Icons';

interface TaskItemProps {
  task: Task;
  onToggleTask: (id: number) => void;
  onDeleteTask: (id: number) => void;
  onBreakDownTask: (task: Task) => void;
  isBreakingDown: boolean;
}

const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

const formatTime = (ms: number): string => {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

const Timer: React.FC<{ createdAt: number }> = ({ createdAt }) => {
  const [remainingTime, setRemainingTime] = useState(TWELVE_HOURS_MS - (Date.now() - createdAt));

  useEffect(() => {
    const interval = setInterval(() => {
      setRemainingTime(TWELVE_HOURS_MS - (Date.now() - createdAt));
    }, 1000);

    return () => clearInterval(interval);
  }, [createdAt]);

  if (remainingTime <= 0) {
    return <span className="text-sm font-bold text-red-600 animate-pulse">OVERDUE!</span>;
  }

  return <span className="text-xs font-mono text-gray-500">{formatTime(remainingTime)}</span>;
};


const TaskItem: React.FC<TaskItemProps> = ({ task, onToggleTask, onDeleteTask, onBreakDownTask, isBreakingDown }) => {
  const isSubTask = task.text.startsWith('↳');
  const isCompletedParent = task.text.startsWith('✅');

  return (
    <div className={`flex items-center gap-3 p-3 rounded-lg transition-all duration-300 ${task.completed ? 'bg-green-100/70' : 'bg-white/80 hover:bg-white'} ${isSubTask ? 'pl-8' : ''}`}>
      <input
        type="checkbox"
        checked={task.completed}
        onChange={() => onToggleTask(task.id)}
        className="h-6 w-6 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer flex-shrink-0"
      />
      <div className="flex-grow">
        <span className={`${task.completed ? 'line-through text-gray-500' : 'text-gray-800'} ${isSubTask ? 'text-sm text-gray-700' : ''}`}>
          {task.text}
        </span>
        {!task.completed && !isSubTask && (
            <div className="pt-1">
                <Timer createdAt={task.createdAt} />
            </div>
        )}
      </div>
      <div className="flex-shrink-0 flex items-center gap-2">
         {!task.completed && !isCompletedParent && !isSubTask && (
          <button
            onClick={() => onBreakDownTask(task)}
            disabled={isBreakingDown}
            className="p-2 text-purple-600 hover:text-purple-800 hover:bg-purple-100 rounded-full transition-colors disabled:opacity-50 disabled:cursor-wait"
            aria-label="Break down task with AI"
            title="Break down with AI"
          >
            {isBreakingDown ? (
              <svg className="animate-spin h-5 w-5 text-purple-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <SparkleIcon className="w-5 h-5" />
            )}
          </button>
        )}
        <button 
          onClick={() => onDeleteTask(task.id)} 
          className="p-2 text-red-500 hover:text-red-700 hover:bg-red-100 rounded-full transition-colors"
          aria-label="Delete task"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default TaskItem;
