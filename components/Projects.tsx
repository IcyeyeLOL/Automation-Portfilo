"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import WorkflowDemo from "./WorkflowDemo";
import styles from "./Projects.module.css";

interface Project {
  id: number;
  title: string;
  description: string;
  scenario: string;
  tags: string[];
  gradient: string;
  emoji: string;
  url: string;
  accentColor: string;
  accentRgb: string;
}

const projects: Project[] = [
  {
    id: 1,
    title: "60-Second Reply",
    scenario: "James messages about a commercial space while the agent is out at a showing.",
    description:
      "Send a prompt first reply when someone asks for a quote and add the inquiry to your customer list.",
    tags: ["Twilio", "OpenAI", "Webhooks", "CRM"],
    gradient: "linear-gradient(135deg, #1a0800 0%, #2d1400 60%, #1a0a00 100%)",
    emoji: "⚡",
    url: "/demo/index.html",
    accentColor: "#ff6b00",
    accentRgb: "255, 107, 0",
  },
  {
    id: 2,
    title: "7-Day Follow-Up Machine",
    scenario: "Sarah asks about a property. Book a showing from her first email or let the follow-ups run.",
    description:
      "Follow up when a lead goes quiet, then stop the sequence when they respond.",
    tags: ["n8n", "Twilio", "Gmail API", "Airtable"],
    gradient: "linear-gradient(135deg, #0d0618 0%, #1a0d2e 60%, #0f0820 100%)",
    emoji: "🔄",
    url: "/demo2/index.html",
    accentColor: "#8b5cf6",
    accentRgb: "139, 92, 246",
  },
  {
    id: 3,
    title: "Review & Referral Robot",
    scenario: "Sarah just closed on a property. Her agent marks the deal complete.",
    description:
      "Ask for feedback after a completed job and send a referral request at a time you choose.",
    tags: ["Make.com", "Google Reviews", "Twilio", "HubSpot"],
    gradient: "linear-gradient(135deg, #181000 0%, #2e1f00 60%, #1c1400 100%)",
    emoji: "⭐",
    url: "/demo3/index.html",
    accentColor: "#f59e0b",
    accentRgb: "245, 158, 11",
  },
  {
    id: 4,
    title: "Lead Qualifier",
    scenario: "Six inquiries arrive together. See who gets a call and who goes into follow-up.",
    description:
      "Sort incoming inquiries and route them to a call or a follow-up.",
    tags: ["OpenAI", "Twilio", "Calendly API", "n8n"],
    gradient: "linear-gradient(135deg, #061206 0%, #0e2210 60%, #081508 100%)",
    emoji: "🎯",
    url: "/demo4/index.html",
    accentColor: "#22c55e",
    accentRgb: "34, 197, 94",
  },
  {
    id: 5,
    title: "New Offer Blast",
    scenario: "A new listing goes live at 9 a.m. Which buyers should hear about it?",
    description:
      "Send an offer to the right customer list from a single trigger.",
    tags: ["Zapier", "Twilio", "Mailchimp", "Webhook"],
    gradient: "linear-gradient(135deg, #001418 0%, #002028 60%, #001a20 100%)",
    emoji: "📣",
    url: "/demo5/index.html",
    accentColor: "#06b6d4",
    accentRgb: "6, 182, 212",
  },
  {
    id: 6,
    title: "No-Show Eliminator",
    scenario: "Alex has a consultation tomorrow at 2 p.m. Choose how to reply to the reminder.",
    description:
      "See how a confirmation or a new time changes the customer message and your team’s calendar.",
    tags: ["Twilio", "Calendly", "n8n", "OpenAI"],
    gradient: "linear-gradient(135deg, #180000 0%, #2e0000 60%, #200005 100%)",
    emoji: "🚫",
    url: "/demo6/index.html",
    accentColor: "#ef4444",
    accentRgb: "239, 68, 68",
  },
  {
    id: 7,
    title: "Dead Lead Reviver",
    scenario: "James last spoke with the team 91 days ago. A check-in brings his inquiry back.",
    description:
      "Reach out to inactive contacts and see who wants to talk again.",
    tags: ["Claude API", "HubSpot", "Twilio", "Make.com"],
    gradient: "linear-gradient(135deg, #150a00 0%, #261500 60%, #1a1000 100%)",
    emoji: "💀",
    url: "/demo7/index.html",
    accentColor: "#f97316",
    accentRgb: "249, 115, 22",
  },
  {
    id: 8,
    title: "Event Follow-Up System",
    scenario: "An open house just ended. Twenty-four visitors signed in with different interests.",
    description:
      "Send attendees a personalized follow-up tied to an event.",
    tags: ["Airtable", "Twilio", "OpenAI", "Zapier"],
    gradient: "linear-gradient(135deg, #000a18 0%, #00102e 60%, #000d22 100%)",
    emoji: "🎟️",
    url: "/demo8/index.html",
    accentColor: "#3b82f6",
    accentRgb: "59, 130, 246",
  },
  {
    id: 9,
    title: "Long-Term Lead Nurture",
    scenario: "Marcus asks what his home is worth. Follow the next two weeks of his conversation.",
    description:
      "Send timely updates so contacts can re-engage when they’re ready.",
    tags: ["n8n", "Claude API", "Gmail API", "HubSpot"],
    gradient: "linear-gradient(135deg, #0a0018 0%, #150030 60%, #0d0020 100%)",
    emoji: "📈",
    url: "/demo9/index.html",
    accentColor: "#a855f7",
    accentRgb: "168, 85, 247",
  },
];

