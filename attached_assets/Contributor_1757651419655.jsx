import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Star, Eye } from 'lucide-react';
import { motion } from 'framer-motion';

// This is the new Contributor Portal page
export default function Contributor() {
  return (
    <div className="min-h-screen bg-[var(--page-bg)] flex items-center justify-center p-6">
      <div className="max-w-4xl w-full mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <h1 className="font-tiemann text-4xl sm:text-5xl text-[var(--text-primary)]">
            Content Contribution Portal
          </h1>
          <p className="font-futura-book text-lg text-[var(--text-secondary)] mt-2">
            Welcome! Select a task below to get started.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Card className="bg-[var(--card-bg)] backdrop-blur-sm border-0 shadow-xl h-full flex flex-col">
              <CardHeader className="text-center">
                <FileText className="w-10 h-10 mx-auto mb-4 text-[var(--brand-blush)]" />
                <CardTitle className="font-tiemann text-2xl text-[var(--text-primary)]">
                  Headlines
                </CardTitle>
                <CardDescription className="font-futura-book text-[var(--text-secondary)]">
                  Add or edit departmental headlines for the upcoming week.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-grow flex items-center justify-center">
                <Button asChild className="font-futura text-sm uppercase tracking-wider bg-[var(--brand-charcoal)] hover:bg-[var(--brand-charcoal)]/90">
                  <Link to={createPageUrl('Admin?tab=headlines')}>
                    Manage Headlines
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <Card className="bg-[var(--card-bg)] backdrop-blur-sm border-0 shadow-xl h-full flex flex-col">
              <CardHeader className="text-center">
                <Star className="w-10 h-10 mx-auto mb-4 text-[var(--brand-blush)]" />
                <CardTitle className="font-tiemann text-2xl text-[var(--text-primary)]">
                  Reviews
                </CardTitle>
                <CardDescription className="font-futura-book text-[var(--text-secondary)]">
                  Add new client reviews and testimonials to the showcase.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-grow flex items-center justify-center">
                <Button asChild className="font-futura text-sm uppercase tracking-wider bg-[var(--brand-charcoal)] hover:bg-[var(--brand-charcoal)]/90">
                  <Link to={createPageUrl('Admin?tab=reviews')}>
                    Manage Reviews
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.6 }}
          className="text-center mt-12"
        >
          <Button variant="ghost" asChild className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            <Link to={createPageUrl('Headlines')}>
              <Eye className="w-4 h-4 mr-2" />
              View Live Dashboard
            </Link>
          </Button>
        </motion.div>
      </div>
    </div>
  );
}