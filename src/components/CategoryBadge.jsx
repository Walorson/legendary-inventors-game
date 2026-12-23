import "./CategoryBadge.css";
import Category from "../data/categories";

import weapon from "../assets/categories/weapon.svg";
import transport from "../assets/categories/transport.svg";
import communication from "../assets/categories/communication.svg";
import entertainment from "../assets/categories/entertainment.svg";
import time from "../assets/categories/time.svg";
import energy from "../assets/categories/energy.svg";
import industry from "../assets/categories/industry.svg";
import material from "../assets/categories/material.svg";
import science from "../assets/categories/science.svg";
import agriculture from "../assets/categories/agriculture.svg";

const categoryIcons = {
    [Category.WEAPON]: weapon,
    [Category.TRANSPORT]: transport,
    [Category.COMMUNICATION]: communication,
    [Category.ENTERTAINMENT]: entertainment,
    [Category.TIME]: time,
    [Category.ENERGY]: energy,
    [Category.INDUSTRY]: industry,
    [Category.MATERIAL]: material,
    [Category.SCIENCE]: science,
    [Category.AGRICULTURE]: agriculture
};

export default function CategoryBadge({ category }) {
    const icon = categoryIcons[category];

    if (!icon) return null;

    return (
        <div className="category-badge">
            <img
                className="category-badge__icon"
                src={icon}
                alt=""
            />

            <span className="category-badge__value">
                {category}
            </span>
        </div>
    );
}