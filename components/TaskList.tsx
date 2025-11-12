
import React, { useState } from 'react';
import { Task } from '../types';
import TaskItem from './TaskItem';

interface TaskListProps {
  tasks: Task[];
  onToggleTask: (id: number) => void;
  onDeleteTask: (id: number) => void;
  onBreakDownTask: (task: Task) => Promise<void>;
}

const TaskList: React.FC<TaskListProps> = ({ tasks, onToggleTask, onDeleteTask, onBreakDownTask }) => {
    const [breakingDownTaskId, setBreakingDownTaskId] = useState<number | null>(null);

    const handleBreakDown = async (task: Task) => {
        setBreakingDownTaskId(task.id);
        await onBreakDownTask(task);
        setBreakingDownTaskId(null);
    };

  if (tasks.length === 0) {
    return (
      <div className="text-center p-8 mt-4">
        <p className="text-gray-600">The void is calm. No tasks are looming.</p>
        <p className="text-gray-500 text-sm">...for now.</p>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-3">
      {tasks.map(task => (
        <TaskItem
          key={task.id}
          task={task}
          onToggleTask={onToggleTask}
          onDeleteTask={onDeleteTask}
          onBreakDownTask={handleBreakDown}
          isBreakingDown={breakingDownTaskId === task.id}
        />
      ))}
    </div>
  );
};

export default TaskList;
