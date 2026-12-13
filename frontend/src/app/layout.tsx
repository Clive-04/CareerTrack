import type { Metadata } from "next";
import { Fraunces, Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import ApplicationsProvider from "@/components/ApplicationsProvider";
import JobsProvider from "@/components/JobsProvider";
import InterviewsProvider from "@/components/InterviewsProvider";
import ResumesProvider from "@/components/ResumesProvider";
import SkillsProvider from "@/components/SkillsProvider";
import AuthProvider from "@/components/AuthProvider";
import ToastProvider from "@/components/ToastProvider";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  fallback: ["Georgia", "serif"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  display: "swap",
  fallback: ["Georgia", "serif"],
});

const jakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "Segoe UI", "Arial"],
});

export const metadata: Metadata = {
  title: {
    default: "CareerTrack",
    template: "%s | CareerTrack",
  },
  description: "An editorial workspace for organizing your job search, applications, resumes, interviews, and AI-assisted resume matches.",
  icons: {
    icon: [{ url: "/careertrack-logo.png", type: "image/png", sizes: "256x256" }],
    shortcut: "/careertrack-logo.png",
    apple: [{ url: "/careertrack-logo.png", sizes: "256x256", type: "image/png" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${instrumentSerif.variable} ${jakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ToastProvider>
          <AuthProvider>
            <JobsProvider>
              <ResumesProvider>
                <ApplicationsProvider>
                  <InterviewsProvider>
                    <SkillsProvider>{children}</SkillsProvider>
                  </InterviewsProvider>
                </ApplicationsProvider>
              </ResumesProvider>
            </JobsProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
