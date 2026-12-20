"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";

const PdfReaderClient = dynamic(
  () => import("@/components/reader/pdf-reader-client").then((m) => m.PdfReaderClient),
  { ssr: false },
);

export default function ReaderPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <PdfReaderClient />
    </motion.div>
  );
}
