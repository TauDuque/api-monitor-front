// src/components/Header.tsx
import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

const Header: React.FC = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
    } catch (error) {
      console.error("Error during logout:", error);
      // Mesmo se logout falhar, redirecionar para login
      navigate("/login");
    }
  };

  // Se não estiver autenticado, não renderizar o header
  if (!isAuthenticated) {
    return null;
  }

  return (
    <header className="bg-gray-800 text-white p-4 shadow-md flex justify-between items-center border-b border-gray-700">
      <Link to="/" className="text-2xl font-bold text-white">
        Monitoramento de APIs
      </Link>
      <nav className="px-8 py-2 flex items-center gap-4">
        <ul className="flex gap-20 list-none m-0 p-0">
          <li>
            <Link
              to="/"
              className="text-white no-underline px-4 py-2 rounded hover:bg-gray-700 transition-colors duration-200"
            >
              Dashboard
            </Link>
          </li>
          <li className="text-gray-300 self-center">|</li>
          <li>
            <Link
              to="/settings"
              className="text-white no-underline px-4 py-2 rounded hover:bg-gray-700 transition-colors duration-200"
            >
              Configurações
            </Link>
          </li>
        </ul>
        {user && (
          <div className="flex items-center gap-4 ml-4 pl-4 border-l border-gray-600">
            <span className="text-gray-300 text-sm">{user.name}</span>
            <button
              onClick={handleLogout}
              className="text-white no-underline px-4 py-2 rounded hover:bg-gray-700 transition-colors duration-200 text-sm"
            >
              Sair
            </button>
          </div>
        )}
      </nav>
    </header>
  );
};

export default Header;
