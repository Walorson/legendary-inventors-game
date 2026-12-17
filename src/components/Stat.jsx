import "./Stat.css"

const Stat = ({ icon = "", value = 1, alt = "Statystyka" }) => {
    return (
        <div className="stat">
            <div className="stat__iconPanel" aria-label={alt}>
                <img src={icon} alt={alt} />
            </div>

            <div className="stat__valuePanel">
                <span className="stat__value">{value}</span>
            </div>
    </div>
    )
}

export default Stat;