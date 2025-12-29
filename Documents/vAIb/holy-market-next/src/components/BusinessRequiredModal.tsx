"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Building2, X, AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";

interface BusinessRequiredModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddNow: () => void;
}

export default function BusinessRequiredModal({ isOpen, onClose, onAddNow }: BusinessRequiredModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
          />

          {/* Modal */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-gradient-to-br from-faith-blue via-faith-dark to-faith-gold rounded-2xl shadow-2xl max-w-md w-full p-6 pointer-events-auto border border-white/20"
            >
              {/* Close Button */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
              >
                <X className="w-5 h-5 text-white" />
              </button>

              {/* Icon */}
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                  <AlertCircle className="w-8 h-8 text-white" />
                </div>
              </div>

              {/* Content */}
              <div className="text-center mb-6">
                <h3 className="text-2xl font-display font-bold text-white mb-2">
                  Business Required
                </h3>
                <p className="text-white/90 text-sm leading-relaxed">
                  You need to add your business first before you can contact other businesses via WhatsApp. This helps maintain a trusted community.
                </p>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-3">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onAddNow}
                  className="w-full bg-faith-gold text-faith-blue font-semibold py-3 px-6 rounded-xl hover:bg-faith-gold/90 transition-colors flex items-center justify-center gap-2 shadow-lg"
                >
                  <Building2 className="w-5 h-5" />
                  Add My Business Now
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onClose}
                  className="w-full bg-white/10 text-white font-semibold py-3 px-6 rounded-xl hover:bg-white/20 transition-colors border border-white/20"
                >
                  Maybe Later
                </motion.button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}

