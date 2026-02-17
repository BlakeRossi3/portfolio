import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import "./AbilityCarousel.css";

export type AbilityItem = {
  image: string;
  title: string;
  description: string;
};

interface Props {
  items: AbilityItem[];
  accentColor?: string;
}

export default function AbilityCarousel({
  items,
  accentColor = "#4ade80",
}: Props) {
  const [active, setActive] = useState(0);
  const [direction, setDirection] = useState(1);

  const go = (dir: 1 | -1) => {
    const next = active + dir;
    if (next < 0 || next >= items.length) return;
    setDirection(dir);
    setActive(next);
  };

  const handleDragEnd = (_: unknown, info: { offset: { x: number } }) => {
    if (info.offset.x < -50) go(1);
    else if (info.offset.x > 50) go(-1);
  };

  const item = items[active];

  return (
    <div className="ability-carousel">
      <div className="ability-carousel__viewport">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={active}
            className="ability-carousel__slide"
            custom={direction}
            initial={{ opacity: 0, x: direction * 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -60 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.15}
            onDragEnd={handleDragEnd}
          >
            <div
              className="ability-carousel__icon-wrap"
              style={{
                boxShadow: `0 0 40px ${accentColor}15`,
              }}
            >
              <img
                src={item.image}
                alt={item.title}
                className="ability-carousel__icon"
                draggable={false}
              />
            </div>
            <h4 className="ability-carousel__title">{item.title}</h4>
            <p className="ability-carousel__desc">{item.description}</p>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="ability-carousel__dots">
        {items.map((_, i) => (
          <button
            key={i}
            className={`ability-carousel__dot ${i === active ? "active" : ""}`}
            onClick={() => {
              setDirection(i > active ? 1 : -1);
              setActive(i);
            }}
            aria-label={`View ${items[i].title}`}
            style={
              i === active ? { backgroundColor: accentColor } : undefined
            }
          />
        ))}
      </div>
    </div>
  );
}
