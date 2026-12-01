"use client";
import { useState } from "react";
import { CategoryIcon, colorChoices } from "./category-icon";
export function StylePicker({
  kind,
  icon,
  color,
}: {
  kind: "category" | "group";
  icon: string;
  color: string;
}) {
  const [selectedIcon, chooseIcon] = useState(icon),
    [selectedColor, chooseColor] = useState(color),
    icons =
      kind === "group"
        ? ["house", "plane", "users", "heart", "basket", "other"]
        : [
            "utensils",
            "car",
            "basket",
            "zap",
            "bag",
            "heart",
            "house",
            "film",
            "repeat",
            "education",
            "sparkles",
            "plane",
            "other",
          ];
  return (
    <div className="full-width stack">
      <fieldset>
        <legend>Icon</legend>
        <div className="style-icon-grid">
          {icons.map((value) => (
            <label
              className={selectedIcon === value ? "picked" : ""}
              key={value}
            >
              <input
                type="radio"
                name="icon"
                value={value}
                checked={selectedIcon === value}
                onChange={() => chooseIcon(value)}
              />
              <CategoryIcon name="other" icon={value} color={selectedColor} />
              <span>{value}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Colour</legend>
        <div className="style-colors">
          {colorChoices.map((value) => (
            <label
              className={`tone-${value} ${selectedColor === value ? "picked" : ""}`}
              key={value}
            >
              <input
                type="radio"
                name="color"
                value={value}
                checked={selectedColor === value}
                onChange={() => chooseColor(value)}
              />
              <span>{value}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
