
import React from 'react';
import { GuiltState } from '../types';

interface HeaderProps {
  guilt: GuiltState;
}

const Header: React.FC<HeaderProps> = ({ guilt }) => {
  return (
    <header className="text-center">
      <h1 className={`text-4xl md:text-5xl font-bold ${guilt.textColor} drop-shadow-md`}>
        The To-Do List of Disappointment
      </h1>
      <p className={`mt-3 text-lg ${guilt.textColor} transition-all duration-500`}>
        {guilt.message}
      </p>
    </header>
  );
};

export default Header;
