import { useMemo } from 'react';
import { GuiltState, Task } from '../types';

const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

const GUILT_LEVELS: Record<string, Omit<GuiltState, 'level'>> = {
  calm: {
    message: "Oh, look at you. All tasks done. Don't get used to it.",
    bgColor: 'bg-green-100',
    textColor: 'text-green-800',
    animationClass: '',
  },
  uneasy: {
    message: "Just a few tasks. I guess you'll get to them... eventually.",
    bgColor: 'bg-yellow-100',
    textColor: 'text-yellow-800',
    animationClass: '',
  },
  nagging: {
    message: "That list is getting a bit long, isn't it? But sure, that video is probably more important.",
    bgColor: 'bg-orange-200',
    textColor: 'text-orange-800',
    animationClass: '',
  },
  disappointed: {
    message: "Wow. A task is actually overdue. I'm not mad, I'm just disappointed in your life choices right now.",
    bgColor: 'bg-red-200',
    textColor: 'text-red-800',
    animationClass: 'animate-pulse',
  },
};

export const useAnxiety = (incompleteTasks: Task[]): GuiltState => {
  const guiltLevel = useMemo(() => {
    const isAnyTaskOverdue = incompleteTasks.some(task => (Date.now() - task.createdAt) > TWELVE_HOURS_MS);

    if (isAnyTaskOverdue) {
        return 'disappointed';
    }

    if (incompleteTasks.length === 0) return 'calm';
    if (incompleteTasks.length <= 3) return 'uneasy';
    if (incompleteTasks.length <= 6) return 'nagging';
    return 'disappointed'; // This is now for a high task count without being overdue
  }, [incompleteTasks]);

  const finalGuiltLevel = guiltLevel as GuiltState['level'];
  
  // If the level is 'disappointed' but not because of an overdue task, use a slightly different message.
  if (finalGuiltLevel === 'disappointed' && !incompleteTasks.some(task => (Date.now() - task.createdAt) > TWELVE_HOURS_MS)) {
      return {
          level: finalGuiltLevel,
          ...GUILT_LEVELS.disappointed,
          message: "That's a lot of tasks. I have no words. Only disappointment."
      }
  }

  return {
    level: finalGuiltLevel,
    ...GUILT_LEVELS[finalGuiltLevel],
  };
};
