import React from "react";
import { motion } from "framer-motion";
import SalesHeader from "../components/headlines/SalesHeader";
import HeadlineCards from "../components/headlines/HeadlineCards";
import ReviewCarousel from "../components/headlines/ReviewCarousel";

export default function Headlines() {
  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 lg:py-12">
        {/* Sales Performance Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}>

          <SalesHeader />
        </motion.div>

        {/* Headlines Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}>

          <HeadlineCards />
        </motion.div>

        {/* Reviews Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}>

          <ReviewCarousel />
        </motion.div>

        {/* Removed footer per request */}
      </div>
    </div>);
}