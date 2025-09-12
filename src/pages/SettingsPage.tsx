import React from "react";
import { FaTools } from "react-icons/fa";

const SettingsPage: React.FC = () => {
  return (
    <div className="p-6 flex-1 flex justify-center items-center">
      <div className="bg-white shadow-xl rounded-2xl p-8 w-full max-w-md text-center">
        <div className="flex justify-center mb-4 text-5xl text-gray-400">
          <FaTools />
        </div>
        <h2 className="text-2xl font-bold mb-2">Settings</h2>
        <p className="text-gray-600 mb-4">
          This feature is coming soon!
        </p>
        <button
          onClick={() => window.history.back()}
          className="bg-black text-white px-4 py-2 rounded hover:opacity-80 hover:cursor-pointer transition"
        >
          Go Back
        </button>
      </div>
    </div>
  );
};

export default SettingsPage;