type ProjectCardProps = {
  project: Project;
  onRun: (project: Project) => void;
};

function ProjectCard({ project, onRun }: ProjectCardProps) {
  const [hovered, setHovered] = useState(false);
  const [keyboardFocused, setKeyboardFocused] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <article
      className={styles.card}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onMouseMove={handleMouseMove}
      style={{
        background: hovered
          ? `radial-gradient(280px circle at ${mousePos.x}px ${mousePos.y}px, rgba(${project.accentRgb}, 0.07) 0%, transparent 70%), var(--bg-card)`
          : "var(--bg-card)",
        border: `1px solid ${hovered ? project.accentColor : "var(--border)"}`,
        overflow: "hidden",
        position: "relative",
        outline: keyboardFocused ? "2px solid var(--accent)" : undefined,
        outlineOffset: 3,
        transition: "border-color 0.25s, box-shadow 0.25s, transform 0.25s",
        boxShadow: hovered
          ? `0 0 30px rgba(${project.accentRgb}, 0.2), 0 8px 30px rgba(0,0,0,0.4)`
          : "0 2px 12px rgba(0,0,0,0.3)",
        transform: hovered ? "translateY(-5px) scale(1.01)" : "translateY(0) scale(1)",
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Banner */}
      <div
        className={styles.thumbnail}
        style={{
          background: project.gradient,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          overflow: "hidden",
          flexShrink: 0,
        }}
      >
        {/* Glow orb behind emoji */}
        <div
          style={{
            position: "absolute",
            width: 100,
            height: 100,
            borderRadius: "50%",
            background: `radial-gradient(circle, rgba(${project.accentRgb}, 0.25) 0%, transparent 70%)`,
            transition: "opacity 0.3s",
            opacity: hovered ? 1 : 0.5,
          }}
        />
        <span
          style={{
            filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.5))",
            position: "relative",
            zIndex: 1,
            transition: "transform 0.3s",
            transform: hovered ? "scale(1.15)" : "scale(1)",
            display: "block",
          }}
        >
          {project.emoji}
        </span>

        {/* Number badge */}
        <div
          className={styles.number}
          aria-hidden="true"
          style={{
            position: "absolute",
            top: 12,
            left: 12,
            width: 26,
            height: 26,
            borderRadius: "50%",
            background: "rgba(0,0,0,0.5)",
            border: `1px solid rgba(${project.accentRgb}, 0.4)`,
            alignItems: "center",
            justifyContent: "center",
            fontSize: "0.65rem",
            fontWeight: 700,
            color: project.accentColor,
            fontFamily: "monospace",
          }}
        >
          {String(project.id).padStart(2, "0")}
        </div>

        {/* Demo badge */}
        <div
          className={styles.badge}
          aria-hidden="true"
          style={{
            position: "absolute",
            top: 12,
            right: 12,
            padding: "3px 9px",
            borderRadius: 9999,
            fontSize: "0.65rem",
            fontWeight: 600,
            letterSpacing: "0.03em",
            background: `rgba(${project.accentRgb}, 0.15)`,
            color: project.accentColor,
            border: `1px solid rgba(${project.accentRgb}, 0.35)`,
          }}
        >
          ● Demo
        </div>
      </div>

      {/* Content */}
      <div className={styles.content}>
        <h3
          className={styles.title}
          style={{
            fontWeight: 700,
            color: "var(--text-primary)",
            letterSpacing: "-0.01em",
          }}
        >
          {project.title}
        </h3>
        <p
          className={styles.description}
          style={{
            flex: 1,
          }}
        >
          {project.description}
        </p>

        {/* Tags */}
        <div className={styles.tags}>
          {project.tags.map((tag) => (
            <span
              key={tag}
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "2px 9px",
                borderRadius: 9999,
                fontSize: "0.68rem",
                fontWeight: 500,
                letterSpacing: "0.02em",
                background: `rgba(${project.accentRgb}, 0.08)`,
                color: project.accentColor,
                border: `1px solid rgba(${project.accentRgb}, 0.2)`,
              }}
            >
              {tag}
            </span>
          ))}
        </div>

        <span
          aria-hidden="true"
          className={styles.play}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            border: `1px solid rgba(${project.accentRgb}, ${hovered ? "0.5" : "0.2"})`,
            background: `rgba(${project.accentRgb}, ${hovered ? "0.12" : "0.05"})`,
            color: project.accentColor,
            textDecoration: "none",
            fontWeight: 600,
            transition: "background 0.2s, border-color 0.2s",
            letterSpacing: "0.01em",
          }}
        >
          <span>Run demo</span>
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
            <path d="M4.5 2.5a.5.5 0 0 0-.75.43v10.14a.5.5 0 0 0 .75.43l8.5-5.07a.5.5 0 0 0 0-.86z" />
          </svg>
        </span>
      </div>
      <button
        type="button"
        aria-label={"Run demo: " + project.title}
        aria-haspopup="dialog"
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          onRun(project);
        }}
        onFocus={(event) => setKeyboardFocused(event.currentTarget.matches(":focus-visible"))}
        onBlur={() => setKeyboardFocused(false)}
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 2,
          width: "100%",
          border: 0,
          borderRadius: "inherit",
          background: "transparent",
          cursor: "pointer",
        }}
      />
    </article>
  );
}

