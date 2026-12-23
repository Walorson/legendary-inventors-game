import "./CategoryBadge.css";
import { CATEGORY_INFO } from "../data/categoryInfo";

export default function CategoryBadge({ category }) {
    const icon = CATEGORY_INFO[category]?.icon;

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