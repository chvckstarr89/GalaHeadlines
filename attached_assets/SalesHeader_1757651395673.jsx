import React from "react";
import { motion } from "framer-motion";
import SalesPerformance from "./SalesPerformance";

export default function SalesHeader() {
  return (
    <motion.div 
      className="bg-[var(--card-bg)] backdrop-blur-sm border border-[var(--card-border)] shadow-lg rounded-2xl p-6 mb-8"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <SalesPerformance />
    </motion.div>
  );
}