export default function Projects() {
  const [activeDemo, setActiveDemo] = useState<Project | null>(null);
  const [triggered, setTriggered] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  const closeDemo = useCallback(() => {
    setActiveDemo(null);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setTriggered(true); observer.disconnect(); } },
      { threshold: 0.06 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="projects"
      className={styles.section}
      aria-labelledby="projects-title"
      style={{
        maxWidth: 1440,
        margin: "0 auto",
      }}
    >
      {/* Section header */}
      <div className={styles.heading}>
        <div
          className={styles.eyebrow}
          style={{
            alignItems: "center",
            gap: 8,
            padding: "4px 14px",
            borderRadius: 9999,
            border: "1px solid rgba(57, 255, 110, 0.25)",
            background: "rgba(57, 255, 110, 0.07)",
            fontSize: "0.75rem",
            color: "var(--accent)",
            fontWeight: 600,
            letterSpacing: "0.05em",
            textTransform: "uppercase",
            marginBottom: 16,
          }}
        >
          □ Demos
        </div>
        <h2
          id="projects-title"
          style={{
            fontSize: "clamp(1.5rem, 3vw, 2.2rem)",
            fontWeight: 800,
            margin: 0,
            letterSpacing: "-0.03em",
          }}
        >
          Automation systems I&apos;ve built
        </h2>
        <p
          style={{
            marginTop: 10,
            color: "var(--text-muted)",
            fontSize: "0.9rem",
            lineHeight: 1.7,
            maxWidth: 500,
          }}
        >
          Run a demo right here to watch the messages, decisions, and handoffs behind each workflow.
        </p>
      </div>

      {/* Responsive Grid */}
      <div className={styles.grid}>
        {projects.map((project, i) => (
          <div
            key={project.id}
            className="project-tile"
            style={{
              opacity: triggered ? 1 : 0,
              transform: triggered ? "translateY(0)" : "translateY(40px)",
              transition: `opacity 0.65s cubic-bezier(0.16,1,0.3,1) ${i * 70}ms, transform 0.65s cubic-bezier(0.16,1,0.3,1) ${i * 70}ms`,
            }}
          >
            <ProjectCard project={project} onRun={setActiveDemo} />
          </div>
        ))}
      </div>
      {activeDemo && <WorkflowDemo demo={activeDemo} onClose={closeDemo} />}
    </section>
  );
}
