export interface Task {
  id: number;
  text: string;
  completed: boolean;
  createdAt: number;
}

export interface ChatMessage {
  id: number;
  text: string;
  sender: 'user' | 'bot';
}

export interface GuiltState {
  level: 'calm' | 'uneasy' | 'nagging' | 'disappointed';
  message: string;
  bgColor: string;
  textColor: string;
  animationClass: string;
}
