import LogoLoop from './LogoLoop';
import type { LogoNodeItem } from './LogoLoop';
import {
  SiReact,
  SiSvelte,
  SiAstro,
  SiTypescript,
  SiJavascript,
  SiDotnet,
  SiUnity,
  SiGodotengine,
  SiTailwindcss,
  SiNodedotjs,
  SiSqlite,
  SiOpenai,
  SiGit,
  SiHtml5,
  SiCss3,
} from 'react-icons/si';

const CSharpIcon = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor">
    <path d="M12 0A12 12 0 000 12a12 12 0 0012 12 12 12 0 0012-12A12 12 0 0012 0m-1.15 6.08h2.3l-.24 1.64h1.45l-.24 1.64h-1.45l-.36 2.44h1.44l-.24 1.64H12.3l-.24 1.64h-2.3l.24-1.64H8.87l-.24 1.64h-2.3l.24-1.64H5.13l.24-1.64h1.44l.36-2.44H5.73l.24-1.64H7.4l.24-1.64h2.3L9.7 7.72h1.39zm-.76 3.28l-.36 2.44h1.39l.36-2.44z" />
  </svg>
);

const techLogos: LogoNodeItem[] = [
  { node: <SiReact />,          title: "React" },
  { node: <SiSvelte />,         title: "Svelte" },
  { node: <SiAstro />,          title: "Astro" },
  { node: <SiTypescript />,     title: "TypeScript" },
  { node: <SiJavascript />,     title: "JavaScript" },
  { node: <CSharpIcon />,       title: "C#" },
  { node: <SiDotnet />,         title: ".NET" },
  { node: <SiUnity />,          title: "Unity" },
  { node: <SiGodotengine />,    title: "Godot" },
  { node: <SiTailwindcss />,    title: "Tailwind CSS" },
  { node: <SiNodedotjs />,      title: "Node.js" },
  { node: <SiSqlite />,         title: "SQLite" },
  { node: <SiOpenai />,         title: "OpenAI" },
  { node: <SiGit />,            title: "Git" },
  { node: <SiHtml5 />,          title: "HTML5" },
  { node: <SiCss3 />,           title: "CSS3" },
];

export default function TechMarquee() {
  return (
    <div style={{ position: 'relative', overflow: 'hidden' }}>
      <LogoLoop
        logos={techLogos}
        speed={80}
        direction="left"
        logoHeight={52}
        gap={60}
        hoverSpeed={0}
        scaleOnHover
        fadeOut
        ariaLabel="Technologies used"
      />
    </div>
  );
}
