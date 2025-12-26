
import React, { useState } from 'react';
import { User, Role } from '../types';

interface AuthProps {
  onLogin: (user: User) => void;
}

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('EMPLOYEE');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let finalRole = role;
    
    // Auto-role assignment for login based on email patterns (for convenience)
    if (isLogin) {
      if (email.toLowerCase().includes('admin')) finalRole = 'ADMIN';
      else if (email.toLowerCase().includes('hr')) finalRole = 'HR';
      else finalRole = 'EMPLOYEE';
    }

    const user: User = {
      id: Math.random().toString(36).substr(2, 9),
      name: isLogin ? (email.split('@')[0]) : name,
      email,
      role: finalRole,
    };
    onLogin(user);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-gray-100">
        <div className="bg-white p-10 text-center border-b border-gray-50">
          <div className="flex justify-center items-baseline font-black text-4xl tracking-tighter mb-2">
            <span className="text-red-600">SGDATA</span>
            <span className="text-gray-800">POS</span>
          </div>
          <p className="text-gray-400 font-bold text-xs uppercase tracking-[0.2em]">Thailand HR Platform</p>
        </div>
        
        <form onSubmit={handleSubmit} className="p-10 space-y-6">
          <h2 className="text-2xl font-black text-gray-800 text-center">
            {isLogin ? 'Welcome Bro!!!' : 'Create New Account'}
          </h2>
          
          {!isLogin && (
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 ml-1">Full Name</label>
                <input 
                  type="text" 
                  required 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 block w-full px-5 py-4 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:ring-0 focus:border-red-600 text-gray-900 transition-all outline-none font-bold placeholder-gray-300"
                  placeholder="John Doe"
                />
              </div>
              
              <div className="space-y-2">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 ml-1">Select Role</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['EMPLOYEE', 'HR', 'ADMIN'] as Role[]).map(r => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      className={`py-3 rounded-xl text-[10px] font-black transition-all border-2 ${
                        role === r 
                        ? 'bg-red-600 border-red-600 text-white shadow-lg shadow-red-100' 
                        : 'bg-gray-50 border-gray-100 text-gray-400 hover:border-red-200'
                      }`}
                    >
                      {r === 'EMPLOYEE' ? 'STAFF' : r}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 ml-1">Email Address</label>
              <input 
                type="email" 
                required 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full px-5 py-4 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:ring-0 focus:border-red-600 text-gray-900 transition-all outline-none font-bold placeholder-gray-300"
                placeholder="name@sgdatapos.co.th"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 ml-1">Password</label>
              <input 
                type="password" 
                required 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full px-5 py-4 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:ring-0 focus:border-red-600 text-gray-900 transition-all outline-none font-bold placeholder-gray-300"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button 
            type="submit"
            className="w-full bg-red-600 hover:bg-red-700 text-white font-black py-5 px-4 rounded-2xl shadow-xl shadow-red-100 transform active:scale-[0.98] transition-all uppercase tracking-widest text-sm"
          >
            {isLogin ? 'Sign In' : 'Register Now'}
          </button>

          <div className="text-center pt-2">
            <button 
              type="button" 
              onClick={() => setIsLogin(!isLogin)}
              className="text-gray-400 hover:text-red-600 text-[10px] font-black uppercase tracking-widest transition-colors"
            >
              {isLogin ? "Don't have an account? Create one" : "Already registered? Login here"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Auth;
