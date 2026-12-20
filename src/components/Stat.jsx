import "./Stat.css"

const Stat = ({ icon = "", value = 1, alt = "Statystyka" }) => {
    return (
        <div className="stat">
            <div className="stat__icon-panel">
                <img
                    src={icon}
                    alt={alt}
                    className="stat__icon"
                />
            </div>

            <div className="stat__value-panel">
                <span className="stat__value">
                    {value}
                </span>
            </div>
        </div>
    );
}

export default Stat;