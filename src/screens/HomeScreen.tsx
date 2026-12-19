import { useEffect } from "react";
import { useGranny } from "../granny/GrannyContext";
import { LINES } from "../granny/lines";

const CARDS = [
  { href: "#/test", title: "Speed test", body: "Timed test. Everyday words, random letters, or any topic you like." },
  { href: "#/learn", title: "Learn to type", body: "Home row, finger by finger, with a keyboard that shows you where to go." },
  { href: "#/history", title: "Your progress", body: "Every test you've taken on this device, charted." },
  { href: "#/leaderboard", title: "Leaderboard", body: "See how you stack up against everyone else." },
];

export function HomeScreen() {
  const { say } = useGranny();
  useEffect(() => say(LINES.home), [say]);
  return (
    <section>
      <h1>How fast can you type?</h1>
      <p className="lede">Mildred has been at this typewriter since 1952. She's not impressed yet.</p>
      <div className="cards">
        {CARDS.map((c) => (
          <a key={c.href} href={c.href} className="card">
            <h2>{c.title}</h2>
            <p>{c.body}</p>
          </a>
        ))}
      </div>
    </section>
  );
}
