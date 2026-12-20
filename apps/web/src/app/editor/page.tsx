"use client";

import React, { Suspense } from "react";
import { motion } from "framer-motion";
import { TiptapEditorClient } from "@/components/editor/tiptap-editor-client";

export default function EditorPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <Suspense>
        <TiptapEditorClient />
      </Suspense>
    </motion.div>
  );
}
