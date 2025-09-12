import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Star } from "lucide-react";
import { Review } from "@/api/entities";
import { WeekPeriod } from "@/api/entities";

export default function ReviewCarousel() {
  const [reviews, setReviews] = useState([]);
  const [activeWeekId, setActiveWeekId] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const currentWeek = await WeekPeriod.filter({ current: true }, '-start_date', 1);
        if (currentWeek.length > 0) {
          const weekId = currentWeek[0].id;
          setActiveWeekId(weekId);
          const fetchedReviews = await Review.filter({ week_period_id: weekId }, '-created_date');
          setReviews(fetchedReviews);
        }
      } catch (error) {
        console.error("Error fetching reviews:", error);
      }
    };
    fetchData();
  }, []);

  if (reviews.length === 0) {
    return null; // Don't render if no reviews for the week
  }
  
  return (
    <div className="mt-12">
      <h2 className="font-tiemann text-3xl text-[var(--brand-charcoal)] text-center mb-8">
        Recent Raves
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {reviews.map((review, index) => (
          <motion.div
            key={review.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: index * 0.1 }}
          >
            <Card className="h-full bg-[var(--card-bg)] backdrop-blur-sm border-0 shadow-lg flex flex-col">
              <CardContent className="p-6 flex-grow flex flex-col">
                <div className="flex mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-5 h-5 ${
                        i < review.rating ? "text-yellow-400" : "text-gray-300"
                      }`}
                      fill="currentColor"
                    />
                  ))}
                </div>
                <blockquote className="text-[var(--text-secondary)] font-futura-book italic flex-grow">
                  &ldquo;{review.content}&rdquo;
                </blockquote>
                <p className="font-futura text-sm text-[var(--brand-charcoal)] font-semibold mt-4 text-right">
                  - {review.client_name}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}