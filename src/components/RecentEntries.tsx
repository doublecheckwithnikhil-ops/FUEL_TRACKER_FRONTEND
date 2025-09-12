import { motion } from "framer-motion";
import { useState } from "react";

const tabs = ["All", "Drafts", "Submitted", "Approved"];

export function RecentEntries() {
  const [activeTab, setActiveTab] = useState("All");

  return (
    <div className="bg-white p-4 rounded-lg shadow mt-4">
      <h2 className="text-lg font-semibold mb-2">My Recent Entries</h2>
      <div className="flex border-b mb-2">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 -mb-px ${
              activeTab === tab ? "border-b-2 border-blue-600 font-semibold" : "text-gray-500"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <p className="text-gray-500 text-center py-4">
          No entries found. Create your first fuel entry to get started.
        </p>
      </motion.div>
    </div>
  );
}
