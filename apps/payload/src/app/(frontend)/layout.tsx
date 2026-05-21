import React from "react";

import "./styles.css";

export const metadata = {
  title: "protoLabs.studio",
  description: "An AI-native indie studio with an open-source habit.",
};

export default function FrontendLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
