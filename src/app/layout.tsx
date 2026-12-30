import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
export const metadata = {
  title: "Aniket Singanjude · From Data to Intelligence",
  description:
    "AI/ML development, research and experiments by Aniket Kailash Singanjude.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={GeistSans.variable + " " + GeistMono.variable}>
      <body style={{ margin: 0 }}>
        {children}
      </body>
    </html>
  );
}
