// src/components/Header.tsx
import { useAuth } from "../context/AuthContext";
import { FaBars } from "react-icons/fa";

interface HeaderProps {
  onToggleSidebar?: () => void;
}

const Header: React.FC<HeaderProps> = ({ onToggleSidebar }) => {
  const { user } = useAuth();

  return (
    <div className="p-5 flex justify-between items-center shadow-md bg-white">
      <div className="flex items-center gap-3">
        {/* Hamburger for mobile */}
        <button
          onClick={onToggleSidebar}
          className="md:hidden p-2 rounded-lg hover:bg-gray-100 focus:outline-none"
        >
          <FaBars size={20} />
        </button>
      </div>

      <span className="text-sm text-gray-600">{user?.user?.name} | {user?.user?.empCode}</span>
    </div>
  );
};

export default Header;
